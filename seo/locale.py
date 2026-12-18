"""Shared strings and routes for the editorial collection."""
import json
from pathlib import Path

TEXT = json.loads((Path(__file__).parent / "library-text.json").read_text(encoding="utf-8"))
HUBS = {'en':'/en/resources/','de':'/de/ressourcen/','es':'/es/recursos/','fr':'/fr/ressources/','ja':'/ja/resources/'}
FOLDERS = {
    'en': ['guides','checklists','tools','compare'],
    'de': ['ratgeber','checklisten','tools','vergleich'],
    'es': ['guias','listas','herramientas','comparativas'],
    'fr': ['guides','listes','outils','comparatifs'],
    'ja': ['guides','checklists','tools','compare']
}
KINDS = tuple(FOLDERS['en'])
LABELS = {lang:{k:TEXT[k][lang] for k in KINDS} for lang in HUBS}

def strings(lang):
    return {k:values[lang] for k,values in TEXT.items()}

def card_key(slug,lang):
    return slug if lang in ('en','de') else lang+'-'+slug

def published_date(value, lang):
    from datetime import date
    day = date.fromisoformat(value)
    if lang=='ja':
        return f'{day.year}年{day.month}月{day.day}日'
    months = {
        'de':'Januar Februar März April Mai Juni Juli August September Oktober November Dezember',
        'es':'enero febrero marzo abril mayo junio julio agosto septiembre octubre noviembre diciembre',
        'fr':'janvier février mars avril mai juin juillet août septembre octobre novembre décembre',
        'en':'January February March April May June July August September October November December'
    }
    month=months[lang].split()[day.month-1]
    return {'de':f'{day.day}. {month} {day.year}', 'fr':f'{day.day} {month} {day.year}',
            'es':f'{day.day} de {month} de {day.year}', 'en':f'{month} {day.day}, {day.year}'}[lang]
