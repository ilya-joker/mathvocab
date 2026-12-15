"""Аудирование (IELTS-style): сборка записей, разметки и JSON.
python3 -I build.py <src_dir> <out_static_listening_dir> <ogg_dir> [--dry]

src/*.py: TESTS = [dict(id, n, part, week, title, titleRu, topicRu, kindRu, about, speakers={код: (имя, голос Kokoro)},
          script="Код: текст [пауза в секундах]", groups=[...], answers={n: (ответы|буква, цитата[, точно])}, glossary=[(term, ru, пример)])]
В тексте {как показать|как произнести} — например, {BS8 4QT|B, S, eight, four, Q, T}.

Что получается:
- <ogg_dir>/<key>.ogg — вся запись теста одним файлом (ключ = sha1('listening:'+id+текст)[:16]) и каждое предложение
  отдельно (ключ = sha1(предложения)[:16], как у остальных записей: для 🔊 и примеров в карточках), плюс слова глоссария.
  Потом: python3 -I tools/course/pack_audio.py <ogg_dir> static/audio --append
- <out>/index.json — список тестов; <out>/<id>.json — тест с разметкой времени (lines[].segs = [начало, конец, символ от, символ до]).
Голоса: у каждого говорящего свой (американские a*, британские b* — читаются с британским произношением)."""
import sys, os, re, json, hashlib, importlib.util, subprocess, tempfile

src, out, oggdir = sys.argv[1], sys.argv[2], sys.argv[3]
DRY = '--dry' in sys.argv
os.makedirs(out, exist_ok=True); os.makedirs(oggdir, exist_ok=True)
WAVC = '/home/user/listen_wav'; os.makedirs(WAVC, exist_ok=True)
norm = lambda t: re.sub(r'\s+([.,!?])', r'\1', re.sub(r'\s+', ' ', str(t))).strip()
key = lambda t: hashlib.sha1(norm(t).encode('utf-8')).hexdigest()[:16]
MARK = re.compile(r'\{([^|{}]+)\|([^{}]+)\}')
shown = lambda t: MARK.sub(lambda m: m.group(1), t)
spoken = lambda t: MARK.sub(lambda m: m.group(2), t)

tests = []
for f in sorted(os.listdir(src)):
    if f.endswith('.py'):
        spec = importlib.util.spec_from_file_location(f[:-3], os.path.join(src, f)); m = importlib.util.module_from_spec(spec); spec.loader.exec_module(m)
        tests += m.TESTS
tests.sort(key=lambda t: t['n'])
errs = []

def sentences(raw):
    """Предложения строки: [(начало, конец) в raw]. Конец предложения — . ! ? и пробел/конец (4.50 и BS8 не режем)."""
    out, s = [], 0
    for mm in re.finditer(r'[.!?]["”’)]*(?=\s|$)', raw):
        # не резать внутри {показ|речь}
        if any(a.start() < mm.start() < a.end() for a in MARK.finditer(raw)): continue
        e = mm.end()
        if raw[s:e].strip(): out.append((s, e))
        s = e
    if raw[s:].strip(): out.append((s, len(raw)))
    res = []
    for a, b in out:
        while raw[a] == ' ': a += 1
        res.append((a, b))
    return res

def shown_pos(raw, i):
    """Позиция в показываемом тексте для позиции i в raw."""
    return len(shown(raw[:i]))

KK = None
def tts(text, voice):
    global KK
    lang = 'en-gb' if voice.startswith('b') else 'en-us'
    h = hashlib.sha1((voice + '|' + text).encode()).hexdigest()[:20]
    p = os.path.join(WAVC, h + '.wav')
    if not os.path.exists(p):
        if KK is None:
            from kokoro_onnx import Kokoro
            KK = Kokoro('/home/user/tts/kokoro-v1.0.onnx', '/home/user/tts/voices-v1.0.bin')
        import soundfile as sf
        s, sr = KK.create(text, voice=voice, speed=1.0, lang=lang)
        sf.write(p, s, sr)
    return p

def to_ogg(wav, dst):
    if not os.path.exists(dst):
        subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', wav, '-ac', '1', '-c:a', 'libopus', '-b:a', '32k', dst], check=True)

