"""Shared library views and original English features. Rendering is entirely static."""
from html import escape as e
from .render import ARROW, PUBLISHED, SINGULAR, HUB, icon, crumbs, entry, checklist, comparison, widget

SHOWER, FINCH, TASK, BUDDY, STUDY, LAUNDRY, PHONE, RESTART = PUBLISHED
# illustration, short label, reader's next action
COVERS = {
    SHOWER: ('shower', 'Everyday care', 'Choose a shower checklist'),
    FINCH: ('pets', 'Comparison', 'Compare seven features'),
    TASK: ('task', 'Getting started', 'Try a two-minute task'),
    BUDDY: ('buddy', 'Working together', 'Copy a friendly invitation'),
    STUDY: ('study', 'Study skills', 'Set a study timer'),
    LAUNDRY: ('laundry', 'Everyday care', 'Plan when to start a load'),
    PHONE: ('phone', 'Focus & study', 'Choose a desk setup'),
    RESTART: ('restart', 'Habits', 'Make a plan for one small step'),
}
LAYERS = {
    SHOWER: ['reading-shower.svg','mascot-wave-poster.png','reading-foam.svg'],
    FINCH: ['reading-pets.svg','mascot-wave-poster.png'],
    TASK: ['reading-task.svg','mascot-notes-poster.png'],
    BUDDY: ['reading-buddy.svg','mascot-tail-poster.png','mascot-wave-poster.png'],
    STUDY: ['pool.webp','float.svg'],
    LAUNDRY: ['reading-laundry.svg','mascot-tail-poster.png'],
    PHONE: ['reading-phone.svg','mascot-notes-poster.png'],
    RESTART: ['reading-restart.svg','mascot-wave-poster.png'],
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

def showcase(pages,lang='en'):
    from .locale import LABELS, strings
    from .editions import scene
    t=strings(lang)
    kinds={p['kind'] for p in pages.values()}
    labels = {'all':t['all'],**LABELS[lang]}
    filters = ''.join(f'<a href="#{key}" data-kind-filter="{key}">{icon(key)}{name}</a>'
                      for key,name in labels.items() if key=='all' or key in kinds)
    if any(a.get('episode') for a in pages.values()):
        filters += f'<a href="#puppy-explains" data-kind-filter="puppy-explains">{icon("series")}Puppy Explains</a>'
    featured=[]
    for a in pages.values():
        slug,kind = a['slug'],a['kind']
        if 'scene' in a:
            topic,action,image = a['topic'],a['action'],scene(a)
        else:
            _,topic,action = COVERS[slug]
            image = art(slug)
        data=e(' '.join([a['keyword'],a['description'],a['topic'],action]))
        series = ' data-series="puppy-explains"' if a.get('episode') else ''
        featured.append(f'''<a href="{a["path"]}" class="feature story-card" data-kind="{kind}"{series} data-find="{data}">
        {image}<div class="story-copy"><span class="tag">{icon(kind)} {e(topic)}</span>
        <h2>{e(a['title'])}</h2><span class="link-action">{e(action)} {ARROW}</span></div></a>''')
    anchors=''.join(f'<span id="{k}" class="sr-only">{labels[k]}</span>' for k in labels if k in kinds and k!='guides')
    description = t['desc']
    return f'''<section class="banner">
    <div class="land" aria-hidden="true"><img src="/assets/mascot-notes-poster.png" alt="" fetchpriority="high" width="540" height="540"></div>
    <div class="hero-copy"><span class="eyebrow"><span class="dot"></span> {t['tag']}</span>
    <h1>{t['title']}<span>{'。' if lang=='ja' else '.'}</span></h1><p>{description}</p>
    <div role="search" class="finder">{icon('search')}<input type="search" id="query" placeholder="{t['search']}…" aria-label="{t['search']}" autocomplete="off"><button id="clear-search" aria-label="{t['clear']}" hidden>×</button></div>
    <noscript><style>.finder,.bar{{display:none}}</style></noscript></div></section>
    <div id="all" class="bar"><nav class="filters" aria-label="{t['filter']}">{filters}</nav><span id="matches" role="status" data-one="{t['one']}" data-many="{t['many']}">{len(pages)} {t['many']}</span></div>
    <section class="group shelf" id="guides"><h2 class="sr-only">{t['show']}</h2>{anchors}{''.join(featured)}</section>
    <div id="empty" hidden><h2>{t['empty']}</h2><p>{t['hint']}</p><button class="primary" id="clear">{t['show']}</button></div>
    <a class="backtop" href="#main">{t['top']} ↑</a>'''

def switches(names, label, kind):
    buttons = ''.join(f'<button type="button" aria-pressed="{str(i==0).lower()}" data-option="{i}">{e(n)}</button>' for i,n in enumerate(names))
    return f'<div class="tabs {kind}" role="group" aria-label="{e(label)}" hidden>{buttons}</div>'

def choices(plans,label,lang='en'):
    tabs=switches([option[0] for option in plans],label,'plan-tabs')
    board=checklist(dict(steps=plans[0][2]),plans[0][1],options=tabs,lang=lang)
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
        STUDY:[('Getting set up',0),('Recall',1),('Problem sets',2),('Writing',3)],
        LAUNDRY:[('Plan the timing','wash-plan'),('Remember wet clothes',2),('Put it away',4)],
        PHONE:[('Reading',1),('Calculator or codes',2),('Staying reachable',3),('After scrolling',5)],
        RESTART:[('My plan','activity'),('A sample week',3),('Missed a day',4)]
    }
    title={SHOWER:'Which part feels hard today?',FINCH:'What matters to you?',BUDDY:'Plan a first session',TASK:'Where are you stuck?',STUDY:'What are you working on?'}
    title.update({LAUNDRY:'Where do you lose track?', PHONE:'What do you need your phone for?', RESTART:'Where would you like to begin?'})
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

