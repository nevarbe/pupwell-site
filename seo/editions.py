"""Explicitly registered guides. Only real translations enter the sitemap."""
from html import escape as e
from .locale import HUBS, KINDS, FOLDERS, strings, published_date
from . import localized
import re
from .render import load, icon, ARROW, comparison, checklist
from .stories import choices, prose, COVERS, art, STUDY, FINCH, LAUNDRY

MORNING = 'morning-routine'
PROMPTS = 'journal-prompts-for-a-busy-mind'
TRACKER = 'habit-tracking-without-streaks'

BOTTLE = 'remember-your-water-bottle'
REFOCUS = 'refocus-after-an-interruption'
DISHES = 'get-dishes-back-to-the-kitchen'
FIRST_PAGE = 'start-a-blank-journal-page'
EVENING = 'study-after-work'
DEPARTURE = 'get-out-the-door-on-time'
NIGHTSTAND = 'clear-a-cluttered-nightstand'
WORKBAG = 'pack-your-work-bag-the-night-before'
GUESTS = 'five-minute-guest-reset'
WAITING = 'adhd-waiting-mode-before-appointments'
REPLIES = 'adhd-forgetting-to-reply-to-texts'
PAPER = 'adhd-paper-clutter'
SIP = 'adhd-forgetting-to-drink-water'
BEDTIME = 'adhd-tired-but-awake-at-bedtime'
TEN_MINUTES = 'adhd-putting-off-small-tasks'
LUNCH = 'adhd-forgetting-to-eat-lunch'
ALARM = 'adhd-getting-out-of-bed-in-the-morning'
RESET = 'weekly-reset'
GROCERY = 'grocery-list-without-a-meal-plan'
STACK = 'habit-stacking-for-beginners'
WATER = 'water-tracker'
SHIFTS = 'daily-routine-for-shift-workers'
KITCHEN = 'kitchen-closing'
FOREST = 'forest-alternative'
UNPACK = 'unpack-after-a-trip'
WINS = 'notice-small-wins'
WIND_DOWN = 'evening-wind-down'
THREE_GOALS = 'choose-your-first-three-goals'
CARRY_ON = 'carry-on-packing'
STRUCTURED = 'structured-alternative'
REMOTE = 'work-from-home'
PUPPY_TIMER = 'puppy-focus-timer'
APARTMENT = 'first-apartment-chores'
BATHROOM = 'bathroom-cleaning'
HABITICA = 'habitica-alternative'
BACKPACK = 'college-backpack'
BUILDER = 'routine-builder'
MOVING = 'first-week-after-moving'
SITTER = 'pet-sitter-handoff'
DAY_ONE = 'day-one-alternative'
ESSAY = 'break-an-essay-into-steps'
SUNDAY = 'sunday-meal-prep'
GENERATOR = 'journal-prompt-generator'
EPISODES = {SIP: 1, BEDTIME: 2, TEN_MINUTES: 3, LUNCH: 4, ALARM: 5}
EN_ONLY = {ESSAY, SUNDAY, GENERATOR, MOVING, SITTER, DAY_ONE, HABITICA, BACKPACK, BUILDER, PUPPY_TIMER, APARTMENT, BATHROOM, STRUCTURED, REMOTE, WIND_DOWN, THREE_GOALS, CARRY_ON, BOTTLE, REFOCUS, DISHES, FIRST_PAGE, EVENING, DEPARTURE, NIGHTSTAND, WORKBAG, GUESTS,
           WAITING, REPLIES, PAPER, BEDTIME, TEN_MINUTES, LUNCH, ALARM}
PARTIAL = {key: {'en','de','es','ja'} for key in
           (FOREST, UNPACK, WINS, WATER, SHIFTS, KITCHEN, RESET, GROCERY, STACK, SIP)}

