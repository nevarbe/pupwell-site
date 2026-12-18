"""Static English library. Nothing is fetched at runtime or written to a home page."""
from html import escape as e
import json
import os
from pathlib import Path
import re
from .widgets import widget

HERE = Path(__file__).parent
HUB = '/en/resources/'
PUBLISHED = ('adhd-shower-routine', 'finch-alternative', 'start-a-task-when-overwhelmed',
         'body-doubling-with-a-friend', 'how-long-to-set-a-study-timer',
         'finish-a-load-of-laundry', 'study-without-checking-your-phone', 'restart-a-habit-after-a-break')
TYPES = {'guides': 'Guides', 'tools': 'Free tools', 'checklists': 'Checklists', 'compare': 'Comparisons'}
SINGULAR = dict(guides='Guide', tools='Free tool', checklists='Checklist', compare='Comparison')
TITLES = {
          PUBLISHED[0]:'ADHD Shower Routine with Two Printable Checklists',
          PUBLISHED[1]:'Finch vs. Pupwell on iPhone — Free Features Compared',
          PUBLISHED[2]:'How to Start a Task When You Feel Overwhelmed',
          PUBLISHED[3]:'Body Doubling with a Friend in 15 Minutes',
          PUBLISHED[4]:'Study Timer — Choose 5, 15, 25 or 45 Minutes',
          'finish-a-load-of-laundry':'How to Finish Laundry in One Day with a Time Planner',
          'study-without-checking-your-phone':'How to Stop Checking Your Phone While Studying',
          'restart-a-habit-after-a-break':'How to Restart a Habit After a Break in Small Steps',
}
BRAND = '<a class="brand" href="/en/" aria-label="Pupwell home"><img src="/assets/app-icon.webp" width="39" height="39" alt=""><span>Pupwell<b>.</b></span></a>'
ARROW = '<svg class="arrow" aria-hidden="true" viewBox="0 0 24 24"><path d="M4 12h16m-7-7 7 7-7 7"/></svg>'
ICONS = {
'all':'M4 4h6v6H4zM4 14h6v6H4zM14 4h6v6h-6zM14 14h6v6h-6z',
'guides':'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14',
'tools':'M11 4q0 8 8 8-8 0-8 9 0-9-8-9 8 0 8-8zM19 2v5m-2.5-2.5h5M4 4v2M3 5h2',
'checklists':'M9 5H6q-2 0-2 2v13q0 1 2 1h12q2 0 2-2V7q0-2-2-2h-3M9 3h6v4H9zM8 14l3 3 5-6',
'compare':'M3 7h17l-4-4m5 14H4l4 4',
'search':'M17.5 10a7.5 7.5 0 1 1-15 0 7.5 7.5 0 1 1 15 0M15.5 15.5 21 21',
}
def icon(kind):
    return f'<svg class="ico" aria-hidden="true" viewBox="0 0 24 24"><path d="{ICONS[kind]}"/></svg>'

def load(file):
    return json.loads((HERE / file).read_text(encoding="utf-8-sig"))

def apple_link(slug):
    url = "https://apps.apple.com/app/id6831336724"
    token = os.getenv("PUPWELL_PROVIDER_TOKEN")
    if token:
        if not token.isdigit():
            raise ValueError("Expected a numeric Apple provider token")
        url += f'?pt={token}&ct=pw-{slug}&mt=8'
    return e(url)

def crumbs(p):
    return f'<nav class="crumb" aria-label="Breadcrumb"><a href="/en/">Home</a> / <a href="{HUB}">Resources</a> / <a href="{HUB}#{p["kind"]}">{TYPES[p["kind"]]}</a></nav>'

