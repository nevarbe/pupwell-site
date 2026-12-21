import { strict as assert } from 'node:assert';
import { readFile, mkdir } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { server } from '../serve.mjs';

const {chromium} = createRequire(import.meta.url)('playwright');
const languages = ['en', 'de', 'es', 'ja', 'fr', 'tr', 'nl', 'pl', 'pt', 'it'];
const localeTag = lang => lang === 'pt' ? 'pt-BR' : lang;
const homeLanguages = [...languages, 'ar'];
const errors = [];
const appleStore = 'https://apps.apple.com/app/id6831336724';
const googlePlay = 'https://play.google.com/store/apps/details?id=com.pupwell.app';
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
    ['en','TR','tr'], ['ar','TR','tr','ar'], ['ar-QA','US','en','ar'], ['en-GB','QA','en','ar'], ['en','SA','en','ar'], ['tr-TR','QA','tr','tr'], ['en','AR','es'], ['it','CA','it'], ['de','FR','de'],
    ['nl-NL,nl;q=0.9,en;q=0.7','PL','nl'], ['pl-PL','BR','pl'], ['pt-BR','IT','pt'],
    ['pt-PT','NL','pt'], ['it-IT','PL','it'], ['nl-BE','FR','nl'], ['fr-BE','BE','fr'],
    ['en','NL','nl'], ['en','BE','nl'], ['en','PL','pl'], ['en','BR','pt'],
    ['en','PT','pt'], ['en','IT','it'], ['sv','BR','pt'], ['sv','CA','en'],
  ];
  for (const [header, country, fallback, home=fallback] of checks) {
    process.env.PREVIEW_COUNTRY=country;
    for (const path of ['/','/support','/privacy/','/terms/']) {
      const expected = path==='/'?home:fallback;
      const response = await fetch(base+path+'?utm_source=story', {headers:{'Accept-Language':header}});
      assert.equal(response.status,200);
      assert.equal(new URL(response.url).search, '?utm_source=story');
      assert.ok((await response.text()).includes('<html lang="'+localeTag(expected)+'"'+(expected==='ar'?' dir="rtl"':'')+'>'), header+' '+country+' '+path);
      if (expected!=='en') assert.equal(new URL(response.url).pathname,'/'+expected+path.replace(/\/?$/,'/'));
    }
  }
  const sitemap = await (await fetch(base+'/sitemap.xml')).text();
  assert.equal((sitemap.match(/<loc>https:\/\/trypupwell\.app\/ar\//g)||[]).length,1);
  assert.ok(sitemap.includes('<loc>https://trypupwell.app/ar/</loc>'));
  process.env.PREVIEW_COUNTRY='TR';
  for(const subpage of ['support/','privacy/','terms/','resources/']){
    const missing=await fetch(base+'/ar/'+subpage,{redirect:'manual'});
    assert.equal(missing.status,404);
  }
  for(const lang of languages) {
    for (const path of ['', 'support/', 'privacy/', 'terms/']) {
      const route='/'+lang+'/'+path;
      const response=await fetch(base+route,{headers:{'Accept-Language':'fr-FR'},redirect:'manual'});
      assert.equal(response.status,200,route+' must override country and language');
      assert.ok((await response.text()).includes('<html lang="'+localeTag(lang)+'">'),route+' incorrect explicit language');
      assert.ok(sitemap.includes('<loc>https://trypupwell.app'+route+'</loc>'),route+' missing from sitemap');
    }
  }
  for (const [alias,lang] of [['jp','ja'],['pt-br','pt']]) {
    for (const path of ['','/','/privacy/','/support/','/terms/']) {
      const response=await fetch(base+'/'+alias+path+'?utm_source=post',{redirect:'manual',headers:{'Accept-Language':'pl-PL'}});
      assert.equal(response.status,301);
      const destination=new URL(response.headers.get('location'),base);
      assert.equal(destination.href,base+'/'+lang+(path||'/')+'?utm_source=post');
      const target=await fetch(destination);
      assert.equal(target.status,200);
      assert.ok((await target.text()).includes('<html lang="'+localeTag(lang)+'">'));
    }
  }
  delete process.env.PREVIEW_COUNTRY;
  console.log('Passed language, explicit URL and country routing checks.');
}

async function testStoreLinks() {
  for (const [agent,store,icon] of [
    ['Linux; Android 14; Pixel 8',googlePlay,'#google-play'],
    ['iPhone; CPU iPhone OS 18_0 like Mac OS X',appleStore,'#apple']
  ]) {
    const phone = await browser.newPage({isMobile:true,hasTouch:true,reducedMotion:'reduce',
      userAgent:'Mozilla/5.0 ('+agent+') AppleWebKit/537.36 Mobile Safari/537.36',
      viewport:{width:390,height:844}});
    for (const lang of homeLanguages) {
      await phone.goto(base+'/'+lang+'/');
      assert.equal(await phone.getAttribute('.nav-download use','href'),icon);
      assert.deepEqual(await phone.locator('.nav-download,.product-copy .inline-link')
        .evaluateAll(nodes=>nodes.map(a=>a.href)),[store,store,store,store]);
      assert.deepEqual(await phone.locator('.store-button').evaluateAll(nodes=>nodes.map(a=>a.href)),
        [appleStore,googlePlay,appleStore,googlePlay]);
    }
    await phone.close();
  }
  const basic = await browser.newPage({javaScriptEnabled:false});
  await basic.goto(base+'/');
  assert.deepEqual(await basic.locator('.store-button').evaluateAll(nodes=>nodes.map(a=>a.href)),
    [appleStore,googlePlay,appleStore,googlePlay]);
  await basic.goto(base+'/en/support/');
  assert.equal(await basic.locator('#android a').first().getAttribute('href'),googlePlay);
  await basic.close();
  console.log('Checked iPhone and Android site links in 11 languages, fallback badges and English support.');
}

async function testLanguage(lang) {
  const data = JSON.parse(await readFile('locales/'+lang+'.json', 'utf8'));
  const page = await browser.newPage({locale:lang==='de'?'es-ES':'de-DE',reducedMotion:'reduce',viewport:{width:390,height:844}});
  await page.route('**/*', r=>r.request().url().startsWith(base) ? r.continue() : r.abort());
  page.setDefaultTimeout(5000);
  page.on('pageerror', e=>errors.push(lang+' '+e.message));
  page.on('response', r=>{if (r.status()>=400 && !r.url().endsWith('/missing')) errors.push('HTTP '+r.status()+' '+r.url());});
  const summary=page.locator('details.languages > summary');
  const menu=page.locator('details.languages .language-list');
  const visit = async path=>{
    const result=await page.goto(base+'/'+lang+'/'+path);
    assert.equal(result.status(),path==='missing'?404:200);
    await page.evaluate(()=>document.fonts.ready);
    const available = path===''?homeLanguages:languages;
    const leaf=path==='missing'?'':path.split(/[?#]/)[0];
    assert.equal(await page.getAttribute('html','lang'),localeTag(lang));
    assert.equal((await summary.textContent()).trim(),lang.toUpperCase());
    assert.equal(await menu.getAttribute('aria-label'),data.choose_language);
    assert.equal(await menu.isVisible(),false);
    assert.equal(await menu.locator('[aria-current="page"]').getAttribute('hreflang'),localeTag(lang));
    assert.deepEqual(await menu.locator('a').evaluateAll(links=>links.map(a=>[a.hreflang,a.lang,a.pathname])),
      available.map(code=>[localeTag(code),localeTag(code),'/'+code+'/'+leaf]));
    if (path!=='missing') {
      assert.deepEqual(await page.locator('link[hreflang]').evaluateAll(links=>links.map(a=>a.hreflang)),[...available.map(localeTag),'x-default']);
      assert.equal(await page.getAttribute('link[hreflang="pt-BR"]','href'),'https://trypupwell.app/pt/'+leaf);
      assert.equal(await page.getAttribute('link[rel="canonical"]','href'),'https://trypupwell.app/'+lang+'/'+leaf);
    }
    if(lang==='ar') {
      assert.equal(await page.getAttribute('html','dir'),'rtl');
      assert.deepEqual(await page.locator('footer nav a').evaluateAll(a=>a.map(x=>x.pathname)),['/en/support/','/en/privacy/','/en/terms/']);
      assert.equal(await page.locator('a.brand[href="/ar/"]').count(),2);
      assert.ok(await page.evaluate(()=>document.fonts.check('500 18px Alexandria','العربية')));
      return;
    }
    const invalid=await page.evaluate(code=>[...document.querySelectorAll('a[href^="/"]:not(.languages a)')].filter(a=>!a.pathname.startsWith('/'+code+'/')).map(a=>a.href),lang);
    assert.deepEqual(invalid,[]);
  };
  const checkMenu = async width=>{
    await page.setViewportSize({width,height:844});
    await page.evaluate(()=>scrollTo({top:0,behavior:'instant'}));
    await summary.click();
    await menu.waitFor({state:'visible'});
    const issues=await menu.evaluate(list=>{
      const box=list.getBoundingClientRect();
      const issues=[];
      if(box.left<0||box.right>innerWidth||box.top<0||box.bottom>innerHeight) issues.push('menu outside viewport');
      if(list.scrollWidth>list.clientWidth+1) issues.push('menu overflows horizontally');
      for(const link of list.querySelectorAll('a')){
        const r=link.getBoundingClientRect();
        if(!r.width||!r.height||link.scrollWidth>link.clientWidth+1||!link.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))){
          issues.push(link.hreflang+' clipped or covered');
        }
      }
      return issues;
    });
    if(issues.length) errors.push([lang,width,page.url(),...issues].join(' '));
    if(report && width===320)await page.screenshot({path:'proof/'+lang+'-menu.png'});
    await menu.locator('a').first().focus();
    await page.keyboard.press('Escape');
    assert.equal(await menu.isVisible(),false);
    assert.equal(await summary.evaluate(el=>el===document.activeElement),true);
  };
  const check = async id=>{
    const problems=await page.evaluate(()=>{
      const problems=[];
      const rect=s=>document.querySelector(s)?.getBoundingClientRect();
      const space=(a,b)=>{if(rect(a)?.width&&rect(b)?.width&&rect(a).right>rect(b).left&&rect(b).right>rect(a).left)problems.push(a+' overlaps '+b)};
      if(document.documentElement.scrollWidth>innerWidth) problems.push('page wider than viewport');
      if(document.dir==='rtl' && rect('.journal-tags')?.width && rect('.journal-tags').bottom>rect('.journal-phone .phone-home').top-12)problems.push('journal buttons too close to the home bar');
      if(rect('.languages').right>innerWidth || rect('.languages').left<0) problems.push('language switcher off screen');
      space('.header .brand','.languages');
      space('.header .brand','.nav-download');
      space('.nav-download','.languages');
      space('.note-left','.note-right');
      for(const s of ['.product-copy h3','.voice-label','.journal-ui h4','.phone-goals','.camp-note','.product-tabs button','.hero h1','.product-tabs','.phone-heading','.journal-mascot','.languages','.demo-goal','.hero-description']){
        for (const el of document.querySelectorAll(s)) if (el.scrollWidth>el.clientWidth+1) problems.push(s+' overflowing by '+(el.scrollWidth-el.clientWidth));
      }
      for (const stack of document.querySelectorAll('.download-stack')){
        const [apple,play] = [...stack.querySelectorAll('.store-button')].map(a=>a.getBoundingClientRect());
        if(apple.left<0||apple.right>innerWidth||apple.width!==play.width||apple.height!==play.height||
          apple.left!==play.left||apple.bottom>=play.top||apple.height<44)problems.push('store badges misaligned');
        for (const a of stack.querySelectorAll('.store-button')) {
          if(a.scrollWidth>a.clientWidth+1)problems.push('store label overflow');
        }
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
  assert.deepEqual(await page.locator('.store-pair .play-store').evaluateAll(nodes=>nodes.map(a=>a.href)),
    [googlePlay,googlePlay]);
  assert.deepEqual(await page.locator('.play-store small').allTextContents(),[data.play_download,data.play_download]);
  assert.equal(await page.getAttribute('meta[property="og:description"]','content'),data.home_24);
  const demoCopy={
    '.phone-heading strong':'home_59', '.focus-controls p':'home_09', '.focus-pause':'home_74',
    '.journal-kicker':'home_80', '.voice-save':'home_86', '.journal-tags span:first-child':'home_87',
    '.journal-tags span:last-child':'home_88', '.note-left':'home_94', '.note-right':'home_95',
  };
  for (const [selector,key] of Object.entries(demoCopy)) {
    assert.equal(await page.locator(selector).textContent(),data[key].replaceAll('&nbsp;','\u00a0'),lang+' '+key);
  }
  assert.deepEqual(await page.locator('.demo-goal small').allTextContents(),[data.home_61,data.home_63,data.home_65]);
  if(report)await page.screenshot({path:'proof/'+lang+'-mobile.png'});
  if (lang==='ar') {
    const camp=page.locator('.campfire');
    await camp.scrollIntoViewIfNeeded();
    await camp.locator('img').evaluateAll(items=>Promise.all(items.map(image=>image.decode())));
    if (report) await camp.screenshot({path:'proof/ar-campfire.png'});
  }
  await checkMenu(320);
  await checkMenu(1440);
  await page.setViewportSize({width:390,height:844});
  await page.locator('#tab-care').focus();
  await page.keyboard.press(lang==='ar'?'ArrowLeft':'ArrowRight');
  assert.equal(await page.locator('[role=tab][aria-selected=true]').getAttribute('id'),'tab-focus');
  await page.keyboard.press(lang==='ar'?'ArrowRight':'ArrowLeft');
  assert.equal(await page.locator('[role=tab][aria-selected=true]').getAttribute('id'),'tab-care');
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
  if(lang==='ar'){
    await page.goto(base+'/ar/?utm_source=story#together');
    await summary.click();
    await menu.locator('a[hreflang="en"]').click();
    await page.waitForURL(base+'/en/?utm_source=story#together');
    await summary.click();
    await menu.locator('a[hreflang="ar"]').click();
    await page.waitForURL(base+'/ar/?utm_source=story#together');
    await page.close();
    console.log('Checked Arabic RTL home, all three demos, footer targets, language navigation and deep links.');
    return;
  }
  for (const path of ['support/','terms/','privacy/','missing']) {
    await visit(path);
    await checkMenu(390);
    for (const width of [320,390,621,768,1024]) {
      await page.setViewportSize({width,height:850});
      if (path==='support/') await page.evaluate(()=>document.querySelectorAll('.support-topics details').forEach(el=>el.open=true));
      await check(path+width);
    }
  }
  await visit('privacy/?utm_source=test#account-deletion');
  const next = languages[(languages.indexOf(lang)+1)%languages.length];
  await summary.click();
  await menu.locator('a[hreflang="'+localeTag(next)+'"]').click();
  await page.waitForURL(base+'/'+next+'/privacy/?utm_source=test#account-deletion');
  assert.equal(await page.getAttribute('html','lang'),localeTag(next));
  await page.close();
  console.log('Checked '+lang+' pages, goals, greeting, all three demos, language switching and mobile/desktop sizes.');
}
try {
  await testRouting();
  await testStoreLinks();
  await testLanguage('ar');
  for (let i=0; i<languages.length; i+=2) {
    await Promise.all(languages.slice(i,i+2).map(testLanguage));
  }
  assert.deepEqual(errors,[]);
} finally {
  await browser.close();
  server.close();
}
