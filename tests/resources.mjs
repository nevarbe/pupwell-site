// Smoke tests for the public English library on loopback.
import {strict as assert} from 'node:assert';
import {createRequire} from 'node:module';
import {readdir} from 'node:fs/promises';
const {server} = await import('../serve.mjs');
const {chromium}=createRequire(import.meta.url)('playwright');
const browser=await chromium.launch({channel:process.env.CHROME_CHANNEL||'chrome',headless:true});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const base='http://127.0.0.1:'+server.address().port;
try {
  const context=await browser.newContext({locale:'ja-JP',reducedMotion:'reduce'});
  const errors=[];
  await context.route('**/*',route=>{
    const u=route.request().url();
    if (u.startsWith(base+'/')||u.startsWith('data:')) return route.continue();
    errors.push('Unexpected load');return route.abort();
  });
  const p=await context.newPage();
  p.setDefaultTimeout(4000);
  p.on('pageerror',err=>errors.push(err.message));
  p.on('response',res=>{if(res.status()>=400) errors.push(res.url())});
  // Don't modify the system clipboard during this test.
  await p.addInitScript(()=>Object.defineProperty(navigator,'clipboard',{value:{writeText:async x=>window.staged=x}}));
  const files=await readdir(new URL('../dist/',import.meta.url));
  const verification=files.filter(f=>/^google[0-9a-f]+\.html$/.test(f));
  assert.equal(verification.length,1);
  const google=await fetch(base+'/'+verification[0],{redirect:'manual'});
  assert.ok(google.status===200 && (await google.text()).trim()==='google-site-verification: '+verification[0]);
  const hub='/en/resources/';
  await p.goto(base+hub);
  const paths=await p.locator('a.story-card').evaluateAll(a=>a.map(x=>x.pathname));
  const old = (await readdir(new URL('../seo/content/',import.meta.url))).filter(x=>x.endsWith('.json'));
  const editions = (await readdir(new URL('../seo/features/',import.meta.url),{withFileTypes:true})).filter(f=>f.isDirectory() && !old.includes(f.name+'.json'));
  assert.equal(paths.length,old.length+editions.length);
  assert.equal(new Set(paths).size,paths.length);
  const map = await (await fetch(base+'/sitemap.xml')).text();
  for(const path of [hub,...paths]) assert.ok(map.includes('<loc>https://trypupwell.app'+path+'</loc>'));
  for(const [tab,num] of [['tools',paths.filter(x=>x.includes('/tools/')).length],['compare',paths.filter(x=>x.includes('/compare/')).length],['guides',paths.filter(x=>x.includes('/guides/')).length],['checklists',paths.filter(x=>x.includes('/checklists/')).length],['all',paths.length]]){
    await p.click('[data-kind-filter="'+tab+'"]');
    assert.equal(await p.locator('a.story-card:visible').count(),num);
  }
  await p.fill('#query','finch');assert.equal(await p.locator('.story-card:visible').count(),1);
  await p.fill('#query','moonbeams');await p.click('#clear');assert.equal(await p.locator('.story-card:visible').count(),paths.length);
  const shot=async name=>{if(process.env.SAVE_PREVIEWS)await p.screenshot({path:'proof/pilot-'+name+'.png'})};
  for (const path of [hub,...paths]){
    const i=[hub,'/en/guides/adhd-shower-routine/','/en/compare/finch-alternative/','/en/guides/start-a-task-when-overwhelmed/','/en/guides/body-doubling-with-a-friend/','/en/guides/how-long-to-set-a-study-timer/'].indexOf(path);
    const name=path.split('/').at(-2);
    const response=await p.goto(base+path);
    assert.equal(response.status(),200);
    assert.equal(p.url(),base+path);
    assert.equal(await p.locator('link[rel=canonical]').getAttribute('href'),'https://trypupwell.app'+path);
    const schema=JSON.parse(await p.locator('script[type="application/ld+json"]').textContent())['@graph'][0];
    assert.equal(schema.url,'https://trypupwell.app'+path);
    if(i) {
      assert.equal(schema['@type'],path.includes('/tools/')?'WebApplication':'Article');
      const card=await fetch(base+new URL(schema.image).pathname);
      assert.equal(card.status,200);
      const png=Buffer.from(await card.arrayBuffer());
      assert.equal(png.readUInt32BE(16),1200);
      assert.equal(png.readUInt32BE(20),630);
      for (const a of await p.locator('.jump a').all()) assert.equal(await p.locator(await a.getAttribute('href')).count(),1);
      for (const a of await p.locator('.related .entry').all()) assert.ok(paths.includes(await a.getAttribute('href')));
    }
    await p.evaluate(()=>document.fonts.ready);
    await p.evaluate(()=>Promise.all(Array.from(document.querySelectorAll('.scene img,.pool img'),img=>img.decode())));
    if (i) {
      const copy=await p.locator('article').innerText();
      assert.ok(copy.length>2500);
      assert.equal(await p.locator('.board').count(),1);
      await p.locator('.qa summary').first().click();
      assert.ok(await p.locator('details[open] p').isVisible());
      await p.locator('.qa summary').first().click();
      await p.emulateMedia({media:'print'});
      assert.ok(await p.locator('.board:visible,.all-prompts:visible,.week:visible').first().isVisible());
      await p.emulateMedia({media:'screen'});
    }
    for (const width of [320,375,390,480,660,768,820,970,1024,1280]){
      await p.setViewportSize({width,height:width===1280?1040:844});
      const excess=await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth);
      assert.ok(excess<=0,name+' '+width+' overflows by '+excess);
      if (i===5) assert.ok(await p.locator('.pool').evaluate(pool=>{
        const child=pool.querySelector('.float').getBoundingClientRect(),frame=pool.getBoundingClientRect();
        return child.height<=frame.height+1 && child.width<=frame.width && child.top>=frame.top-1 && child.bottom<=frame.bottom+1;
      }),'Float must fit inside the pool');
      if (width===390 || width===1280){
        await p.evaluate(()=>window.scrollTo(0,0));
        await shot(name+'-'+width);
      }
    }
    await p.setViewportSize({width:375,height:812});
    if(name==='finish-a-load-of-laundry'){
      const times=()=>p.locator('#wash-plan output span').allTextContents();
      assert.deepEqual(await times(),['Start washing3:00 pm','Move the load3:45 pm','Check the dryer4:40 pm']);
      await p.fill('#finish-by','01:00');
      assert.equal((await times())[0],'Start washing11:00 pm the day before');
      await p.fill('#wash-min','');
      assert.match(await p.locator('#wash-plan output').innerText(),/whole minutes/);
      await p.fill('#wash-min','15');
      await p.fill('#dry-min','20');
      assert.equal((await times())[0],'Start washing12:00 am');
    }
    if(name==='study-without-checking-your-phone'){
      for(const btn of await p.locator('[data-task]').all()){
        await btn.click();
        assert.equal(await p.locator('.plan-tabs button[aria-pressed=true]').getAttribute('data-option'),await btn.getAttribute('data-task'));
        assert.equal(await p.textContent('.score'),'0 / 5');
        await p.locator('.steps input').last().check();
        assert.equal(await p.textContent('.score'),'1 / 5');
      }
    }
    if(name==='restart-a-habit-after-a-break'){
      await p.fill('#habit-when','finish lunch');
      await p.fill('#habit-what','read a page');
      await p.emulateMedia({media:'print'});
      assert.ok(await p.locator('.try-print').isVisible());
      assert.equal(await p.locator('.try-print').innerText(),'The next time I finish lunch, I’ll read a page.');
      await p.emulateMedia({media:'screen'});
    }
    if (i===1 || i===3) {
      const choices=p.locator('.plan-tabs button');
      await p.locator('.steps input').first().check();
      for (let n=1;n<await choices.count();n++){
        await choices.nth(n).click();
        assert.equal(await p.textContent('.score'),'0 / '+(i===1?7:n===4?5:3));
        await p.locator('.steps input').last().check();
      }
      await choices.first().click();
      assert.equal(await p.textContent('.score'),i===1?'1 / 5':'1 / 3');
      await p.click('.reset');
      assert.equal(await p.locator('.steps input:checked').count(),0);
      for (const btn of await p.locator('[data-task]').all()){
        await btn.click();
        assert.equal(await p.locator('.plan-tabs button[aria-pressed=true]').getAttribute('data-option'),await btn.getAttribute('data-task'));
      }
    }
    if (i===2){
      for(const btn of await p.locator('[data-shot]').all()){
        await btn.click();await p.locator('dialog img').evaluate(img=>img.decode());
        assert.ok(await p.locator('dialog[open]').isVisible());
        await p.keyboard.press('Escape');
      }
    }
    if (i===4){
      for(const btn of await p.locator('.inv-tabs button').all()){
        await btn.click();await p.click('#copy-invite');
        assert.equal(await p.evaluate(()=>window.staged),await p.locator('[data-invite]:visible').innerText());
      }
    }
    if (i===5){
      for (const btn of await p.locator('[data-clock]').all()){
        await btn.click();
        assert.equal(await p.textContent('#clock'),(await btn.getAttribute('data-clock')).padStart(2,'0')+':00');
      }
      await p.click('#clock-toggle');await p.waitForFunction(()=>document.getElementById('clock').textContent==='44:59');
      await p.click('#clock-toggle');await p.click('#clock-reset');
      assert.equal(await p.textContent('#clock'),'45:00');
    }
  }
  assert.deepEqual(errors,[]);
  assert.ok(paths.includes('/en/tools/water-tracker/'));
  assert.equal((await fetch(base+'/en/tools/unpublished-test-draft/')).status,404);
  const nojs=await browser.newPage({javaScriptEnabled:false});
  await nojs.goto(base+'/en/tools/water-tracker/');
  assert.equal(await nojs.locator('#drink-form').isVisible(),false);
  assert.equal(await nojs.locator('.steps li').count(),4);
  assert.equal(await nojs.locator('noscript').count()>=1,true);
  await nojs.goto(base+'/en/guides/adhd-shower-routine/');
  assert.equal(await nojs.locator('.steps li').count(),12);
  assert.equal(await nojs.locator('.story-layout .prose section').count()>=6,true);
  console.log(paths.length,'stories + hub pass at 10 widths. Filters, verification, sitemap, metadata, cards, jump links, print, laundry times, study setups, restart plan, lists, image dialog, invitation (mock clipboard), countdown, no-JS shower, no external loads and draft exclusion OK.');
}finally{
  await browser.close();
  server.close();
}
