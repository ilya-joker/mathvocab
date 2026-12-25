"""Озвучка уроков A1, A2, B1, C1 (Kokoro, голос af_heart; правила те же, что в 1.19).
python gen_audio_levels.py <начало имени урока, напр. b1w01,b1w02> <папка .ogg вне проекта> [--part 1/2] [--dry]
Что уже есть в static/audio/pack.json, пропускается. Потом: tools/six/build.py --pack <папка .ogg> static/audio"""
import json, os, re, sys, hashlib, subprocess, tempfile, glob
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
course, adir = os.path.join(ROOT, 'static', 'course'), sys.argv[2]
prefixes = tuple(sys.argv[1].split(','))
part, parts = map(int, sys.argv[sys.argv.index('--part') + 1].split('/')) if '--part' in sys.argv else (1, 1)
MODELS = os.path.expanduser('~/kokoro-tts')
os.makedirs(adir, exist_ok=True)
norm = lambda t: re.sub(r'\s+([.,!?])', r'\1', re.sub(r'\s+', ' ', str(t))).strip()
key = lambda t: hashlib.sha1(norm(t).encode('utf-8')).hexdigest()[:16]

def expand_optional(a):
    lst = [a]
    for _ in range(4):
        new = []
        for x in lst:
            m = re.search(r'\(([^)]*)\)', x)
            if not m: new.append(x); continue
            new += [x.replace(m.group(0), m.group(1), 1), x.replace(m.group(0), '', 1)]
        lst = new
    return lst

# 1.19.0: как joinShort и spokenPart в course.js — «I 'll» → «I'll», русские подсказки вслух не читаются
def full(t):
    t = re.sub(r"(\w) '(ll|re|ve|s|d|m)\b", r"\1'\2", t)
    return re.sub(r'^[^:]*[А-Яа-яЁё][^:]*:\s*', '', re.sub(r'\s*\([^()]*[А-Яа-яЁё][^()]*\)', '', t))

# что произносит голос (ключ файла — от исходного текста): стрелка и косая черта — паузы, а не «right arrow» и «slash»;
# 9.15 — время, а не «nine point one five» (кроме 3.14 и 1.41); 1960 — «nineteen sixty»; Ms — «miz»
def year(m):
    a, b, s = m.group(1), m.group(2), m.group(3) or ''
    if b == '00': return f'{a} hundred{s}'
    if s: return f"{a} {({'2': 'twen', '3': 'thir', '4': 'for', '5': 'fif', '6': 'six', '7': 'seven', '8': 'eigh', '9': 'nine'}).get(b[0], b)}ties"
    return f'{a} oh {b[1]}' if b[0] == '0' else f'{a} {b}'

def voice(t):
    t = re.sub(r'\s*→\s*', ' ... ', t)
    t = re.sub(r'\s+/\s+', ', ', t)
    t = re.sub(r'(?<!\d)(?<!equal to )(?<!approximately )(\d{1,2})\.(\d\d)(?!\d)', r'\1 \2', t)
    t = re.sub(r'(?<![\d,.])(1[1-9])(\d\d)(s?)(?![\d,]\d|\d)', year, t)
    return re.sub(r'\bMs\b\.?', 'Miz', t)

texts = set()
def add(t):
    if t and re.search(r'[A-Za-z]', str(t)) and not re.search(r'[А-Яа-яЁё]', str(t)): texts.add(norm(t))

lessons = [json.load(open(f, encoding='utf-8')) for f in sorted(glob.glob(os.path.join(course, '[abc][12]*.json'))) if os.path.basename(f).startswith(prefixes)]
for L in lessons:
    for st in L['steps']:
        t = st['type']
        for e in st.get('examples', []): add(e.get('en'))
        for tr in st.get('traps', []): add(tr.get('right'))
        if st.get('example') and st['example'].get('full'): add(st['example']['full'])
        for it in st.get('items', []):
            if t == 'choose' and '___' in it.get('q', ''):
                o = it['options'][it['answer']]
                if o == '—':   # «ничего не нужно» — см. chooseFull в course.js
                    o = norm(it['q'].replace('___', '', 1)); add(full(o[:1].upper() + o[1:]))
                else:
                    add(full(it['q'].replace('___', o, 1)))
            if t in ('gap', 'transform'):
                n = it['q'].count('___'); acc = [it['answers']] if n == 1 else it['answers']
                k = iter([a[0] for a in acc])
                add(full(re.sub(r'___(\s*\([^)]*\))?', lambda m: next(k, ''), it['q'])))
            if t == 'translate':
                for a in it['answers']:
                    for v in expand_optional(a): add(re.sub(r'\s+([.,!?])', r'\1', v))
            if t == 'order': add(it.get('answer'))
            if t == 'vocab':
                add(it.get('term'))
                for e in it.get('examples', []): add(e.get('en'))
            if t == 'dictation': add(it.get('en'))
        if t == 'text':
            paras = [p for p in re.split(r'\n\s*\n', st.get('text', '')) if p.strip()]
            for p in paras: add(p)
        if t == 'speak':
            for p in st.get('phrases', []): add(p)
    for c in L.get('cards', []):
        add(c.get('term'))
        for e in c.get('examples', []): add(e.get('en'))
packed = json.load(open(os.path.join(ROOT, 'static', 'audio', 'pack.json'), encoding='utf-8'))

todo = [t for t in sorted(texts) if key(t) not in packed and not os.path.exists(os.path.join(adir, key(t) + '.ogg'))]
todo = [t for i, t in enumerate(todo) if int(key(t)[:8], 16) % parts == part - 1]
print('texts', len(texts), 'to generate', len(todo), flush=True)
if '--dry' in sys.argv: print('\n'.join(todo)); sys.exit(0)
from kokoro_onnx import Kokoro
import soundfile as sf
import onnxruntime as ort
so = ort.SessionOptions(); so.intra_op_num_threads = 2
kk = Kokoro.from_session(ort.InferenceSession(os.path.join(MODELS, 'kokoro-v1.0.onnx'), so, providers=['CPUExecutionProvider']), os.path.join(MODELS, 'voices-v1.0.bin'))
tmp = tempfile.mkdtemp()
for i, t in enumerate(todo):
    try:
        s, sr = kk.create(voice(t), voice='af_heart', speed=1.0, lang='en-us')
    except Exception as e:
        print('FAIL', t[:60], e, flush=True); continue
    w = os.path.join(tmp, 'x.wav'); sf.write(w, s, sr)
    subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', w, '-ac', '1', '-c:a', 'libopus', '-b:a', '32k', w + '.ogg'], check=True)
    os.replace(w + '.ogg', os.path.join(adir, key(t) + '.ogg')) if os.path.splitdrive(tmp)[0] == os.path.splitdrive(os.path.abspath(adir))[0] else __import__('shutil').move(w + '.ogg', os.path.join(adir, key(t) + '.ogg'))
    if i % 50 == 0: print(i, flush=True)
print('done', flush=True)
