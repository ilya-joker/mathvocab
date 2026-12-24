"""Раздел «6 минут» (1.20.0): сборка выпусков из src/*.py в static/six и озвучка Kokoro.
python build.py <src_dir> <static/six> <ogg_dir> --model <папка с kokoro-v1.0.onnx и voices-v1.0.bin>
python build.py <src_dir> <static/six> <ogg_dir> --dry      без звука, время фраз — примерное
python build.py --pack <ogg_dir> <static/audio>             добавить .ogg в новый packN.bin

EPISODES = [dict(id, n, group (заголовок в списке), icon, topicRu, title, titleRu, about, speakers={M, O, L: (имя, голос Kokoro)}, script="Код: текст", quiz={q, options, a, why},
  questions=[(вопрос, варианты, номер верного, цитата из текста)],
  vocab=[(слово, перевод, определение, фраза из выпуска, предложение с ___, ответ)])]
{как написано|как произнести} — если на письме и вслух по-разному.
M и O — ведущие, L — гость (короткий рассказ в середине). В каждом выпуске свои имена и голоса.
Голос bm_george не использовать.
Ключи записей — как во всём приложении: sha1(текст)[:16]; выпуск целиком — sha1('six:'+id+голоса+текст)[:16]."""
import sys, os, re, json, hashlib, importlib.util, subprocess, tempfile

norm = lambda t: re.sub(r'\s+([.,!?])', r'\1', re.sub(r'\s+', ' ', str(t))).strip()
key = lambda t: hashlib.sha1(norm(t).encode('utf-8')).hexdigest()[:16]
MARK = re.compile(r'\{([^|{}]+)\|([^{}]+)\}')
shown = lambda t: MARK.sub(lambda m: m.group(1), t)
spoken = lambda t: MARK.sub(lambda m: m.group(2), t)


def pack(oggdir, audio):
    idx = json.load(open(os.path.join(audio, 'pack.json'), encoding='utf-8'))
    n = max(int(m.group(1)) for m in (re.match(r'pack(\d+)\.bin$', f) for f in os.listdir(audio)) if m) + 1
    new = [f for f in sorted(os.listdir(oggdir)) if f.endswith('.ogg') and f[:-4] not in idx]
    if not new: print('nothing new'); return
    off = 0
    with open(os.path.join(audio, f'pack{n}.bin'), 'wb') as out:
        for f in new:
            b = open(os.path.join(oggdir, f), 'rb').read()
            out.write(b); idx[f[:-4]] = [n, off, len(b)]; off += len(b)
    json.dump(idx, open(os.path.join(audio, 'pack.json'), 'w', encoding='utf-8'), separators=(',', ':'))
    json.dump(list(idx), open(os.path.join(audio, 'index.json'), 'w', encoding='utf-8'))
    print(f'pack{n}.bin: {len(new)} files, {off} bytes; total keys {len(idx)}')


if sys.argv[1] == '--pack':
    pack(sys.argv[2], sys.argv[3]); sys.exit()

src, out, oggdir = sys.argv[1:4]
DRY = '--dry' in sys.argv
MODEL = None if DRY else sys.argv[sys.argv.index('--model') + 1]
os.makedirs(out, exist_ok=True); os.makedirs(oggdir, exist_ok=True)
WAVC = os.path.join(oggdir, 'wav'); os.makedirs(WAVC, exist_ok=True)
errs, KK = [], None


def sentences(raw):
    res, s = [], 0
    for mm in re.finditer(r'[.!?]["”’)]*(?=\s|$)', raw):
        if any(a.start() < mm.start() < a.end() for a in MARK.finditer(raw)): continue
        res.append((s, mm.end())); s = mm.end()
    if raw[s:].strip(): res.append((s, len(raw)))
    return [(a + len(raw[a:b]) - len(raw[a:b].lstrip()), b) for a, b in res]


def tts(text, voice):
    global KK
    p = os.path.join(WAVC, hashlib.sha1((voice + '|' + text).encode()).hexdigest()[:20] + '.wav')
    if not os.path.exists(p):
        import soundfile as sf
        if KK is None:
            from kokoro_onnx import Kokoro
            KK = Kokoro(os.path.join(MODEL, 'kokoro-v1.0.onnx'), os.path.join(MODEL, 'voices-v1.0.bin'))
        s, sr = KK.create(text, voice=voice, speed=1.0, lang='en-gb' if voice[0] == 'b' else 'en-us')
        sf.write(p, s, sr)
    return p


