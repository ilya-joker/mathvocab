# -*- coding: utf-8 -*-
"""Программы A1, A2, B1, C1: tools/course/levels/*.txt → static/course/<уровень>wNNx.json, levels.json, practice-levels.json.
    python tools/course/build_levels.py            (B2 — отдельно: index.json и practice.json)

programme.txt — уровни, блоки, недели, цели, названия тем. Остальные файлы — уроки. Поля разделяет « | »,
варианты « ; », перевод примера « ~ », верный вариант помечен «*». Последнее поле вида A1:… / V:… — тема задания.
  === id kind минуты тема | Заголовок     (id: a1w01a; kind: grammar, vocab, review, test)
  ## can                    - после занятия я могу…
  ## theory | заголовок     <html>…   + en ~ ru    ! неверно | верно | почему
  ## choose | заголовок | инструкция | тема      вопрос | *верно ; неверно | пояснение
  ## gap                    вопрос с ___ | ответ ; ответ | пояснение     (несколько пропусков: a ; b && c)
  ## transform              исходное | СЛОВО | вопрос с ___ | ответ ; ответ | пояснение
  ## translate              русский | ответ ; ответ | пояснение
  ## order                  предложение | русский
  ## vocab                  слово | перевод | определение | en ~ ru [| en ~ ru] [| заметка]
  ## text | заголовок       абзацы, затем «? вопрос | *a ; b ; c»
  ## dict                   предложение
  ## speak | заголовок | секунды      > задание   - план   = фраза
  ## write | заголовок | мин | макс   > задание   - чек-лист   = абзац образца
  === a1diag diag 20 - | Диагностика A1    входная диагностика уровня (в банк не попадает)
  === bank A1:be            добавочные задания «Работы над ошибками»: g / c / t / x и поля, как в шагах
  ## cards                  слово | перевод | определение | en ~ ru [| en ~ ru] [| заметка]
Банк «Работы над ошибками» собирается сам из заданий уроков по грамматическим темам."""
import glob, hashlib, json, os, random, re, sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
SRC = os.path.join(HERE, 'levels')
OUT = os.path.join(ROOT, 'static', 'course')
TOPIC = re.compile(r'^(G|A1|A2|B1|C1|V|R|L):[a-z0-9-]+$')
DEF = {
    'choose': ('Выберите вариант', 'Выберите правильный вариант.'),
    'gap': ('Вставьте форму', 'Вставьте слово из скобок в нужной форме.'),
    'transform': ('Скажите то же самое иначе', 'Перепишите, используя слово в рамке (2–6 слов, слово не изменять).'),
    'translate': ('Переведите на английский', 'Переведите предложения. Возможны разные верные варианты.'),
    'order': ('Соберите предложение', 'Расставьте слова в правильном порядке.'),
    'vocab': ('Новые слова', 'Послушайте каждое слово и пример, повторите вслух.'),
    'dict': ('Диктант', 'Прослушайте и запишите предложение.'),
    'text': ('Текст', None), 'speak': ('Речь', 'Подготовьтесь 1–2 минуты по плану, затем говорите и запишите себя.'),
    'write': ('Письмо', None), 'theory': ('Правило', None),
}


class Bad(Exception):
    pass


def fields(line):
    f = [x.strip() for x in line.split(' | ')]
    topic = f.pop() if TOPIC.match(f[-1]) else None
    return f, topic


def alts(s):
    return [x.strip() for x in s.split(' ; ') if x.strip()]


def need(f, n, line):
    if len(f) != n:
        raise Bad(f'{len(f)} полей вместо {n}: {line[:110]}')


def options(q, s, line):
    o = alts(s)
    good = [x for x in o if x.startswith('*')]
    if len(good) != 1:
        raise Bad('нужен ровно один вариант со звёздочкой: ' + line[:110])
    right = good[0][1:].strip()
    o = [x.lstrip('*').strip() for x in o]
    random.Random(hashlib.sha1(q.encode()).hexdigest()).shuffle(o)
    return o, o.index(right)


def pair(s, line):
    if ' ~ ' not in s:
        raise Bad('нет « ~ » между примером и переводом: ' + line[:110])
    en, ru = s.split(' ~ ', 1)
    return {'en': en.strip(), 'ru': ru.strip()}