def wash_plan():
    return '''<div class="widget wash-plan" id="wash-plan">
        <h3>When should I start the wash?</h3>
        <p class="fine">Allow five minutes to move the load, ten to put it away and ten to spare. Change the times to fit your machines.</p>
        <div class="wash-fields" hidden>
          <label>Finish by<input id="finish-by" type="time" value="17:00" required></label>
          <label>Wash (min)<input id="wash-min" type="number" inputmode="numeric" value="45" min="1" max="720" required></label>
          <label>Dry (min)<input id="dry-min" type="number" inputmode="numeric" value="50" min="1" max="720" required></label>
        </div>
        <output for="finish-by wash-min dry-min" aria-live="polite" aria-atomic="true">For a 5 pm finish with a 45-minute wash and 50-minute dry, start at 3 pm. Move the load at 3:45 pm and check the dryer at 4:40 pm.</output>
        <noscript>Subtract the wash and dry times plus 25 minutes from your deadline.</noscript>
    </div>'''

def activity(p):
    slug=p['slug']
    if slug == SHOWER:
        return choices([('Quick rinse','My quick rinse',p['steps']),('Hair wash','My hair-wash day',p['hairSteps'])],'Shower checklist')
    if slug == TASK:
        return choices([*CASES, ('Something else','A plan for any task',p['steps'])],'Pick a task')
    if slug == BUDDY:
        return invitation()
    if slug == LAUNDRY:
        return checklist(p,'Finish one load')
    if slug == PHONE:
        return choices([
            ('Basics','Set up for study',p['steps']),
            ('Reading','Phone as a textbook',['Open the chapter and prop up the phone.','Pick a diagram or heading to stop at.','Write one question beside your notes.','Read to your stopping point.','Answer from memory, then check the page.']),
            ('Tools','For quick lookups',['Sign in before you start.','Park the phone at the far corner of your desk.','Write down the calculation you need.','Copy the result into your notes.','Return the phone to its spot.']),
            ('Calls','Stay reachable',['Check that you can hear your phone ring.','Quiet the busy group chat if you can.','Put the phone face down within earshot.','Pick a time to check for texts.','Mark your place before taking a call.']),
        ],'Choose how you’ll use your phone')
    if slug == RESTART:
        prompt = '''<div class="next-try" hidden>
            <label>The next time I<input maxlength="70" id="habit-when" placeholder="make tea" autocomplete="off"></label>
            <label>I’ll<input maxlength="70" id="habit-what" placeholder="read a page while it cools" autocomplete="off"></label>
            <p class="fine">Your plan stays in this tab. Print or save a copy before leaving.</p>
        </div><p class="try-print"></p>'''
        return checklist(p,'My restart plan',options=prompt)
    return checklist(p,'Try the same goal in both' if slug==FINCH else 'My study plan')

