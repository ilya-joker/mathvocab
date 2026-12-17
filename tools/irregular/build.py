"""Собрать static/irregular/verbs.json из verbs_src.py и озвучить всё голосом Kokoro.
python -I build.py <repo_root> <ogg_dir> [--dry]
Озвучка: каждая форма, тройка «go, went, gone», каждое предложение целиком.
Особые случаи произношения (read [red], tear [tɛə]) — через фонемы (PHON)."""
import json, os, re, sys, hashlib, subprocess, tempfile
root, adir = sys.argv[1], sys.argv[2]
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from verbs_src import GROUPS
from extra_src import PRES, PAIRS   # 1.13.0
norm = lambda t: re.sub(r'\s+([.,!?])', r'\1', re.sub(r'\s+', ' ', str(t))).strip()
key = lambda t: hashlib.sha1(norm(t).encode('utf-8')).hexdigest()[:16]

verbs, groups, audio = [], [], {}   # audio: text -> phoneme fix (None = обычный текст)
def say(text, fix=None): audio[norm(text)] = fix
# 1.13.0: тройка форм — каждая форма записана отдельно и склеена с паузой (Ilya: «put put put» голос глотал)
TRIPLE_PAUSE = 0.55   # секунды тишины между формами
for gid, title, note, body in GROUPS:
    lines = [l.strip() for l in body.strip().split('\n') if l.strip()]
    ids = []
    i = 0
    while i < len(lines):
        v1, v2, v3, ru = [x.strip() for x in lines[i].split('|')]
        f = {'1': [v1], '2': v2.split('/'), '3': v3.split('/')}
        vid = v1
        assert vid not in [v['id'] for v in verbs], vid
        ex = []
        for ln in lines[i + 1:i + 3]:
            m = re.match(r'([23]): (.*?) \|\| (.*)$', ln); assert m, ln
            slot, en, tr = m.group(1), m.group(2), m.group(3)
            b = re.findall(r'\[([^\]]+)\]', en); assert len(b) == 1, en
            w = b[0]; exact = w.endswith('!'); w = w.rstrip('!')
            assert w in f[slot], (vid, slot, w, f[slot])
            full = en.replace('[' + b[0] + ']', w)
            assert len(re.findall(r'\b' + re.escape(w) + r'\b', full)) == 1, full
            ex.append({'slot': int(slot), 'q': en.replace('[' + b[0] + ']', '___'), 'full': full,
                       'ans': [w] if exact else f[slot], 'ru': tr})
            say(full, ('ɹˈiːd', 'ɹˈɛd') if vid == 'read' else None)
        assert sorted(e['slot'] for e in ex) == [2, 3], vid
        # озвучка форм: ключ = текст; для read 2/3 — особый текст «read [red]»
        sayk = {}
        for s in '123':
            for w in f[s]:
                if vid == 'read' and s != '1':
                    sayk[s] = 'read [red]'; say('read [red]', 'ɹˈɛd')
                else:
                    say(w, ('tˈɪɹ', 'tˈɛɹ') if w == 'tear' else None)
        triple = f"{v1} – {f['2'][0]} – {f['3'][0]}"
        parts = [(v1, ('tˈɪɹ', 'tˈɛɹ') if v1 == 'tear' else None)]
        for sl in '23':
            w = f[sl][0]
            parts.append((w, ('ɹˈiːd', 'ɹˈɛd') if vid == 'read' else ('tˈɪɹ', 'tˈɛɹ') if w == 'tear' else None))
        audio[norm(triple)] = ('concat', parts)
        v = {'id': vid, 'f': f, 'ru': ru, 'g': gid, 'ex': ex, 'triple': triple}
        # 1.13.0: все три формы одинаковые — особые упражнения («меняется ли?», настоящее с -s или прошедшее)
        if f['2'] == [v1] and f['3'] == [v1] or vid == 'read':
            v['same'] = True
            m = re.match(r'(.*?) \|\| (.*)$', PRES[vid]); assert m, vid
            en, tr = m.group(1), m.group(2)
            b = re.findall(r'\[([^\]]+)\]', en); assert len(b) == 1, en
            full = en.replace('[' + b[0] + ']', b[0])
            v['pres'] = {'q': en.replace('[' + b[0] + ']', '___'), 'full': full, 'ans': [b[0]], 'ru': tr}
            say(full)
        if sayk: v['say'] = sayk
        verbs.append(v); ids.append(vid)
        i += 3
    groups.append({'id': gid, 'title': title, 'note': note, 'verbs': ids})