def literal(c, line):
    # режим «Вставь пропущенное» ищет термин в примере буквально
    if not any(c['term'].lower() in e['en'].lower() for e in c['examples']):
        raise Bad('термина нет ни в одном примере: ' + line[:100])


def item(t, line):
    f, topic = fields(line)
    if t == 'choose':
        need(f, 3, line)
        if f[0].count('___') > 1:
            raise Bad('в choose один пропуск: ' + line[:80])
        o, a = options(f[0], f[1], line)
        it = {'q': f[0], 'options': o, 'answer': a, 'explain': f[2]}
    elif t == 'gap':
        need(f, 3, line)
        n = f[0].count('___')
        a = [alts(x) for x in f[1].split(' && ')]
        if n != len(a):
            raise Bad(f'{n} пропусков, {len(a)} групп ответов: {line[:110]}')
        it = {'q': f[0], 'answers': a[0] if n == 1 else a, 'explain': f[2]}
    elif t == 'transform':
        need(f, 5, line)
        it = {'pre': f[0], 'key': f[1], 'q': f[2], 'answers': alts(f[3]), 'explain': f[4]}
        for a in it['answers']:
            if not re.search(r"(?<![A-Za-z])" + re.escape(f[1].lower()) + r"(?![A-Za-z])", a.lower()):
                raise Bad(f'в ответе нет слова {f[1]}: {a}')
            n = len(a.split())
            if not 2 <= n <= 6:
                raise Bad(f'в ответе {n} слов: {a}')
    elif t == 'translate':
        need(f, 3, line)
        it = {'ru': f[0], 'answers': alts(f[1]), 'explain': f[2]}
    elif t == 'order':
        need(f, 2, line)
        it = {'answer': f[0], 'ru': f[1]}
    elif t == 'vocab':
        ex = [x for x in f[3:] if ' ~ ' in x]
        note = [x for x in f[3:] if ' ~ ' not in x]
        if len(f) < 4 or not ex or len(note) > 1:
            raise Bad('vocab: ' + line[:100])
        it = {'term': f[0], 'translation': f[1], 'definition': f[2], 'examples': [pair(x, line) for x in ex]}
        if note:
            it['note'] = note[0]
        literal(it, line)
    if topic:
        it['topic'] = topic
    return it


