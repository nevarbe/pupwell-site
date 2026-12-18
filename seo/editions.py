"""Reviewed articles and the URL pairs available in the two library languages."""
from html import escape as e
from datetime import date as calendar_date
import re
from .render import load, icon, ARROW, HUB, checklist
from .stories import switches, choices, prose

MORNING = 'morning-routine'
PROMPTS = 'journal-prompts-for-a-busy-mind'
TRACKER = 'habit-tracking-without-streaks'

# Stable English key, scene name, character, publication date, related English articles.
FEATURES = {
    MORNING: ('morning', 'wave', '2026-12-18', ['adhd-shower-routine', TRACKER, 'finish-a-load-of-laundry']),
    PROMPTS: ('prompts', 'notes', '2026-12-18', ['start-a-task-when-overwhelmed', 'restart-a-habit-after-a-break', MORNING]),
    TRACKER: ('tracker', 'tail', '2026-12-18', ['restart-a-habit-after-a-break', MORNING, PROMPTS]),
}
HUBS = {'en': HUB, 'de': '/de/ressourcen/'}
FOLDERS = {'de': {'guides':'ratgeber','checklists':'checklisten','tools':'tools','compare':'vergleich'}}
LABELS = {'de': {'guides':'Ratgeber','checklists':'Checklisten','tools':'Gratis-Tools','compare':'Vergleiche'}}

def editions(legacy):
    """Only registered pairs can reach the sitemap. Never publish a fallback as a translation."""
    result = {lang:{} for lang in HUBS}
    for key,(scene,mascot,date,related) in FEATURES.items():
        paths = {}
        for lang in result:
            p = load(f'features/{key}/{lang}.json')
            kind,slug = p['kind'],p['slug']
            if not re.fullmatch(r'[a-z0-9]+(-[a-z0-9]+)*',slug) or (lang=='en' and key!=slug):
                raise ValueError(f'Unexpected article slug {slug}')
            if not all(0 <= idx < len(p['sections']) for _,idx in p['jump']):
                raise ValueError(f'Broken section link in {slug}')
            folder = kind if lang=='en' else FOLDERS[lang][kind]
            paths[lang] = f'/{lang}/{folder}/{slug}/'
            p.update(key=key,lang=lang,scene=scene,mascot=mascot,date=date,path=paths[lang],alternates=paths)
            result[lang][key] = p
    result['en'].update(legacy)
    for lang,pages in result.items():
        for key,p in pages.items():
            if key in FEATURES:
                p['related'] = (FEATURES[key][3] if lang=='en' else
                    [other for other in pages if other!=key][:3])
    return result

def scene(p):
    return f'''<div class="scene scene-{p['scene']}" aria-hidden="true">
    <img class="layer-0" src="/assets/reading-{p['scene']}.svg" alt="" draggable="false">
    <img class="layer-1" src="/assets/mascot-{p['mascot']}-poster.png" alt="" draggable="false"></div>'''

def week(de):
    days = ('Mo Di Mi Do Fr Sa So' if de else 'Mon Tue Wed Thu Fri Sat Sun').split()
    name = 'Gewohnheit' if de else 'Habit'
    weeks = []
    for i in range(1,4):
        buttons = ''.join(f'<label><span>{day}</span><input type="checkbox" aria-label="{name} {i} · {day}"></label>' for day in days)
        weeks.append(f'''<fieldset><legend class="sr-only">{name} {i}</legend>
        <div class="habit-title"><input type="text" maxlength="60" aria-label="{name} {i}" placeholder="{name} {i}" autocomplete="off">
        <strong class="print-name">{name} {i}</strong><output aria-live="polite">0</output></div>
        <div class="seven">{buttons}</div></fieldset>''')
    title = 'Meine Woche' if de else 'My week'
    hint = ('Trag bis zu drei Gewohnheiten ein. Setz ein Häkchen für jeden Tag, an dem du dabei warst. Die Einträge bleiben nur in diesem Tab. Speichere vor dem Schließen ein PDF.' if de else 'Name up to three habits. Tap a day to mark it. Entries stay in this tab, so print or save a PDF before you leave.')
    return f'''<section class="week widget"><h2>{title}</h2><p class="fine">{hint}</p>
        {''.join(weeks)}<button type="button" class="print-week primary" hidden>{'Drucken oder als PDF speichern' if de else 'Print or save PDF'}</button></section>'''

