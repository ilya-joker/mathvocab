# -*- coding: utf-8 -*-
"""Проверка готовых уроков: файлы, структура, ответы и озвучка (по тем же правилам, что course.js).
python tools/course/levels/check_audio.py <папка с index.json и уроками> <pack.json> [--list]"""
import sys, os, re, json, hashlib
sys.stdout.reconfigure(encoding='utf-8')
D, P = sys.argv[1:3]
norm = lambda s: re.sub(r'\s+([.,!?])', r'\1', re.sub(r'\s+', ' ', str(s))).strip()
key = lambda t: hashlib.sha1(norm(t).encode()).hexdigest()[:16]
pack = json.load(open(P, encoding='utf-8'))
adir = os.path.dirname(os.path.abspath(P)); sizes = {}
for k, (n, off, ln) in pack.items():
    if n not in sizes: sizes[n] = os.path.getsize(os.path.join(adir, f'pack{n}.bin')) if os.path.exists(os.path.join(adir, f'pack{n}.bin')) else -1
bad_pack = [k for k, (n, off, ln) in pack.items() if off + ln > sizes[n] or ln < 200]
join_short = lambda s: re.sub(r"(\w) '(ll|re|ve|s|d|m)\b", r"\1'\2", s)
spoken = lambda s: re.sub(r'^[^:]*[А-Яа-яЁё][^:]*:\s*', '', re.sub(r'\s*\([^()]*[А-Яа-яЁё][^()]*\)', '', s))
plain = lambda a: norm(re.sub(r'\(([^)]*)\)', r'\1', a))
def has(t):
    t = norm(t)
    if not t: return True
    if ' / ' in t and key(t.replace(' / ', ', ')) in pack: return True
    c = [t, t[0].lower() + t[1:], t[0].upper() + t[1:]]
    if any(key(x) in pack for x in c): return True
    ss = [x.strip() for x in re.findall(r'[^.!?]+[.!?]+["”’)]*|[^.!?]+$', t)]
    if len(ss) > 1 and all(key(x) in pack for x in ss): return True
    w = re.findall(r"[A-Za-z0-9][A-Za-z0-9'’-]*", t)
    return 1 < len(w) <= 8 and all(any(key(x) in pack for x in (y, y.lower(), y[0].upper() + y[1:])) for y in w)
def spoken_all(L):
    for i, s in enumerate(L['steps']):
        T, w = s['type'], f"{L['id']}#{i+1} {s['type']}"
        if T == 'theory':
            for e in s.get('examples', []): yield w, e['en']
            for e in s.get('traps', []): yield w, e['right']
        if T == 'text':
            for p in re.split(r'\n\s*\n', s['text']): yield w, p
        if T == 'speak':
            for p in s.get('phrases', []): yield w, p
        for it in s.get('items', []):
            if T == 'choose' and '___' in it['q']:
                o = it['options'][it['answer']]
                f = join_short(it['q'].replace('___', o, 1)) if o != '—' else norm(it['q'].replace('___', '', 1))
                yield w, spoken(f[:1].upper() + f[1:] if o == '—' else f)
            elif T in ('gap', 'transform'):
                n = it['q'].count('___'); A = [it['answers']] if n == 1 else it['answers']; k = iter(A)
                yield w, spoken(join_short(re.sub(r'___(\s*\([^)]*\))?', lambda m: plain(next(k)[0]), it['q'])))
            elif T == 'order': yield w, it['answer']
            elif T == 'translate': yield w, plain(it['answers'][0])
            elif T == 'dictation': yield w, it['en']
            elif T == 'vocab':
                yield w, it['term']
                for e in it['examples']: yield w, e['en']
    for c in L.get('cards', []):
        yield L['id'] + ' cards', c['term']
        for e in c['examples']: yield L['id'] + ' cards', e['en']
def problems(L):
    for i, s in enumerate(L['steps']):
        w = f"{L['id']}#{i+1} {s['type']}"
        for it in s.get('items', []) + s.get('questions', []):
            if 'options' in it:
                if not 0 <= it['answer'] < len(it['options']): yield f'{w}: номер ответа: {it["q"]}'
                if len(set(it['options'])) != len(it['options']): yield f'{w}: одинаковые варианты: {it["q"]}'
            if s['type'] == 'gap':
                n = it['q'].count('___')
                if n < 1 or (n > 1 and (len(it['answers']) != n or not all(isinstance(a, list) for a in it['answers']))): yield f'{w}: пропуски: {it["q"]}'
            if s['type'] in ('translate', 'transform') and not it['answers']: yield f'{w}: нет ответа'
        if s['type'] == 'text' and not s.get('questions'): yield f'{w}: нет вопросов'
if __name__ == '__main__':
    I = json.load(open(os.path.join(D, 'index.json'), encoding='utf-8'))
    rows = [(w['n'], l) for b in I['blocks'] for w in b['weeks'] for l in w['lessons']]
    rows += [(0, l) for x in I.get('extras', []) for l in x['lessons']] + ([(0, I['diag'])] if I.get('diag') else [])
    print('блоков', len(I['blocks']), '· недель', len({w for w, _ in rows if w}), '· занятий по плану', len(rows), '· не готовы:', [l['id'] for _, l in rows if not l['ready']])
    miss, prob, tot, types, topics, items = [], [], 0, {}, set(), 0
    for w, l in rows:
        f = os.path.join(D, l['id'] + '.json')
        if not os.path.exists(f): prob.append('нет файла ' + l['id']); continue
        L = json.load(open(f, encoding='utf-8')); prob += problems(L)
        if L['id'] != l['id']: prob.append('чужой id в ' + f)
        topics |= {t for t in [L.get('topic')] + [s.get('topic') for s in L['steps']] + [it.get('topic') for s in L['steps'] for it in s.get('items', [])] if t}
        for s in L['steps']:
            types[s['type']] = types.get(s['type'], 0) + 1; items += len(s.get('items', s.get('questions', [])))
        for wh, t in spoken_all(L):
            tot += 1
            if not has(t): miss.append((wh, t))
    print('шаги', types, '· заданий и слов', items)
    print('темы без названия:', sorted(topics - set(I['topics'])), '· темы без занятий:', sorted(set(I['topics']) - topics))
    print(f'озвучка: фраз {tot}, без записи {len(miss)} · битых записей {len(bad_pack)} · пакетов {len(sizes)}, нет файлов: {[n for n, s in sizes.items() if s < 0]}')
    print('проблемы:', prob or 'нет')
    if '--list' in sys.argv: [print('  ', a, '|', b) for a, b in miss]
    else: [print('  ', a, '|', b) for a, b in miss[:15]]