def parse(path, lessons, bank):
    L = st = None
    btopic = None
    for no, raw in enumerate(open(path, encoding='utf-8'), 1):
        line = raw.strip()
        try:
            if line.startswith('=== bank '):
                btopic, L = line.split()[2], None
                if not TOPIC.match(btopic):
                    raise Bad('тема банка?')
                bank.setdefault(btopic, [])
                continue
            if line.startswith('=== '):
                head, title = line[4:].split(' | ', 1)
                lid, kind, minutes, topic = head.split()
                m = re.fullmatch(r'(a1|a2|b1|c1)(?:w(\d\d)[abc]|diag)', lid)
                if not m:
                    raise Bad('номер урока ' + lid)
                lv, wk = m.group(1), int(m.group(2) or 0)
                L = {'id': lid, 'level': lv, 'week': wk, 'kind': kind, 'title': title.strip(), 'minutes': int(minutes), 'topic': topic,
                     'can': [], 'steps': [], 'cards': [], 'extra': []}
                if lid in lessons:
                    raise Bad('повтор урока ' + lid)
                lessons[lid] = L
                st = btopic = None
                continue
            if btopic:
                if not line:
                    continue
                t = {'g': 'gap', 'c': 'choose', 't': 'translate', 'x': 'transform'}.get(line[:2].strip())
                if not t or line[1] != ' ':
                    raise Bad('строка банка: ' + line[:80])
                bank[btopic].append({'type': t, **item(t, line[2:].strip())})
                continue
            if line.startswith('## '):
                f = [x.strip() for x in line[3:].split(' | ')]
                name = f.pop(0)
                if name in ('cards', 'extra', 'can'):
                    st = {'type': name}
                    continue
                if name not in DEF:
                    raise Bad('неизвестный шаг ' + name)
                topic = f.pop() if f and TOPIC.match(f[-1]) else None
                st = {'type': 'dictation' if name == 'dict' else name, 'title': f[0] if f and f[0] else DEF[name][0]}
                if name in ('speak', 'write', 'text', 'theory'):
                    if DEF[name][1]:
                        st['instruction'] = DEF[name][1]
                else:
                    st['instruction'] = f[1] if len(f) > 1 and f[1] else DEF[name][1]
                if name == 'dict':
                    topic = 'L:dictation'
                if name == 'text':
                    topic = 'R:reading'
                if topic:
                    st['topic'] = topic
                if name == 'theory':
                    st.update(html='', examples=[], traps=[])
                elif name == 'text':
                    st.update(text='', questions=[])
                elif name == 'speak':
                    st.update(prompt='', plan=[], phrases=[], seconds=int(f[1]) if len(f) > 1 else 90)
                elif name == 'write':
                    st.update(prompt='', min=int(f[1]) if len(f) > 1 else 25, max=int(f[2]) if len(f) > 2 else 80, checklist=[], model='')
                else:
                    st['items'] = []
                L['steps'].append(st)
                continue
            if not line or st is None:
                continue
            t = st['type']
            if t == 'theory':
                if line[0] == '<':
                    st['html'] += line
                elif line[0] == '+':
                    st['examples'].append(pair(line[1:].strip(), line))
                elif line[0] == '!':
                    f, _ = fields(line[1:].strip())
                    need(f, 3, line)
                    st['traps'].append({'wrong': f[0], 'right': f[1], 'why': f[2]})
                else:
                    raise Bad('theory: ' + line[:80])
            elif t == 'text':
                if line.startswith('? '):
                    f, _ = fields(line[2:])
                    need(f, 2, line)
                    o, a = options(f[0], f[1], line)
                    st['questions'].append({'q': f[0], 'options': o, 'answer': a})
                else:
                    st['text'] += ('\n\n' if st['text'] else '') + line
            elif t in ('speak', 'write'):
                m, body = line[0], line[1:].strip()
                a, b = ('plan', 'phrases') if t == 'speak' else ('checklist', 'model')
                if m == '>':
                    st['prompt'] += ('\n' if st['prompt'] else '') + body
                elif m == '-':
                    st[a].append(body)
                elif m == '=':
                    if t == 'speak':
                        st[b].append(body)
                    else:
                        st[b] += ('\n\n' if st[b] else '') + body
                else:
                    raise Bad(t + ': ' + line[:80])
            elif t == 'dictation':
                st['items'].append({'en': line})
            elif t == 'cards':
                f, _ = fields(line)
                ex, note = [x for x in f[3:] if ' ~ ' in x], [x for x in f[3:] if ' ~ ' not in x]
                if len(f) < 4 or not 1 <= len(ex) <= 2 or len(note) > 1:
                    raise Bad('карточка: ' + line[:80])
                tag = {'vocab': 'Vocab'}.get(L['kind'], 'Grammar')
                literal({'term': f[0], 'examples': [pair(x, line) for x in ex]}, line)
                L['cards'].append({'term': f[0], 'translation': f[1], 'definition': f[2], 'examples': [pair(x, line) for x in ex], **({'note': note[0]} if note else {}),
                                   'tags': [f'EN {L["level"].upper()} W{L["week"]:02d}', tag]})
            elif t == 'can':
                L['can'].append(line.lstrip('- '))
            elif t == 'extra':
                L['extra'].append(line.lstrip('- '))
            else:
                st['items'].append(item(t, line))
        except (Bad, ValueError) as e:
            print(f'{os.path.basename(path)}:{no}: {e}')
            parse.errors += 1


parse.errors = 0


def programme(path):
    """@ id | уровень | название | описание | о неделе;  * цель уровня;  # блок;  - цель блока;  w А | Б | В;  t тема | название"""
    levels, topics = [], {}
    B = None
    for no, raw in enumerate(open(path, encoding='utf-8'), 1):
        line = raw.strip()
        if not line:
            continue
        m, f = line[0], [x.strip() for x in line[1:].split(' | ')]
        if m == '@':
            levels.append({'id': f[0], 'title': f[1], 'name': f[2], 'desc': f[3], 'week': f[4], 'can': [], 'blocks': []})
        elif m == '*':
            levels[-1]['can'].append(f[0])
        elif m == '#':
            B = {'n': len(levels[-1]['blocks']) + 1, 'title': f[0], 'can': [], 'weeks': []}
            levels[-1]['blocks'].append(B)
        elif m == '-':
            B['can'].append(f[0])
        elif m == 'w':
            assert len(f) == 3, (no, line)
            wn = sum(len(b['weeks']) for b in levels[-1]['blocks']) + 1
            B['weeks'].append({'n': wn, 'lessons': [{'id': f"{levels[-1]['id']}w{wn:02d}{x}", 'label': lab, 'title': t}
                              for x, lab, t in zip('abc', ('А · Грамматика', 'Б · Слова и текст', 'В · Закрепление и речь'), f)]})
        elif m == 't':
            topics[f[0]] = f[1]
        else:
            raise SystemExit(f'programme.txt:{no}: {line}')
    return levels, topics


