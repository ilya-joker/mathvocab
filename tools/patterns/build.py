"""Собрать static/patterns/items.json из src.py (тренажёр «Герундий, инфинитив и предлоги», 1.16.0).
python -I build.py <repo_root> [texts_out.txt]
Проверяет данные, считает варианты для квизов и пишет список английских текстов для озвучки Kokoro
(предложения целиком + конструкция: «avoid doing», «depend on something»). Озвучка: tools/course/gen_audio.py … texts_out.txt."""
import json, os, re, sys
root = sys.argv[1]
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from src import GROUPS

PREPS = ['on', 'in', 'for', 'of', 'about', 'to', 'with', 'from', 'at', '-']
DOUBLE = {'get', 'swim', 'stop', 'put', 'run', 'sit', 'begin', 'plan', 'shop', 'forget', 'win', 'set', 'cut', 'drop'}
def ing(v):
    if v in DOUBLE: return v + v[-1] + 'ing'
    if v.endswith('ie'): return v[:-2] + 'ying'
    if v.endswith('e') and v not in ('be', 'see') and not v.endswith('ee'): return v[:-1] + 'ing'
    return v + 'ing'

PAT = {'marry': 'marry sb', 'call': 'call sb', 'contact': 'contact sb', 'approach': 'approach sb / sth',
       'agree_with': 'agree with sb', 'argue_with': 'argue with sb', 'laugh': 'laugh at sb / sth', 'smile': 'smile at sb',
       'shout': 'shout at sb', 'point': 'point at sb / sth', 'listen': 'listen to sb / sth', 'wait': 'wait for sb / sth',
       'arrive_in': 'arrive in a city', 'arrive_at': 'arrive at a place', 'remind_of': 'remind sb of sb / sth',
       'look_for': 'look for sth', 'look_at': 'look at sth', 'think_about': 'think about sth', 'ask_for': 'ask for sth',
       'result_in': 'result in sth', 'spend_on': 'spend money on sth', 'no_point': 'there’s no point (in) doing sth',
       'worth': 'it’s worth doing sth', 'explain': 'explain sth to sb', 'share': 'share sth with sb', 'borrow': 'borrow sth from sb',
       'protect': 'protect sb from sth', 'prevent': 'prevent sb from doing sth', 'stop_from': 'stop sb (from) doing sth', 'help_with': 'help sb with sth',
       'provide': 'provide sb with sth', 'look_forward': 'look forward to doing sth', 'get_used': 'get used to sth / doing',
       'dream': 'dream of / about sth', 'care': 'care about sth', 'happen': 'happen to sb / sth', 'belong': 'belong to sb / sth'}

# предлоги, которые с этим словом тоже бывают (в другом значении) — не ставим их ловушками
X = {'agree_with': 'on about to', 'argue_with': 'about', 'apply': 'to', 'blame': 'on', 'ask_for': 'about', 'result_in': 'from',
     'consist': 'in', 'graduate': 'in', 'differ': 'in with', 'laugh': 'about', 'smile': 'about', 'shout': 'to about',
     'call': 'on for', 'answer': 'for to', 'attend': 'to', 'reach': 'for', 'lack': 'in', 'enter': 'for',
     'afraid': 'for', 'excited': 'for', 'worried': 'for', 'worry': 'for', 'nervous': 'of', 'pleased': 'about for',
     'good_at': 'with for to', 'bad_at': 'with for', 'responsible': 'to', 'ready': 'to', 'grateful': 'to', 'similar': 'in',
     'kind': 'of', 'reason': 'to', 'need_n': 'to of', 'answer_n': 'for', 'key': 'for', 'attitude': 'about', 'effect': 'of',
     'influence': 'of', 'advantage': 'to for', 'problem': 'for of', 'difference': 'in', 'wait': 'on', 'apologise': 'to',
     'complain': 'to of', 'talk': 'to with', 'spend_on': 'in', 'count': 'for'}
TRAP = {'worry': 'of', 'worried': 'of', 'nervous': 'from', 'ready': 'in', 'count': 'at'}

def clean_head(h): return re.sub(r'\s*\([^)]*[А-Яа-яЁё][^)]*\)', '', h).strip()
def default_pat(it, kind):
    h, k = clean_head(it['head']), it['k']
    if kind == 'prep': return prep_pat(h, k)
    if k == 'ing': return f'{h} doing sth'
    if k == 'to': return f'{h} to do sth'
    if k == 'bare': return f'{h} do sth'
    return f'{h} {k} sth'
def prep_pat(h, k):
    if k == '-': return f'{h} sth'
    if ' sb' in h: return h.replace(' sb', ' sb ' + k + ' sth') if h.endswith(' sb') else f'{h} {k} sth'
    if ' sth' in h: return h.replace(' sth', ' sth ' + k + ' sb')
    return f'{h} {k} sth'
