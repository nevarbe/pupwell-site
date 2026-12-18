import {strict as assert} from 'node:assert';
import {createRequire} from 'node:module';
import {server} from '../serve.mjs';
const {chromium}=createRequire(import.meta.url)('playwright');
const browser=await chromium.launch({channel:process.env.CHROME_CHANNEL||'chrome',headless:true});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const base='http://127.0.0.1:'+server.address().port;
const origin='https://trypupwell.app';
try {
 const errors=[];
 const context=await browser.newContext({reducedMotion:'reduce',locale:'de-DE'});
 await context.route('**/*',r=>{
   if(r.request().url().startsWith(base+'/') || r.request().url().startsWith('data:')) return r.continue();
   errors.push(r.request().url());return r.abort();
 });
 const p=await context.newPage();
 p.setDefaultTimeout(3000);
 p.on('pageerror',err=>errors.push(err.message));
 p.on('response',res=>{if(res.status()>=400) errors.push(res.url())});
 const sitemap=await (await fetch(base+'/sitemap.xml')).text();
 const urls=[...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(x=>x[1]);
 assert.equal(new Set(urls).size,urls.length);
 const pairs=new Map();
 const preview=async name=>{
   if(process.env.SAVE_PREVIEWS) await p.screenshot({path:'proof/edition-'+name+'.png'});
 };
 const pdf=async name=>{
   const bytes=await p.pdf({format:'A4',margin:{top:'12mm',bottom:'12mm',left:'12mm',right:'12mm'},printBackground:true});
   const count=(bytes.toString('latin1').match(/\/Type\s*\/Page\b/g)||[]).length;
   assert.equal(count,1,name+' needs '+count+' print pages');
 };
 for(const [lang,hub] of [['de','/de/ressourcen/'],['en','/en/resources/']]){
   await p.goto(base+hub);
   const paths=await p.locator('a.story-card').evaluateAll(a=>a.map(x=>x.pathname));
   const list=lang==='de'?paths:paths.filter(path=>pairs.has(path));
   assert.ok(list.length>=3);
   await p.fill('#query',lang==='de'?'morgenroutine':'morning routine');
   assert.ok(await p.locator('.story-card:visible').count()>=1);
   await p.click('#clear-search');
   await p.click('[data-kind-filter=checklists]');
   assert.ok(await p.locator('.story-card:visible').count()>=1);
   await p.click('[data-kind-filter=all]');
   assert.equal(await p.locator('.story-card:visible').count(),paths.length);
   for(const path of [hub,...list]){
     const slug=path.split('/').at(-2);
     const page=await p.goto(base+path);
     assert.equal(page.status(),200);
     assert.ok(urls.includes(origin+path));
     assert.equal(await p.getAttribute('html','lang'),lang);
     assert.equal(await p.getAttribute('link[rel=canonical]','href'),origin+path);
     const graph=JSON.parse(await p.locator('script[type="application/ld+json"]').textContent())['@graph'][0];
     assert.equal(graph.inLanguage,lang);
     const links=await p.locator('link[hreflang]').evaluateAll(nodes=>Object.fromEntries(nodes.map(a=>[a.hreflang,a.href])));
     assert.equal(links[lang],origin+path);
     assert.equal(links.en,links['x-default']);
     const mirror=await p.getAttribute('a.edition-switch','href');
     assert.equal(links[lang==='de'?'en':'de'],origin+mirror);
     if(lang==='de')pairs.set(mirror,path);else assert.equal(pairs.get(path),mirror);
     const internal=await p.locator('a[href^="/"]').evaluateAll(a=>a.map(x=>x.pathname));
     for(const link of internal)assert.ok(urls.includes(origin+link),'unknown internal link '+link);
     if(path!==hub){
       const image=await fetch(base+new URL(graph.image).pathname);
       assert.equal(image.status,200);
       const png=Buffer.from(await image.arrayBuffer());
       assert.equal(png.readUInt32BE(16),1200);assert.equal(png.readUInt32BE(20),630);
       assert.equal(await p.locator('h1').count(),1);
       for(const a of await p.locator('.jump a').all()) assert.equal(await p.locator(await a.getAttribute('href')).count(),1);
     }
     await p.evaluate(()=>document.fonts.ready);
     for(const width of [320,360,390,430,660,760,806,970,1024,1280]){
       await p.setViewportSize({width,height:width>900?930:844});
       const overflow=await p.evaluate(()=>[document.documentElement,...document.querySelectorAll('h1,h2,.steps li,.seven,.prompt-picker,.logo,.edition-switch,.jump,.shelf,.actions,.topbar,.bottom,.story-copy,.filters,details,summary')].filter(x=>!x.classList.contains('sr-only')&&x.clientWidth>0&&x.scrollWidth>x.clientWidth+1).map(x=>[x.tagName,x.className,x.scrollWidth-x.clientWidth]));
       assert.deepEqual(overflow,[],path+' width '+width+' '+JSON.stringify(overflow));
       if([390,1280].includes(width))await preview(slug+'-'+width);
     }
     if(path===hub)continue;
     await p.setViewportSize({width:390,height:844});
     await p.locator('#activity').evaluate(el=>el.scrollIntoView());
     if(await p.locator('.week').count()){
       await p.fill('.week fieldset:first-of-type input[type=text]',lang==='de'?'Buch lesen':'Read a book');
       for(const n of [1,3,5]) await p.locator('.seven input').nth(n).check();
       assert.equal(await p.locator('.week output').first().textContent(),'3');
       assert.equal(await p.locator('.week output').last().textContent(),'0');
       assert.equal(await p.locator('.print-name').first().textContent(),lang==='de'?'Buch lesen':'Read a book');
     }
     if(await p.locator('.prompt-picker').count()){
       const seen=new Set();
       for(let i=0;i<3;i++){
         await p.selectOption('.prompt-picker select',String(i));
         for(let j=0;j<7;j++){
           seen.add(await p.locator('.prompt-picker span:visible').textContent());
           await p.click('.prompt-picker .primary');
         }
       }
       assert.equal(seen.size,21);
       assert.equal(await p.locator('.prompt-example').count(),21);
     }
     if(await p.locator('.story-morning').count()){
       const tabs=p.locator('.plan-tabs button');
       for(let i=0;i<3;i++){
         await tabs.nth(i).click();
         assert.equal(await p.locator('.steps input:checked').count(),0);
         await p.locator('.steps input').first().check();
         await pdf(slug+i);
       }
       await tabs.first().click();
       assert.equal(await p.locator('.steps input:checked').count(),1);
     }
     await p.locator('#activity').evaluate(el=>el.scrollIntoView());
     await preview(slug+'-activity');
     await pdf(slug);
   }
 }
 assert.deepEqual(errors,[]);
 console.log('Validated',pairs.size,'EN/DE URL pairs, 10 widths, cross-links, alternates, schema, localized controls, worksheets and single-page A4 prints.');
}finally{await browser.close();server.close()}