SCORED = {'choose', 'gap', 'transform', 'translate', 'order', 'text', 'dictation'}

if __name__ == '__main__':
    levels, topics = programme(os.path.join(SRC, 'programme.txt'))
    lessons, extra = {}, {}
    for p in sorted(glob.glob(os.path.join(SRC, '[abc][12]*.txt'))):
        parse(p, lessons, extra)
    b2 = json.load(open(os.path.join(OUT, 'index.json'), encoding='utf-8'))['topics']
    err = parse.errors
    def bad(*a):
        global err
        err += 1
        print(*a)
    for L in levels:
        if L['id'] + 'diag' in lessons:
            L['diag'] = {'id': L['id'] + 'diag', 'title': lessons[L['id'] + 'diag']['title'], 'ready': True}
    planned = {l['id']: l for L in levels for b in L['blocks'] for w in b['weeks'] for l in w['lessons']}
    planned.update({L['diag']['id']: L['diag'] for L in levels if L.get('diag')})
    bank, stat = {}, {}
    for lid, L in lessons.items():
        if lid not in planned:
            bad(lid, 'нет в программе')
            continue
        used = {L['topic']}
        n = 0
        kinds = set()
        for st in L['steps']:
            kinds.add(st['type'])
            items = st.get('items') or st.get('questions') or []
            n += len(items) if st['type'] in SCORED else 0
            if st['type'] not in ('theory', 'speak', 'write') and not items:
                bad(lid, 'пустой шаг', st['type'])
            seen = set()
            for it in items:
                k = it.get('q') or it.get('ru') or it.get('en') or it.get('term')
                if k in seen:
                    bad(lid, 'повтор', k)
                seen.add(k)
                if 'options' in it and len(set(it['options'])) != len(it['options']):
                    bad(lid, 'одинаковые варианты', k)
                t = it.get('topic') or st.get('topic') or L['topic']
                used.add(t)
                if st['type'] in ('choose', 'gap', 'transform', 'translate', 'order') and not re.match('[VRL]:', t) and L['kind'] != 'diag':
                    bank.setdefault(t, []).append({'type': st['type'], 'title': st['title'], 'instruction': st['instruction'], **{a: b for a, b in it.items() if a != 'topic'}})
        used.discard('-')
        for t in used:
            if t not in topics and t not in b2:
                bad(lid, 'тема без названия', t)
        if not L['can']:
            bad(lid, 'нет целей')
        if n < 15:
            bad(lid, 'мало заданий:', n)
        if lid[-1] == 'c' and not kinds & {'speak', 'write'}:
            bad(lid, 'нет речи или письма')
        stat[lid[:2]] = stat.get(lid[:2], 0) + n
        planned[lid]['title'] = L['title']
        L = {k: v for k, v in L.items() if v or k not in ('extra', 'cards')}
        json.dump(L, open(os.path.join(OUT, lid + '.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    for t, v in extra.items():   # === bank: добавочные задания
        if t not in topics and t not in b2:
            bad('банк: тема без названия', t)
        bank.setdefault(t, []).extend({'title': DEF[x['type']][0], 'instruction': DEF[x['type']][1], **x} for x in v)
    for lid, l in planned.items():
        l['ready'] = lid in lessons
    json.dump({'version': 1, 'levels': levels, 'topics': topics}, open(os.path.join(OUT, 'levels.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    json.dump({'version': 1, 'topics': {t: v for t, v in bank.items() if t not in b2}}, open(os.path.join(OUT, 'practice-levels.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=0)
    print('уроков', len(lessons), 'из', len(planned), '· заданий', stat, '· тем в банке', len(bank), '· ошибок', err)
    sys.exit(1 if err else 0)