# Stable English key, scene name, character, publication date, related English articles.
FEATURES = {
    ESSAY: ('essaydesk', 'notes', '2026-12-30', [EVENING, STUDY, 'body-doubling-with-a-friend']),
    SUNDAY: ('chilipot', 'wave', '2026-12-30', [GROCERY, KITCHEN, RESET]),
    GENERATOR: ('promptjar', 'tail', '2026-12-30', [PROMPTS, FIRST_PAGE, DAY_ONE]),
    MOVING: ('newkeys', 'wave', '2026-12-29', [APARTMENT, BUILDER, DEPARTURE]),
    SITTER: ('visitlist', 'tail', '2026-12-29', [CARRY_ON, UNPACK, GUESTS]),
    DAY_ONE: ('rainyday', 'notes', '2026-12-29', [FIRST_PAGE, PROMPTS, WINS]),
    BUILDER: ('lunchplan', 'notes', '2026-12-28', [MORNING, SHIFTS, PUPPY_TIMER]),
    BACKPACK: ('campusbag', 'wave', '2026-12-28', [STUDY, 'study-without-checking-your-phone', BOTTLE]),
    HABITICA: ('chorequest', 'tail', '2026-12-28', [APARTMENT, TRACKER, FINCH]),
    PUPPY_TIMER: ('puppyclock', 'tail', '2026-12-27', [STUDY, REFOCUS, 'body-doubling-with-a-friend']),
    APARTMENT: ('apartment', 'notes', '2026-12-27', [KITCHEN, LAUNDRY, BATHROOM]),
    BATHROOM: ('washbasin', 'wave', '2026-12-27', [APARTMENT, GUESTS, LAUNDRY]),
    STRUCTURED: ('dayplanner', 'notes', '2026-12-26', [THREE_GOALS, SHIFTS, FOREST]),
    REMOTE: ('morningdesk', 'wave', '2026-12-26', [MORNING, REFOCUS, THREE_GOALS]),
    WIND_DOWN: ('lastchapter', 'tail', '2026-12-25', [BEDTIME, KITCHEN, NIGHTSTAND]),
    THREE_GOALS: ('threecards', 'notes', '2026-12-25', [RESET, STACK, WINS]),
    CARRY_ON: ('seatpocket', 'wave', '2026-12-25', [UNPACK, WORKBAG, DEPARTURE]),
    FOREST: ('forestpool', 'tail', '2026-12-24', [STUDY, 'study-without-checking-your-phone', REFOCUS]),
    UNPACK: ('homecase', 'wave', '2026-12-24', [LAUNDRY, WORKBAG, PAPER]),
    WINS: ('winflag', 'notes', '2026-12-24', [TRACKER, PROMPTS, STACK]),
    WATER: ('waterlog', 'tail', '2026-12-23', [SIP, BOTTLE, TRACKER]),
    SHIFTS: ('shiftbag', 'notes', '2026-12-23', [DEPARTURE, WORKBAG, RESET]),
    KITCHEN: ('kitchennight', 'wave', '2026-12-23', [DISHES, GROCERY, MORNING]),
    RESET: ('weekboard', 'notes', '2026-12-22', [GROCERY, WORKBAG, MORNING]),
    GROCERY: ('market', 'wave', '2026-12-22', [SUNDAY, RESET, LUNCH, DISHES]),
    STACK: ('sketch', 'tail', '2026-12-22', [TRACKER, MORNING, 'restart-a-habit-after-a-break']),
    SIP: ('sip', 'tail', '2026-12-21', [LUNCH, BOTTLE, REFOCUS]),
    BEDTIME: ('submarine', 'tail', '2026-12-21', [ALARM, NIGHTSTAND, FIRST_PAGE]),
    TEN_MINUTES: ('calendarphoto', 'notes', '2026-12-21', ['start-a-task-when-overwhelmed', 'body-doubling-with-a-friend', 'how-long-to-set-a-study-timer']),
    LUNCH: ('lunchbreak', 'wave', '2026-12-21', [SIP, DISHES, WORKBAG]),
    ALARM: ('firstsong', 'wave', '2026-12-21', [MORNING, BEDTIME, DEPARTURE]),
    WAITING: ('waiting', 'tail', '2026-12-21', [DEPARTURE, REFOCUS, 'start-a-task-when-overwhelmed']),
    REPLIES: ('replies', 'wave', '2026-12-21', [REFOCUS, 'body-doubling-with-a-friend', 'study-without-checking-your-phone']),
    PAPER: ('paper', 'notes', '2026-12-21', ['body-doubling-with-a-friend', GUESTS, NIGHTSTAND]),
    NIGHTSTAND: ('nightstand', 'tail', '2026-12-20', [DISHES, 'start-a-task-when-overwhelmed', 'restart-a-habit-after-a-break']),
    WORKBAG: ('workbag', 'notes', '2026-12-20', [DEPARTURE, MORNING, BOTTLE]),
    GUESTS: ('guests', 'wave', '2026-12-20', [DISHES, 'body-doubling-with-a-friend', 'start-a-task-when-overwhelmed']),
    FIRST_PAGE: ('firstpage', 'notes', '2026-12-19', [PROMPTS, 'restart-a-habit-after-a-break', TRACKER]),
    EVENING: ('evening', 'tail', '2026-12-19', ['how-long-to-set-a-study-timer', 'study-without-checking-your-phone', REFOCUS]),
    DEPARTURE: ('departure', 'wave', '2026-12-19', [MORNING, BOTTLE, 'adhd-shower-routine']),
    BOTTLE: ('bottle','wave','2026-12-18',[MORNING, TRACKER, DISHES]),
    REFOCUS: ('refocus','notes','2026-12-18',['study-without-checking-your-phone','how-long-to-set-a-study-timer','start-a-task-when-overwhelmed']),
    DISHES: ('dishes','tail','2026-12-18',['start-a-task-when-overwhelmed','finish-a-load-of-laundry','body-doubling-with-a-friend']),
    MORNING: ('morning', 'wave', '2026-12-18', ['adhd-shower-routine', TRACKER, 'finish-a-load-of-laundry']),
    PROMPTS: ('prompts', 'notes', '2026-12-18', ['start-a-task-when-overwhelmed', 'restart-a-habit-after-a-break', MORNING]),
    TRACKER: ('tracker', 'tail', '2026-12-18', ['restart-a-habit-after-a-break', MORNING, PROMPTS]),
}

