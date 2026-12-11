"""Validate lesson JSON files: python3 -I validate.py file1.json [file2.json ...]"""
import json, re, sys

TYPES = {'theory', 'choose', 'gap', 'transform', 'translate', 'order', 'vocab', 'text', 'dictation', 'speak', 'write'}
SCORED = {'choose', 'gap', 'transform', 'translate', 'order', 'text', 'dictation'}
ALLOWED_TAGS = {'p', 'b', 'i', 'ul', 'li', 'table', 'tr', 'th', 'td', 'br', 'ol'}


def check(path):
    errs, warn = [], []
    try:
        L = json.load(open(path, encoding='utf-8'))
    except Exception as e:
        return [f'JSON error: {e}'], []
    for k in ('id', 'week', 'kind', 'title', 'steps'):
        if k not in L:
            errs.append(f'missing {k}')
    scored = 0
    for si, st in enumerate(L.get('steps', [])):
        t = st.get('type')
        w = f'step {si} ({t})'
        if t not in TYPES:
            errs.append(f'{w}: unknown type'); continue
        if t == 'theory':
            for tag in re.findall(r'</?([a-zA-Z0-9]+)', st.get('html', '')):
                if tag.lower() not in ALLOWED_TAGS:
                    errs.append(f'{w}: tag <{tag}> not allowed')
            for ex in st.get('examples', []):
                if not ex.get('en'): errs.append(f'{w}: example without en')
        items = st.get('items', st.get('questions', []))
        if t in SCORED:
            scored += len(items)
        for ii, it in enumerate(items):
            iw = f'{w} item {ii}'
            if t == 'choose' or (t == 'text'):
                opts = it.get('options', [])
                if not isinstance(it.get('answer'), int) or not 0 <= it['answer'] < len(opts):
                    errs.append(f'{iw}: bad answer index')
                if len(set(opts)) != len(opts): errs.append(f'{iw}: duplicate options')
            if t in ('gap', 'transform'):
                n = it.get('q', '').count('___')
                a = it.get('answers')
                if n == 0: errs.append(f'{iw}: no ___ in q')
                elif n == 1:
                    if not (isinstance(a, list) and a and all(isinstance(x, str) for x in a)):
                        errs.append(f'{iw}: answers must be list of strings')
                else:
                    if not (isinstance(a, list) and len(a) == n and all(isinstance(x, list) and x for x in a)):
                        errs.append(f'{iw}: {n} gaps need list of {n} lists')
                if t == 'transform' and not (it.get('key') and it.get('pre')):
                    errs.append(f'{iw}: transform needs pre and key')
                if t == 'transform':
                    for ans in a or []:
                        if isinstance(ans, str) and it.get('key', '').lower() not in ans.lower():
                            errs.append(f'{iw}: answer "{ans}" lacks key word')
            if t == 'translate':
                if not it.get('ru') or not it.get('answers'): errs.append(f'{iw}: needs ru and answers')
            if t == 'order' and len(it.get('answer', '').split()) < 3: errs.append(f'{iw}: order answer too short')
            if t == 'dictation' and not it.get('en'): errs.append(f'{iw}: needs en')
            if t == 'vocab':
                for k in ('term', 'translation'):
                    if not it.get(k): errs.append(f'{iw}: vocab needs {k}')
                if not it.get('examples'): warn.append(f'{iw}: vocab without examples')
        if t == 'text':
            words = len(st.get('text', '').split())
            if not 200 <= words <= 400: warn.append(f'{w}: text has {words} words')
    for ci, c in enumerate(L.get('cards', [])):
        term = c.get('term', '')
        if not term or not c.get('translation'): errs.append(f'card {ci}: needs term and translation')
        for ex in c.get('examples', []):
            if term.lower() not in ex.get('en', '').lower():
                errs.append(f'card {ci} "{term}": term not literally in example "{ex.get("en")}"')
            if not ex.get('ru'): warn.append(f'card {ci}: example without ru')
        if not c.get('examples'): errs.append(f'card {ci}: no examples')
    if L.get('kind') != 'diag' and scored < 15: warn.append(f'only {scored} scored items')
    return errs, warn + [f'{scored} scored items']


if __name__ == '__main__':
    bad = 0
    for p in sys.argv[1:]:
        e, w = check(p)
        print(('FAIL ' if e else 'OK   ') + p)
        for x in e: print('   ERR ', x)
        for x in w: print('   note', x)
        bad += bool(e)
    sys.exit(1 if bad else 0)