# 1.13.0: «Похожие глаголы»
pairs = []
for ln in [l.strip() for l in PAIRS.strip().split('\n') if l.strip()]:
    m = re.match(r'(.*?) \| (.*?) \| (.*?) \|\| (.*)$', ln); assert m, ln
    en, wrong, expl, tr = m.groups()
    b = re.findall(r'\[([^\]]+)\]', en); assert len(b) == 1, en
    full = en.replace('[' + b[0] + ']', b[0])
    opts = [b[0]] + [w.strip() for w in wrong.split('/')]
    assert len(set(opts)) == 4, ln
    pairs.append({'q': en.replace('[' + b[0] + ']', '___'), 'full': full, 'ans': b[0], 'opts': opts, 'explain': expl, 'ru': tr})
    say(full)
assert not set(PRES) - {v['id'] for v in verbs if v.get('same')}, set(PRES)

out = os.path.join(root, 'static', 'irregular'); os.makedirs(out, exist_ok=True)
json.dump({'groups': groups, 'verbs': verbs, 'pairs': pairs}, open(os.path.join(out, 'verbs.json'), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
print('verbs', len(verbs), 'groups', len(groups), 'pairs', len(pairs), 'texts', len(audio))

have = set(json.load(open(os.path.join(root, 'static', 'audio', 'index.json'))))
os.makedirs(adir, exist_ok=True)
todo = [t for t in sorted(audio) if key(t) not in have and not os.path.exists(os.path.join(adir, key(t) + '.ogg'))]
print('to generate', len(todo), flush=True)
if '--dry' in sys.argv: sys.exit(0)
from kokoro_onnx import Kokoro
import soundfile as sf
kk = Kokoro('/home/user/tts/kokoro-v1.0.onnx', '/home/user/tts/voices-v1.0.bin')
tmp = tempfile.mkdtemp()
import numpy as np
def synth(t, fix):
    if fix:
        ph = kk.tokenizer.phonemize(t.replace(' [red]', ''), 'en-us')
        ph = ph.replace(fix[0], fix[1])
        return kk.create(ph, voice='af_heart', speed=1.0, is_phonemes=True)
    return kk.create(t, voice='af_heart', speed=1.0, lang='en-us')
for n, t in enumerate(todo):
    fix = audio[t]
    if isinstance(fix, tuple) and fix and fix[0] == 'concat':
        chunks, sr = [], 24000
        for w, fx in fix[1]:
            a, sr = synth(w, fx)
            if chunks: chunks.append(np.zeros(int(sr * TRIPLE_PAUSE), dtype=a.dtype))
            chunks.append(a)
        s, sr = np.concatenate(chunks), sr
    elif fix:
        ph = kk.tokenizer.phonemize(t.replace(' [red]', ''), 'en-us')
        ph = ph.replace(fix[0], fix[1])
        s, sr = kk.create(ph, voice='af_heart', speed=1.0, is_phonemes=True)
    else:
        s, sr = kk.create(t, voice='af_heart', speed=1.0, lang='en-us')
    w = os.path.join(tmp, 'x.wav'); sf.write(w, s, sr)
    subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', w, '-ac', '1', '-c:a', 'libopus', '-b:a', '32k',
                    os.path.join(adir, key(t) + '.ogg')], check=True)
    if n % 50 == 0: print(n, flush=True)
print('done')