def editions(legacy):
    result = {lang:{} for lang in HUBS}
    seen = set()
    for key in [*FEATURES, *legacy]:
        paths = {}
        for lang in result:
            if (lang != 'en' and key in EN_ONLY) or (key in PARTIAL and lang not in PARTIAL[key]):
                continue
            original = lang == 'en' and key in legacy
            # English-only recommendations must not change the source used for translations.
            p = legacy[key].copy() if original else load(f'features/{key}/{lang}.json')
            kind, slug = p['kind'], p['slug']
            if not re.fullmatch(r'[a-z0-9]+(-[a-z0-9]+)*',slug) or (lang=='en' and key!=slug):
                raise ValueError(f'Unexpected article slug {slug}')
            if not original and not all(0 <= idx < len(p['sections']) for _,idx in p['jump']):
                raise ValueError(f'Broken section link in {slug}')
            folder = FOLDERS[lang][KINDS.index(kind)]
            path = f'/{lang}/{folder}/{slug}/'
            if path in seen or (original and path != p['path']):
                raise ValueError(f'Duplicate or changed URL {path}')
            seen.add(path)
            paths[lang] = path
            p.update(key=key,lang=lang,path=path,alternates=paths)
            if key in EPISODES:
                p.update(episode=EPISODES[key],topic=f'Puppy Explains · {EPISODES[key]:03d}')
            if key in FEATURES:
                scene, mascot, date, _ = FEATURES[key]
                if key in PARTIAL and lang != 'en':
                    date = '2026-12-24'
                p.update(scene=scene,mascot=mascot,date=date)
            elif not original:
                p.update(scene=COVERS[key][0], date='2026-12-18')
            result[lang][key] = p
    for lang,pages in result.items():
        for key,p in pages.items():
            candidates = FEATURES[key][3] if key in FEATURES else legacy[key]['related']
            next_up = {BACKPACK:ESSAY, DAY_ONE:GENERATOR,
                       APARTMENT:MOVING, CARRY_ON:SITTER, FIRST_PAGE:DAY_ONE,
                       FINCH:HABITICA, EVENING:BACKPACK, STRUCTURED:BUILDER,
                       STUDY:PUPPY_TIMER, KITCHEN:APARTMENT, 'adhd-shower-routine':BATHROOM,
                       THREE_GOALS:STRUCTURED, SHIFTS:REMOTE,
                       BEDTIME:WIND_DOWN, WINS:THREE_GOALS, UNPACK:CARRY_ON, NIGHTSTAND:BEDTIME, PAPER:TEN_MINUTES, WAITING:LUNCH,
                       'study-without-checking-your-phone':FOREST, LAUNDRY:UNPACK,
                       'restart-a-habit-after-a-break':WINS,
                       RESET:SHIFTS, GROCERY:KITCHEN, STACK:WATER,
                       TEN_MINUTES:RESET, LUNCH:GROCERY, SIP:STACK,
                       WORKBAG:WAITING, 'start-a-task-when-overwhelmed':REPLIES, GUESTS:PAPER,
                       MORNING:BOTTLE, PROMPTS:FIRST_PAGE, TRACKER:DISHES,
                       REFOCUS:EVENING, BOTTLE:DEPARTURE, DEPARTURE:WORKBAG,
                       DISHES:NIGHTSTAND, 'body-doubling-with-a-friend':GUESTS}.get(key)
            if lang != 'en' and WATER in pages:
                suggestions = {SIP:[WATER, STACK, MORNING], WATER:[SIP, TRACKER, STACK],
                               SHIFTS:[RESET, MORNING, STACK], KITCHEN:[GROCERY, RESET, MORNING],
                               FOREST:[STUDY, 'study-without-checking-your-phone', FINCH],
                               UNPACK:[LAUNDRY, RESET, KITCHEN],
                               TRACKER:[STACK, WINS, RESET], MORNING:[SHIFTS, KITCHEN, STACK],
                               PROMPTS:[WINS, RESET, TRACKER]}
                candidates = suggestions.get(key, candidates)
            p['related'] = list(dict.fromkeys(k for k in [next_up,*candidates,*pages] if k in pages and k!=key))[:3]
    return result