def to_ogg(wav, k):
    dst = os.path.join(oggdir, k + '.ogg')
    if not os.path.exists(dst):
        subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', wav, '-ac', '1', '-c:a', 'libopus', '-b:a', '32k', dst], check=True)


eps = []
for f in sorted(os.listdir(src)):
    if f.endswith('.py'):
        spec = importlib.util.spec_from_file_location(f[:-3], os.path.join(src, f)); m = importlib.util.module_from_spec(spec); spec.loader.exec_module(m)
        eps += m.EPISODES
eps.sort(key=lambda e: e['n'])

index = []
for E in eps:
    eid, lines, SPK = E['id'], [], E['speakers']
    if set(SPK) != set('MOL'): errs.append(f'{eid}: speakers')
    for ln in filter(None, (x.strip() for x in E['script'].strip().split('\n'))):
        mm = re.match(r'^([A-Z]): (.*)$', ln)
        if not mm or mm.group(1) not in SPK: errs.append(f'{eid}: bad line {ln[:50]}'); continue
        lines.append({'s': mm.group(1), 'raw': mm.group(2)})
    text = [shown(l['raw']) for l in lines]
    qs = []
    for q, opts, a, quote in E['questions']:
        hits = [i for i, t in enumerate(text) if quote in t]
        if len(hits) != 1: errs.append(f'{eid}: quote {len(hits)}x «{quote}»'); continue
        at = text[hits[0]].find(quote)
        if not 0 <= a < len(opts): errs.append(f'{eid}: answer index «{q}»')
        qs.append({'q': q, 'options': opts, 'a': a, 'line': hits[0], 'at': [at, at + len(quote)]})
    if len(E['vocab']) != 6 or len(qs) != 5: errs.append(f'{eid}: need 6 words and 5 questions')
    all_text = ' '.join(text)
    vocab = []
    for term, ru, de, ex, gap, ans in E['vocab']:
        if ex not in all_text: errs.append(f'{eid}: example not in script «{ex}»')
        if gap.count('___') != 1: errs.append(f'{eid}: gap «{gap}»')
        vocab.append({'term': term, 'translation': ru, 'definition': de, 'example': ex, 'gap': gap, 'answer': ans})
        if not DRY:
            for t in (term, ex, gap.replace('___', ans)): to_ogg(tts(t, 'af_heart'), key(t))
    pieces, t, sr = [], 0.0, 24000
    for l in lines:
        segs, sents = [], sentences(l['raw'])
        for i, (a, b) in enumerate(sents):
            raw = l['raw'][a:b]
            if DRY: dur = len(raw.split()) / 2.6
            else:
                import numpy as np, soundfile as sf
                data, sr = sf.read(tts(spoken(raw), SPK[l['s']][1]), dtype='float32')
                pieces.append(data); dur = len(data) / sr
            segs.append([round(t, 2), round(t + dur, 2), len(shown(l['raw'][:a])), len(shown(l['raw'][:b]))])
            gap = 0.5 if i == len(sents) - 1 else 0.22
            if not DRY: pieces.append(np.zeros(int(gap * sr), dtype='float32'))
            t += dur + gap
        l['segs'] = segs
    full = key('six:' + eid + ' ' + ' '.join(SPK[c][1] for c in 'MOL') + '\n' + E['script'])
    if not DRY:
        tmp = os.path.join(tempfile.mkdtemp(), 'full.wav'); sf.write(tmp, np.concatenate(pieces), sr); to_ogg(tmp, full)
    head = {k: E[k] for k in ('id', 'n', 'group', 'icon', 'topicRu', 'title', 'titleRu', 'about')}
    head['duration'] = round(t, 1)
    head['cast'] = [SPK[c][0] for c in 'MOL']
    json.dump({**head, 'audio': full, 'speakers': {k: v[0] for k, v in SPK.items()},
               'lines': [{'s': l['s'], 't': tx, 'segs': l['segs']} for l, tx in zip(lines, text)],
               'quiz': E['quiz'], 'questions': qs, 'vocab': vocab},
              open(os.path.join(out, eid + '.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    index.append(head)
    print(f"{E['n']} {eid}: {t / 60:.1f} min, {len(all_text.split())} words", flush=True)
json.dump(index, open(os.path.join(out, 'index.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
if errs: print('\n'.join('ERR ' + e for e in errs)); sys.exit(1)
print('ok', len(index))
