# -*- coding: utf-8 -*-
"""1.15.0: тематический блок «Герундий, инфинитив и предлоги» (gp1–gp5).
Ilya (21.12.2026): «плохо понимаю герундий и предлоги — темы, которые нужно просто знать».
Источники для отбора: Golitsynsky «Грамматика» (герундий, упр. 399–418; список глаголов с предлогами + -ing, с. 332),
Destination B2 Unit 17 (-ing / to, p106) и Word patterns (p208), списки dependent prepositions B2 First.
Упражнения свои. Запуск: python3 tools/course/gp_lessons.py  →  static/course/gp1..gp5.json
"""
import json, os

TAGS = ['EN GP', 'Grammar']


def TH(title, html, examples, traps, topic):
    return {'type': 'theory', 'title': title, 'topic': topic, 'html': html,
            'examples': [{'en': e, 'ru': r} for e, r in examples],
            'traps': [{'wrong': w, 'right': r, 'why': y} for w, r, y in traps]}


def CH(q, o, a, e, topic=None):
    d = {'q': q, 'options': o, 'answer': a, 'explain': e}
    if topic: d['topic'] = topic
    return d


def G(q, a, e, topic=None):
    d = {'q': q, 'answers': a, 'explain': e}
    if topic: d['topic'] = topic
    return d


def TF(pre, key, q, a, e, topic=None):
    d = {'pre': pre, 'key': key, 'q': q, 'answers': a, 'explain': e}
    if topic: d['topic'] = topic
    return d


def TR(ru, a, e, topic=None):
    d = {'ru': ru, 'answers': a, 'explain': e}
    if topic: d['topic'] = topic
    return d


def CARD(term, tr, definition, ex):
    for en, _ in ex:
        assert term.lower() in en.lower(), (term, en)
    return {'term': term, 'translation': tr, 'definition': definition,
            'examples': [{'en': en, 'ru': ru} for en, ru in ex], 'tags': TAGS}


def step(type_, title, instruction, items, topic=None, **kw):
    d = {'type': type_, 'title': title, 'instruction': instruction, 'items': items}
    if topic: d['topic'] = topic
    d.update(kw)
    return d


T_TF = 'Перепишите, используя слово в рамке (2–5 слов, слово не изменять).'
EXTRA = ['Голицынский «Грамматика»: герундий, упр. 399–418 (с. 325–339), список глаголов с предлогами — с. 332',
         'Destination B2: Unit 17 (-ing / инфинитив), p. 106; Word patterns, p. 208']