def scene(p):
    if p['key'] in COVERS:
        return art(p['key'])
    return f'''<div class="scene scene-{p['scene']}" aria-hidden="true">
    <img class="layer-0" src="/assets/reading-{p['scene']}.svg" alt="" draggable="false">
    <img class="layer-1" src="/assets/mascot-{p['mascot']}-poster.png" alt="" draggable="false"></div>'''

def puppy_timer(p):
    face = '''<div class="puppy-dial">
       <svg viewBox="0 0 100 100" aria-hidden="true">
         <circle cx="50" cy="50" r="46" fill="none" stroke="#e8e3d5" stroke-width="4"/>
         <circle class="remaining" cx="50" cy="50" r="46" fill="none" stroke="currentColor" stroke-width="4"
          transform="rotate(-90 50 50)" pathLength="100" stroke-dasharray="100" stroke-linecap="round"/>
       </svg>
       <span role="timer" aria-label="Time remaining">25:00</span>
    </div>'''
    presets = ''.join(f'<button type="button" data-duration="{n}" aria-pressed="{str(n==25).lower()}">{n}<span class="sr-only"> minutes</span></button>'
                      for n in (5, 10, 15, 25, 45))
    return f'''<section id="puppy-timer" aria-label="Puppy focus timer" tabindex="-1">
      <noscript>Enable JavaScript for the countdown or use the printable session sheet below.</noscript>
      <div class="timer-panel" hidden>
        <div class="puppy-landscape">{scene(p)}{face}</div>
        <div class="timer-controls">
          <strong role="status">Ready when you are</strong>
          <fieldset><legend>Minutes</legend>
            <div class="durations">{presets}
              <input type="text" inputmode="numeric" placeholder="Custom" aria-label="Custom minutes, 1 to 120" autocomplete="off" aria-describedby="duration-error">
            </div>
          </fieldset>
          <div id="duration-error" role="alert" hidden>Enter a whole number from 1 to 120.</div>
          <label>One task (optional)<input type="text" maxlength="90" autocomplete="off" placeholder="Write the first paragraph"></label>
          <div class="timer-actions"><button type="button" class="primary">Start</button><button type="button" class="timer-reset">Reset</button></div>
          <div class="timer-foot">Silent · Keep this tab open · <a href="#activity">Session sheet</a></div>
        </div>
      </div>
    </section>'''