def middle(p,idx):
    if p.get("lang","en")!="en":
        from .localized import middle as localized_middle
        return localized_middle(p,idx)
    slug=p['slug']
    if slug=='break-an-essay-into-steps' and idx==2:
        return f'<a class="pick-task" href="#activity">Write down your next ten minutes {ARROW}</a>'
    if slug=='sunday-meal-prep' and idx==1:
        return f'<a class="pick-task" href="#activity">Fill in your own portions and prep list {ARROW}</a>'
    if slug=='journal-prompts-for-a-busy-mind' and idx==4:
        return f'<a class="pick-task" href="/en/tools/journal-prompt-generator/#journal-generator">Get a random question with a sentence starter {ARROW}</a>'
    if slug=='journal-prompt-generator' and idx==1:
        return f'<a class="pick-task" href="#journal-generator">Pick a topic and draw a question {ARROW}</a>'
    if slug=='journal-prompt-generator' and idx==11:
        return f'<a class="pick-task" href="#activity">Write a short entry to print {ARROW}</a>'
    if slug=='day-one-alternative' and idx==2:
        return f'<a class="pick-task" href="#activity">Try the iPhone journal test {ARROW}</a>'
    if slug=='habitica-alternative' and idx==2:
        return f'<a class="pick-task" href="#activity">Fill in your chore app test {ARROW}</a>'
    if slug=='routine-builder' and idx==1:
        return f'<a class="pick-task" href="#routine-builder">Try it with your own times {ARROW}</a>'
    if slug=='structured-alternative' and idx==3:
        return f'<a class="pick-task" href="#activity">Fill in your planner switch test {ARROW}</a>'
    if slug=='work-from-home' and idx==8:
        return f'<a class="pick-task" href="/en/guides/refocus-after-an-interruption/#activity">Make a plan for returning to a task {ARROW}</a>'
    if slug=='forest-alternative' and idx==2:
        return f'<a class="pick-task" href="#activity">Fill out your two-session checklist {ARROW}</a>'
    if slug=='unpack-after-a-trip' and idx==5:
        return f'<a class="pick-task" href="/en/guides/finish-a-load-of-laundry/#wash-plan">Work out when to start the wash {ARROW}</a>'
    if slug=='notice-small-wins' and idx==9:
        return f'<a class="pick-task" href="#activity">Write down one win to celebrate {ARROW}</a>'
    if slug=='daily-routine-for-shift-workers' and idx==1:
        return f'<a class="pick-task" href="/en/guides/get-out-the-door-on-time/#departure-clock">Calculate when to get ready and leave {ARROW}</a>'
    if slug=='water-tracker' and idx==5:
        return f'<a class="pick-task" href="#activity">Try these three amounts in the tracker {ARROW}</a>'
    if slug=='kitchen-closing' and idx==2:
        return f'<a class="pick-task" href="/en/guides/get-dishes-back-to-the-kitchen/#activity">Gather dishes from other rooms {ARROW}</a>'
    if slug=='adhd-forgetting-to-drink-water' and idx==3:
        return f'<a class="pick-task" href="/en/guides/remember-your-water-bottle/">Remember your bottle when you leave the house {ARROW}</a>'
    if slug=='adhd-tired-but-awake-at-bedtime' and idx==3:
        return f'<a class="pick-task" href="/en/guides/clear-a-cluttered-nightstand/">Set up a place to put your phone at night {ARROW}</a>'
    if slug=='adhd-putting-off-small-tasks' and idx==3:
        return f'<a class="pick-task" href="/en/guides/how-long-to-set-a-study-timer/#study-clock">Open the timer and choose five minutes {ARROW}</a>'
    if slug=='adhd-forgetting-to-eat-lunch' and idx==6:
        return f'<a class="pick-task" href="/en/guides/pack-your-work-bag-the-night-before/">Remember the lunch you packed last night {ARROW}</a>'
    if slug=='adhd-getting-out-of-bed-in-the-morning' and idx==2:
        return f'<a class="pick-task" href="/en/checklists/morning-routine/#activity">Choose a checklist for the rest of your morning {ARROW}</a>'
    if slug=='adhd-waiting-mode-before-appointments' and idx==1:
        return f'<a class="pick-task" href="/en/guides/get-out-the-door-on-time/#departure-clock">Calculate when to start getting ready {ARROW}</a>'
    if slug=='adhd-forgetting-to-reply-to-texts' and idx==2:
        return f'<a class="pick-task" href="/en/guides/refocus-after-an-interruption/">Pick up where you left off after an interruption {ARROW}</a>'
    if slug=='adhd-paper-clutter' and idx==6:
        return f'<a class="pick-task" href="/en/guides/body-doubling-with-a-friend/#activity">Ask a friend to keep you company while you sort {ARROW}</a>'
    if slug=='clear-a-cluttered-nightstand' and idx==0:
        return f'<a class="pick-task" href="/en/guides/get-dishes-back-to-the-kitchen/#activity">Get the cups back to the kitchen {ARROW}</a>'
    if slug=='pack-your-work-bag-the-night-before' and idx==2:
        return f'<a class="pick-task" href="/en/guides/get-out-the-door-on-time/#departure-clock">Work out when to leave tomorrow {ARROW}</a>'
    if slug=='five-minute-guest-reset' and idx==10:
        return f'<a class="pick-task" href="/en/guides/body-doubling-with-a-friend/#activity">Invite a friend to keep you company while you tidy {ARROW}</a>'
    if slug=='start-a-blank-journal-page' and idx==11:
        return f'<a class="pick-task" href="/en/guides/journal-prompts-for-a-busy-mind/#activity">Pick a question for your next entry {ARROW}</a>'
    if slug=='study-after-work' and idx==3:
        return f'<a class="pick-task" href="/en/guides/how-long-to-set-a-study-timer/#study-clock">Set a timer for tonight’s assignment {ARROW}</a>'
    if slug=='get-out-the-door-on-time' and idx==2:
        return f'<a class="pick-task" href="/en/checklists/morning-routine/#activity">Plan the steps before you leave {ARROW}</a>'
    if slug==LAUNDRY and idx==1:
        return wash_plan()
    if slug==PHONE and 1<=idx<=3:
        return f'<button class="pick-task" data-task="{idx}" hidden>Try this desk setup {ARROW}</button>'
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
    from .locale import strings
    lang=p.get('lang','en')
    t=strings(lang)
    prompts=[q for _,group in p.get('prompts',[]) for q in group]
    def paragraph(part):
        if p['slug']=='adhd-forgetting-to-reply-to-texts' and part.startswith('“') and part.endswith('”'):
            return (f'<div class="reply-example"><p>“<span>{e(part[1:-1])}</span>”</p>'
                    '<button type="button" aria-live="polite" hidden>Copy reply</button></div>')
        question = next((q for q in prompts if part.startswith(q)),None)
        if question:
            return f'<p class="prompt-example"><strong>{e(question)}</strong>{e(part[len(question):])}</p>'
        return f'<p>{e(part)}</p>'
    for i,s in enumerate(p['sections']):
        paragraphs=''.join(paragraph(part.strip()) for part in s['body'].split('\n\n') if part.strip())
        blocks.append(f'<section id="part-{i+1}"><h2>{e(s["heading"])}</h2>{paragraphs}{middle(p,i)}</section>')
        if i==len(p['sections'])//2:
            blocks.append(f'<aside class="tip"><img loading="lazy" src="/assets/mascot-tail-poster.png" width="95" height="95" alt=""><p>{e(p["tip"])}</p></aside>')
    if p.get('key',p['slug'])==BUDDY:
        blocks.append(checklist(p,'Before you call' if lang=='en' else t['mylist'],lang=lang))
    qs = [dict(question=p['question'],answer=p['answer'])]+p['faqs']
    questions = ''.join(f'<details><summary>{e(item["question"])}</summary><p>{e(item["answer"])}</p></details>' for item in qs)
    blocks.append(f'<section class="qa"><h2>{t["qa"]}</h2>{questions}</section>')
    if p['sources']:
        citations=''.join(f'<a href="{e(s["url"])}">{e(s["label"])} ↗</a>' for s in p["sources"])
        blocks.append(f'<section class="sources" id="sources"><h2>{t["sources"]}</h2>{citations}</section>')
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