# =====================================================================
# gp1 — глагол + -ing или to + глагол
# =====================================================================
GI = 'G:gerund-infinitive'
gp1 = {
 'id': 'gp1', 'kind': 'grammar', 'title': 'Глагол + -ing или to + глагол', 'minutes': 35, 'topic': GI,
 'steps': [
  TH('После каких глаголов -ing, а после каких to', (
   '<p>После одних глаголов следующий глагол стоит в форме <b>-ing</b>, после других — <b>to + глагол</b>. '
   'Логичного правила почти нет: эти списки просто запоминают, как падежи после русских глаголов.</p>'
   '<table><tr><th>+ -ing</th><th>+ to + глагол</th></tr>'
   '<tr><td>enjoy, finish, avoid, mind, keep, practise, suggest, consider, imagine, miss, admit, deny, risk, '
   'give up, put off, can\'t stand, can\'t help, feel like, it\'s worth</td>'
   '<td>want, would like, decide, plan, hope, expect, agree, refuse, promise, offer, manage, fail, afford, learn, '
   'seem, need, arrange, pretend, tend</td></tr></table>'
   '<p><b>Подсказка:</b> to + глагол чаще смотрит вперёд (хочу, решил, обещаю <i>сделать</i>), '
   '-ing — о самом действии как процессе или опыте (нравится, закончил, избегаю <i>делать</i>).</p>'
   '<p><b>«Хочу, чтобы ты…»</b>: want / ask / tell / allow / encourage / expect / remind / advise + <b>кого-то + to + глагол</b>: '
   'I want <b>you to check</b> it. Никогда не <i>want that</i>.</p>'
   '<p><b>make и let</b> + кого-то + глагол <b>без to</b>: Let me <b>explain</b>. She made us <b>rewrite</b> it. '
   'После help можно и так, и так: help me (to) find.</p>'
   '<p><b>И так, и так</b> (смысл почти тот же): like, love, hate, prefer, start, begin, continue.</p>'),
   [('I enjoy explaining difficult topics in a simple way.', 'Мне нравится объяснять сложные темы просто.'),
    ('Have you finished checking the tests?', 'Ты закончил проверять контрольные?'),
    ('Try to avoid making the same mistake twice.', 'Старайся не делать одну и ту же ошибку дважды.'),
    ('We decided to start the lesson with a short quiz.', 'Мы решили начать урок с короткого теста.'),
    ("I can't afford to buy a new laptop this year.", 'Я не могу себе позволить купить новый ноутбук в этом году.'),
    ('I want you to show your working.', 'Я хочу, чтобы ты показал решение.'),
    ('Let me explain it again with a diagram.', 'Давай я объясню это ещё раз с рисунком.'),
    ('Would you mind closing the window?', 'Вы не против закрыть окно?')],
   [('I enjoy to teach.', 'I enjoy teaching.', 'enjoy всегда с -ing.'),
    ('I want that you explain it.', 'I want you to explain it.', 'want + кого-то + to + глагол, без that.'),
    ('I suggest you to try again.', 'I suggest trying again. / I suggest (that) you try again.', 'После suggest не бывает «кого-то + to».'),
    ('Let me to explain.', 'Let me explain.', 'После let и make глагол без to.')], GI),
  step('choose', '-ing или to?', 'Выберите правильную форму.', [
   CH('She keeps ___ the same question.', ['asking', 'to ask'], 0, 'keep + -ing = всё время делать, продолжать.'),
   CH('We hope ___ the project by Friday.', ['finishing', 'to finish'], 1, 'hope + to + глагол.'),
   CH('Would you mind ___ a little louder?', ['speaking', 'to speak'], 0, 'mind + -ing: Would you mind speaking…?'),
   CH('He refused ___ for the broken window.', ['paying', 'to pay'], 1, 'refuse + to + глагол.'),
   CH('Have you considered ___ online lessons?', ['giving', 'to give'], 0, 'consider + -ing = подумывать о том, чтобы.'),
   CH('The students managed ___ the problem in ten minutes.', ['solving', 'to solve'], 1, 'manage + to = суметь (несмотря на трудность).'),
   CH('My parents never let me ___ video games on school nights.', ['play', 'to play', 'playing'], 0, 'let + кого-то + глагол без to.'),
   CH('The teacher asked us ___ our phones away.', ['put', 'to put', 'putting'], 1, 'ask + кого-то + to + глагол.'),
   CH('I suggest ___ a short break.', ['taking', 'to take'], 0, 'suggest + -ing.'),
   CH("It's not worth ___ about that question; it won't be on the exam.", ['worrying', 'to worry'], 0, "it's worth + -ing = стоит (того, чтобы)."),
  ]),
  step('gap', 'Раскройте скобки', 'Поставьте глагол в нужную форму: -ing, to + глагол или просто глагол.', [
   G("I can't stand ___ (wait) in long queues.", ['waiting'], "can't stand + -ing = терпеть не могу."),
   G('She promised ___ (send) me the answers tonight.', ['to send'], 'promise + to.'),
   G('They agreed ___ (move) the test to Monday.', ['to move'], 'agree + to.'),
   G("He admitted ___ (copy) his friend's homework.", ['copying', 'having copied'], 'admit + -ing = признаться, что сделал.'),
   G('We need ___ (practise) this type of equation more.', ['to practise', 'to practice'], 'need + to.'),
   G('Have you finished ___ (write) your essay?', ['writing'], 'finish + -ing.'),
   G("I don't feel like ___ (go) out tonight.", ['going'], 'feel like + -ing = хочется, есть настроение.'),
   G('The new rules allow students ___ (use) calculators.', ['to use'], 'allow + кого-то + to.'),
   G('My tutor made me ___ (do) the whole exercise again.', ['do'], 'make + кого-то + глагол без to.'),
   G('Imagine ___ (live) without the internet!', ['living'], 'imagine + -ing.'),
   G("Our school can't afford ___ (buy) new computers.", ['to buy'], 'afford + to.'),
   G('She gave up ___ (eat) sugar last year.', ['eating'], 'give up + -ing = бросить.'),
  ]),
  step('transform', 'Трансформация (B2 First, часть 4)', T_TF, [
   TF('"Please don\'t talk during the test," the teacher said to us.', 'TOLD', 'The teacher ___ during the test.',
      ['told us not to talk'], 'tell + кого-то + not to + глагол.'),
   TF('"I didn\'t break the projector," said Tom.', 'DENIED', 'Tom ___ the projector.',
      ['denied breaking', 'denied having broken'], 'deny + -ing = отрицать, что сделал.'),
   TF('"Let\'s start with the hardest problem," said Anna.', 'SUGGESTED', 'Anna ___ with the hardest problem.',
      ['suggested starting', 'suggested that we start', 'suggested that we should start', 'suggested we start', 'suggested we should start', 'suggested beginning'],
      'suggest + -ing или suggest (that) we + глагол; не suggest to.'),
   TF('It was hard, but in the end I solved the problem.', 'MANAGED', 'In the end I ___ the problem.',
      ['managed to solve'], 'manage + to = сумел, хотя было трудно.'),
   TF("My parents didn't allow me to go to the party.", 'LET', 'My parents ___ to the party.',
      ["didn't let me go", 'did not let me go'], 'let + кого-то + глагол без to.'),
  ], example={'pre': '"I\'ll definitely help you with the project," said Ben.', 'key': 'PROMISED',
              'q': 'Ben ___ me with the project.', 'answer': 'promised to help',
              'full': 'Ben promised to help me with the project.', 'note': 'promise + to + глагол: 3 слова, слово в рамке не изменилось.'}),
  step('translate', 'Переведите', 'Переведите на английский.', [
   TR('Мне нравится решать сложные задачи.',
      ['I enjoy solving difficult problems.', 'I like solving difficult problems.', 'I like to solve difficult problems.',
       'I love solving difficult problems.', 'I enjoy solving hard problems.', 'I like solving hard problems.', 'I enjoy solving complex problems.'],
      'enjoy + -ing; после like можно и -ing, и to.'),
   TR('Я хочу, чтобы ты повторил эту тему.',
      ['I want you to revise this topic.', 'I want you to review this topic.', 'I want you to go over this topic.', 'I want you to revise this subject.'],
      'want + кого-то + to + глагол. «I want that you…» — ошибка.'),
   TR('Постарайся не опаздывать на уроки.',
      ['Try not to be late for lessons.', 'Try not to be late for classes.', 'Try not to be late for your lessons.', 'Try not to be late for your classes.'],
      'try + to = стараться; not ставится перед to: try not to be late.'),
   TR('Вы не против, если я открою окно?',
      ['Do you mind if I open the window?', 'Would you mind if I opened the window?', 'Do you mind me opening the window?',
       'Would you mind me opening the window?', 'Do you mind my opening the window?', 'Would you mind if I open the window?'],
      'mind + -ing или mind if I…'),
   TR('Учитель разрешил нам пользоваться калькуляторами.',
      ['The teacher let us use calculators.', 'The teacher allowed us to use calculators.', 'The teacher let us use our calculators.',
       'The teacher allowed us to use our calculators.'],
      'let + кого-то + глагол без to; allow + кого-то + to.'),
   TR('Она бросила курить два года назад.',
      ['She gave up smoking two years ago.', 'She quit smoking two years ago.', 'She stopped smoking two years ago.'],
      'give up / quit / stop + -ing.'),
   TR('Я не могу позволить себе потратить на это весь вечер.',
      ["I can't afford to spend the whole evening on this.", "I can't afford to spend all evening on this.",
       "I can't afford to spend the whole evening on it.", "I can't afford to spend all evening on it."],
      'afford + to; spend time on sth.'),
  ]),
 ],
 'cards': [
  CARD('would you mind', 'вы не против…? (+ -ing)', 'polite request: would you mind + -ing',
       [('Would you mind closing the door?', 'Вы не против закрыть дверь?'), ('Would you mind repeating the question?', 'Не могли бы вы повторить вопрос?')]),
  CARD('is worth', 'стоит (того, чтобы) + -ing', 'be worth + -ing: it is a good idea to do',
       [('This book is worth reading.', 'Эту книгу стоит прочитать.'), ('It is worth checking your answer twice.', 'Ответ стоит проверить дважды.')]),
  CARD("can't afford to", 'не могу себе позволить', 'not have enough money or time to do sth',
       [("We can't afford to lose any more time.", 'Мы не можем позволить себе терять время.'), ("I can't afford to buy it now.", 'Сейчас я не могу себе позволить это купить.')]),
  CARD('managed to', 'сумел, удалось', 'succeeded in doing sth difficult',
       [('I finally managed to finish the report.', 'Мне наконец удалось закончить отчёт.'), ('They managed to find the mistake.', 'Они сумели найти ошибку.')]),
  CARD('kept asking', 'всё время спрашивал', 'keep + -ing: do sth again and again',
       [('He kept asking the same question.', 'Он всё время задавал один и тот же вопрос.'), ('She kept asking me for help.', 'Она всё время просила меня о помощи.')]),
  CARD('let me explain', 'давай я объясню', 'let + person + verb without to',
       [('Let me explain it with an example.', 'Давай я объясню на примере.'), ('Let me explain why this is wrong.', 'Давай я объясню, почему это неверно.')]),
  CARD('I want you to', 'я хочу, чтобы ты…', 'want + person + to + verb (not «want that»)',
       [('I want you to read the task carefully.', 'Я хочу, чтобы ты внимательно прочитал задание.'), ('I want you to show your working.', 'Я хочу, чтобы ты показал решение.')]),
  CARD('I suggest taking', 'предлагаю (сделать)', 'suggest + -ing',
       [('I suggest taking a short break.', 'Предлагаю сделать короткий перерыв.'), ('I suggest taking the bus.', 'Предлагаю поехать на автобусе.')]),
  CARD("can't stand", 'терпеть не могу', "can't stand + -ing or noun",
       [("I can't stand waiting.", 'Терпеть не могу ждать.'), ("She can't stand noisy classrooms.", 'Она терпеть не может шумные классы.')]),
  CARD('feel like', 'хочется, есть настроение (+ -ing)', 'want to do sth at the moment',
       [("I don't feel like cooking tonight.", 'Мне не хочется сегодня готовить.'), ('Do you feel like going for a walk?', 'Хочешь прогуляться?')]),
 ],
 'extra': EXTRA,
}