def routine_builder():
    return '''<section id="routine-builder" tabindex="-1" aria-label="Daily routine builder">
      <noscript>Enable JavaScript to calculate times, or print the blank schedule and checklist below.</noscript>
      <div class="routine-editor" hidden>
        <div class="plan-heading"><h2>Build your day</h2>
          <button type="button" id="undo-clear" hidden>Undo clear</button>
          <button type="button" id="clear-plan">Clear</button>
        </div>
        <div class="plan-times">
          <label>Start time<input type="time" id="plan-start" value="12:10" required></label>
          <label>Finish by <small>(optional)</small><input type="time" id="plan-end" value="12:55"></label>
        </div>
        <p class="plan-hint">An earlier finish means the next day. Edit the example or clear it to start fresh.</p>
        <template id="plan-step">
          <li>
            <label>Step <span class="step-no"></span><input type="text" maxlength="48" autocomplete="off" placeholder="What will you do?"></label>
            <label>Min<input type="text" inputmode="numeric" autocomplete="off" aria-describedby="plan-limits"></label>
            <div class="plan-move">
              <button type="button" data-move="up">↑</button><button type="button" data-move="down">↓</button>
              <button type="button" data-move="remove">×</button>
            </div>
          </li>
        </template>
        <ol id="plan-steps"></ol>
        <button type="button" id="add-step">+ Add step</button>
        <p class="plan-hint" id="plan-limits">Up to 8 steps, each 1–240 whole minutes. Leave the name empty to skip a row.</p>
      </div>
      <div class="routine-preview">
        <h2>My daily routine</h2>
        <div id="plan-summary" role="status" aria-atomic="true"></div>
        <ol id="plan-list"></ol>
        <div class="blank-plan"><span>Time</span><span>Step</span><span>Minutes</span></div>
        <div class="plan-actions" hidden>
          <button type="button" class="primary" id="print-plan">Print plan</button>
          <button type="button" id="copy-plan">Copy plan</button>
        </div>
        <div class="plan-hint" id="plan-copy-status" role="status"></div>
        <label id="plan-manual" hidden>Select and copy your plan<textarea rows="6" readonly></textarea></label>
        <p class="plan-hint">Your routine stays on this page. Print or copy it before you leave.</p>
      </div>
    </section>'''

def journal_generator(p):
    groups = p['promptSets']
    options = ''.join(f'<option value="{i}">{e(group["label"])}</option>' for i,group in enumerate(groups))
    cards = []
    for i,group in enumerate(groups):
        for item in group['items']:
            if len(item['prompt']) > 90:
                raise ValueError('Question does not fit the journal worksheet')
            cards.append(f'''<div data-topic="{i}"{' hidden' if cards else ''}>
                <span class="prompt-topic">{e(group["label"])}</span>
                <h2>{e(item["prompt"])}</h2>
                <p><strong>Start with</strong> <span>{e(item["starter"])}</span></p>
                <p><strong>Keep going</strong> <span>{e(item["follow"])}</span></p></div>''')
    return f'''<section id="journal-generator" aria-label="Journal prompt generator">
      <div class="prompt-controls" hidden>
        <label>Choose a topic<select><option value="">Surprise me</option>{options}</select></label>
        <button type="button" id="draw-prompt">Another prompt</button>
      </div>
      <div class="prompt-page">
        <div aria-live="polite" aria-atomic="true">{''.join(cards)}</div>
        <div class="prompt-actions" hidden>
          <button type="button" id="write-prompt">Use this question</button>
          <button type="button" id="copy-prompt">Copy prompt</button>
        </div>
        <p class="prompt-status" role="status"></p>
        <noscript>Try this question on paper. Turn on JavaScript to shuffle topics or copy a prompt.</noscript>
      </div>
    </section>'''

def week(t):
    days = t['days'].split()
    name = t['habit']
    weeks = []
    for i in range(1,4):
        buttons = ''.join(f'<label><span>{day}</span><input type="checkbox" aria-label="{name} {i} · {day}"></label>' for day in days)
        weeks.append(f'''<fieldset><legend class="sr-only">{name} {i}</legend>
        <div class="habit-title"><input type="text" maxlength="60" aria-label="{name} {i}" placeholder="{name} {i}" autocomplete="off">
        <strong class="print-name">{name} {i}</strong><output aria-live="polite">0</output></div>
        <div class="seven">{buttons}</div></fieldset>''')
    title, hint = t['week'], t['weekInfo']
    return f'''<section class="week widget"><h2>{title}</h2><p class="fine">{hint}</p>
        {''.join(weeks)}<button type="button" class="print-week primary" hidden>{t['print']}</button></section>'''

def prompt_picker(p,t):
    groups = p['prompts']
    opts = ''.join(f'<option value="{i}">{e(name)}</option>' for i,(name,_) in enumerate(groups))
    questions = ''.join(f'<span data-category="{i}"{"" if i==0 and j==0 else " hidden"}>{e(q)}</span>'
                        for i,(_,group) in enumerate(groups) for j,q in enumerate(group))
    sheet = ''.join(f'<section><h3>{e(topic)}</h3><ul>'+''.join(f'<li>{e(q)}</li>' for q in items)+'</ul></section>' for topic,items in groups)
    return f'''<section class="prompt-picker widget"><h2>{t['q']}</h2>
    <label hidden>{t['theme']}<select>{opts}</select></label>
    <p aria-live="polite">{questions}</p><button type="button" class="primary" hidden>{t['next']} {ARROW}</button>
    <button class="print-questions" type="button" hidden>{t['allq']}</button></section>
    <div class="all-prompts">{sheet}</div>'''