def seo_head(origin, p, articles):
    from .editions import HUBS
    slug, kind, url = p['slug'], p['kind'], origin+p['path']
    lang=p.get('lang','en')
    title = TITLES.get(slug,p.get('metaTitle',p['title']))+' | Pupwell'
    desc = p['description']
    is_story = slug in PUBLISHED or 'scene' in p
    image = origin+('/assets/card-'+slug+'.png' if is_story else '/assets/app-icon.png')
    image_alt = p['title'] if is_story else ('Pupwell-Welpe' if lang=='de' else 'Pupwell puppy')
    card = 'summary_large_image' if is_story else 'summary'
    size_tags = '<meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">' if is_story else ''
    items = [('Startseite','/de/'),('Bibliothek',HUBS[lang])] if lang=='de' else [('Home','/en/'),('Resources',HUB)]
    if kind != 'hub':
        items += [(p['title'],p['path'])]
    org = {'@type':'Organization', 'name':'Pupwell', 'url':origin+'/'+lang+'/', 'logo':origin+'/assets/app-icon.png'}
    node = {'@type':'WebPage', 'name':p['title'], 'url':url, 'description':desc, 'inLanguage':lang, 'publisher':org}
    if kind == 'hub':
        node.update({'@type':'CollectionPage','mainEntity':{'@type':'ItemList','numberOfItems':len(articles),
            'itemListElement':[{'@type':'ListItem','position':i,'name':a['title'],'url':origin+a['path']} for i,a in enumerate(articles.values(),1)]}})
    elif kind == 'tools':
        node.update({'@type':'WebApplication','isAccessibleForFree':True,'operatingSystem':'Any',
                     'applicationCategory':'ProductivityApplication','browserRequirements':'JavaScript enabled',
                     'offers':{'@type':'Offer','price':'0','priceCurrency':'USD'}})
    else:
        node.update({'@type':'Article', 'headline':p['title'], 'articleSection':p['topic'], 'author':org,
                     'mainEntityOfPage':url, 'isAccessibleForFree': True})
        if p.get('sources'):
            node['citation']=[s['url'] for s in p['sources']]
        if is_story:
            node['image'] = image
        if p.get('date'):
            node['datePublished'] = p['date']
    schema={'@context':'https://schema.org','@graph':[node,
        {'@type':'BreadcrumbList','itemListElement':[{'@type':'ListItem','position':i,'name':label,'item':origin+path} for i,(label,path) in enumerate(items,1)]}]}
    data = json.dumps(schema,ensure_ascii=False,separators=(',',':')).replace('<',r'\u003c')
    extra = '<script src="/tool-widgets.js" defer></script>' if kind == 'tools' or slug == PUBLISHED[4] else ''
    if is_story or kind == 'hub':
        extra += '<link rel="stylesheet" href="/stories.css">'
    if is_story:
        extra += '<script defer src="/stories.js"></script>'
    if 'alternates' in p:
        alternatives = {**p['alternates'],'x-default':p['alternates']['en']}
        extra += ''.join(f'<link rel="alternate" hreflang="{code}" href="{origin}{path}">' for code,path in alternatives.items())
        extra += '<link rel="stylesheet" href="/editions.css">'
        if is_story:
            extra += '<script defer src="/editions.js"></script>'
    return f'''<!doctype html>
<html lang="{lang}"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>{e(title)}</title><meta name="description" content="{e(desc)}">
<link rel="canonical" href="{url}"><meta name="robots" content="index,follow,max-image-preview:large">
<meta name="theme-color" content="#fcfaf3"><link rel="icon" href="/assets/favicon.png">
<meta property="og:site_name" content="Pupwell"><meta property="og:title" content="{e(title)}">
<meta property="og:description" content="{e(desc)}"><meta property="og:url" content="{url}">
<meta property="og:type" content="{'article' if node['@type']=='Article' else 'website'}">
<meta property="og:image" content="{image}"><meta property="og:image:alt" content="{e(image_alt)}">{size_tags}
<meta name="twitter:card" content="{card}"><meta name="twitter:title" content="{e(title)}">
<meta name="twitter:description" content="{e(desc)}"><meta name="twitter:image" content="{image}">
<link rel="preload" href="/assets/Manrope-Bold.ttf" as="font" type="font/ttf" crossorigin>
<link rel="stylesheet" href="/library.css"><script defer src="/library.js"></script>{extra}
<script type="application/ld+json">{data}</script></head>'''

def frame(origin, p, allpages, apple, main):
    from .editions import HUBS, LABELS
    app = apple_link(p['slug'])
    lang=p.get('lang','en')
    de=lang=='de'
    hub=HUBS[lang]
    brand = BRAND.replace('/en/',f'/{lang}/').replace('Pupwell home','Pupwell Startseite') if de else BRAND
    kinds = {a['kind'] for a in allpages.values()}
    nav = ''.join(f'<a href="{hub}#{k}">{v}</a>' for k,v in LABELS.get(lang,TYPES).items() if k in kinds)
    download = 'App laden' if de else 'Get the app'
    h2 = 'Nimm deinen Welpen mit.' if de else 'Take a puppy along.'
    pitch = 'Finde mit Pupwell kleine Routinen für deinen Alltag auf dem iPhone. Starte kostenlos. Plus ist optional.' if de else 'Build little routines with Pupwell on iPhone. Start for free, with optional Plus features.'
    library,privacy,terms=('Bibliothek','Datenschutz','Nutzungsbedingungen') if de else ('Resources','Privacy','Terms')
    switch=''
    if 'alternates' in p:
        target='en' if de else 'de'
        name='English' if de else 'Deutsch'
        switch=f'<a class="edition-switch" lang="{target}" hreflang="{target}" href="{p["alternates"][target]}" aria-label="{name}"><span>{name}</span><b>{target.upper()}</b></a>'
    return f'''{seo_head(origin, p, allpages)}
<body class="{p['kind']}" data-page="{p['slug']}"><a href="#main" class="skip">{'Zum Inhalt' if de else 'Skip to content'}</a>
<header class="wrap topbar">{brand}<nav aria-label="{'Bibliothek' if de else 'Browse resources'}">{nav}</nav>{switch}
<a class="primary download" href="{app}" data-store="header"><svg viewBox="0 0 24 28" aria-hidden="true">{apple}</svg>{download}</a></header>
<main id="main" class="wrap">{main}</main>
<aside class="wrap promo" aria-label="{'Pupwell fürs iPhone' if de else 'Pupwell for iPhone'}"><img loading="lazy" src="/assets/pupwell-hero-poster.webp" width="140" height="140" alt="">
<div><h2>{h2}</h2><p>{pitch}</p></div>
<a class="primary" data-store="footer" href="{app}">{'Pupwell laden' if de else 'Get Pupwell'} {ARROW}</a></aside>
<footer class="wrap bottom">{brand}<nav aria-label="{'Weitere Links' if de else 'More links'}"><a href="{hub}">{library}</a><a href="/{lang}/support/">Support</a><a href="/{lang}/privacy/">{privacy}</a><a href="/{lang}/terms/">{terms}</a></nav><small>© 2026 Pupwell</small></footer></body></html>'''

