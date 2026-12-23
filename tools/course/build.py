# -*- coding: utf-8 -*-
"""Компилятор уроков: короткий текстовый формат tools/course/src/*.txt → static/course/wNNx.json + банк заданий.
python3 -I tools/course/build.py            — собрать всё (уроки недель 5–40 и src/bank.json для practice_bank.py)

Файл состоит из частей «=== id kind минуты тема | Заголовок» (урок) и «=== bank Тема» (банк «Работы над ошибками»).
Поля разделяет « | », варианты « ; », перевод примера « ~ », правильный вариант помечен «*» (порядок вариантов
перемешивается по хешу вопроса). Последнее поле вида G:… / B1:… / V:… — тема задания.
  ## theory | заголовок     <html>…   + en ~ ru    ! неверно | верно | почему
  ## choose | заголовок | инструкция | тема      вопрос | *верно ; неверно | пояснение
  ## gap                    вопрос с ___ | ответ ; ответ | пояснение     (несколько пропусков: a ; b && c)
  ## transform              исходное | СЛОВО | вопрос с ___ | ответ ; ответ | пояснение
  ## translate              русский | ответ ; ответ | пояснение
  ## order                  предложение | русский
  ## vocab                  слово | перевод | определение | en ~ ru | en ~ ru | заметка
  ## text | заголовок       абзацы, затем «? вопрос | *a ; b ; c»
  ## dict                   предложение
  ## speak | заголовок | секунды      > задание   - план   = фраза
  ## write | заголовок | мин | макс   > задание   - чек-лист   = абзац образца
  ## cards                  слово | перевод | определение | en ~ ru | en ~ ru
  ## extra                  строки с доп. практикой
Банк: g/c/t/x + поля шагов gap/choose/translate/transform."""
import glob, hashlib, json, os, random, re, sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
OUT = os.path.join(ROOT, 'static', 'course')
TOPIC = re.compile(r'^(G|B1|V|R|L):[a-z0-9-]+$')
DEF = {
    'choose': ('Выберите вариант', 'Выберите правильный вариант.'),
    'gap': ('Вставьте форму', 'Вставьте слово из скобок в нужной форме.'),
    'transform': ('Трансформация (B2 First, часть 4)', 'Перепишите, используя слово в рамке (2–5 слов, слово не изменять).'),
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
        need(f, 6, line)
        it = {'term': f[0], 'translation': f[1], 'definition': f[2], 'examples': [pair(f[3], line), pair(f[4], line)], 'note': f[5]}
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
                wk = int(lid[1:3])
                L = {'id': lid, 'week': wk, 'kind': kind, 'title': title.strip(), 'minutes': int(minutes), 'topic': topic,
                     'steps': [], 'cards': [], 'extra': []}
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
                if name in ('cards', 'extra'):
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
                if len(f) not in (4, 5):
                    raise Bad('карточка: ' + line[:80])
                tag = {'vocab': 'Vocab'}.get(L['kind'], 'Grammar')
                L['cards'].append({'term': f[0], 'translation': f[1], 'definition': f[2], 'examples': [pair(x, line) for x in f[3:]],
                                   'tags': [f'EN W{L["week"]:02d}', tag]})
            elif t == 'extra':
                L['extra'].append(line.lstrip('- '))
            else:
                st['items'].append(item(t, line))
        except (Bad, ValueError) as e:
            print(f'{os.path.basename(path)}:{no}: {e}')
            parse.errors += 1


parse.errors = 0

if __name__ == '__main__':
    lessons, bank = {}, {}
    for p in sorted(glob.glob(os.path.join(HERE, 'src', '*.txt'))):
        parse(p, lessons, bank)
    seen = {}
    for t, items in bank.items():
        for it in items:
            k = it.get('q') or it.get('ru')
            if k in seen:
                print('повтор в банке:', t, seen[k], k)
            seen[k] = t
    for lid, L in lessons.items():
        if len(L['steps']) < 4:
            parse.errors += 1
            print(f'{lid}: мало шагов ({len(L["steps"])}) — потеряны заголовки «## »?')
        L = {k: v for k, v in L.items() if v or k not in ('extra',)}
        json.dump(L, open(os.path.join(OUT, lid + '.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    json.dump(bank, open(os.path.join(HERE, 'src', 'bank.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=0)
    print('уроков', len(lessons), '· банк', {t: len(v) for t, v in bank.items()}, '· ошибок', parse.errors)
    sys.exit(1 if parse.errors else 0)