def departure_clock():
    return '''<section class="widget departure-clock" id="departure-clock">
        <h2>When should I leave?</h2>
        <p class="fine">Enter your arrival time. Include parking and walking in your trip.</p>
        <div class="time-fields" hidden>
          <label>Arrive by<input id="arrival" type="time" value="09:00" required></label>
          <label>Trip (min)<input id="trip" type="number" inputmode="numeric" min="0" max="720" value="32" required></label>
          <label>Extra time (min)<input id="margin" type="number" inputmode="numeric" min="0" max="180" value="8" required></label>
          <label>Get ready (min)<input id="prep" type="number" inputmode="numeric" min="0" max="360" value="40" required></label>
        </div>
        <output for="arrival trip margin prep" aria-live="polite" aria-atomic="true">For a 9 AM arrival with a 32-minute trip, 8 minutes to spare and 40 minutes to get ready, start at 7:40 AM and leave at 8:20 AM.</output>
      </section>'''

def water_log(t):
    return f'''<section class="widget water-log" hidden aria-labelledby="log-title"
        data-remove="{e(t['logRemove'])}" data-entry="{e(t['logEntry'])}" data-error="{e(t['logError'])}">
        <h2 id="log-title">{e(t['logTitle'])}</h2>
        <output for="drink-size drink-unit" aria-live="polite" aria-atomic="true">
          <strong id="water-total">0 mL</strong><span id="water-ounces">0 US fl oz</span>
        </output>
        <form id="drink-form" autocomplete="off">
          <label>{e(t['logAmount'])}<input id="drink-size" type="text" inputmode="decimal" placeholder="250" maxlength="12" required aria-describedby="water-message"></label>
          <label>{e(t['logUnit'])}<select id="drink-unit"><option value="ml">mL</option><option value="oz">US fl oz</option></select></label>
          <button class="primary" type="submit">{e(t['logAdd'])}</button>
        </form>
        <p id="water-message" role="alert" hidden></p>
        <ol id="drink-list" aria-label="{e(t['logEntries'])}" hidden></ol>
        <div class="log-actions" hidden>
          <button type="button" id="drink-clear">{e(t['logClear'])}</button>
          <button type="button" id="drink-print">{e(t['logPrint'])}</button>
        </div>
        <div class="log-confirm" hidden>
          <p>{e(t['logConfirm'])}</p>
          <button type="button" id="drink-keep">{e(t['logKeep'])}</button>
          <button type="button" id="drink-confirm">{e(t['logYes'])}</button>
        </div>
        <p class="fine">{e(t['logHint'])}</p>
      </section>
      <noscript><p>{e(t['logNoJS'])}</p></noscript>'''

def print_lines(title, labels):
    return '<section class="worksheet-lines"><h2>'+e(title)+'</h2>'+''.join(
        f'<p>{e(label)}</p>' for label in labels)+'</section>'

