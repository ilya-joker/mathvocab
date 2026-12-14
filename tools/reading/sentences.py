"""1.9.5: split each reading article into sentences (for «выделите слово → в карточки»).
Adds "sentences": [[para_index, start, end], ...] (offsets inside that paragraph) to every
static/reading/articles/<id>.json, and writes a list of texts to voice (sentences + every word form)
for gen_audio.py. Usage: python3 -I sentences.py <articles_dir> <texts_out.txt>"""
import json, os, re, sys, glob
adir, out = sys.argv[1], sys.argv[2]
ABBR = re.compile(r'(?:\b(?:e\.g|i\.e|etc|vs|Dr|Mr|Mrs|Ms|St|No|approx|BC|AD)\.|\b[A-Z]\.)$')
norm = lambda t: re.sub(r'\s+([.,!?])', r'\1', re.sub(r'\s+', ' ', str(t))).strip()

def split(p):
    res, start = [], 0
    for m in re.finditer(r'[.!?]+["”’)]*\s+(?=["“(]?[A-Z0-9])', p):
        if ABBR.search(p[start:m.start() + 1]) and not re.search(r'\b(BC|AD)\.$', p[start:m.start() + 1]): continue
        end = m.end() - len(m.group(0)) + len(m.group(0).rstrip())
        res.append((start, end)); start = m.end()
    if p[start:].strip(): res.append((start, len(p.rstrip())))
    return res

texts = set()
for f in sorted(glob.glob(os.path.join(adir, '*.json'))):
    a = json.load(open(f, encoding='utf-8'))
    paras = [p for p in re.split(r'\n\s*\n', a['text']) if p.strip()]
    sents = []
    for pi, p in enumerate(paras):
        for s, e in split(p):
            sents.append([pi, s, e]); texts.add(norm(p[s:e]))
    a['sentences'] = sents
    ws = re.findall(r"[A-Za-z][A-Za-z'’-]*[A-Za-z]|[A-Za-z]", a['text'])
    low = {w for w in ws if w[0].islower()}
    for w in ws:   # слово — со строчной буквы; с заглавной — только имена (app.js audioPieces пробует оба)
        texts.add(w.lower() if (w.lower() in low or w.islower()) else w)
    json.dump(a, open(f, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
open(out, 'w', encoding='utf-8').write('\n'.join(sorted(texts)) + '\n')
print(len(texts), 'texts')