def say_text(p):   # что звучит: sb → someone, sth → something, без скобок и «/»
    t = p.replace('(in) ', '').replace('(from) ', 'from ')
    t = re.sub(r'\s*/\s*', ' or ', t)
    t = re.sub(r'\bsth\b', 'something', t); t = re.sub(r'\bsb\b', 'someone', t)
    return t.replace('’', "'")

# 1.16.1 (Ilya: «can't help doing sth» сбивает — после help идёт глагол, а не существительное):
#   глагольные конструкции пишем «can’t help + V-ing», «want + to + V», «make sb + V (без to)»;
#   предложные — «depend on + sth / V-ing» (V-ing — если в примерах после предлога глагол).
def form_pat(it):
    h = clean_head(it['head'])
    if it['id'] == 'no_point': h = 'there’s no point (in)'
    return {'ing': f'{h} + V-ing', 'to': f'{h} + to + V', 'bare': f'{h} + V (без to)'}[it['k']]
def form_say(it):
    h = re.sub(r'\bsb\b', 'someone', clean_head(it['head'])).replace('’', "'")
    return {'ing': f'{h} doing', 'to': f'{h} to do', 'bare': f'{h} do'}[it['k']]
PAT2 = {'stop_from': 'stop sb (from) + V-ing', 'difference': 'the difference between + A and B', 'prevent': 'prevent sb from + V-ing',
        'look_forward': 'look forward to + V-ing / sth', 'get_used': 'get used to + sth / V-ing', 'used': 'be used to + sth / V-ing', 'dream': 'dream of / about + sth / V-ing'}
def prep_display(it, old, has_ing):
    """old — прежняя запись (depend on sth) → (запись, короткое имя для фишки)."""
    if it['id'] in PAT2:
        p = PAT2[it['id']]; return p, p.split(' + ')[0]
    k = it['k']
    if k == '-':
        h = clean_head(it['head']); obj = old[len(h):].strip()
        return f'{h} + {obj} (без предлога)', f'{h} —'
    i = old.rfind(' ' + k + ' ')
    assert i >= 0, (it['id'], old)
    left, obj = old[:i + len(k) + 1], old[i + len(k) + 2:]
    if has_ing and 'V-ing' not in obj: obj += ' / V-ing'
    return f'{left} + {obj}', left

# новые конструкции — по кругу из разных групп (Ilya: «весь блок — одно и то же -ing, в чём упражнение?»)
ORDER = ['ing_feel', 'to_want', 'on', 'sb_to', 'ing_do', 'for', 'bare', 'to_promise', 'adj_feel', 'about', 'change', 'to_p',
         'ing_think', 'with', 'to_able', 'in', 'none', 'adj_skill', 'of', 'from', 'at', 'adj_link', 'noun']
# пары для упражнения «Два похожих случая»: одно слово / смысл — разные конструкции
SIB = [['remember_ing', 'remember_to'], ['forget_ing', 'forget_to'], ['stop_ing', 'stop_to'], ['try_ing', 'try_to'],
       ['regret_ing', 'regret_to'], ['goon_ing', 'goon_to'], ['enjoy', 'want'], ['suggest', 'offer'], ['let_sb', 'allow'],
       ['make_sb', 'ask_sb'], ['would_rather', 'would_like'], ['ask_sb', 'ask_for'], ['remind_sb', 'remind_of'],
       ['spend_time', 'spend_on'], ['look_for', 'look_at', 'look_forward'], ['arrive_in', 'arrive_at'], ['agree', 'agree_with'],
       ['answer', 'answer_n', 'reply'], ['need', 'need_n'], ['discuss', 'talk'], ['marry', 'married'], ['attend', 'take_part'],
       ['similar', 'different'], ['interested', 'keen'], ['decide', 'consider'], ['avoid', 'refuse'], ['finish', 'manage'],
       ['stop_ing', 'stop_from'], ['interested', 'interest'], ['afraid', 'worried'], ['good_at', 'interested'], ['mind', 'would_like'],
       ['enter', 'take_part'], ['call', 'listen'], ['contact', 'reply'], ['approach', 'arrive_at'], ['depend', 'differ'],
       ['proud', 'pleased'], ['famous', 'full'], ['effect', 'increase'], ['reason', 'cause'], ['solution', 'problem']]

items, groups, texts, ids = [], [], [], set()
def addtext(t):
    t = t.replace('’', "'")
    if t not in texts: texts.append(t)
