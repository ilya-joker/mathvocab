"""Build reading articles JSON + validate. python3 -I build.py <src_dir> <out_dir>
After a rebuild run sentences.py <out_dir>/articles <texts.txt> (1.9.5: sentence offsets for «в карточки» + texts to voice)."""
import sys, os, re, json, importlib.util
src, out = sys.argv[1], sys.argv[2]
os.makedirs(os.path.join(out, 'articles'), exist_ok=True)
norm = lambda t: re.sub(r'\s+([.,!?])', r'\1', re.sub(r'\s+', ' ', str(t))).strip()

INTRO = {
 'cube-maths': 'Как устроен кубик Рубика с точки зрения математики и что такое «число Бога».',
 'spaced-repetition': 'Кривая забывания Эббингауза и почему интервальное повторение работает.',
 'llm-learn': 'Как обучаются большие языковые модели и в чём их ограничения.',
 'progressive-overload': 'Принцип прогрессивной перегрузки — основа роста силы.',
 'speedrunning': 'Зачем спидраннеры ищут баги в играх и как устроено это сообщество.',
 'tolkien-languages': 'Как Толкин создавал Средиземье из придуманных языков.',
 'primes': 'Простые числа: доказательство Евклида и нерешённые гипотезы.',
 'zero-history': 'Как ноль прошёл путь от Вавилона и Индии до Европы.',
 'penicillin': 'Случайное открытие пенициллина и долгий путь к лекарству.',
 'webb-telescope': 'Как телескоп «Джеймс Уэбб» заглядывает в прошлое Вселенной.',
 'chess-computers': 'Как компьютеры от Deep Blue до AlphaZero изменили шахматы.',
 'walking-robots': 'Почему роботам так трудно ходить и как им помогает машинное обучение.',
 'blue-sky': 'Почему небо голубое, а закат красный: рассеяние Рэлея.',
 'protege-effect': 'Эффект протеже: лучший способ выучить что-то — объяснить это другому.',
 'sleep-protein': 'Белок, калории и сон — что на самом деле нужно для восстановления.',
 'slow-travel': 'Медленные путешествия: меньше городов, больше впечатлений.',
 'cliffhanger': 'История клиффхэнгера и эффект Зейгарник.',
 'manga-world': 'Как манга стала глобальным явлением и чем она полезна для изучения языка.',
}
ORDER = ['spaced-repetition','cube-maths','llm-learn','progressive-overload','tolkien-languages','primes','speedrunning',
 'blue-sky','webb-telescope','zero-history','chess-computers','walking-robots','protege-effect','sleep-protein',
 'slow-travel','penicillin','cliffhanger','manga-world']

arts = {}
for f in sorted(os.listdir(src)):
    if f.endswith('.py'):
        spec = importlib.util.spec_from_file_location(f[:-3], os.path.join(src, f)); m = importlib.util.module_from_spec(spec); spec.loader.exec_module(m)
        for a in m.ARTICLES: arts[a['id']] = a
assert sorted(arts) == sorted(ORDER), set(arts) ^ set(ORDER)

errs = []; index = []; keys_texts = []
def has(text, form):
    return re.search(r'(?<![A-Za-z])' + re.escape(form) + r'(?![A-Za-z])', text, re.I)
for aid in ORDER:
    a = arts[aid]
    paras = [norm(p) for p in re.split(r'\n\s*\n', a['text']) if p.strip()]
    text = '\n\n'.join(paras)
    words = len(re.findall(r"[A-Za-z0-9][A-Za-z0-9'’-]*", text))
    if not 300 <= words <= 520: errs.append(f'{aid}: {words} words')
    gl = []
    for (lemma, matches, ru, df, ex_en, ex_ru) in a['glossary']:
        for mt in matches:
            if not has(text, mt): errs.append(f'{aid}: match "{mt}" not in text')
        core = re.sub(r'\b(somebody|something|do something)\b', '', lemma).strip()
        core = re.sub(r'\s+', ' ', core)
        cands = [lemma, core] + matches
        term = next((c for c in cands if c and has(ex_en, c)), None)
        if not term: errs.append(f'{aid}: example for "{lemma}" lacks term/match'); term = lemma
        gl.append({'term': term, 'lemma': lemma, 'match': matches, 'translation': ru, 'definition': df,
                   'example': {'en': ex_en, 'ru': ex_ru}})
        keys_texts += [term, ex_en]
    qs = []
    for (q, opts, ans, ex) in a['questions']:
        if not 0 <= ans < len(opts) or len(set(opts)) != len(opts): errs.append(f'{aid}: bad q {q}')
        qs.append({'q': q, 'options': opts, 'answer': ans, 'explain': ex})
    if not 3 <= len(qs) <= 5: errs.append(f'{aid}: {len(qs)} questions')
    if len({g['term'].lower() for g in gl}) != len(gl): errs.append(f'{aid}: dup terms')
    minutes = max(2, round(words / 100))
    meta = {'id': aid, 'title': a['title'], 'topic': a['topic'], 'topicRu': a['topicRu'], 'emoji': a['emoji'],
            'level': 'B2', 'words': words, 'minutes': minutes, 'intro': INTRO[aid]}
    art = dict(meta, text=text, glossary=gl, questions=qs, tags=['EN Reading', a['topic']])
    json.dump(art, open(os.path.join(out, 'articles', aid + '.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    index.append(meta)
    keys_texts += [a['title']] + paras
json.dump(index, open(os.path.join(out, 'index.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
with open(os.path.join(out, 'audio_texts.txt'), 'w', encoding='utf-8') as fh:
    for t in dict.fromkeys(norm(t) for t in keys_texts): fh.write(t + '\n')
for m in index: print(f"{m['id']:22} {m['words']:4} words {m['minutes']} min")
print('ERRORS:', *errs, sep='\n  ') if errs else print('OK, no errors')