# =====================================================================
# gp2 — предлог + -ing; to как предлог; remember / stop / try
# =====================================================================
PI = 'G:prep-ing'
gp2 = {
 'id': 'gp2', 'kind': 'grammar', 'title': 'После предлога -ing; remember / stop / try', 'minutes': 35, 'topic': PI,
 'steps': [
  TH('После любого предлога — -ing', (
   '<p><b>Главное правило:</b> после <b>любого предлога</b> (in, at, of, for, about, on, with, without, before, after, by, instead of…) '
   'глагол стоит в форме <b>-ing</b>. После предлога не бывает ни to + глагол, ни просто глагол.</p>'
   '<table><tr><th>Конструкция</th><th>Пример</th></tr>'
   '<tr><td>interested in, good at, tired of, afraid of + -ing</td><td>I\'m good at <b>explaining</b>.</td></tr>'
   '<tr><td>before, after, without, instead of, by + -ing</td><td>Check it before <b>handing</b> it in. You learn by <b>doing</b>.</td></tr>'
   '<tr><td>thank for, apologise for, insist on, think of, succeed in + -ing</td><td>Thank you for <b>helping</b>.</td></tr>'
   '<tr><td>What about / How about + -ing</td><td>How about <b>starting</b> with a quiz?</td></tr></table>'
   '<p><b>Ловушка: to тоже бывает предлогом.</b> Тогда после него -ing: look forward <b>to seeing</b>, be / get used <b>to working</b>, '
   'object <b>to doing</b>, prefer X <b>to</b> Y-ing, when it comes <b>to explaining</b>, the key <b>to learning</b>, in addition <b>to teaching</b>.</p>'
   '<p><b>Проверка:</b> если после to можно поставить существительное (look forward <b>to the holidays</b>), это предлог, и дальше нужен -ing.</p>'),
   [("I'm interested in learning more about statistics.", 'Мне интересно узнать больше о статистике.'),
    ('Read the question twice before answering.', 'Прочитай вопрос дважды, прежде чем отвечать.'),
    ('She left without saying goodbye.', 'Она ушла, не попрощавшись.'),
    ('You can improve your English by reading every day.', 'Ты можешь улучшить английский, если будешь читать каждый день.'),
    ('Thank you for explaining it so clearly.', 'Спасибо, что так понятно объяснил.'),
    ('I look forward to hearing from you.', 'С нетерпением жду вашего ответа.'),
    ("I'm not used to getting up so early.", 'Я не привык вставать так рано.'),
    ('Instead of copying the answer, try to understand it.', 'Вместо того чтобы списывать ответ, постарайся его понять.')],
   [('I look forward to see you.', 'I look forward to seeing you.', 'Здесь to — предлог, после него -ing.'),
    ('Before to start, read the task.', 'Before starting, read the task.', 'После before — -ing (или целое предложение: before you start).'),
    ("I'm interesting in learning Spanish.", "I'm interested in learning Spanish.", 'interested (мне интересно) + in + -ing; interesting = интересный.'),
    ('Thank you for help me.', 'Thank you for helping me.', 'for — предлог, значит -ing.')], PI),
  TH('remember, forget, stop, try: смысл меняется', (
   '<p>У этих глаголов <b>-ing</b> и <b>to</b> дают разный смысл.</p>'
   '<table><tr><th>Глагол</th><th>+ to + глагол</th><th>+ -ing</th></tr>'
   '<tr><td><b>remember</b></td><td>не забыть сделать (сначала вспомнил, потом сделал): Remember <b>to bring</b> a calculator.</td>'
   '<td>помнить, что делал: I remember <b>meeting</b> him.</td></tr>'
   '<tr><td><b>forget</b></td><td>забыть сделать: I forgot <b>to save</b> the file.</td><td>забыть, что было (обычно never forget): I\'ll never forget <b>seeing</b> the sea.</td></tr>'
   '<tr><td><b>stop</b></td><td>остановиться, чтобы сделать: We stopped <b>to buy</b> coffee.</td><td>перестать: Stop <b>talking</b>!</td></tr>'
   '<tr><td><b>try</b></td><td>стараться, пытаться (трудно): I tried <b>to open</b> it, but it was locked.</td><td>попробовать как способ: Try <b>restarting</b> the computer.</td></tr>'
   '<tr><td><b>regret</b></td><td>с сожалением сообщить: We regret <b>to inform</b> you…</td><td>жалеть о сделанном: I regret <b>not studying</b> harder.</td></tr>'
   '<tr><td><b>go on</b></td><td>перейти к следующему: He went on <b>to explain</b> the next rule.</td><td>продолжать то же: She went on <b>talking</b>.</td></tr></table>'),
   [('Remember to show all your working.', 'Не забудь показать всё решение.'),
    ('I remember solving this problem last year.', 'Помню, что решал эту задачу в прошлом году.'),
    ('Stop talking and listen, please.', 'Перестаньте разговаривать и послушайте.'),
    ('On the way home we stopped to buy some bread.', 'По дороге домой мы остановились, чтобы купить хлеба.'),
    ("If the formula doesn't work, try drawing a diagram.", 'Если формула не работает, попробуй нарисовать схему.'),
    ('I tried to finish the test, but I ran out of time.', 'Я пытался закончить тест, но не хватило времени.')],
   [("Don't forget doing your homework.", "Don't forget to do your homework.", 'Не забыть сделать (в будущем) → to.'),
    ('I stopped to smoke last year.', 'I stopped smoking last year.', 'Перестать → -ing. stop to smoke = остановиться, чтобы покурить.')], PI),
  step('choose', 'Выберите форму', 'Выберите правильный вариант.', [
   CH("I'm looking forward to ___ my new students.", ['meet', 'meeting', 'to meet'], 1, 'look forward to + -ing: to здесь предлог.'),
   CH("She's very good at ___ things simple.", ['make', 'making', 'to make'], 1, 'good at + -ing.'),
   CH("You can't learn maths without ___ problems yourself.", ['solve', 'solving', 'to solve'], 1, 'without + -ing.'),
   CH('Please remember ___ the door when you leave.', ['locking', 'to lock'], 1, 'Не забудь сделать (потом) → remember to.'),
   CH("I'll never forget ___ my first lesson — I was so nervous!", ['giving', 'to give'], 0, 'Помню, как было (в прошлом) → forget + -ing.'),
   CH('We stopped ___ a photo of the mountains.', ['taking', 'to take'], 1, 'Остановились, чтобы сфотографировать → stop to.'),
   CH('My brother has finally stopped ___ his nails.', ['biting', 'to bite'], 0, 'Перестал → stop + -ing.'),
   CH("The printer isn't working. Try ___ it off and on again.", ['turning', 'to turn'], 0, 'Попробуй как способ → try + -ing.'),
   CH("He isn't used to ___ in front of a large audience.", ['speak', 'speaking', 'to speak'], 1, 'be used to + -ing: to — предлог.'),
   CH('How about ___ the lesson with a game?', ['start', 'starting', 'to start'], 1, 'How about + -ing?'),
   CH('She apologised for ___ late.', ['being', 'be', 'to be'], 0, 'apologise for + -ing.'),
  ]),
  step('gap', 'Раскройте скобки', 'Поставьте глагол в нужную форму.', [
   G('Thank you for ___ (invite) me.', ['inviting'], 'for + -ing.'),
   G("I'm tired of ___ (explain) the same thing again and again.", ['explaining'], 'tired of + -ing.'),
   G('After ___ (finish) the test, hand it to me.', ['finishing'], 'after + -ing.'),
   G('She succeeded in ___ (get) a place at Oxford.', ['getting'], 'succeed in + -ing.'),
   G("I object to ___ (pay) for something I didn't order.", ['paying'], 'object to + -ing: to — предлог.'),
   G('Did you remember ___ (send) the email to the parents?', ['to send'], 'Не забыл сделать → remember to.'),
   G("I clearly remember ___ (lock) the door, but now it's open!", ['locking', 'having locked'], 'Помню, что делал → remember + -ing.'),
   G("He's thinking of ___ (change) jobs.", ['changing'], 'think of + -ing = подумывать о том, чтобы.'),
   G("Instead of ___ (complain), let's find a solution.", ['complaining'], 'instead of + -ing.'),
   G('We tried ___ (lift) the box, but it was too heavy.', ['to lift'], 'Пытались, но было трудно → try to.'),
   G('I regret not ___ (start) English earlier.', ['starting', 'having started'], 'Жалею о том, чего не сделал → regret + not + -ing.'),
   G("You'll soon get used to ___ (work) with an interactive whiteboard.", ['working'], 'get used to + -ing.'),
  ]),
  step('transform', 'Трансформация (B2 First, часть 4)', T_TF, [
   TF("I can't wait to see you next week.", 'FORWARD', "I'm really looking ___ you next week.",
      ['forward to seeing', 'forward to meeting'], 'look forward to + -ing.'),
   TF("He didn't say goodbye when he left.", 'WITHOUT', 'He left ___ goodbye.', ['without saying'], 'without + -ing.'),
   TF("Writing essays isn't new for me, so it's easy.", 'USED', 'I ___ essays.',
      ['am used to writing', 'have got used to writing'], 'be used to + -ing = привык.'),
   TF("Don't forget to hand in your homework tomorrow.", 'REMEMBER', '___ in your homework tomorrow.',
      ['remember to hand'], 'Не забудь сделать → remember to.'),
   TF('Ann explains difficult ideas very well.', 'AT', 'Ann is ___ difficult ideas.',
      ['very good at explaining', 'good at explaining', 'excellent at explaining', 'brilliant at explaining', 'really good at explaining'],
      'good at + -ing.'),
  ], example={'pre': "Let's go to the cinema.", 'key': 'ABOUT', 'q': '___ to the cinema?', 'answer': 'how about going',
              'full': 'How about going to the cinema?', 'note': 'about — предлог, значит дальше -ing.'}),
  step('translate', 'Переведите', 'Переведите на английский.', [
   TR('Спасибо, что помог мне с этой задачей.',
      ['Thank you for helping me with this problem.', 'Thanks for helping me with this problem.',
       'Thank you for helping me with this task.', 'Thanks for helping me with this task.'],
      'thank for + -ing.'),
   TR('С нетерпением жду встречи с вами.',
      ['I look forward to meeting you.', "I'm looking forward to meeting you.", 'I look forward to seeing you.', "I'm looking forward to seeing you."],
      'look forward to + -ing: to — предлог.'),
   TR('Перед тем как сдать работу, проверь ответы.',
      ['Check your answers before handing in your work.', 'Before handing in your work, check your answers.',
       'Check your answers before you hand in your work.', 'Before you hand in your work, check your answers.',
       'Check your answers before handing your work in.', 'Check the answers before handing in the work.'],
      'before + -ing (или before you hand in).'),
   TR('Она хорошо умеет объяснять сложные темы.',
      ['She is good at explaining difficult topics.', "She's good at explaining difficult topics.",
       'She is good at explaining complex topics.', "She's good at explaining complex topics.", "She's good at explaining complicated topics."],
      'good at + -ing.'),
   TR('Не забудь принести калькулятор завтра.',
      ["Don't forget to bring a calculator tomorrow.", "Don't forget to bring your calculator tomorrow.",
       'Remember to bring a calculator tomorrow.', 'Remember to bring your calculator tomorrow.'],
      'Не забыть сделать (в будущем) → forget / remember + to.'),
   TR('Я помню, как сдавал этот экзамен.',
      ['I remember taking this exam.', 'I remember taking that exam.', 'I remember sitting this exam.', 'I remember sitting that exam.'],
      'Помню то, что было → remember + -ing; сдавать экзамен = take an exam.'),
   TR('Перестаньте разговаривать, пожалуйста.', ['Stop talking, please.', 'Please stop talking.'], 'Перестать → stop + -ing.'),
   TR('Я не привык работать по выходным.',
      ["I'm not used to working at weekends.", "I'm not used to working on weekends."],
      'be used to + -ing; at weekends (брит.), on weekends (амер.).'),
  ]),
 ],
 'cards': [
  CARD('look forward to', 'ждать с нетерпением (+ -ing)', 'to is a preposition here: look forward to + noun / -ing',
       [('I look forward to hearing from you.', 'С нетерпением жду вашего ответа.'), ('We look forward to seeing you next week.', 'Ждём встречи на следующей неделе.')]),
  CARD('used to working', 'привык работать', 'be / get used to + -ing',
       [("I'm used to working late.", 'Я привык работать допоздна.'), ("She isn't used to working with teenagers.", 'Она не привыкла работать с подростками.')]),
  CARD('without saying', 'не сказав', 'without + -ing',
       [('He left without saying a word.', 'Он ушёл, не сказав ни слова.'), ('She took my pen without saying anything.', 'Она взяла мою ручку, ничего не сказав.')]),
  CARD('instead of', 'вместо (того чтобы) + -ing', 'instead of + noun / -ing',
       [('Instead of copying, try to understand the idea.', 'Вместо того чтобы списывать, постарайся понять идею.'), ("Let's walk instead of taking the bus.", 'Давай пройдёмся пешком, а не поедем на автобусе.')]),
  CARD('thank you for', 'спасибо за (+ -ing)', 'thank sb for + noun / -ing',
       [('Thank you for helping me.', 'Спасибо, что помог мне.'), ('Thank you for coming.', 'Спасибо, что пришли.')]),
  CARD('remember to', 'не забыть (сделать)', 'remember to do = not forget a future action',
       [('Remember to bring your calculator.', 'Не забудь принести калькулятор.'), ('Please remember to sign the form.', 'Пожалуйста, не забудьте подписать бланк.')]),
  CARD('stop talking', 'перестать разговаривать', 'stop + -ing = finish doing',
       [('Stop talking and listen, please.', 'Перестаньте разговаривать и послушайте.'), ('Could you stop talking for a minute?', 'Можешь минутку помолчать?')]),
  CARD('try drawing', 'попробуй нарисовать (как способ)', 'try + -ing = do sth as an experiment',
       [('Try drawing a diagram.', 'Попробуй нарисовать схему.'), ("If you're stuck, try drawing a picture.", 'Если застрял, попробуй нарисовать картинку.')]),
  CARD('good at explaining', 'хорошо умеет объяснять', 'good at + -ing',
       [("She's good at explaining difficult ideas.", 'Она хорошо умеет объяснять сложные идеи.'), ("I'm not very good at explaining things.", 'Я не очень хорошо умею объяснять.')]),
 ],
 'extra': EXTRA,
}