def entry(a):
    t,slug = a['kind'],a['slug']
    label = SINGULAR[t]
    meta = {'guides':a['topic'], 'tools':'No sign-up', 'checklists':f'{len(a["steps"])} steps', 'compare': 'iPhone'}[t]
    data = f'data-kind="{t}" data-find="{e(a["keyword"]+" "+a["description"]+" "+a["topic"])}"'
    return f'''<a class="entry {t}" href="{a["path"]}" {data}><span class="tile">{icon(t)}</span>
    <span class="info"><span class="meta">{label} <i>·</i> {e(meta)}</span><span class="name">{e(a['title'])}</span></span>{ARROW}</a>'''

def checklist(p, heading, edit=False, options='', lang='en'):
    de=lang=='de'
    rows = ''.join(f'<li><label><input type="checkbox"><span>{e(text)}</span></label></li>' for text in p['steps'])
    desc = '<p class="fine">Tap a step to edit it. Print a copy to keep your changes.</p>' if edit else ''
    return f'''<section class="board widget" data-editor="{'yes' if edit else 'no'}">
    {options}<div class="row heading"><h2 id="board-title">{e(heading)}</h2><span class="score" role="status" hidden></span></div>
    <progress value="0" max="{len(p['steps'])}" aria-label="{'Erledigte Schritte' if de else 'Steps completed'}" hidden></progress>{desc}
    <ul class="steps">{rows}</ul>
    <div class="actions" hidden><button class="reset">{'Häkchen entfernen' if de else 'Uncheck all'}</button><button class="print primary">{'Drucken oder als PDF speichern' if de else 'Print or save PDF'}</button></div>
    </section>'''

def comparison(p):
    rows = ''.join(f'<tr><th scope="row">{e(c)}</th><td>{e(other)}</td><td>{e(ours)}</td></tr>' for c,other,ours in p['rows'])
    return f'''<p class="fine disclosure">We make Pupwell. We compared the iPhone versions using the sources below. Features and prices can change.</p>
      <table><caption class="sr-only">{e(p['other'])} and Pupwell on iPhone</caption>
      <thead><tr><th scope="col">Feature</th><th scope="col">{e(p["other"])}</th><th scope="col">Pupwell</th></tr></thead>
      <tbody>{rows}</tbody></table>'''


def generate(out, origin, save):
    from .stories import showcase, story
    from .editions import article as feature, editions, HUBS
    pages = {}
    for slug in PUBLISHED:
        article = load('content/' + slug + '.json')
        if article['slug'] != slug or not re.fullmatch('[a-z0-9]+(-[a-z0-9]+)*', slug) or slug in pages:
            raise ValueError('Invalid published slug')
        kind = article['kind']
        if kind not in ('guides','compare'):
            raise ValueError('Unknown resource type')
        article['path'] = '/en/' + kind + '/' + slug + '/'
        pages[slug] = article
    apple = re.search(r'<symbol id="apple"[^>]*>(.*?)</symbol>',(out/'en/index.html').read_text(encoding='utf-8'))[1]
    urls=[]
    def emit(p, body, catalog):
        if p['path'] in urls:
            raise ValueError('Duplicate public URL '+p['path'])
        save(out / p['path'].strip('/') / 'index.html', frame(origin,p,catalog,apple,body))
        urls.append(p['path'])
    for lang,catalog in editions(pages).items():
        de=lang=='de'
        directory = dict(path=HUBS[lang], slug='resources', kind='hub', lang=lang, alternates=HUBS,
            title='Kleine Erfolge – Ratgeber und Checklisten' if de else 'Little Wins Library — Free Guides & Checklists',
            description='Erstelle deine Morgenroutine, finde eine Frage fürs Tagebuch oder drucke deinen Wochenplan aus. Kostenlose Hilfen für deinen Alltag.' if de else
            'Try a printable morning routine, a habit tracker, journal prompts or a study timer. Find practical guides to everyday tasks and build a plan that fits.')
        emit(directory, showcase(catalog,lang),catalog)
        for key, p in catalog.items():
            related = p['related']
            if key in related or not set(related) <= catalog.keys() or len(set(related)) != len(related) or not related:
                raise ValueError('Check related articles for ' + key)
            body = feature(p,catalog) if 'scene' in p else story(p,catalog,related)
            emit(p,body,catalog)
    return urls
