# -*- coding: utf-8 -*-
"""Дополнительная проверка собранных уроков: python lint.py a1  — подсказки, повторы слов, длина образцов, сбалансированность ответов."""
import sys, json, glob, os, re, collections
sys.stdout.reconfigure(encoding='utf-8')
D = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..', 'static', 'course')
terms, pos, seen, words = {}, collections.Counter(), {}, []
for f in sorted(glob.glob(os.path.join(D, sys.argv[1] + 'w*.json'))):
    L = json.load(open(f, encoding='utf-8')); i = L['id']
    n = 0
    for s in L['steps']:
        t = s['type']
        for it in s.get('items', s.get('questions', [])):
            n += t not in ('vocab',)
            q = it.get('q') or it.get('ru') or it.get('answer') or it.get('en') or ''
            if t != 'vocab':
                if q in seen and '___' in q: print(i, 'повтор задания из', seen[q], q)
                seen[q] = i
            if 'options' in it: pos[(len(it['options']), it['answer'])] += 1
            if t == 'gap':
                m = re.search(r'___ \(([a-zA-Z])…\)', it['q'])
                if m:
                    for a in it['answers']:
                        if a[0].lower() != m.group(1).lower(): print(i, 'буква', q, a)
                if re.search(r'___\(', it['q']): print(i, 'нет пробела', q)
            if t in ('translate', 'choose', 'gap', 'transform') and not it.get('explain'): print(i, 'нет пояснения', q)
            for a in it.get('answers', []):
                for b in (a if isinstance(a, list) else [a]):
                    if re.search('[А-Яа-я]', b): print(i, 'кириллица в ответе', b)
            if t == 'translate':
                for a in it['answers']:
                    if a[-1] not in '.?!': print(i, 'нет точки', a)
                    if (a[-1] == '?') != (it['ru'].split(' (')[0].strip()[-1] == '?'): print(i, 'знак вопроса', it['ru'], a)
            if t == 'order' and (it['answer'][-1] == '?') != (it['ru'][-1] == '?'): print(i, 'знак', it)
        if t == 'text': words.append((i, len(s['text'].split())))
        if t == 'write':
            k = len(re.findall(r"[A-Za-z'’-]+", s['model']))
            if not s['min'] <= k <= s['max']: print(i, f'образец {k} слов, а нужно {s["min"]}-{s["max"]}')
        for h in re.findall(r'<(/?)(\w+)>', s.get('html', '')):
            if h[1] not in ('p','b','i','ul','ol','li','table','tr','th','td','br'): print(i, 'тег', h)
        for tag in ('p','b','i','table','tr','td','th','ul','li'):
            if s.get('html','').count(f'<{tag}>') != s.get('html','').count(f'</{tag}>'): print(i, 'не закрыт', tag)
    for c in [x for s in L['steps'] if s['type'] == 'vocab' for x in s['items']] + L.get('cards', []):
        k = c['term'].lower()
        if k in terms: print(i, f'«{c["term"]}» уже в', terms[k])
        terms[k] = i
        for e in c['examples']:
            if k not in e['en'].lower(): print(i, f'«{c["term"]}» нет в «{e["en"]}»')
        if len(c['examples']) < 2: print(i, 'один пример', c['term'])
print('слов и фраз в карточки:', len(terms), '· место верного ответа', dict(sorted(pos.items())), '· слов в текстах', words)