# =====================================================================
# gp3 — глагол + предлог
# =====================================================================
VP = 'G:verb-prep'
gp3 = {
 'id': 'gp3', 'kind': 'grammar', 'title': 'Глагол + предлог: depend on, explain to, discuss', 'minutes': 35, 'topic': VP,
 'steps': [
  TH('Глаголы с «своими» предлогами', (
   '<p>Многие глаголы требуют определённого предлога, и он часто не совпадает с русским («зависеть <b>от</b>» = depend <b>on</b>). '
   'Учите глагол сразу с предлогом, как одно слово.</p>'
   '<table><tr><th>Предлог</th><th>Глаголы</th></tr>'
   '<tr><td><b>on</b></td><td>depend on, rely on, focus on, concentrate on, insist on, spend (time / money) on, comment on, congratulate sb on, count on</td></tr>'
   '<tr><td><b>in</b></td><td>believe in, succeed in, specialise in, take part in, result in, invest in</td></tr>'
   '<tr><td><b>for</b></td><td>wait for, look for, pay for, apply for, prepare for, apologise for, thank sb for, blame sb for, ask for</td></tr>'
   '<tr><td><b>of</b></td><td>think of, dream of, consist of, approve of, accuse sb of, remind sb of, take care of</td></tr>'
   '<tr><td><b>about</b></td><td>think about, worry about, complain about, talk about, care about, hear about</td></tr>'
   '<tr><td><b>to</b></td><td>listen to, belong to, explain sth to sb, talk to, reply to, react to, apologise to sb, refer to</td></tr>'
   '<tr><td><b>with</b></td><td>agree with, deal with, cope with, help sb with, provide sb with, share sth with</td></tr>'
   '<tr><td><b>from</b></td><td>suffer from, graduate from, recover from, prevent sb from, borrow sth from, differ from</td></tr>'
   '<tr><td><b>at</b></td><td>look at, laugh at, aim at, arrive at (здание, станция); но arrive in (город, страна)</td></tr></table>'
   '<p><b>Без предлога</b> (хотя по-русски он есть): discuss sth (обсуждать, НЕ about), enter a room, marry sb, answer a question, '
   'call / phone sb, attend a lesson, reach a place, contact sb, lack sth, approach sb.</p>'
   '<p>После предлога глагол, как всегда, в форме <b>-ing</b>: insist on <b>paying</b>, succeed in <b>passing</b>.</p>'),
   [('It depends on the weather.', 'Это зависит от погоды.'),
    ("Let's focus on the main idea.", 'Давайте сосредоточимся на главной мысли.'),
    ('Can you explain this rule to me?', 'Можешь объяснить мне это правило?'),
    ('We discussed the results at the meeting.', 'Мы обсудили результаты на собрании.'),
    ("I'm waiting for my students to finish the test.", 'Я жду, пока ученики закончат тест.'),
    ('She graduated from Moscow State University.', 'Она окончила МГУ.'),
    ('The test consists of three parts.', 'Тест состоит из трёх частей.'),
    ('I agree with you about the homework.', 'Я согласен с тобой насчёт домашнего задания.')],
   [('It depends from you.', 'It depends on you.', 'depend on, не from.'),
    ("Let's discuss about it.", "Let's discuss it.", 'discuss без предлога (но talk about it).'),
    ('Explain me this rule.', 'Explain this rule to me.', 'explain sth to sb: «кому» — через to и после того, что объясняем.'),
    ("I'm listening music.", "I'm listening to music.", 'listen to.'),
    ('I congratulate you with your birthday.', 'Congratulations on your birthday!', 'congratulate sb on sth.')], VP),
  step('choose', 'Какой предлог?', 'Выберите предлог; «—» значит предлог не нужен.', [
   CH('Whether we go or not depends ___ the weather.', ['on', 'from', 'of', 'at'], 0, 'depend on.'),
   CH('Could you explain this formula ___ me?', ['to', 'for', 'with', '—'], 0, 'explain sth to sb.'),
   CH('We need to discuss ___ the timetable.', ['about', 'on', '—', 'over'], 2, 'discuss без предлога: discuss the timetable.'),
   CH("I've been waiting ___ the bus for twenty minutes.", ['for', 'to', 'on', '—'], 0, 'wait for.'),
   CH('She has applied ___ a job at a new school.', ['for', 'to', 'on', 'at'], 0, 'apply for a job (apply to a company).'),
   CH('Our team consists ___ four teachers and two assistants.', ['of', 'from', 'in', 'with'], 0, 'consist of.'),
   CH('He suffers ___ headaches when he works too long at the computer.', ['from', 'of', 'with', 'by'], 0, 'suffer from.'),
   CH("I don't agree ___ you on this point.", ['with', 'to', 'about', 'on'], 0, 'agree with sb.'),
   CH('Who does this calculator belong ___?', ['to', 'for', 'at', 'of'], 0, 'belong to.'),
   CH('They arrived ___ London late at night.', ['in', 'at', 'to', '—'], 0, 'arrive in + город, страна; arrive at + здание, станция. Никогда arrive to.'),
   CH('She married ___ a scientist from Canada.', ['with', 'to', 'on', '—'], 3, 'marry sb — без предлога (но be married to sb).'),
   CH('Please answer ___ all the questions.', ['on', 'to', '—', 'for'], 2, 'answer a question — без предлога.'),
  ]),
  step('gap', 'Впишите предлог', 'Впишите один предлог.', [
   G('You can always rely ___ me.', ['on'], 'rely on.'),
   G('I strongly believe ___ learning by doing.', ['in'], 'believe in = верить в (идею, человека).'),
   G('She insisted ___ paying for the coffee.', ['on'], 'insist on + -ing.'),
   G('He was accused ___ cheating in the exam.', ['of'], 'accuse sb of + -ing.'),
   G('We have to deal ___ this problem today.', ['with'], 'deal with = разбираться, справляться.'),
   G('The rain prevented us ___ going outside.', ['from'], 'prevent sb from + -ing.'),
   G("What are you looking ___? Your keys?", ['for'], 'look for = искать.'),
   G("Please don't blame me ___ the mistake.", ['for'], 'blame sb for sth.'),
   G('This song reminds me ___ my school years.', ['of'], 'remind sb of sth = напоминать о.'),
   G('I congratulated her ___ passing the exam.', ['on'], 'congratulate sb on sth.'),
   G('Our school specialises ___ maths and physics.', ['in'], 'specialise in.'),
   G('Can you help me ___ my homework?', ['with'], 'help sb with sth.'),
   G('Many students complain ___ having too much homework.', ['about'], 'complain about.'),
  ]),
  step('order', 'Соберите предложение', 'Расставьте слова по порядку.', [
   {'answer': 'It depends on how much time we have.', 'ru': 'Это зависит от того, сколько у нас времени.'},
   {'answer': 'Can you explain the rule to me again?', 'ru': 'Можешь ещё раз объяснить мне правило?'},
   {'answer': 'We discussed the problem with the parents.', 'ru': 'Мы обсудили проблему с родителями.'},
   {'answer': 'She is waiting for an answer from the university.', 'ru': 'Она ждёт ответа из университета.'},
   {'answer': 'I want to focus on the most common mistakes.', 'ru': 'Я хочу сосредоточиться на самых частых ошибках.'},
  ]),
  step('translate', 'Переведите', 'Переведите на английский.', [
   TR('Это зависит от тебя.', ['It depends on you.', 'That depends on you.'], 'depend on, не from.'),
   TR('Давайте обсудим этот вопрос завтра.',
      ["Let's discuss this question tomorrow.", "Let's discuss this issue tomorrow.", "Let's discuss this matter tomorrow.",
       "Let's discuss this problem tomorrow.", "Let's discuss it tomorrow."],
      'discuss без about.'),
   TR('Объясни мне, пожалуйста, это правило.',
      ['Please explain this rule to me.', 'Explain this rule to me, please.', 'Could you explain this rule to me, please?',
       'Can you explain this rule to me, please?', 'Please explain the rule to me.'],
      'explain sth to sb; «explain me» — ошибка.'),
   TR('Я жду тебя уже полчаса.',
      ["I've been waiting for you for half an hour.", "I've been waiting for you for thirty minutes."],
      'wait for + Present Perfect Continuous (уже полчаса).'),
   TR('Она поблагодарила меня за помощь.',
      ['She thanked me for my help.', 'She thanked me for helping her.', 'She thanked me for the help.', 'She thanked me for helping.'],
      'thank sb for sth.'),
   TR('Мы ответили на все вопросы.',
      ['We answered all the questions.', "We've answered all the questions.", 'We answered all of the questions.', 'We answered all questions.'],
      'answer без предлога: answer the questions.'),
   TR('Он окончил университет в 2018 году.',
      ['He graduated from university in 2018.', 'He graduated from the university in 2018.', 'He graduated from college in 2018.'],
      'graduate from.'),
   TR('Я согласен с тобой.', ['I agree with you.'], 'agree with sb; «I am agree» — ошибка, agree — уже глагол.'),
  ]),
 ],
 'cards': [
  CARD('depend on', 'зависеть от', 'be decided by sth',
       [('It will depend on the weather.', 'Это будет зависеть от погоды.'), ('Your mark will depend on your final test.', 'Твоя оценка будет зависеть от итогового теста.')]),
  CARD('rely on', 'полагаться на', 'trust sb or sth to help',
       [('You can always rely on me.', 'Ты всегда можешь на меня положиться.'), ("Don't rely on your calculator for everything.", 'Не полагайся на калькулятор во всём.')]),
  CARD('focus on', 'сосредоточиться на', 'give most attention to sth',
       [("Let's focus on the main idea.", 'Давайте сосредоточимся на главной мысли.'), ("Today we'll focus on fractions.", 'Сегодня мы сосредоточимся на дробях.')]),
  CARD('explain it to me', 'объясни мне это', 'explain sth to sb (not «explain me»)',
       [('Can you explain it to me?', 'Можешь объяснить мне это?'), ('Could you explain it to me again?', 'Не мог бы ты объяснить мне это ещё раз?')]),
  CARD('discuss the results', 'обсудить результаты', 'discuss + object, no «about»',
       [('We need to discuss the results.', 'Нам нужно обсудить результаты.'), ("Let's discuss the results tomorrow.", 'Давайте обсудим результаты завтра.')]),
  CARD('wait for', 'ждать (кого-то, что-то)', 'stay until sb or sth comes',
       [("Let's wait for the bus here.", 'Давай подождём автобус здесь.'), ('Wait for me after the lesson.', 'Подожди меня после урока.')]),
  CARD('consists of', 'состоит из', 'be made of parts',
       [('The test consists of three parts.', 'Тест состоит из трёх частей.'), ('The course consists of forty lessons.', 'Курс состоит из сорока уроков.')]),
  CARD('deal with', 'справляться с, заниматься', 'take action to solve a problem',
       [('We have to deal with this problem today.', 'Нам нужно разобраться с этой проблемой сегодня.'), ('How do you deal with stress?', 'Как ты справляешься со стрессом?')]),
  CARD('graduated from', 'окончил(а) (вуз, школу)', 'complete studies at a university or school',
       [('She graduated from Oxford.', 'Она окончила Оксфорд.'), ('He graduated from university in 2018.', 'Он окончил университет в 2018 году.')]),
  CARD('insisted on', 'настоял(а) на (+ -ing)', 'demand sth firmly',
       [('She insisted on paying.', 'Она настояла на том, чтобы заплатить.'), ('He insisted on doing it himself.', 'Он настоял на том, чтобы сделать это сам.')]),
 ],
 'extra': EXTRA,
}

