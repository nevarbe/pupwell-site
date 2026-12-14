"""Hand-edited feature pages in the English library. Rendering is entirely static."""
from html import escape as e
from .render import ARROW, PUBLISHED, SINGULAR, HUB, icon, crumbs, entry, checklist, comparison, widget

SHOWER, FINCH, TASK, BUDDY, STUDY = PUBLISHED
# illustration, short label, reader's next action
COVERS = {
    SHOWER: ('shower', 'Everyday care', 'Choose a shower checklist'),
    FINCH: ('pets', 'Comparison', 'Compare seven features'),
    TASK: ('task', 'Getting started', 'Try a two-minute task'),
    BUDDY: ('buddy', 'Working together', 'Copy a friendly invitation'),
    STUDY: ('study', 'Study skills', 'Set a study timer'),
}
LAYERS = {
    SHOWER: ['reading-shower.svg','mascot-wave-poster.png','reading-foam.svg'],
    FINCH: ['reading-pets.svg','mascot-wave-poster.png'],
    TASK: ['reading-task.svg','mascot-notes-poster.png'],
    BUDDY: ['reading-buddy.svg','mascot-tail-poster.png','mascot-wave-poster.png'],
    STUDY: ['pool.webp','float.svg'],
}
DURATIONS = [(5,'Get set up'),(15,'Test your memory'),(25,'Solve one problem'),(45,'Draft a page')]
CASES = [
    ('Dishes','Wash one mug',['Choose a mug you’ll want tomorrow.','Clear a spot for it to dry.','Wash it, rinse it and set it down.']),
    ('Studying','Find one instruction',['Open the problem set.','Copy the first instruction.','Underline the verb and write one question.']),
    ('Late reply','Answer one question',['Open the last message.','Find a question you know the answer to.','Type one sentence and save the draft.']),
    ('Applying for a job','Keep the deadline',['Open the listing.','Add the closing time to your calendar.','Save the link in the same event.']),
]
INVITES = [
    ('Quiet call','Want to keep me company for 15 minutes? I’ve got a package to return. We can mute and each do our own thing, then say bye. No worries if today’s busy!'),
    ('In person','I’m taking my work to the library after lunch. Feel like sitting together for 15 minutes? Bring anything you’ve been meaning to get to. Totally fine if you’re busy.'),
    ('Check-in','Want to do a 15-minute work sprint by text? We can each send one thing we’re starting, then check in when the timer goes off. No pressure to finish.'),
]

def art(slug):
    images=''.join(f'<img class="layer-{i}" src="/assets/{file}" alt="" draggable="false">' for i,file in enumerate(LAYERS[slug]))
    return f'<div class="scene scene-{COVERS[slug][0]}" aria-hidden="true">{images}</div>'

def showcase(pages):
    filters = ''.join(f'<a href="#{key}" data-kind-filter="{key}">{icon(key)}{name}</a>'
                      for key,name in [('all','All'),('guides','Guides'),('compare','Comparisons')])
    featured=[]
    for a in pages.values():
        slug,kind = a['slug'],a['kind']
        name,topic,action = COVERS[slug]
        data=e(' '.join([a['keyword'],a['description'],a['topic'],action]))
        featured.append(f'''<a href="{a["path"]}" class="feature story-card" data-kind="{kind}" data-find="{data}">
        {art(slug)}<div class="story-copy"><span class="tag">{icon(kind)} {topic}</span>
        <h2>{e(a['title'])}</h2><span class="link-action">{action} {ARROW}</span></div></a>''')
    return f'''<section class="banner">
    <div class="land" aria-hidden="true"><img src="/assets/mascot-notes-poster.png" alt="" fetchpriority="high" width="540" height="540"></div>
    <div class="hero-copy"><span class="eyebrow"><span class="dot"></span> Pupwell resources</span>
    <h1>Little wins library<span>.</span></h1><p>A quiet place to pick a first step, from getting in the shower to opening a textbook.</p>
    <div role="search" class="finder">{icon('search')}<input type="search" id="query" placeholder="Search the library…" aria-label="Search all resources" autocomplete="off"><button id="clear-search" aria-label="Clear search" hidden>×</button></div>
    <noscript><style>.finder,.bar{{display:none}}</style></noscript></div></section>
    <div id="all" class="bar"><nav class="filters" aria-label="Filter by format">{filters}</nav><span id="matches" role="status">{len(pages)} resources</span></div>
    <section class="group shelf" id="guides"><h2 class="sr-only" id="compare">Guides and comparisons</h2>{''.join(featured)}</section>
    <div id="empty" hidden><h2>Let’s try a different word.</h2><p>Try “shower”, “friend” or “study”.</p><button class="primary" id="clear">Show all resources</button></div>
    <a class="backtop" href="#main">Back to the top ↑</a>'''