index = []
for T in tests:
    tid = T['id']
    sp = T['speakers']
    lines = []
    for ln in T['script'].strip().split('\n'):
        ln = ln.strip()
        if not ln: continue
        mm = re.match(r'^([A-Z]): (.*?)(?:\s*\[(\d+)\])?$', ln)
        if not mm or mm.group(1) not in sp: errs.append(f'{tid}: bad line {ln[:50]}'); continue
        lines.append({'s': mm.group(1), 'raw': mm.group(2), 'pause': int(mm.group(3) or 0)})
    # --- вопросы
    nums = []
    for g in T['groups']:
        a, b = g['q']
        nums += list(range(a, b + 1))
        if g['type'] == 'notes':
            ph = [int(x) for x in re.findall(r'\{(\d+)\}', g['body'])]
            if ph != list(range(a, b + 1)): errs.append(f'{tid}: placeholders {ph} != {a}-{b}')
        elif g['type'] == 'mcq':
            if [i[0] for i in g['items']] != list(range(a, b + 1)): errs.append(f'{tid}: mcq numbers')
        elif g['type'] in ('match', 'map'):
            if [i[0] for i in g['items']] != list(range(a, b + 1)): errs.append(f'{tid}: match numbers')
        elif g['type'] == 'two':
            if b != a + 1: errs.append(f'{tid}: two must be 2 numbers')
    if nums != list(range(1, 11)): errs.append(f'{tid}: numbers {nums}')
    # --- ответы → строка и место в тексте
    answers = {}
    for n, v in T['answers'].items():
        acc, quote = v[0], v[1]
        exact = len(v) > 2 and v[2]
        hits = [(i, shown(l['raw']).find(quote)) for i, l in enumerate(lines) if quote in shown(l['raw'])]
        if len(hits) != 1: errs.append(f'{tid} q{n}: quote found {len(hits)}× «{quote}»'); continue
        li, at = hits[0]
        g = next(g for g in T['groups'] if g['q'][0] <= n <= g['q'][1])
        if g['type'] == 'notes':
            if not isinstance(acc, list): errs.append(f'{tid} q{n}: need list'); continue
            if not exact and not any(re.search(r'(?<![A-Za-z0-9])' + re.escape(x.lower()) + r'(?![A-Za-z0-9])', quote.lower()) for x in acc) and not any(ch.isdigit() for ch in acc[0]):
                errs.append(f'{tid} q{n}: answer {acc} not in quote «{quote}»')
            answers[str(n)] = {'a': acc, 'exact': bool(exact), 'line': li, 'at': [at, at + len(quote)]}
        else:
            opts = g['options'] if g['type'] in ('match', 'two', 'map') else None
            letters = [o[0] for o in opts] if g['type'] == 'match' else (list(opts) if g['type'] == 'map' else
                       [chr(65 + i) for i in range(len(opts) if g['type'] == 'two' else len(next(i for i in g['items'] if i[0] == n)[2]))])
            if acc not in letters: errs.append(f'{tid} q{n}: letter {acc} not in {letters}')
            answers[str(n)] = {'a': acc, 'line': li, 'at': [at, at + len(quote)]}
    groups = []
    for g in T['groups']:
        gg = dict(g); gg['q'] = list(g['q'])
        if 'items' in gg: gg['items'] = [list(i) for i in gg['items']]
        if 'options' in gg and g['type'] == 'match': gg['options'] = [list(o) for o in g['options']]
        groups.append(gg)
    # --- озвучка
    full_key = key('listening:' + tid + '\n' + T['script'])
    clips = {}   # key -> wav
    segs_all, t = [], 0.0
    pieces = []
    import soundfile as sf
    sr = 24000
    for i, l in enumerate(lines):
        voice = sp[l['s']][1]
        segs = []
        for a, b in sentences(l['raw']):
            raw = l['raw'][a:b]
            st, sp_ = shown(raw), spoken(raw)
            if DRY:
                dur = len(sp_.split()) / 2.6
            else:
                w = tts(sp_, voice)
                data, sr = sf.read(w, dtype='float32')
                pieces.append(data); dur = len(data) / sr
                clips.setdefault(key(st), w)
            segs.append([round(t, 2), round(t + dur, 2), shown_pos(l['raw'], a), shown_pos(l['raw'], b)])
            t += dur
            gap = 0.3
            if (a, b) == sentences(l['raw'])[-1]:
                gap = 0.9 if l['s'] == 'N' else 0.55
            if not DRY:
                import numpy as np
                pieces.append(np.zeros(int(gap * sr), dtype='float32'))
            t += gap
        l['segs'] = segs
    if not DRY:
        import numpy as np
        tmp = os.path.join(tempfile.mkdtemp(), 'full.wav')
        sf.write(tmp, np.concatenate(pieces), sr)
        to_ogg(tmp, os.path.join(oggdir, full_key + '.ogg'))
        for k, w in clips.items(): to_ogg(w, os.path.join(oggdir, k + '.ogg'))
    gloss = []
    for term, ru, ex in T['glossary']:
        if not DRY:
            for txt in (term, ex):
                k = key(txt)
                if k not in clips: to_ogg(tts(txt, 'af_heart'), os.path.join(oggdir, k + '.ogg'))
        if term.lower() not in ex.lower(): errs.append(f'{tid}: glossary «{term}» not in its example')
        gloss.append({'term': term, 'translation': ru, 'example': {'en': ex, 'ru': ''}})
    data = {
        'id': tid, 'n': T['n'], 'part': T['part'], 'week': T['week'], 'title': T['title'], 'titleRu': T['titleRu'],
        'topicRu': T['topicRu'], 'kindRu': T['kindRu'], 'about': T['about'],
        'speakers': {k: {'name': v[0], 'voice': v[1]} for k, v in sp.items()},
        'audio': full_key, 'duration': round(t, 1),
        'lines': [{'s': l['s'], 't': shown(l['raw']), 'pause': l['pause'], 'segs': l['segs']} for l in lines],
        'groups': groups, 'answers': answers, 'glossary': gloss,
    }
    json.dump(data, open(os.path.join(out, tid + '.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    words = sum(len(shown(l['raw']).split()) for l in lines if l['s'] != 'N')
    index.append({'id': tid, 'n': T['n'], 'part': T['part'], 'week': T['week'], 'title': T['title'], 'titleRu': T['titleRu'],
                  'topicRu': T['topicRu'], 'kindRu': T['kindRu'], 'about': T['about'], 'duration': round(t, 1),
                  'speakers': len(sp) - 1, 'words': words})
    print(f"{T['n']} {tid}: {round(t)} s, {words} words, {len(lines)} lines", flush=True)
json.dump(index, open(os.path.join(out, 'index.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
if errs:
    print('\n'.join('ERR ' + e for e in errs)); sys.exit(1)
print('ok', len(index))