WORKSHEETS = {
    ESSAY: ('My essay plan', ['What to submit and when', 'The question I need to answer', 'My next task and when I’ll do it']),
    SUNDAY: ('My Sunday meal prep', ['Meals and portions', 'What to prep on Sunday', 'Fridge, freezer and next step']),
    GENERATOR: ('My journal entry', ['Question I picked', 'My first line', 'One more detail']),
    MOVING: ('My first week in a new home', ['The moment I want back', 'What I’ll use and where it will live', 'My fallback and when I’ll try again']),
    SITTER: ('My pet sitter handoff', ['Pet, first visit and last visit', 'Meals, daily routine and supplies', 'Who to contact and how to report back']),
    DAY_ONE: ('My iPhone journal test', ['What I want to keep', 'How I’ll find it later', 'Which app and what stays in Day One']),
    HABITICA: ('My chore app test', ['Chore and what makes it due', 'What counts as done and who logs it', 'Where I’ll look next time']),
    BACKPACK: ('My campus day', ['Day, classes and rooms', 'What to bring for a specific class', 'What to turn in, pick up or return']),
    PUPPY_TIMER: ('My focus session', ['Minutes and one task', 'What I got done', 'Where to start next time']),
    APARTMENT: ('Our first week of chores', ['After use · job, person and finish', 'Weekly · day, person and job', 'When supplies run low · trigger, person and next step']),
    BATHROOM: ('My bathroom notes', ['Room, date and time it’s free', 'One extra job or supply to buy', 'What’s left, who and when']),
    STRUCTURED: ('My planner switch test', ['A fixed time and a flexible task', 'What changed and what I moved', 'What I’ll keep in each place']),
    REMOTE: ('My first ten minutes', ['First commitment, time and place', 'First work action and file or tool', 'If interrupted, where I’ll resume']),
    WIND_DOWN: ("Tonight’s full and short versions", ["One loose end and where I’ll resume it", "One pleasure and its stopping cue", "My version for a late night"]),
    THREE_GOALS: ("My goals for today", ["First goal, finish line and time available", "One maintenance goal and its opening", "Optional third goal or a date to reconsider it"]),
    CARRY_ON: ("Where I packed it", ["Reachable during the journey", "In the overhead bag or bottom of my case", "Still in use: what to collect and where"]),
    FOREST: ('My two focus sessions', ['Task and time for each round', 'Forest · work finished and detours', 'Pupwell · work finished and detours']),
    UNPACK: ('My unpacking plan', ['Damp items and where they’re drying', 'Things I need in the morning', 'When I’ll finish and who can help']),
    WINS: ('One win I want to keep', ['What I did', 'The part that took effort', 'How I’ll celebrate']),
    WATER: ('My paper water log', ['Date and time range', 'Amounts and units', 'Total and any estimates']),
    SHIFTS: ('My next shift', ['Start and end with dates', 'Get ready and leave by', 'When I get home']),
    KITCHEN: ('Tonight’s kitchen notes', ['First thing to make tomorrow', 'Food saved and where', 'Who will finish what and when']),
    RESET: ('This week’s three notes', ['What changes this week?', 'Who needs to confirm what?', 'Dinner on the busiest night']),
    GROCERY: ('My grocery list', ['Meals to cover', 'Already at home', 'Buy and how much']),
    STACK: ('My first habit stack', ['After I…', 'I’ll…', 'What I’ll have ready']),
    SIP: ('My next sip', ['A pause I already take', 'Where my drink will be', 'How I’ll refill it']),
    BEDTIME: ('My bedtime handoff', ['A bit of quiet time I want', 'Where my phone will rest', 'What I can save for tomorrow']),
    TEN_MINUTES: ('My five-minute start', ['The job I keep moving', 'What I can change in five minutes', 'Where I’ll pick it up again']),
    LUNCH: ('My lunch fallback', ['When I’ll pause', 'A lunch I can put together now', 'Something ready when plans change']),
    ALARM: ('My first song of the morning', ['The sound I’ll hear', 'My first comfortable movement', 'Where I’ll put my phone']),
    WAITING: ('My time before the appointment', [
        'Time to stop and start getting ready', 'Something I can pause', 'Where I’ll pick up again']),
    REPLIES: ('My reply', [
        'What they asked', 'My shortest honest reply', 'What I’ll follow up on and when']),
    PAPER: ('One paper to act on', [
        'The paper and its deadline', 'My next step and when I’ll take it', 'Where I’ll keep the original']),
    NIGHTSTAND: ('My nightstand layout', [
        'What I reach for from bed', 'What needs an empty spot', 'What gets in the way and where I’ll move it']),
    WORKBAG: ('My work bag for tomorrow', [
        'Only for this shift or meeting', 'Add before I go, and where it is', 'Bring back home']),
    GUESTS: ('A place for company', [
        'Where we’ll sit', 'Where coats and bags can go', 'What I moved and where']),
}

def personal_sheet(p, subtitle):
    title, labels = WORKSHEETS[p['key']] if p['lang']=='en' else p['sheet']
    field = ('<textarea rows="2" maxlength="90" autocomplete="off"></textarea>' if p.get('episode') or p['key'] in {RESET, GROCERY, STACK, WATER, SHIFTS, KITCHEN, FOREST, UNPACK, WINS, WIND_DOWN, THREE_GOALS, CARRY_ON, STRUCTURED, REMOTE, PAPER, PUPPY_TIMER, APARTMENT, BATHROOM, HABITICA, BACKPACK, MOVING, SITTER, DAY_ONE, ESSAY, SUNDAY, GENERATOR}
             else '<input type="text" maxlength="90" autocomplete="off">')
    fields = ''.join(f'<label>{e(label)}{field}</label>' for label in labels)
    notes = f'''<details class="sheet-notes" hidden><summary>{e(title)}</summary>
        <p class="fine">{e(strings(p['lang'])['sheetHint'])}</p>
        {fields}</details>'''
    return print_lines(title, labels) + checklist(p, subtitle, notes=notes, lang=p['lang'])

