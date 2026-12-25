"""python -I build.py <out.json>  — idioms_src.py -> import JSON (Idioms tag)."""
import json, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from idioms_src import I
words = []
for term, tr, df, exs, notes, diff, alts in I:
    words.append({"term": term, "translation": tr, "definition": df,
                  "examples": [{"en": e, "ru": r} for e, r in exs], "notes": notes,
                  "difficulty": diff, "tags": ["Idioms"], "source_url": "", "alternatives": alts})
assert len(words) == 50 and len({w['term'].lower() for w in words}) == 50
json.dump({"source": "50 common English idioms (16.12.2026)", "count": len(words), "words": words},
          open(sys.argv[1], 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print(len(words))
