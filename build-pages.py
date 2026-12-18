"""Build the static Netlify site from shared templates and local translations."""
from collections import Counter
from html import escape
import json
from pathlib import Path
import re
from seo.render import generate

ROOT = Path(__file__).resolve().parent
OUT = ROOT / 'dist'
ORIGIN = 'https://trypupwell.app'
LANGUAGES = {'en': 'English', 'de': 'Deutsch', 'es': 'Español', 'ja': '日本語',
             'fr': 'Français', 'tr': 'Türkçe', 'nl': 'Nederlands', 'pl': 'Polski',
             'pt': 'Português (Brasil)', 'it': 'Italiano'}
HOME_LANGUAGES = {**LANGUAGES, 'ar': 'العربية'}
# Keep short paths for sharing while identifying the regional copy for screen readers.
LOCALE_TAGS = {'pt': 'pt-BR'}
PAGES = {'home': '', 'support': 'support/', 'privacy': 'privacy/', 'terms': 'terms/'}
COUNTRIES = {
    'de': 'DE,AT,LI,CH',
    'es': 'ES,MX,AR,BO,CL,CO,CR,CU,DO,EC,SV,GQ,GT,HN,NI,PA,PY,PE,PR,UY,VE',
    'ja': 'JP',
    'fr': 'FR,MC,GP,GF,MQ,RE,YT,BL,MF,PM,NC,PF,WF',
    'tr': 'TR',
    'nl': 'NL,BE,SR,AW,CW,BQ,SX',
    'pl': 'PL',
    'pt': 'BR,PT,AO,MZ,CV,GW,ST,TL',
    'it': 'IT,SM,VA',
    'ar': 'QA,SA,AE,BH,OM,KW,EG,JO,LB,IQ,PS,SY,YE,MA,DZ,TN,LY,SD,MR',
}


def save(path, data):
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(data.rstrip() + '\n', encoding='utf-8', newline='\n')


def unique_keys(pairs):
    values = dict(pairs)
    if len(values) != len(pairs):
        raise ValueError('Duplicate key in translation')
    return values


def messages(code):
    path = ROOT / 'locales' / (code + '.json')
    return json.loads(path.read_text(encoding='utf-8'), object_pairs_hook=unique_keys)


def validate(code, words, english):
    if words.keys() != english.keys():
        raise ValueError(f'{code}: mismatched keys {words.keys() ^ english.keys()}')
    # Only original tags and link targets can occur in translated rich text.
    for key, text in words.items():
        tags = lambda value: Counter(re.findall(r'<[^>]*>', value))
        if not text.strip() or tags(text) != tags(english[key]):
            raise ValueError(f'{code}: missing copy or changed markup at {key}')


def switcher(code, path, label, available):
    items = []
    for lang, name in available.items():
        current = ' aria-current="page"' if lang == code else ''
        tag = LOCALE_TAGS.get(lang, lang)
        items.append(f'<a href="/{lang}/{path}" hreflang="{tag}" lang="{tag}"{current}>{name}</a>')
    return (f'<details class="languages"><summary aria-label="{escape(label)} · {available[code]}">'
            '<svg aria-hidden="true" viewBox="0 0 24 24" width="17" height="17" fill="none" '
            'stroke="currentColor" stroke-width="1.7"><circle cx="12" cy="12" r="9.5"/>'
            '<ellipse cx="12" cy="12" rx="4.3" ry="9.5"/><path d="M2.5 12h19"/></svg>'
            f'{code.upper()}</summary><div class="language-list" role="group" aria-label="{escape(label)}">'
            + ''.join(items) + '</div></details>')


def metadata(code, path, available):
    tags = [f'<link rel="canonical" href="{ORIGIN}/{code}/{path}">']
    for lang in available:
        tag = LOCALE_TAGS.get(lang, lang)
        tags.append(f'<link rel="alternate" hreflang="{tag}" href="{ORIGIN}/{lang}/{path}">')
    tags.append(f'<link rel="alternate" hreflang="x-default" href="{ORIGIN}/{path}">')
    return '\n'.join(tags)