for g in GROUPS:
    gi = {'id': g['id'], 'title': g['title'], 'note': g['note'], 'kind': g['kind'], 'items': []}
    for it in g['items']:
        iid = it['id']
        assert re.fullmatch(r'[a-z0-9_]{1,40}', iid), iid
        assert iid not in ids, iid
        ids.add(iid)
        k = it['k']
        if iid in TRAP: it['trap'] = TRAP[iid]
        if g['kind'] == 'form': assert k in ('ing', 'to', 'bare'), iid
        else: assert re.fullmatch(r'[a-z]+|-', k), iid
        also = it['also']
        ex = []
        for raw in it['ex']:
            en, hint, ru = [x.strip() for x in raw.split('|')]
            m = re.findall(r'\[([^\]]+)\]', en); assert len(m) == 1, raw
            alts = [a.strip() for a in m[0].split('/')]
            main = alts[0]
            if main == '-':
                full = re.sub(r'\[-\]\s*', '', en)
                q = en.replace('[-]', '___')
            else:
                full = en.replace('[' + m[0] + ']', main)
                q = en.replace('[' + m[0] + ']', '___')
            full = full.replace('’', "'"); q = q.replace('’', "'")
            # проверка: ответ согласуется с k
            if g['kind'] == 'prep':
                first = main.split()[0]
                assert first == k or (k == '-' and main == '-'), (iid, main)
                for a in alts[1:]:
                    f = a.split()[0]
                    assert f in also or f == k or ' ' not in a, (iid, a)
                if ' ' in main: assert hint and main.split()[1] == ing(hint), (iid, main, hint, ing(hint))
                else: assert not hint, (iid, hint)
            else:
                w = main[4:] if main.startswith('not ') else main
                exp = {'ing': ing(hint), 'to': 'to ' + hint, 'bare': hint}[k]
                assert w == exp, (iid, main, exp)
            # варианты для «Выбери»
            if g['kind'] == 'form':
                pre = 'not ' if main.startswith('not ') else ''
                cand = [pre + x for x in (ing(hint), 'to ' + hint, hint, 'to ' + ing(hint))]
            elif ' ' in main:
                gform = main.split(' ', 1)[1]
                other = it['trap'] if it['trap'] and it['trap'] != '-' else next(p for p in PREPS if p not in (k, '-', *also))
                cand = [main, 'to ' + hint, gform, other + ' ' + gform, k + ' ' + hint]
            else:
                cand = None   # только предлог — варианты как у «Что после?»
            opts = None
            if cand:
                opts = [main] + [c for c in cand if c != main and c not in alts][:3]
                assert len(opts) == 4, (iid, opts)
            ex.append({'q': q, 'full': full, 'ans': alts, 'hint': hint, 'ru': ru, **({'opts': opts} if opts else {})})
            addtext(full)
        # «Что после?»: ловушки
        if g['kind'] == 'prep':
            if it['dist']: rd = it['dist']
            else:
                rd = ([it['trap']] if it['trap'] else []) + [p for p in PREPS if p not in (k, it['trap'], *also, *X.get(iid, '').split())]
            assert not set(X.get(iid, '').split()) & set(rd), iid
            assert k not in rd and not set(also) & set(rd), iid
        else: rd = None
        old = it['pat'] or PAT.get(iid) or default_pat(it, g['kind'])
        if g['kind'] == 'form':
            pat, chip, say = form_pat(it), form_pat(it), form_say(it)
        else:
            pat, chip = prep_display(it, old, any(e['hint'] for e in ex))
            say = say_text(old)
        assert 'sth' not in pat.split(' + ')[0] or g['kind'] == 'prep', pat
        addtext(say)
        items.append({'id': iid, 'g': g['id'], 'head': it['head'], 'k': k, 'ru': it['ru'], 'pat': pat, 'chip': chip, 'say': say,
                      **({'note': it['note']} if it['note'] else {}), **({'also': also} if also else {}),
                      **({'rd': rd, 'trap': it['trap']} if rd else {}), 'ex': ex})
        gi['items'].append(iid)
    groups.append(gi)

out = os.path.join(root, 'static', 'patterns')
os.makedirs(out, exist_ok=True)
# порядок новых: по одной конструкции из каждой группы по кругу; «меняют смысл» — парой (stop doing + stop to do)
assert sorted(ORDER) == sorted(g['id'] for g in groups), set(ORDER) ^ {g['id'] for g in groups}
queues = {g['id']: list(g['items']) for g in groups}
order = []
while any(queues.values()):
    for gid in ORDER:
        q = queues[gid]
        for _ in range(2 if gid == 'change' else 1):
            if q: order.append(q.pop(0))
assert sorted(order) == sorted(ids)
sib = {}
for grp in SIB:
    for a_ in grp:
        assert a_ in ids, a_
        for b_ in grp:
            if b_ != a_ and b_ not in sib.setdefault(a_, []): sib[a_].append(b_)
json.dump({'v': 2, 'groups': groups, 'items': items, 'order': order, 'sib': sib}, open(os.path.join(out, 'items.json'), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
print('groups', len(groups), 'items', len(items), 'texts', len(texts))
if len(sys.argv) > 2:
    open(sys.argv[2], 'w', encoding='utf-8').write('\n'.join(texts) + '\n')