def activity(p,t):
    if p['key']==BUILDER:
        return checklist(p, 'Before I start', lang=p['lang'])
    if p['key'] in COVERS:
        return localized.activity(p)
    if 'plans' in p:
        return choices(p['plans'],t['available'],lang=p['lang'])
    if p['key']==TRACKER:
        first = week(t)
        subtitle = t['how']
    elif 'prompts' in p:
        first = prompt_picker(p,t)
        subtitle = t['note']
    else:
        first = ''
        subtitle = t['mylist']
    if p['key']==WATER:
        return water_log(t)+personal_sheet(p, t['logPaper'])
    if p['key'] in WORKSHEETS:
        return personal_sheet(p, subtitle)
    if p['lang']=='en':
        if p['key']==DEPARTURE:
            first = departure_clock()
        elif p['key']==FIRST_PAGE:
            first = print_lines('My first entry', ['Date and place', 'One thing that happened', 'A detail I want to keep'])
        elif p['key']==EVENING:
            first = print_lines('Tonight’s assignment', ['When I’ll stop', 'One question I can check', 'Where I’ll pick up next time'])
    return first+checklist(p,subtitle,lang=p['lang'])

def related_card(p):
    return f'''<a class="entry" href="{p['path']}"><span class="tile">{icon(p['kind'])}</span>
        <span class="info"><span class="meta">{e(p["topic"])}</span><span class="name">{e(p['title'])}</span></span>{ARROW}</a>'''

def article(p,pages):
    lang=p['lang']
    t=strings(lang)
    home,library,toc=t['home'],t['library'],t['jump']
    jump=''.join(f'<a href="#part-{idx+1}">{e(label)}</a>' for label,idx in p['jump'])
    mins = round(sum(len(s['body'])/430 if lang=='ja' else len(s['body'].split())/185 for s in p['sections']))+1
    tools = activity(p,t)
    links = ''.join(related_card(pages[key]) for key in p['related'])
    published = f'<time datetime="{p["date"]}">{published_date(p["date"],lang)}</time>'
    if p.get('modified'):
        published += f' · {t["updated"]} <time datetime="{p["modified"]}">{published_date(p["modified"],lang)}</time>'
    focal = localized.timer(t) if p['key']==STUDY else scene(p)
    if p['key']==PUPPY_TIMER:
        focal = puppy_timer(p)
    label = e(p['topic'])
    if p.get('episode'):
        label = f'<a class="series-link" href="{HUBS[lang]}#puppy-explains">{label}</a>'
    target = {GENERATOR:'journal-generator', STUDY:'study-clock', PUPPY_TIMER:'puppy-timer', BUILDER:'routine-builder', FINCH:'comparison', FOREST:'comparison', STRUCTURED:'comparison', HABITICA:'comparison', DAY_ONE:'comparison', LAUNDRY:'wash-plan'}.get(p['key'],'activity')
    table = '<section class="feature-table" id="comparison"><h2>'+t['table']+'</h2>'+comparison(p)+'</section>' if target=='comparison' else ''
    interactive = routine_builder() if p['key']==BUILDER else ''
    if p['key']==GENERATOR:
        interactive = journal_generator(p)
    return f'''<nav class="crumb" aria-label="{t['crumb']}"><a href="/{lang}/">{home}</a> / <a href="{HUBS[lang]}">{library}</a></nav>
    <article class="story edition story-{p['scene']}">
      <header class="story-intro"><div>
        <div class="eyebrow">{icon(p['kind'])} {label} <i></i> {mins} {t['mins']}</div>
        <h1>{e(p['title'])}</h1><p>{e(p['intro'])}</p>
        <nav class="jump" aria-label="{toc}"><div><a class="go-tool" href="#{target}">{e(p['action'])} ↓</a>{jump}</div></nav>
      </div>{focal}</header>{table}{interactive}
      <div class="story-layout">
        <aside class="do-it" id="activity" aria-label="{e(p['action'])}">{tools}</aside>
        <div class="prose">{prose(p)}</div>
      </div>
      <p class="byline">{t['team']} · {published} · <a href="/{lang}/support/">{t['feedback']}</a> · <a href="#main">{t['top']} ↑</a></p>
    </article>
    <section class="related"><div class="heading row"><h2>{t['more']}</h2><a href="{HUBS[lang]}">{library} {ARROW}</a></div>
    <div class="more">{links}</div></section>'''