# =====================================================================
# gp4 — прилагательное / существительное + предлог
# =====================================================================
AP = 'G:adj-prep'
gp4 = {
 'id': 'gp4', 'kind': 'grammar', 'title': 'Прилагательное и существительное + предлог', 'minutes': 35, 'topic': AP,
 'steps': [
  TH('good at, interested in, the reason for', (
   '<p>Прилагательные и существительные тоже требуют «свой» предлог. Учите их парами: <b>good at</b>, <b>reason for</b>.</p>'
   '<table><tr><th>Предлог</th><th>Прилагательные</th><th>Существительные</th></tr>'
   '<tr><td><b>at</b></td><td>good at, bad at, brilliant at, surprised at</td><td>—</td></tr>'
   '<tr><td><b>in</b></td><td>interested in, involved in, experienced in</td><td>interest in, increase in, rise in, fall in, change in, difficulty in</td></tr>'
   '<tr><td><b>of</b></td><td>afraid of, proud of, tired of, aware of, capable of, fond of, jealous of, full of</td><td>advantage of, example of, cause of, way of (+ -ing)</td></tr>'
   '<tr><td><b>for</b></td><td>responsible for, famous for, ready for, late for, grateful for, suitable for</td><td>reason for, need for, demand for</td></tr>'
   '<tr><td><b>about</b></td><td>worried about, excited about, nervous about, sure about, sorry about, angry about (sth)</td><td>information about, question about</td></tr>'
   '<tr><td><b>with</b></td><td>angry with (sb), satisfied with, pleased with, familiar with, bored with, popular with</td><td>problem with, relationship with</td></tr>'
   '<tr><td><b>to</b></td><td>similar to, married to, kind to, polite to, related to</td><td>solution to, answer to, key to, attitude to, approach to</td></tr>'
   '<tr><td><b>on</b></td><td>keen on, dependent on</td><td>effect on, influence on, impact on</td></tr>'
   '<tr><td><b>from</b></td><td>different from, far from, absent from</td><td>—</td></tr></table>'
   '<p>После предлога — снова <b>-ing</b>: good at <b>explaining</b>, the key to <b>learning</b>, a reason for <b>leaving</b>.</p>'),
   [("She's really good at geometry.", 'Она очень сильна в геометрии.'),
    ("I'm interested in the history of mathematics.", 'Меня интересует история математики.'),
    ('Are you afraid of making mistakes?', 'Ты боишься делать ошибки?'),
    ('He is responsible for the school timetable.', 'Он отвечает за школьное расписание.'),
    ('This method is different from the one in the textbook.', 'Этот способ отличается от того, что в учебнике.'),
    ('There has been a big increase in the number of students.', 'Число учеников сильно выросло.'),
    ('Practice is the key to success.', 'Практика — ключ к успеху.'),
    ('Social media has a huge effect on teenagers.', 'Соцсети сильно влияют на подростков.')],
   [("I'm interesting in maths.", "I'm interested in maths.", 'interested (мне интересно) + in; interesting = интересный.'),
    ('He is married with my sister.', 'He is married to my sister.', 'married to.'),
    ("I'm angry on you.", "I'm angry with you.", 'angry with sb, angry about sth.'),
    ('She is good in maths.', 'She is good at maths.', 'good at (а «in» — только good in a crisis, good in bed и т.п.).'),
    ('The reason of the delay', 'The reason for the delay', 'reason for.')], AP),
  step('choose', 'Какой предлог?', 'Выберите предлог.', [
   CH("She's very good ___ solving puzzles.", ['at', 'in', 'on', 'with'], 0, 'good at.'),
   CH("I'm not very interested ___ football.", ['in', 'at', 'about', 'for'], 0, 'interested in.'),
   CH('Why are you so angry ___ me?', ['with', 'on', 'to', 'for'], 0, 'angry with sb.'),
   CH('Who is responsible ___ the school website?', ['for', 'of', 'on', 'about'], 0, 'responsible for.'),
   CH('My answer is similar ___ yours.', ['to', 'with', 'as', 'like'], 0, 'similar to.'),
   CH('She is married ___ a scientist.', ['to', 'with', 'on', 'for'], 0, 'be married to sb.'),
   CH("We're all very proud ___ you.", ['of', 'for', 'about', 'with'], 0, 'proud of.'),
   CH("There's been a sharp rise ___ prices this year.", ['in', 'of', 'on', 'at'], 0, 'a rise in sth.'),
   CH("What's the reason ___ your decision?", ['for', 'of', 'about', 'to'], 0, 'reason for.'),
   CH('Too much screen time can have a bad effect ___ your sleep.', ['on', 'to', 'for', 'at'], 0, 'effect on.'),
   CH("Do you know the answer ___ this question?", ['to', 'on', 'for', 'of'], 0, 'the answer to a question.'),
   CH("She's very keen ___ chess.", ['on', 'at', 'in', 'of'], 0, 'keen on = увлекаться.'),
  ]),
  step('gap', 'Впишите предлог', 'Впишите один предлог.', [
   G("I'm tired ___ waiting.", ['of'], 'tired of + -ing.'),
   G('Are you aware ___ the new rules?', ['of'], 'aware of = знать о, понимать.'),
   G('This town is famous ___ its old bridge.', ['for'], 'famous for.'),
   G("I'm very excited ___ the trip.", ['about'], 'excited about.'),
   G('Are you familiar ___ this software?', ['with'], 'familiar with = знаком с.'),
   G('Teachers should be polite ___ their students.', ['to'], 'polite to sb.'),
   G('This problem is quite different ___ the last one.', ['from', 'to'], 'different from (брит. также different to).'),
   G("He's capable ___ much better work.", ['of'], 'capable of.'),
   G("Don't be late ___ the lesson again!", ['for'], 'late for.'),
   G("There's a growing need ___ good maths teachers.", ['for'], 'need for.'),
   G("What's your attitude ___ homework?", ['to', 'towards', 'toward'], 'attitude to / towards.'),
   G('The new law had a big impact ___ small businesses.', ['on'], 'impact on.'),
   G('Her parents are very pleased ___ her progress.', ['with'], 'pleased with sth.'),
  ]),
  step('transform', 'Трансформация (B2 First, часть 4)', T_TF, [
   TF('Chess interests me a lot.', 'INTERESTED', 'I ___ chess.',
      ['am very interested in', 'am really interested in', 'am interested in'], 'be interested in.'),
   TF('Geometry is easy for Anna; she does it really well.', 'GOOD', 'Anna is ___ geometry.',
      ['really good at', 'very good at', 'good at'], 'good at.'),
   TF('Why did you leave early?', 'REASON', 'What was the ___ early?',
      ['reason for leaving', 'reason you left', 'reason why you left', 'reason that you left'], 'reason for + -ing / reason (why) you…'),
   TF('Spiders frighten my little sister.', 'AFRAID', 'My little sister ___ spiders.',
      ['is afraid of'], 'be afraid of.'),
   TF('If you want to succeed, practice is the most important thing.', 'KEY', 'Practice is the ___.',
      ['key to success', 'key to succeeding'], 'the key to sth / to + -ing.'),
  ], example={'pre': 'Maths bores her.', 'key': 'BORED', 'q': 'She ___ maths.', 'answer': 'is bored with',
              'full': 'She is bored with maths.', 'note': 'bored with (или bored by).'}),
  step('translate', 'Переведите', 'Переведите на английский.', [
   TR('Я горжусь своими учениками.',
      ['I am proud of my students.', "I'm proud of my students.", 'I am proud of my pupils.', "I'm proud of my pupils."], 'proud of.'),
   TR('Мне интересна история математики.',
      ["I'm interested in the history of mathematics.", "I'm interested in the history of maths.", "I'm interested in the history of math."],
      'be interested in.'),
   TR('Кто отвечает за расписание?',
      ['Who is responsible for the timetable?', 'Who is responsible for the schedule?', 'Who is in charge of the timetable?', 'Who is in charge of the schedule?'],
      'responsible for (или in charge of).'),
   TR('Этот способ отличается от того, что в учебнике.',
      ['This method is different from the one in the textbook.', 'This way is different from the one in the textbook.',
       'This method differs from the one in the textbook.', 'This method is different to the one in the textbook.'],
      'different from / differ from.'),
   TR('Не сердись на меня.', ["Don't be angry with me.", "Don't be angry at me.", "Don't be mad at me."], 'angry with sb (амер. также at).'),
   TR('Есть ли решение этой проблемы?',
      ['Is there a solution to this problem?', 'Is there any solution to this problem?', 'Is there an answer to this problem?'],
      'solution to.'),
   TR('Он очень хорошо играет в шахматы.',
      ['He is very good at chess.', 'He is very good at playing chess.', 'He plays chess very well.'], 'good at (+ -ing).'),
   TR('Число учеников увеличилось.',
      ['There has been an increase in the number of students.', 'There has been an increase in the number of pupils.',
       'The number of students has increased.', 'The number of pupils has increased.', 'The number of students increased.',
       'There was an increase in the number of students.', 'The number of students has grown.'],
      'an increase in sth.'),
  ]),
 ],
 'cards': [
  CARD('good at', 'хорошо умеет, силён в', 'skilful at sth / at + -ing',
       [("She's good at geometry.", 'Она сильна в геометрии.'), ("I'm not good at remembering names.", 'Я плохо запоминаю имена.')]),
  CARD('interested in', 'интересуется', 'wanting to know more about sth',
       [("I'm interested in the history of maths.", 'Меня интересует история математики.'), ('Are you interested in joining the club?', 'Тебе интересно вступить в клуб?')]),
  CARD('afraid of', 'боится', 'frightened of sth / of + -ing',
       [('Are you afraid of making mistakes?', 'Ты боишься делать ошибки?'), ('My sister is afraid of spiders.', 'Моя сестра боится пауков.')]),
  CARD('proud of', 'гордится', 'pleased with your own or sb else\'s success',
       [("I'm proud of my students.", 'Я горжусь своими учениками.'), ('Her parents are very proud of her.', 'Родители очень ею гордятся.')]),
  CARD('responsible for', 'отвечает за', 'having the job of looking after sth',
       [('He is responsible for the timetable.', 'Он отвечает за расписание.'), ('Who is responsible for this mistake?', 'Кто виноват в этой ошибке?')]),
  CARD('different from', 'отличается от', 'not the same as',
       [('This method is different from the one in the book.', 'Этот способ отличается от того, что в книге.'), ('British English is a bit different from American English.', 'Британский английский немного отличается от американского.')]),
  CARD('similar to', 'похож на', 'almost the same as',
       [('My answer is similar to yours.', 'Мой ответ похож на твой.'), ('This problem is similar to the one we did yesterday.', 'Эта задача похожа на вчерашнюю.')]),
  CARD('married to', 'женат на, замужем за', 'be married to sb (not «with»)',
       [('He is married to my sister.', 'Он женат на моей сестре.'), ('She has been married to him for ten years.', 'Она замужем за ним десять лет.')]),
  CARD('the key to', 'ключ к', 'the most important thing for achieving sth',
       [('Practice is the key to success.', 'Практика — ключ к успеху.'), ('Sleep is the key to learning well.', 'Сон — ключ к хорошей учёбе.')]),
  CARD('effect on', 'влияние на', 'a change caused by sth',
       [('Screen time has a big effect on sleep.', 'Время у экрана сильно влияет на сон.'), ('Music can have a positive effect on learning.', 'Музыка может положительно влиять на учёбу.')]),
  CARD('reason for', 'причина (чего-то)', 'why sth happens',
       [("What's the reason for the delay?", 'Какова причина задержки?'), ('There is a good reason for this rule.', 'У этого правила есть веская причина.')]),
  CARD('angry with', 'сердится на (кого-то)', 'angry with sb, angry about sth',
       [("Why are you angry with me?", 'Почему ты на меня сердишься?'), ('She was angry with herself for forgetting.', 'Она злилась на себя за то, что забыла.')]),
 ],
 'extra': EXTRA,
}

