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
  assert.equal(paths.length,5);
  for(const [tab,num] of [['compare',1],['guides',4],['all',5]]){
    await p.click('[data-kind-filter="'+tab+'"]');
    assert.equal(await p.locator('a.story-card:visible').count(),num);
  }
  await p.fill('#query','finch');assert.equal(await p.locator('.story-card:visible').count(),1);
  await p.fill('#query','moonbeams');await p.click('#clear');assert.equal(await p.locator('.story-card:visible').count(),5);
  const shot=async name=>{if(process.env.SAVE_PREVIEWS)await p.screenshot({path:'proof/pilot-'+name+'.png'})};
  for (const [i,path] of [hub,...paths].entries()){
    const name=['hub','shower','compare','task','buddy','study'][i];
    const response=await p.goto(base+path);
    assert.equal(response.status(),200);
    assert.equal(p.url(),base+path);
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
      assert.ok(await p.locator('.board').isVisible());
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
  assert.equal((await fetch(base+'/en/tools/water-tracker/')).status,404);
  const nojs=await browser.newPage({javaScriptEnabled:false});
  await nojs.goto(base+paths[0]);
  assert.equal(await nojs.locator('.steps li').count(),12);
  assert.equal(await nojs.locator('.story-layout .prose section').count()>=6,true);
  console.log('5 stories + hub pass at 10 widths. Filters, verification, print, lists, image dialog, invitation (mock clipboard), countdown, no-JS shower, no external loads and draft exclusion OK.');
}finally{
  await browser.close();
  server.close();
}
