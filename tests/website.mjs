import { strict as assert } from 'node:assert';
import { readFile, mkdir } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { server } from '../serve.mjs';

const {chromium} = createRequire(import.meta.url)('playwright');
const languages = ['en', 'de', 'es', 'ja', 'fr', 'tr'];
const errors = [];
const browser = await chromium.launch({channel: process.env.CHROME_CHANNEL || 'chrome', headless:true});
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
const base = 'http://127.0.0.1:' + server.address().port;
const report = !!process.env.SAVE_PREVIEWS;
if (report) await mkdir('proof', {recursive:true});

async function testRouting() {
  const checks = [
    ['de-DE,de;q=0.9,en;q=0.5','US','de'], ['de-CH','ES','de'], ['es-419','JP','es'],
    ['ja-JP','DE','ja'], ['en-US','DE','de'], ['en','JP','ja'], ['en','MX','es'],
    ['tr-TR','ES','tr'], ['fr-CA','US','fr'], ['en-GB','GB','en'], ['tr','TR','tr'],
    ['fr-FR,fr;q=0.9','TR','fr'], ['tr-TR,tr;q=0.9','FR','tr'], ['en','FR','fr'],
    ['en','TR','tr'], ['ar','TR','tr'], ['it','CA','en'], ['de','FR','de'],
  ];
  for (const [header, country, expected] of checks) {
    process.env.PREVIEW_COUNTRY=country;
    for (const path of ['/','/support','/privacy/','/terms/']) {
      const response = await fetch(base+path+'?utm_source=story', {headers:{'Accept-Language':header}});
      assert.equal(response.status,200);
      assert.equal(new URL(response.url).search, '?utm_source=story');
      assert.ok((await response.text()).includes('<html lang="'+expected+'">'), header+' '+country+' '+path);
    }
  }
  const sitemap = await (await fetch(base+'/sitemap.xml')).text();
  process.env.PREVIEW_COUNTRY='TR';
  for(const lang of languages) {
    for (const path of ['', 'support/', 'privacy/', 'terms/']) {
      const route='/'+lang+'/'+path;
      const response=await fetch(base+route,{headers:{'Accept-Language':'fr-FR'},redirect:'manual'});
      assert.equal(response.status,200,route+' must override country and language');
      assert.ok(sitemap.includes('<loc>https://trypupwell.app'+route+'</loc>'),route+' missing from sitemap');
    }
  }
  delete process.env.PREVIEW_COUNTRY;
  for (const path of ['/jp','/jp/','/jp/privacy/']) {
    const response = await fetch(base + path);
    assert.ok(response.url.startsWith(base+'/ja/'));
    assert.ok((await response.text()).includes('<html lang="ja">'));
  }
  console.log('Passed language, explicit URL and country routing checks.');
}