def switches(names, label, kind):
    buttons = ''.join(f'<button type="button" aria-pressed="{str(i==0).lower()}" data-option="{i}">{e(n)}</button>' for i,n in enumerate(names))
    return f'<div class="tabs {kind}" role="group" aria-label="{e(label)}" hidden>{buttons}</div>'

def choices(plans,label):
    tabs=switches([option[0] for option in plans],label,'plan-tabs')
    board=checklist(dict(steps=plans[0][2]),plans[0][1],options=tabs)
    alternatives=''
    for name,title,steps in plans[1:]:
        items=''.join(f'<li><label><input type="checkbox"><span>{e(s)}</span></label></li>' for s in steps)
        alternatives+=f'<template data-list-title="{e(title)}">{items}</template><noscript><h3>{e(name)}</h3><ul class="steps">{items}</ul></noscript>'
    return board+alternatives

def jump(slug):
    anchors={
        SHOWER:[('Getting started',0),('Washing my hair',1),('Feeling cold',2)],
        FINCH:[('Free features','comparison'),('With friends',1),('Routine limits',2)],
        BUDDY:[('The invitation','activity'),('15-minute plan','timeline'),('Wrapping up',3)],
        TASK:[('Dishes',1),('Studying',2),('An email',3),('A job application',4)],
        STUDY:[('Getting set up',0),('Recall',1),('Problem sets',2),('Writing',3)]
    }
    title={SHOWER:'Which part feels hard today?',FINCH:'What matters to you?',BUDDY:'Plan a first session',TASK:'Where are you stuck?',STUDY:'What are you working on?'}
    def link(label,ref):
        target = f'part-{ref+1}' if isinstance(ref,int) else ref
        return f'<a href="#{target}">{label}</a>'
    return f'''<nav class="jump" aria-label="Jump to a section"><strong>{title[slug]}</strong>
      <div>{''.join(link(*a) for a in anchors[slug])}</div></nav>'''

def invitation():
    quotes = ''.join(f'<p class="invitation" data-invite="{i}"{"" if i==0 else " hidden"}>{e(s)}</p>' for i,(_,s) in enumerate(INVITES))
    return f'''<section class="invite widget"><h2>Ask a friend</h2>
      {switches([i[0] for i in INVITES],'Choose an invitation','inv-tabs')}
      <div aria-live="polite">{quotes}</div><button class="primary" id="copy-invite" hidden>Copy invitation {ARROW}</button>
      <span class="fine" role="status" id="copied"></span></section>'''

def timeline():
    phases=[('2 min','Say hello','Name one task each.'),('11 min','Work quietly','Mute if you like.'),('2 min','Check in','Say what’s next.')]
    parts=''.join(f'<a href="#part-{idx+2}"><b>{t}</b><strong>{name}</strong><span>{hint}</span></a>' for idx,(t,name,hint) in enumerate(phases))
    return f'''<figure id="timeline" class="mini-chart"><figcaption>Your 15 minutes together</figcaption>
    <div class="track" aria-hidden="true"><i></i><i></i><i></i></div><div class="phases">{parts}</div></figure>'''

def gallery():
    photos = [('garden','A goal in the garden','A puppy in the garden above the daily goals.'),('focus','Study by the pool','Pupwell’s floating puppy and focus timer.'),('campfire','Campfire with Plus','Two puppies sharing a note at a Campfire.')]
    links=''.join(f'<a href="/assets/reading-{slug}.png" data-shot="{e(alt)}">{name} ↗</a>' for slug,name,alt in photos)
    return f'''<aside class="gallery"><img src="/assets/icon-checklist.png" width="82" height="82" alt="" loading="lazy"><div>
      <strong>Inside Pupwell on iPhone</strong><p class="fine">Open a Pupwell App Store image. Some examples show Plus features.</p>
      <div class="gallery-links">{links}</div></div></aside>
      <dialog id="gallery"><form method="dialog"><button type="submit" aria-label="Close screenshot" autofocus>×</button></form><img alt=""></dialog>'''

