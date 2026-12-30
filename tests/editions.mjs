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
 await context.addInitScript(()=>Object.defineProperty(navigator,'clipboard',{value:{writeText:async text=>{window.__copied=text}}}));
 const p=await context.newPage();
 p.setDefaultTimeout(3000);
 p.on('pageerror',err=>errors.push(err.message));
 p.on('response',res=>{if(res.status()>=400) errors.push(res.url())});
 const sitemap=await (await fetch(base+'/sitemap.xml')).text();
 const urls=[...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(x=>x[1]);
 assert.equal(new Set(urls).size,urls.length);
 const pairs=new Map(),visited=new Set();
 const newWorksheets=['/en/tools/puppy-focus-timer/','/en/guides/first-apartment-chores/','/en/checklists/bathroom-cleaning/',
   '/en/compare/habitica-alternative/','/en/checklists/college-backpack/',
   '/en/guides/first-week-after-moving/','/en/checklists/pet-sitter-handoff/','/en/compare/day-one-alternative/',
   '/en/guides/break-an-essay-into-steps/','/en/checklists/sunday-meal-prep/','/en/tools/journal-prompt-generator/'];
 const preview=async name=>{
   if(process.env.SAVE_PREVIEWS) await p.screenshot({path:'proof/edition-'+name+'.png'});
 };
 const pdf=async name=>{
   // Keep a screen override from leaking into subsequent PDF checks.
   await p.emulateMedia({media:'print'});
   const paper={margin:{top:'12mm',bottom:'12mm',left:'12mm',right:'12mm'},printBackground:true};
   const bytes=await p.pdf({...paper,format:'A4'});
   if(name.endsWith('-filled')){
     const letter=await p.pdf({...paper,format:'Letter'});
     assert.equal((letter.toString('latin1').match(/\/Type\s*\/Page\b/g)||[]).length,1,name+' US Letter');
   }
   await p.emulateMedia({media:null});
   const count=(bytes.toString('latin1').match(/\/Type\s*\/Page\b/g)||[]).length;
   if(count!==1)errors.push(name+' needs '+count+' print pages');
 };
 for(const [lang,hub] of Object.entries({en:'/en/resources/',ja:'/ja/resources/',fr:'/fr/ressources/',es:'/es/recursos/',de:'/de/ressourcen/'})){
   await p.goto(base+hub);
   const paths=await p.locator('a.story-card').evaluateAll(a=>a.map(x=>x.pathname));
   const list=paths;
   assert.ok(list.length>=(lang==='en'?42:lang==='fr'?11:21));
   if(lang==='en'){
     for(const path of newWorksheets) assert.ok(list.includes(path),path);
     assert.ok(list.includes('/en/tools/routine-builder/'));
     assert.ok(list.includes('/en/compare/structured-alternative/'));
     assert.ok(list.includes('/en/checklists/work-from-home/'));
     assert.ok(list.includes('/en/guides/adhd-paper-clutter/'));
     assert.ok(!list.includes('/en/guides/sort-a-pile-of-mail/'));
   }
   await p.fill('#query','finch');
   assert.ok(await p.locator('.story-card:visible').count()>=1);
   await p.click('#clear-search');
   await p.click('[data-kind-filter=checklists]');
   assert.ok(await p.locator('.story-card:visible').count()>=1);
   await p.click('[data-kind-filter=all]');
   assert.equal(await p.locator('.story-card:visible').count(),paths.length);
   if(lang==='en'){
     await p.click('[data-kind-filter="puppy-explains"]');
     const series=p.locator('a.story-card:visible');
     assert.ok(await series.count()>=5);
     assert.ok(await series.evaluateAll(nodes=>nodes.every(n=>n.dataset.series==='puppy-explains')));
     await p.reload();
     assert.ok(await series.count()>=5);
     assert.equal(await series.count(),await p.locator('a.story-card[data-series="puppy-explains"]').count());
     await p.click('[data-kind-filter=all]');
   }
   for(const path of [hub,...list]){
     const slug=lang+'-'+path.split('/').at(-2);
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
     const menu=await p.locator('.edition-switch a').evaluateAll(nodes=>Object.fromEntries(nodes.map(a=>[a.hreflang,a.pathname])));
     const variants=Object.entries(links).filter(([code])=>code!==lang && code!=='x-default');
     assert.deepEqual(menu,Object.fromEntries(variants.map(([code,url])=>[code,new URL(url).pathname])));
     const fourLanguages=variants.length===3;
     if(fourLanguages) assert.deepEqual(Object.keys(links).sort(),['de','en','es','ja','x-default'],path);
     else assert.ok(variants.length===4 || (variants.length===0 && lang==='en'),path);
     if(pairs.has(links.en)) assert.deepEqual(links,pairs.get(links.en));
     else pairs.set(links.en,links);
     visited.add(origin+path);
     if(path===hub) {
       await p.locator('.edition-switch summary').click();
       assert.equal(await p.locator('.edition-switch a:visible').count(),4);
       await p.keyboard.press('Escape');
       assert.equal(await p.locator('.edition-switch a:visible').count(),0);
     }
     const internal=await p.locator('a[href^="/"]').evaluateAll(a=>a.map(x=>x.pathname));
     for(const link of internal) {
       if(link.startsWith('/assets/'))assert.equal((await fetch(base+link)).status,200,link);
       else assert.ok(urls.includes(origin+link),'unknown internal link '+link);
     }
     assert.ok(await p.locator('main .more .entry:not([href^="/'+lang+'/"])').count()===0);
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
       const overflow=await p.evaluate(()=>[document.documentElement,...document.querySelectorAll('h1,h2,.steps li,.seven,.prompt-picker,.logo,.edition-switch,.jump,.shelf,.actions,.topbar,.bottom,.story-copy,.filters,details,summary,.widget button,.tabs,table,.info,.clock-panel,.promo a,.widget,.gallery,.do-it,.prose,.wash-fields')].filter(x=>!x.classList.contains('sr-only')&&x.clientWidth>0&&x.scrollWidth>x.clientWidth+1).map(x=>[x.tagName,x.className,x.scrollWidth-x.clientWidth]));
       if(overflow.length)errors.push(path+' width '+width+' '+JSON.stringify(overflow));
       if(path==='/en/tools/routine-builder/' || newWorksheets.includes(path)){
         assert.ok(await p.locator('.story-intro .scene').evaluate(scene=>{
           const rect=scene.getBoundingClientRect();
           const art=scene.querySelector('img').getBoundingClientRect();
           return rect.width>0 && art.width<=rect.width+1 && art.height<=rect.height+1;
         }),path+' illustration outside header at '+width);
       }
       if([390,1280].includes(width))await preview(slug+'-'+width);
     }
     if(path===hub)continue;
     await p.setViewportSize({width:390,height:844});
     await p.locator('#activity').evaluate(el=>el.scrollIntoView());
     if(path==='/en/guides/adhd-forgetting-to-reply-to-texts/'){
       const examples=p.locator('.reply-example');
       assert.ok(await examples.count()>=4);
       for(const ex of [examples.first(),examples.last()]){
         await ex.locator('button').click();
         assert.equal(await p.evaluate(()=>window.__copied),await ex.locator('span').textContent());
         assert.equal(await ex.locator('button').textContent(),'Copied ✓');
       }
     }
     const episode=graph.isPartOf?.name==='Puppy Explains';
     if(episode){
       assert.ok(Number.isInteger(graph.position)&&graph.position>0);
       assert.equal(await p.getAttribute('.series-link','href'),hub+'#puppy-explains');
     }
     if(path==='/en/guides/adhd-paper-clutter/'){
       assert.equal(graph.datePublished,'2026-12-21');
       assert.equal(graph.dateModified,'2026-12-26');
       assert.deepEqual(await p.locator('.byline time').evaluateAll(nn=>nn.map(n=>n.dateTime)),[graph.datePublished,graph.dateModified]);
     }
     if(path==='/en/compare/structured-alternative/'){
       assert.deepEqual(await p.locator('#comparison thead th').allTextContents().then(h=>h.slice(1)),['Structured','Pupwell']);
     }
     if(fourLanguages || episode || newWorksheets.includes(path) || ['/en/compare/structured-alternative/','/en/checklists/work-from-home/',
         '/en/checklists/evening-wind-down/','/en/guides/choose-your-first-three-goals/','/en/checklists/carry-on-packing/',
         '/en/checklists/weekly-reset/','/en/guides/grocery-list-without-a-meal-plan/','/en/guides/habit-stacking-for-beginners/',
         '/en/tools/water-tracker/','/en/guides/daily-routine-for-shift-workers/','/en/checklists/kitchen-closing/',
         '/en/compare/forest-alternative/','/en/guides/unpack-after-a-trip/','/en/guides/notice-small-wins/',
         '/en/guides/clear-a-cluttered-nightstand/','/en/guides/pack-your-work-bag-the-night-before/','/en/guides/five-minute-guest-reset/',
         '/en/guides/adhd-waiting-mode-before-appointments/','/en/guides/adhd-forgetting-to-reply-to-texts/','/en/guides/adhd-paper-clutter/'].includes(path)){
       const notes=p.locator('.sheet-notes');
       const inputs=notes.locator('input,textarea');
       assert.equal(await inputs.count(),3);
       assert.equal(await p.locator('.worksheet-lines').isVisible(),false);
       const words=await p.locator('article .prose section[id^="part-"] p').evaluateAll(nodes=>
         nodes.map(n=>n.innerText).join(' ').trim().split(/\s+/).length);
       if(lang==='en') assert.ok(episode ? words>=1500 && words<=2000 : words>=2000,path+' body words '+words);
       else {
         assert.ok(await p.locator('article .prose section[id^="part-"]').count()>=5,path);
         assert.ok(!(await notes.innerText()).includes('Your notes stay'),path);
       }
       await notes.locator('summary').click();
       for(const width of [320,390,960,1280]){
         await p.setViewportSize({width,height:844});
         assert.ok(await notes.evaluate(el=>[el,...el.querySelectorAll('label,input,textarea')].every(x=>
           x.getBoundingClientRect().right<=innerWidth && x.getBoundingClientRect().left>=0)),path);
       }
       const values=['Notebook & keys','Lunch <top shelf>','x'.repeat(90)];
       for(const [i,value] of values.entries())await inputs.nth(i).fill(value);
       await p.locator('.steps input').first().check();
       assert.equal(await p.locator('progress').getAttribute('value'),'1');
       await notes.locator('summary').click();
       await p.emulateMedia({media:'print'});
       assert.equal(await notes.isVisible(),false);
       assert.deepEqual(await p.locator('.worksheet-lines p:visible span').allTextContents(),values);
       await pdf(slug+'-filled');
       await notes.locator('summary').click();
       for(const input of await inputs.all())await input.fill('');
       await notes.locator('summary').click();
       await p.click('.board .reset');
       await p.setViewportSize({width:390,height:844});
     }
     if(path==='/en/compare/habitica-alternative/'){
       assert.deepEqual((await p.locator('#comparison thead th').allTextContents()).slice(1),['Habitica','Pupwell']);
     }
     if(path==='/en/compare/day-one-alternative/'){
       assert.deepEqual((await p.locator('#comparison thead th').allTextContents()).slice(1),['Day One','Pupwell']);
       assert.equal(await p.locator('.prose a[href="#activity"]').count(),1);
     }
     if(path==='/en/tools/journal-prompt-generator/'){
       assert.equal(graph['@type'],'WebApplication');
       assert.equal(graph.offers.price,'0');
       const widget=p.locator('#journal-generator');
       const card=widget.locator('[data-topic]:visible');
       const question=()=>card.locator('h2').textContent();
       const all=await widget.locator('[data-topic] h2').allTextContents();
       assert.equal(new Set(all).size,40);
       const order=await widget.evaluate(el=>Array.from({length:40},()=>{
         const q=el.querySelector('[data-topic]:not([hidden]) h2').textContent;
         el.querySelector('#draw-prompt').click();
         return q;
       }));
       assert.equal(new Set(order).size,40);
       for(const label of ['Today','Gratitude','A memory','A choice','Imagination']){
         await widget.locator('select').selectOption({label});
         assert.equal(await card.locator('.prompt-topic').textContent(),label);
         const previous=await question();
         await widget.locator('#draw-prompt').click();
         assert.notEqual(await question(),previous);
         assert.equal(await card.locator('.prompt-topic').textContent(),label);
       }
       await widget.locator('#copy-prompt').click();
       assert.equal(await p.evaluate(()=>window.__copied),(await card.locator('h2,p span').allTextContents()).join('\n'));
       const fields=p.locator('.sheet-notes textarea');
       const picked=await question();
       await widget.locator('#write-prompt').click();
       assert.equal(await fields.first().inputValue(),picked);
       await fields.nth(1).fill('Keep this line');
       await widget.locator('#draw-prompt').click();
       assert.equal(await fields.first().inputValue(),picked);
       assert.equal(await widget.locator('#write-prompt').textContent(),'Replace my question');
       await widget.locator('#write-prompt').click();
       assert.equal(await fields.nth(1).inputValue(),'Keep this line');
       assert.equal(await p.locator('.worksheet-lines span').first().textContent(),await question());
     }
     if(path==='/en/tools/routine-builder/'){
       assert.equal(graph['@type'],'WebApplication');
       assert.equal(graph.offers.price,'0');
       const words=await p.locator('article .prose section[id^="part-"] p').evaluateAll(nodes=>
         nodes.map(n=>n.innerText).join(' ').trim().split(/\s+/).length);
       assert.ok(words>=2000);
       const rows=p.locator('#plan-steps li'), list=p.locator('#plan-list li');
       const summary=()=>p.textContent('#plan-summary');
       assert.match(await summary(),/35 minutes .*12:45 PM .*10 minutes to spare/);
       await list.last().locator('input').check();
       await p.click('#add-step');
       assert.equal(await list.count(),3);
       await rows.last().locator('input').first().fill('Sketch <something>');
       const duration=rows.last().locator('input').last();
       for(const value of ['','0','1.5','241','1e2','-5']){
         await duration.fill(value);
         assert.equal(await list.count(),0);
         assert.ok(await p.isDisabled('#copy-plan')&&await p.isDisabled('#print-plan'));
         assert.match(await summary(),/whole minutes/);
       }
       await duration.fill('7');
       await rows.last().locator('[data-move=up]').click();
       assert.match(await summary(),/42 minutes .*12:52 PM .*3 minutes to spare/);
       assert.match(await list.nth(2).textContent(),/Sketch <something>/);
       assert.ok(await list.last().locator('input').isChecked());
       await p.click('#copy-plan');
       assert.match(await p.evaluate(()=>window.__copied),/\[x\] 12:45 PM .*12:52 PM .*Walk back/);
       await p.click('#clear-plan');
       assert.equal(await list.count(),0);
       await p.click('#undo-clear');
       assert.equal(await list.count(),4);
       await rows.nth(2).locator('[data-move=down]').click();
       await rows.last().locator('[data-move=remove]').click();
       assert.ok(await list.last().locator('input').isChecked());
       await p.fill('#plan-start','23:50');
       await p.fill('#plan-end','00:20');
       assert.match(await summary(),/12:25 AM next day .*5 minutes over/);
       await p.fill('#plan-end','00:25');
       assert.match(await summary(),/Right on time/);
       await p.fill('#plan-end','23:50');
       assert.match(await summary(),/different finish/);
       await p.fill('#plan-end','');
       assert.equal(await summary(),'35 minutes · Ends at 12:25 AM next day');
       await p.fill('#plan-start','');
       assert.ok(await p.isDisabled('#print-plan'));
       await p.fill('#plan-start','23:50');
       for(let i=3;i<8;i++)await p.click('#add-step');
       assert.ok(await p.isDisabled('#add-step'));
       for(const row of await rows.all()){
         await row.locator('input').first().fill('x'.repeat(48));
         await row.locator('input').last().fill('180');
       }
       assert.match(await summary(),/under 24 hours/);
       await duration.fill('179');
       assert.equal(await list.count(),8);
       await pdf(slug+'-filled');
       await p.reload();
       assert.equal(await list.count(),3);
     }
     if(path==='/en/tools/puppy-focus-timer/'){
       assert.equal(graph['@type'],'WebApplication');
       assert.equal(graph.offers.price,'0');
       const timer=p.locator('#puppy-timer'), dial=timer.getByRole('timer');
       const button=timer.locator('.primary'), custom=timer.locator('fieldset input');
       for (const minutes of [5,10,15,25,45]) {
         await timer.locator('[data-duration="'+minutes+'"]').click();
         assert.equal(await dial.textContent(),String(minutes).padStart(2,'0')+':00');
       }
       for (const invalid of ['0','1.5','121','-1','1e1','']) {
         await custom.fill(invalid);
         assert.ok(await button.isDisabled());
         assert.ok(await timer.getByRole('alert').isVisible());
       }
       await custom.fill('120');
       assert.equal(await dial.textContent(),'120:00');
       await custom.fill('1');
       await timer.locator('label input').fill('A private task');
       // Advance wall time without waiting for background tab ticks.
       await p.evaluate(()=>{ Date.now=()=>1000; });
       const advance=ms=>p.evaluate(delta=>{
         const now=Date.now()+delta;
         Date.now=()=>now;
         document.dispatchEvent(new Event('visibilitychange'));
       },ms);
       await button.click();
       assert.ok(await custom.isDisabled());
       assert.ok(!(await p.title()).includes('private'));
       await advance(13500);
       assert.equal(await dial.textContent(),'00:47');
       await button.click();
       await advance(75000);
       assert.equal(await dial.textContent(),'00:47');
       assert.equal(await button.textContent(),'Resume');
       await button.click();
       await advance(46500);
       assert.equal(await dial.textContent(),'00:00');
       assert.equal(await button.textContent(),'Start again');
       assert.match(await timer.locator('.layer-1').getAttribute('src'),/wave/);
       await button.click();
       await advance(1000);
       assert.equal(await dial.textContent(),'00:59');
       await timer.locator('.timer-reset').click();
       assert.equal(await dial.textContent(),'01:00');
       assert.equal(await timer.locator('label input').inputValue(),'A private task');
       assert.ok(await custom.isEnabled());
     }
     if(links.en===origin+'/en/tools/water-tracker/'){
       assert.equal(graph['@type'],'WebApplication');
       assert.equal(graph.offers.price,'0');
       const add=async (size,unit)=>{
         await p.fill('#drink-size',size);
         await p.selectOption('#drink-unit',unit);
         await p.click('#drink-form button');
       };
       for(const size of ['0','-8','1.2.3','1e3']){
         await add(size,'ml');
         assert.equal(await p.isVisible('#water-message'),true);
         assert.equal(await p.locator('#drink-list li').count(),0);
       }
       await add('250','ml');await add('12','oz');await add('150','ml');
       const decimal=new Intl.NumberFormat(lang,{maximumFractionDigits:2});
       assert.equal(await p.textContent('#water-total'),decimal.format(754.88)+' mL');
       assert.equal(await p.textContent('#water-ounces'),decimal.format(25.53)+' US fl oz');
       if(lang!=='en')assert.notEqual(await p.textContent('#drink-list button'),'Remove');
       await p.emulateMedia({media:'print'});
       assert.equal(await p.locator('#drink-list li:visible').count(),3);
       assert.equal(await p.isVisible('#drink-form'),false);
       await pdf('mixed-drinks-filled');
       await p.locator('#drink-list button').nth(1).click();
       assert.equal(await p.textContent('#water-total'),'400 mL');
       await p.click('#drink-clear'); await p.click('#drink-keep');
       assert.equal(await p.locator('#drink-list li').count(),2);
       await p.click('#drink-clear'); await p.click('#drink-confirm');
       assert.equal(await p.textContent('#water-total'),'0 mL');
       await add('16.9','oz');await add('0,1','oz');
       assert.equal(await p.textContent('#water-ounces'),'17 US fl oz');
       await p.reload();
       assert.equal(await p.textContent('#water-total'),'0 mL');
     }
     if(path==='/en/guides/get-out-the-door-on-time/'){
       const times=p.locator('#departure-clock output');
       assert.deepEqual(await times.locator('strong').allTextContents(),['7:40 AM','8:20 AM','9:00 AM']);
       await p.fill('#arrival','00:20');
       assert.deepEqual(await times.locator('strong').allTextContents(),['11:00 PM the day before','11:40 PM the day before','12:20 AM']);
       await p.fill('#trip','12.5');
       assert.match(await times.textContent(),/whole number/);
       await p.fill('#trip','10');
       await p.fill('#margin','0');
       await p.fill('#prep','10');
       assert.deepEqual(await times.locator('strong').allTextContents(),['12:00 AM','12:10 AM','12:20 AM']);
       await p.fill('#arrival','09:00');
       await p.fill('#trip','32');
       await p.fill('#margin','8');
       await p.fill('#prep','40');
       await p.emulateMedia({media:'print'});
       assert.equal(await p.locator('#arrival').isVisible(),false);
       assert.ok((await times.innerText()).includes('8:20 AM'));
       await p.emulateMedia({media:null});
     }
     if(['/en/guides/start-a-blank-journal-page/','/en/guides/study-after-work/'].includes(path)){
       assert.equal(await p.locator('.worksheet-lines').isVisible(),false);
       await p.emulateMedia({media:'print'});
       assert.equal(await p.locator('.worksheet-lines p:visible').count(),3);
       await p.emulateMedia({media:null});
     }
     if(await p.locator('#study-clock').count()){
       const control=await p.getAttribute('#study-clock','data-control');
       await p.click('button[data-clock="15"]');
       assert.equal(await p.textContent('#clock'),'15:00');
       await p.click('#clock-toggle');
       if(control)assert.equal(await p.textContent('#clock-toggle'),control.split('/')[3]);
       await p.click('#clock-toggle');
       if(control)assert.equal(await p.textContent('#clock-toggle'),control.split('/')[4]);
       await p.click('#clock-break');
       if(control)assert.equal(await p.textContent('#clock-break'),control.split('/')[5]);
       await p.click('#clock-reset');
       for (const width of [320,390]) {
         await p.setViewportSize({width,height:844});
         assert.ok(await p.locator('.clock-panel').evaluate(x=>x.scrollWidth<=x.clientWidth+1),path);
       }
     }
     if(await p.locator('#copy-invite').count()){
       await p.locator('.inv-tabs button').last().click();
       await p.click('#copy-invite');
       assert.equal(await p.evaluate(()=>window.__copied),await p.textContent('[data-invite]:visible'));
     }
     if(await p.locator('#wash-plan').count()){
       await p.fill('#finish-by','00:20');
       const terms=await p.getAttribute('#wash-plan','data-ago');
       if(terms)assert.ok((await p.textContent('#wash-plan output')).includes(terms.split('/')[0]));
       await p.fill('#finish-by','17:00');
     }
     if(await p.locator('.plan-tabs').count()){
       for(const btn of await p.locator('.plan-tabs button').all()){
         await btn.click();assert.ok(await p.locator('.steps li').count()>=2);
       }
       await p.locator('.plan-tabs button').first().click();
     }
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
 for(const group of pairs.values())for(const link of Object.values(group))assert.ok(visited.has(link),'missing '+link);
 assert.deepEqual(errors,[]);
 console.log('Validated',visited.size,'pages across five languages, 10 widths, cross-links, alternates, schema, localized controls, worksheets and single-page A4 prints.');
}finally{await browser.close();server.close()}