def render(page, code, strings):
    path = PAGES.get(page, '')
    available = HOME_LANGUAGES if page == 'home' else LANGUAGES
    template = (ROOT / 'templates' / (page + '.html')).read_text(encoding='utf-8')
    def from_catalog(match):
        value = strings[match[2]]
        return '="' + escape(value) + '"' if match[1] else value
    html = re.sub(r'(=")?\{\{(\w+)\}\}(?(1)")', from_catalog, template)
    direction = ' dir="rtl"' if code == 'ar' else ''
    html = html.replace('<html lang="en">', f'<html lang="{LOCALE_TAGS.get(code, code)}"{direction}>')
    # Homepage-only languages link directly to the existing English help and policy pages.
    def localized_link(match):
        lang = code if not match[1] or code in LANGUAGES else 'en'
        return f'href="/{lang}/{match[1]}'
    html = re.sub(r'href="/((?:(?:support|privacy|terms)/)?)(?=["#])', localized_link, html)
    html = re.sub(r'<link rel="canonical"[^>]*>', metadata(code, path, available), html)
    html = html.replace('</header>', switcher(code, path, strings['choose_language'], available) + '</header>')
    html = html.replace('</head>', '<link rel="stylesheet" href="/languages.css?v=2">'
                        '<script defer src="/languages.js?v=2"></script></head>')
    if code == 'ar':
        html = html.replace('</head>', '<link rel="preload" href="/assets/alexandria-ar.woff2" as="font" type="font/woff2" crossorigin>'
                            '<link rel="stylesheet" href="/home-ar.css"></head>')
    if page == 'error':
        html = html.replace('<title>', '<meta name="robots" content="noindex"><title>')
    if page == 'support' and code in ('es','fr','ja'):
        resources = {'es':('/es/recursos/','Ver guías, listas y herramientas gratuitas'),
                     'fr':('/fr/ressources/','Découvrir les guides, listes et outils gratuits'),
                     'ja':('/ja/resources/','無料のガイドやチェックリスト、ツールを見る')}
        path, label = resources[code]
        html = html.replace('</main>', f'<p><a href="{path}">{label}</a></p></main>')
    if code == 'de' and page == 'support':
        html = html.replace('</main>', '<p>Suchst du eine Idee für den Alltag? <a href="/de/ressourcen/">Hier findest du kostenlose Ratgeber und Checklisten.</a></p></main>')
    if code == 'en' and page == 'support':
        topics = '<div class="support-topics">'
        html = html.replace(topics, topics + '''
<details id="android"><summary>How can I get Pupwell on Android?</summary>
<p>If you have a testing invitation, open it on your Android phone with the Google account you shared with us. Join the test, then follow the link to Google Play. If you see an access error, check that the Play Store is using that same account.</p>
<p>Looking for the public Android release? <a href="mailto:hello@trypupwell.app?subject=Pupwell%20on%20Android">Ask us about availability</a>. In the meantime, you can <a href="/en/guides/how-long-to-set-a-study-timer/">try the puppy focus timer</a> in your browser without installing anything.</p></details>
<details id="free"><summary>What can I do in Pupwell for free?</summary>
<p>On iPhone, you can care for your puppy, keep up to five routines active and write journal entries for free. Choose the free option on the Plus screen to continue without starting a trial.</p>
<p>For example, you can track two glasses of water as one routine with a daily target of two. That leaves four slots for other goals. Plus adds unlimited routines, voice journaling and a shared Campfire. Both people need Plus to connect.</p></details>''')
        html = html.replace('</main>', '<p>Looking for a small step to try? <a href="/en/resources/">Browse free tools, printable checklists and guides</a>.</p></main>')
    if '{{' in html or '}}' in html:
        raise ValueError(f'{page} {code}: unresolved markup')
    return html


def redirects():
    rules = ['https://pupwell.netlify.app/* https://trypupwell.app/:splat 301!',
             'https://www.trypupwell.app/* https://trypupwell.app/:splat 301!',
             '/jp /ja/ 301!', '/jp/* /ja/:splat 301!',
             '/pt-br /pt/ 301!', '/pt-br/* /pt/:splat 301!', '',
             '# Only the four unprefixed pages negotiate language.',
             '# Non-English language matches precede country rules. Explicit URLs always win.']
    for path in PAGES.values():
        source = '/' + path
        available = LANGUAGES if path else HOME_LANGUAGES
        localized = [lang for lang in COUNTRIES if lang in available]
        for lang in localized:
            rules.append(f'{source} /{lang}/{path} 302! Language={lang}')
        for lang in localized:
            rules.append(f'{source} /{lang}/{path} 302! Country={COUNTRIES[lang]}')
    rules += ['', '# Existing files take priority over these localized error pages.']
    for lang in LANGUAGES:
        rules.append(f'/{lang}/* /{lang}/404.html 404')
    return '\n'.join(rules)


def main():
    translations = {code: messages(code) for code in HOME_LANGUAGES}
    home_template = (ROOT / 'templates/home.html').read_text(encoding='utf-8')
    home_keys = set(re.findall(r'\{\{(\w+)\}\}', home_template)) | {'choose_language'}
    home_english = {key: translations['en'][key] for key in home_keys}
    for code, strings in translations.items():
        validate(code, strings, translations['en'] if code in LANGUAGES else home_english)
    urls = []
    for code, strings in translations.items():
        pages = PAGES if code in LANGUAGES else {'home': ''}
        for page, path in pages.items():
            doc = render(page, code, strings)
            save(OUT / code / path / 'index.html', doc)
            urls.append(f'  <url><loc>{ORIGIN}/{code}/{path}</loc></url>')
            if code == 'en':
                # Keep English at the original URLs as a static fallback.
                save(OUT / path / 'index.html', doc)
        if code not in LANGUAGES:
            continue
        error = render('error', code, strings)
        save(OUT / code / '404.html', error)
        if code == 'en':
            save(OUT / '404.html', error)
    save(OUT / '_redirects', redirects())
    urls.extend(f'  <url><loc>{ORIGIN}{path}</loc></url>' for path in generate(OUT, ORIGIN, save))
    save(OUT / 'sitemap.xml', '<?xml version="1.0" encoding="UTF-8"?>\n'
         '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
         + '\n'.join(urls) + '\n</urlset>')
    print(f'Built {len(urls)} localized pages, 404 pages and English defaults.')


if __name__ == '__main__':
    main()