async function testLanguage(lang) {
  const data = JSON.parse(await readFile('locales/'+lang+'.json', 'utf8'));
  const page = await browser.newPage({locale:lang==='de'?'es-ES':'de-DE',reducedMotion:'reduce',viewport:{width:390,height:844}});
  await page.route('**/*', r=>r.request().url().startsWith(base) ? r.continue() : r.abort());
  page.setDefaultTimeout(5000);
  page.on('pageerror', e=>errors.push(lang+' '+e.message));
  page.on('response', r=>{if (r.status()>=400 && !r.url().endsWith('/missing')) errors.push('HTTP '+r.status()+' '+r.url());});
  const visit = async path=>{
    const result=await page.goto(base+'/'+lang+'/'+path);
    assert.equal(result.status(),path==='missing'?404:200);
    await page.evaluate(()=>document.fonts.ready);
    assert.equal(await page.getAttribute('html','lang'),lang);
    assert.equal(await page.getAttribute('.languages [aria-current]','hreflang'),lang);
    assert.deepEqual(await page.locator('.languages a').evaluateAll(links=>links.map(a=>a.hreflang)),languages);
    if (path!=='missing') {
      assert.deepEqual(await page.locator('link[hreflang]').evaluateAll(links=>links.map(a=>a.hreflang)),[...languages,'x-default']);
      assert.equal(await page.getAttribute('link[rel="canonical"]','href'),'https://trypupwell.app/'+lang+'/'+path.split(/[?#]/)[0]);
    }
    const invalid=await page.evaluate(()=>[...document.querySelectorAll('a[href^="/"]:not(.languages a)')].filter(a=>!a.pathname.startsWith('/'+document.documentElement.lang+'/')).map(a=>a.href));
    assert.deepEqual(invalid,[]);
  };
  const check = async id=>{
    const problems=await page.evaluate(()=>{
      const problems=[];
      const rect=s=>document.querySelector(s)?.getBoundingClientRect();
      const space=(a,b)=>{if(rect(a)?.right>rect(b)?.left&&rect(b)?.width)problems.push(a+' overlaps '+b)};
      if(document.documentElement.scrollWidth>innerWidth) problems.push('page wider than viewport');
      if(rect('.languages').right>innerWidth) problems.push('language switcher off screen');
      space('.header .brand','.languages');
      space('.header .brand','.nav-download');
      space('.nav-download','.languages');
      space('.note-left','.note-right');
      for(const s of ['.hero h1','.product-tabs','.phone-heading','.journal-mascot','.languages','.demo-goal','.hero-description']){
        for (const el of document.querySelectorAll(s)) if (el.scrollWidth>el.clientWidth+1) problems.push(s+' overflowing by '+(el.scrollWidth-el.clientWidth));
      }
      const hero=document.querySelector('.hero h1');
      if(hero && hero.offsetHeight > parseFloat(getComputedStyle(hero).lineHeight)*2+2)problems.push('hero more than two lines');
      for (const s of ['.journal-tags','.demo-feedback','.focus-pause']){
        const el=document.querySelector(s);
        if(el?.offsetWidth && rect(s).bottom>el.closest('.phone').querySelector('.phone-home').getBoundingClientRect().top-2)problems.push(s+' clipped');
      }
      return problems;
    });
    if (problems.length) errors.push([lang,id,...problems].join(' '));
  };
  await visit('');
  assert.equal(await page.locator('h1 > span').textContent(),data.home_46);
  assert.equal(await page.locator('a[href="https://apps.apple.com/app/id6831336724"]').count(),6);
  if(report)await page.screenshot({path:'proof/'+lang+'-mobile.png'});
  await page.locator('.hero-mascot').click();
  assert.equal(await page.locator('.hello-reply').textContent(),data.greeting);
  const goals=page.locator('.demo-goal');
  for (const [index,count] of [[0,1],[1,2],[2,3],[2,2],[1,1],[0,0]]) {
    await goals.nth(index).click();
    assert.equal(await page.locator('[data-goal-count]').textContent(),count+' / 3');
    assert.equal(await page.locator('.demo-feedback').textContent(),count===3?data.all_wins:count?data.one_win:data.home_66);
  }
  for(const width of [320,351,360,375,390,421,430,540,621,700,720,768,930,1100,1440]){
    await page.setViewportSize({width,height:870});
    for(const tab of ['care','focus','journal']){
      await page.locator('#tab-'+tab).click();
      await page.locator('#panel-'+tab).waitFor({state:'visible'});
      await check(width+' '+tab);
      if(report && width===390)await page.locator('#panel-'+tab).screenshot({path:'proof/'+lang+'-'+tab+'.png'});
    }
    if(report && width===1440){
      await page.evaluate(()=>scrollTo(0,0));
      await page.screenshot({path:'proof/'+lang+'-desktop.png'});
    }
  }
  for (const path of ['support/','terms/','privacy/','missing']) {
    await visit(path);
    for (const width of [320,390,621,768,1024]) {
      await page.setViewportSize({width,height:850});
      if (path==='support/') await page.evaluate(()=>document.querySelectorAll('details').forEach(el=>el.open=true));
      await check(path+width);
    }
  }
  await visit('privacy/?utm_source=test#account-deletion');
  const next = languages[(languages.indexOf(lang)+1)%languages.length];
  await page.locator('.languages [hreflang="'+next+'"]').click();
  await page.waitForURL(base+'/'+next+'/privacy/?utm_source=test#account-deletion');
  assert.equal(await page.getAttribute('html','lang'),next);
  await page.close();
  console.log('Checked '+lang+' pages, goals, greeting, all three demos, language switching and mobile/desktop sizes.');
}
try {
  await testRouting();
  for (let i=0; i<languages.length; i+=2) {
    await Promise.all(languages.slice(i,i+2).map(testLanguage));
  }
  assert.deepEqual(errors,[]);
} finally {
  await browser.close();
  server.close();
}
