"""Translated controls for the eight original guides."""
from html import escape as e
from .render import ARROW, icon, checklist, widget
from .stories import SHOWER, FINCH, TASK, BUDDY, STUDY, LAUNDRY, PHONE, RESTART, choices, switches
from .locale import strings

def timer(t):
    parts=t['clock'].split('/')
    control=t['control'].split('/')
    labels=dict(zip(['Focus timer','Focus duration','Time remaining'],parts))
    labels.update({'Ready for a little focus time?':t['status'].split('/')[0],
        'Start':control[0], 'Reset':control[1], '5 min break':control[2],
        'Keep this page open. The timer ends quietly. Picking another duration resets the clock.':t['notice'],
        'Enable JavaScript to start the timer.':t['nojs']})
    html=widget('puppy-focus-timer')
    for src,dst in labels.items():
        html=html.replace('>'+src+'<','>'+e(dst)+'<').replace('aria-label="'+src+'"','aria-label="'+e(dst)+'"')
    for n in (5,15,25,45):
        html=html.replace(f'>{n} min<',f'>{n} {t["minute"]}<')
    return f'<div id="study-clock" data-control="{t["control"]}" data-status="{t["status"]}">{html}</div>'

def invite(t):
    quotes=''.join(f'<p class="invitation" data-invite="{n}"{"" if n==0 else " hidden"}>{e(t["inv"+str(n+1)])}</p>' for n in range(3))
    return f'''<section class="invite widget"><h2>{t['ask']}</h2>
    {switches(t['inv'].split('/'),t['ask'],'inv-tabs')}<div aria-live="polite">{quotes}</div>
    <button class="primary" id="copy-invite" hidden>{t['copy']} {ARROW}</button>
    <span class="fine" role="status" id="copied" data-success="{t['copied']}" data-fallback="{t['selected']}"></span></section>'''

def activity(p):
    key,lang=p['key'],p['lang']
    t=strings(lang)
    def plan(name):
        title,*steps=t[name+'Steps'].split('/')
        return t[name],title,steps
    if key==SHOWER:
        return choices([(t['quick'],t['quick'],p['steps']),(t['hair'],t['hair'],p['hairSteps'])],t['mylist'],lang)
    if key==TASK:
        return choices([plan(k) for k in ('mug','study','mail','job')]+[(t['other'],t['mylist'],p['steps'])],t['pick'],lang)
    if key==PHONE:
        return choices([(t['basics'],t['study'],p['steps'])]+[plan(k) for k in ('reading','lookup','calls')],t['study'],lang)
    if key==BUDDY:
        return invite(t)
    options=''
    if key==RESTART:
        a,b=t['example'].split('/')
        options=f'''<div class="next-try" hidden>
         <label>{t['when']}<input maxlength="70" id="habit-when" placeholder="{a}" autocomplete="off"></label>
         <label>{t['what']}<input maxlength="70" id="habit-what" placeholder="{b}" autocomplete="off"></label>
         <p class="fine">{t['private']}</p></div><p class="try-print"></p>'''
    return checklist(p,t['mylist'],options=options,lang=lang)

def washer(t):
    labels=t['fields'].split('/')
    fields=[('finish-by','time','17:00'),('wash-min','number','45'),('dry-min','number','50')]
    inputs=''
    for name,(ident,kind,value) in zip(labels,fields):
        bounds=' min="1" max="720" inputmode="numeric"' if kind=='number' else ''
        inputs+=f'<label>{name}<input id="{ident}" type="{kind}" value="{value}"{bounds} required></label>'
    result=' · '.join(f'{label} {time}' for label,time in zip(t['washOut'].split('/'),['15:00','15:45','16:40']))
    return f'''<div class="widget wash-plan" id="wash-plan" data-ago="{t["ago"]}" data-error="{t["error"]}" data-labels="{t["washOut"]}">
       <h3>{t['wash']}</h3><p class="fine">{t['washHint']}</p><div class="wash-fields" hidden>{inputs}</div>
       <output for="finish-by wash-min dry-min" aria-live="polite" aria-atomic="true">{result}</output></div>'''

def gallery(t):
    links=''.join(f'<a href="/assets/reading-{slug}.png" data-shot="{name}">{name} ↗</a>'
                  for slug,name in zip(('garden','focus','campfire'),t['gallery'].split('/')))
    return f'''<aside class="gallery"><img src="/assets/icon-checklist.png" width="82" height="82" alt="" loading="lazy">
       <div><strong>{t['closer']}</strong><p class="fine">{t['screens']}</p><div class="gallery-links">{links}</div></div></aside>
       <dialog id="gallery"><form method="dialog"><button type="submit" aria-label="{t["close"]}" autofocus>×</button></form><img alt=""></dialog>'''

def middle(p,i):
    t=strings(p['lang'])
    key=p['key']
    if key==LAUNDRY and i==1:
        return washer(t)
    if key==FINCH and i==0:
        return gallery(t)
    if key==BUDDY and i==0:
        phases=zip([2,11,2],t['phases'].split('/'),t['phaseTips'].split('/'))
        cells=''.join(f'<a href="#part-{n+2}"><b>{m} {t["minute"]}</b><strong>{name}</strong><span>{hint}</span></a>'
                      for n,(m,name,hint) in enumerate(phases))
        return f'''<figure id="timeline" class="mini-chart"><figcaption>{t['together']}</figcaption>
        <div class="track" aria-hidden="true"><i></i><i></i><i></i></div><div class="phases">{cells}</div></figure>'''
    if key==STUDY and i<4:
        m=(5,15,25,45)[i]
        return f'<button class="pick-time" data-clock="{m}" hidden>{icon("tools")} {m} {t["minute"]} {ARROW}</button>'
    names={PHONE:['reading','lookup','calls'],TASK:['mug','study','mail','job'],SHOWER:['hair']}.get(key,[])
    if 1<=i<=len(names):
        return f'<button class="pick-task" data-task="{i-1 if key==TASK else i}" hidden>{icon("checklists")} {t[names[i-1]]} {ARROW}</button>'
    return ''