# =====================================================================
# gp5 — итог блока
# =====================================================================
gp5 = {
 'id': 'gp5', 'kind': 'test', 'title': 'Итог блока: тест и письмо', 'minutes': 40, 'topic': GI,
 'steps': [
  step('choose', 'Тест (часть 1): выберите', 'Выберите правильный вариант; «—» значит ничего не нужно.', [
   CH("I'm really looking forward ___ you.", ['to see', 'to seeing', 'seeing'], 1, 'look forward to + -ing.', PI),
   CH('Would you mind ___ the window?', ['open', 'opening', 'to open'], 1, 'mind + -ing.', GI),
   CH("Let's discuss ___ your plans.", ['about', 'on', '—'], 2, 'discuss без предлога.', VP),
   CH("She's very good ___ explaining things.", ['at', 'in', 'on'], 0, 'good at.', AP),
   CH('The teacher made us ___ the essay.', ['rewrite', 'to rewrite', 'rewriting'], 0, 'make sb do (без to).', GI),
   CH("I've decided ___ a new course.", ['taking', 'to take', 'take'], 1, 'decide + to.', GI),
   CH('He left without ___ a word.', ['say', 'saying', 'to say'], 1, 'without + -ing.', PI),
   CH('This depends ___ your answer.', ['on', 'from', 'of'], 0, 'depend on.', VP),
   CH("What's the reason ___ the delay?", ['for', 'of', 'about'], 0, 'reason for.', AP),
   CH('Remember ___ your passport!', ['taking', 'to take'], 1, 'Не забудь взять → remember to.', PI),
   CH("I'm not used ___ so early.", ['to get up', 'to getting up', 'getting up'], 1, 'be used to + -ing.', PI),
   CH('Could you explain the task ___ us?', ['to', 'for', '—'], 0, 'explain sth to sb.', VP),
  ]),
  step('gap', 'Тест (часть 2): впишите', 'Впишите предлог или поставьте глагол в скобках в нужную форму.', [
   G('She avoided ___ (answer) my question.', ['answering'], 'avoid + -ing.', GI),
   G("I'm interested ___ learning Italian.", ['in'], 'interested in.', AP),
   G('He apologised ___ being late.', ['for'], 'apologise for.', VP),
   G('They want us ___ (finish) by five.', ['to finish'], 'want sb to do.', GI),
   G("Instead ___ watching TV, let's go for a walk.", ['of'], 'instead of + -ing.', PI),
   G('We stopped ___ (have) lunch at a small café.', ['to have'], 'Остановились, чтобы пообедать → stop to.', PI),
   G('The exam consists ___ four papers.', ['of'], 'consist of.', VP),
   G("He's very proud ___ his daughter.", ['of'], 'proud of.', AP),
   G('Have you finished ___ (mark) the essays?', ['marking'], 'finish + -ing.', GI),
   G("I'm worried ___ the test tomorrow.", ['about'], 'worried about.', AP),
   G('She managed ___ (find) the mistake.', ['to find'], 'manage + to.', GI),
   G('Thank you ___ listening.', ['for'], 'thank for + -ing.', PI),
  ]),
  step('transform', 'Тест (часть 3): трансформация', T_TF, [
   TF('"I\'m sorry I was rude to you yesterday," Tom said to me.', 'APOLOGISED', 'Tom ___ rude to me the day before.',
      ['apologised for being', 'apologised for having been'],
      'apologise for + -ing.', VP),
   TF("Solving equations is easy for me — I've done it for years.", 'USED', 'I ___ equations.',
      ['am used to solving'], 'be used to + -ing.', PI),
   TF('"Don\'t forget to send the email," she said to me.', 'REMINDED', 'She ___ the email.',
      ['reminded me to send'], 'remind sb to do.', GI),
   TF("It isn't a good idea to worry about it now.", 'WORTH', 'It ___ about it now.',
      ["isn't worth worrying", 'is not worth worrying'], "it's (not) worth + -ing.", GI),
   TF('Maths at university was very different from maths at school.', 'SIMILAR', 'Maths at university was ___ maths at school.',
      ['not similar to', 'not at all similar to', "wasn't similar to"], 'similar to.', AP),
  ]),
  step('translate', 'Тест (часть 4): переведите', 'Переведите на английский.', [
   TR('Я предлагаю начать с самой лёгкой задачи.',
      ['I suggest starting with the easiest problem.', 'I suggest starting with the easiest task.', 'I suggest that we start with the easiest problem.',
       'I suggest we start with the easiest problem.', 'I suggest that we start with the easiest task.', 'I suggest we start with the easiest task.',
       'I suggest beginning with the easiest problem.'],
      'suggest + -ing или suggest (that) we…; не suggest to.', GI),
   TR('Она боится выступать перед классом.',
      ['She is afraid of speaking in front of the class.', "She's afraid of speaking in front of the class.",
       'She is scared of speaking in front of the class.', 'She is afraid of speaking in front of the whole class.'],
      'afraid of + -ing.', AP),
   TR('Можешь объяснить мне разницу?',
      ['Can you explain the difference to me?', 'Could you explain the difference to me?'], 'explain sth to sb.', VP),
   TR('Мы обсудили результаты теста.',
      ['We discussed the test results.', 'We discussed the results of the test.', "We've discussed the test results."], 'discuss без about.', VP),
   TR('Он настоял на том, чтобы заплатить за ужин.',
      ['He insisted on paying for dinner.', 'He insisted on paying for the dinner.'], 'insist on + -ing; pay for.', VP),
   TR('Спасибо, что пришли.', ['Thank you for coming.', 'Thanks for coming.'], 'thank for + -ing.', PI),
  ]),
  {'type': 'dictation', 'title': 'Диктант', 'instruction': 'Послушайте и запишите.', 'topic': 'L:dictation', 'items': [
   {'en': 'I look forward to hearing from you and meeting your son next week.'},
   {'en': 'She is very good at explaining difficult ideas without using complicated words.'},
   {'en': 'It depends on how much time you are ready to spend on practice.'},
  ]},
  {'type': 'write', 'title': 'Письмо родителям нового ученика',
   'prompt': 'Напишите письмо родителям нового ученика (100–150 слов): представьтесь, расскажите о себе как о преподавателе и о своих уроках, '
             'задайте 2 вопроса о ребёнке и вежливо закончите письмо. Используйте не меньше 5 конструкций из этого блока.',
   'min': 100, 'max': 160,
   'checklist': ['Обращение (Dear…) и вежливое завершение (I look forward to hearing from you. Best regards,…)',
                 'Глагол + -ing / to: enjoy working, want sb to…, decide to…',
                 'Предлог + -ing: interested in, good at, before / instead of + -ing',
                 'Глагол + предлог: specialise in, focus on, prepare sb for, explain sth to sb',
                 'Прилагательное + предлог: interested in, responsible for, good at',
                 '2 вопроса о ребёнке'],
   'model': ('Dear Mr and Mrs Smith,\n\nMy name is Ilya, and I am a maths tutor. I have been teaching since 2018, and I specialise in '
             'preparing students for international exams such as A-levels and the SAT. Many of my students have gone on to study at top '
             'universities in Europe and Asia.\n\nI really enjoy working with teenagers, and I believe in learning by doing. In my lessons '
             'we focus on understanding ideas instead of memorising rules. I usually teach online, but students who live nearby can also '
             'come to my place.\n\nBefore planning our first lesson, I would like to ask you a few questions. What is Alex interested in, '
             'and which topics does he find difficult? Is he preparing for a particular exam?\n\nI look forward to hearing from you.\n\n'
             'Best regards,\nIlya')},
 ],
 'cards': [],
 'extra': EXTRA,
}

LESSONS = [gp1, gp2, gp3, gp4, gp5]

if __name__ == '__main__':
    root = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
    out = os.path.join(root, 'static', 'course')
    for L in LESSONS:
        L['week'] = 0
        for st in L['steps']:
            for it in st.get('items') or []:
                if st['type'] in ('gap', 'transform'):
                    assert it['q'].count('___') == 1, it
                if st['type'] == 'choose':
                    assert 0 <= it['answer'] < len(it['options']), it
        json.dump(L, open(os.path.join(out, L['id'] + '.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
        print(L['id'], len(L['steps']), 'steps', sum(len(s.get('items') or []) for s in L['steps']), 'items', len(L['cards']), 'cards')