def prompt_picker(p,de):
    groups = p['prompts']
    opts = ''.join(f'<option value="{i}">{e(name)}</option>' for i,(name,_) in enumerate(groups))
    questions = ''.join(f'<span data-category="{i}"{"" if i==0 and j==0 else " hidden"}>{e(q)}</span>'
                        for i,(_,group) in enumerate(groups) for j,q in enumerate(group))
    sheet = ''.join(f'<section><h3>{e(topic)}</h3><ul>'+''.join(f'<li>{e(q)}</li>' for q in items)+'</ul></section>' for topic,items in groups)
    return f'''<section class="prompt-picker widget"><h2>{'Eine Frage für dich' if de else 'A question for you'}</h2>
    <label hidden>{'Thema' if de else 'Topic'}<select>{opts}</select></label>
    <p aria-live="polite">{questions}</p><button type="button" class="primary" hidden>{'Nächste Frage' if de else 'Another prompt'} {ARROW}</button>
    <button class="print-questions" type="button" hidden>{'Alle 21 Fragen drucken' if de else 'Print all 21 prompts'}</button></section>
    <div class="all-prompts">{sheet}</div>'''

def activity(p,de):
    if 'plans' in p:
        return choices(p['plans'],'Zeit am Morgen' if de else 'Time available',lang=p['lang'])
    if p['key']==TRACKER:
        first = week(de)
        subtitle = 'So geht’s' if de else 'Using the tracker'
    elif 'prompts' in p:
        first = prompt_picker(p,de)
        subtitle = 'Deine erste Notiz' if de else 'Your first entry'
    else:
        first = ''
        subtitle = 'Meine Checkliste' if de else 'My checklist'
    return first+checklist(p,subtitle,lang=p['lang'])

def related_card(p):
    return f'''<a class="entry" href="{p['path']}"><span class="tile">{icon(p['kind'])}</span>
        <span class="info"><span class="meta">{e(p["topic"])}</span><span class="name">{e(p['title'])}</span></span>{ARROW}</a>'''

def article(p,pages):
    lang=p['lang']
    de=lang=='de'
    home,library=('Startseite','Bibliothek') if de else ('Home','Resources')
    toc='Direkt zu' if de else 'Jump to'
    jump=''.join(f'<a href="#part-{idx+1}">{e(label)}</a>' for label,idx in p['jump'])
    mins=round(sum(len(s['body'].split()) for s in p['sections'])/185)+1
    tools = activity(p,de)
    links = ''.join(related_card(pages[key]) for key in p['related'])
    date=calendar_date.fromisoformat(p['date'])
    months = ('Januar Februar März April Mai Juni Juli August September Oktober November Dezember' if de else
              'January February March April May June July August September October November December')
    month = months.split()[date.month-1]
    published = f'{date.day}. {month} {date.year}' if de else f'{month} {date.day}, {date.year}'
    return f'''<nav class="crumb" aria-label="{'Brotkrumennavigation' if de else 'Breadcrumb'}"><a href="/{lang}/">{home}</a> / <a href="{HUBS[lang]}">{library}</a></nav>
    <article class="story edition story-{p['scene']}">
      <header class="story-intro"><div>
        <div class="eyebrow">{icon(p['kind'])} {e(p['topic'])} <i></i> {mins} {'Min. Lesezeit' if de else 'min read'}</div>
        <h1>{e(p['title'])}</h1><p>{e(p['intro'])}</p>
        <nav class="jump" aria-label="{toc}"><div><a class="go-tool" href="#activity">{e(p['action'])} ↓</a>{jump}</div></nav>
      </div>{scene(p)}</header>
      <div class="story-layout">
        <aside class="do-it" id="activity" aria-label="{e(p['action'])}">{tools}</aside>
        <div class="prose">{prose(p)}</div>
      </div>
      <p class="byline">{'Vom Pupwell-Team' if de else 'By the Pupwell team'} · <time datetime="{p['date']}">{published}</time> · <a href="/{lang}/support/">{'Feedback geben' if de else 'Send feedback'}</a> · <a href="#main">{'Nach oben' if de else 'Back to the top'} ↑</a></p>
    </article>
    <section class="related"><div class="heading row"><h2>{'Weiterlesen' if de else 'Keep exploring'}</h2><a href="{HUBS[lang]}">{library} {ARROW}</a></div>
    <div class="more">{links}</div></section>'''