def activity(p):
    slug=p['slug']
    if slug == SHOWER:
        return choices([('Quick rinse','My quick rinse',p['steps']),('Hair wash','My hair-wash day',p['hairSteps'])],'Shower checklist')
    if slug == TASK:
        return choices([*CASES, ('Something else','A plan for any task',p['steps'])],'Pick a task')
    if slug == BUDDY:
        return invitation()
    return checklist(p,'Try the same goal in both' if slug==FINCH else 'My study plan')

def middle(p,idx):
    slug=p['slug']
    if idx==0:
        if slug==BUDDY: return timeline()
        if slug==FINCH: return gallery()
    if slug==STUDY and idx < len(DURATIONS):
        minutes,label=DURATIONS[idx]
        return f'<button class="pick-time" data-clock="{minutes}" hidden>{icon("tools")} {label} · Set {minutes} min {ARROW}</button>'
    if slug==TASK and 1<=idx<=4:
        return f'<button class="pick-task" data-task="{idx-1}" hidden>{icon("checklists")} Open the checklist {ARROW}</button>'
    if slug==SHOWER and idx==1:
        return '<button class="pick-task" data-task="1" hidden>See the hair-wash checklist '+ARROW+'</button>'
    return ''

def prose(p):
    blocks = []
    for i,s in enumerate(p['sections']):
        paragraphs=''.join(f'<p>{e(part.strip())}</p>' for part in s['body'].split('\n\n') if part.strip())
        blocks.append(f'<section id="part-{i+1}"><h2>{e(s["heading"])}</h2>{paragraphs}{middle(p,i)}</section>')
        if i==len(p['sections'])//2:
            blocks.append(f'<aside class="tip"><img loading="lazy" src="/assets/mascot-tail-poster.png" width="95" height="95" alt=""><p>{e(p["tip"])}</p></aside>')
    if p['slug']==BUDDY:
        blocks.append(checklist(p,'Before you call'))
    qs = [dict(question=p['question'],answer=p['answer'])]+p['faqs']
    questions = ''.join(f'<details><summary>{e(item["question"])}</summary><p>{e(item["answer"])}</p></details>' for item in qs)
    blocks.append(f'<section class="qa"><h2>Common questions</h2>{questions}</section>')
    if p['sources']:
        citations=''.join(f'<a href="{e(s["url"])}">{e(s["label"])} ↗</a>' for s in p["sources"])
        blocks.append(f'<section class="sources" id="sources"><h2>Sources</h2>{citations}</section>')
    return ''.join(blocks)

def story(p,pages,links):
    slug=p['slug']
    scene,subject,action=COVERS[slug]
    focal=art(slug) if slug!=STUDY else '<div id="study-clock">'+widget('puppy-focus-timer')+'</div>'
    table = ''
    if slug==FINCH:
        table = '<section class="feature-table" id="comparison"><h2>What each app includes</h2>'+comparison(p)+'</section>'
    reading=max(1,round(sum(len(s['body'].split()) for s in p['sections'])/180)+1)
    more=''.join(entry(pages[l]) for l in links)
    return f'''{crumbs(p)}<article class="story story-{scene}">
    <header class="story-intro"><div>
      <div class="eyebrow">{icon(p['kind'])} {subject} <i></i> {reading} min read</div>
      <h1>{e(p['title']).replace('15 minutes','15&nbsp;minutes').replace('45 minutes','45&nbsp;minutes')}</h1><p>{e(p['intro'])}</p>
      {jump(slug)}
    </div>{focal}</header>
{table}
    <div class="story-layout">
    <aside class="do-it" aria-label="{e(action)}" id="activity">{activity(p)}</aside>
    <div class="prose">{prose(p)}</div>
    </div>
    <p class="byline">Written by the Pupwell team · <a href="/en/support/">Send feedback</a> · <a href="#main">Back to the top ↑</a></p></article>
    <section class="related"><div class="heading row"><h2>Keep exploring</h2><a href="{HUB}">All resources {ARROW}</a></div>
    <div class="more">{more}</div></section>'''
