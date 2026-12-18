// Render the selected editorial compositions to static share images from the local website.
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
import {strict as assert} from 'node:assert';
const selected = new Set(process.argv.slice(2));
const {server} = await import('../serve.mjs');
const {chromium} = createRequire(import.meta.url)('playwright');
const browser = await chromium.launch({channel:process.env.CHROME_CHANNEL||'chrome',headless:true});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const base = 'http://127.0.0.1:'+server.address().port;
try{
  const page = await browser.newPage({viewport:{width:1200,height:630},deviceScaleFactor:1,reducedMotion:'reduce'});
  await page.route('**/*',r=>r.request().url().startsWith(base+'/')?r.continue():r.abort());
  const rendered = new Set();
  let expected = 0;
  for (const hub of ['/en/resources/','/de/ressourcen/','/es/recursos/','/fr/ressources/','/ja/resources/']) {
  await page.goto(base+hub);
  await page.addStyleTag({content:'.share{position:absolute;z-index:10;top:0;left:0;width:1200px;height:630px;overflow:hidden;background:var(--canvas);display:grid;grid-template-columns:495px 570px;gap:35px;align-items:center;padding:50px}.share .brand{font-size:38px;gap:12px;margin-bottom:55px}.share .brand img{width:53px;height:53px}.share .scene{border-radius:32px}.share h2{font-size:49px;line-height:1.12;letter-spacing:-.052em;text-wrap:balance;margin:16px 0 0}.share .tag{font-size:17px}.share .tag .ico{width:23px}.share .link-action{font-size:21px;line-height:1.3;margin-top:32px;display:flex;align-items:center;gap:15px;color:var(--green);font-weight:700}.share .link-action .arrow{width:25px}'});
  const cards=page.locator('.story-card');
  expected += await cards.count();
  for (const card of await cards.all()){
    const raw = (await card.getAttribute('href')).split('/').filter(Boolean).pop();
    const lang=hub.split('/')[1];
    const key=['en','de'].includes(lang)?raw:lang+'-'+raw;
    if(selected.size && !selected.has(key)) continue;
    const slug=await card.evaluate(el=>{
      const article=document.createElement('div'), text=document.createElement('div');
      article.className='share';
      for (const item of [document.querySelector('.topbar .brand'),...el.querySelectorAll('.tag,h2,.link-action')]) text.append(item.cloneNode(true));
      article.append(text,el.querySelector('.scene').cloneNode(true));
      document.body.append(article);
      return el.pathname.split('/').filter(Boolean).pop();
    });
    assert.match(slug,/^[a-z0-9-]+$/);
    await page.evaluate(()=>document.fonts.ready);
    await page.evaluate(()=>Promise.all(Array.from(document.querySelectorAll('.share img'),im=>im.decode())));
    const hero=page.locator('.share');
    await hero.evaluate(el=>{
      const heading=el.querySelector('h2');
      for(let px=49;px>=36;px--){
        heading.style.fontSize=px+'px';
        if(el.firstElementChild.offsetHeight<540 && heading.scrollWidth<=heading.clientWidth) break;
      }
    });
    const {width,height}=await hero.boundingBox();
    assert.deepEqual([width,height],[1200,630]);
    assert.ok(await hero.evaluate(el=>el.firstElementChild.offsetHeight<555));
    await hero.screenshot({path:fileURLToPath(new URL('../dist/assets/card-'+key+'.png',import.meta.url)),animations:'disabled'});
    rendered.add(key);
    await hero.evaluate(el=>el.remove());
  }
  }
  assert.equal(rendered.size, selected.size || expected);
  console.log('Rendered',rendered.size,'local 1200 x 630 share previews.');
}finally{
  await browser.close(); server.close();
}
