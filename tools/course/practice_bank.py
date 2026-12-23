# -*- coding: utf-8 -*-
"""
Банк дополнительных заданий для «Работы над ошибками» (MathVocab 1.9.0).
Задания свои (не из учебников), по темам недель 1–4. Запуск:
    python tools/course/practice_bank.py   →  static/course/practice.json
Формат заданий тот же, что в уроках (LESSON_FORMAT.md), плюс поле type: gap | choose | translate.
В gap подсказка ставится сразу после ___ в скобках: «I ___ (drive) now.»
"""
import json, os

G = lambda q, a, e: {'type': 'gap', 'q': q, 'answers': a, 'explain': e}
CH = lambda q, o, a, e: {'type': 'choose', 'q': q, 'options': o, 'answer': a, 'explain': e}
TR = lambda ru, a, e: {'type': 'translate', 'ru': ru, 'answers': a, 'explain': e}

BANK = {
 'G:present-simple-cont': [
  G('The Earth ___ (go) round the Sun.', ['goes'], 'Общеизвестный факт → Present Simple, he/she/it + -es.'),
  G('Be quiet, please! The baby ___ (sleep).', ['is sleeping'], 'Be quiet! — действие идёт прямо сейчас → Continuous.'),
  G('Now I ___ (see) what you mean.', ['see'], 'see = понимать — глагол состояния, без -ing.'),
  G('This term we ___ (use) a new textbook with Year 9.', ['are using'], 'this term — временная ситуация → Present Continuous.'),
  G('How often ___ you visit your parents?', ['do'], 'Вопрос о регулярности (how often) → Present Simple: do you visit.'),
  G('He ___ (seem) very tired today.', ['seems'], 'seem — глагол состояния, только Simple: he seems.'),
  G("I ___ (think) about moving to another school, but I haven't decided yet.", ['am thinking'], 'think = обдумывать (процесс) → можно Continuous: I am thinking about…'),
  G('My sister ___ (not / like) horror films.', ["doesn't like", 'does not like'], 'like — состояние; отрицание he/she/it → doesn\'t + начальная форма.'),
  CH('This cake ___ delicious.', ['tastes', 'is tasting'], 0, 'taste = иметь вкус — глагол состояния → tastes.'),
  CH('My brother ___ with us at the moment, but his home is in Moscow.', ['stays', 'is staying', 'stay'], 1, 'at the moment + временно → is staying.'),
  CH('She ___ three languages fluently.', ['speaks', 'is speaking', 'speak'], 0, 'Умение, постоянный факт → Present Simple.'),
  CH('I ___ this question is too difficult for Year 7.', ['think', 'am thinking'], 0, 'think = считать (мнение) → Simple.'),
  TR('Сейчас я читаю очень интересную книгу о простых числах.',
     ["I'm reading a very interesting book about prime numbers (right) now.", '(Right) now I am reading a very interesting book about prime numbers.',
      "I'm reading a very interesting book on prime numbers (right) now."],
     'Сейчас, в этот период → Present Continuous: I\'m reading. «О чём-то» — about или on.'),
  TR('Он всегда опаздывает! Это так раздражает.',
     ["He's always late! It's so annoying.", 'He is always late! It is so annoying.', "He's always being late! It's so annoying."],
     'be late — состояние, поэтому обычно He\'s always late. Раздражение передаёт always + «It\'s so annoying».'),
 ],
 'G:present-perfect': [
  G('I ___ (see) this film three times.', ['have seen'], 'Опыт за жизнь, без указания когда → Present Perfect.'),
  G('She ___ (work) at this school since 2018.', ['has worked', 'has been working'], 'since + момент в прошлом, действие продолжается → has worked / has been working.'),
  G("We ___ (not / get) the results yet.", ["haven't got", 'have not got', "haven't received", 'have not received', "haven't gotten"], 'yet в отрицании → Present Perfect: haven\'t got.'),
  G('___ you ever been to Armenia?', ['have'], 'ever + опыт → Have you ever been…?'),
  G('I ___ (lose) my keys yesterday, but I ___ (find) them this morning.', [['lost'], ['found']], 'yesterday, this morning (уже прошло) — конкретное время → Past Simple.'),
  G('How long ___ you known each other?', ['have'], 'How long + до сих пор → Present Perfect: have you known.'),
  G('They ___ (get) married in 2010.', ['got'], 'in 2010 — конкретное время в прошлом → Past Simple.'),
  CH("I ___ my homework. Can I go out now?", ['have finished', 'finished', 'finish'], 0, 'Результат важен сейчас («можно пойти?») → Present Perfect.'),
  CH('When ___ the email?', ['have you sent', 'did you send', 'you sent'], 1, 'Вопрос When…? — о конкретном моменте → Past Simple.'),
  CH('This is the first time I ___ a cake.', ['have made', 'made', 'make'], 0, 'This is the first time… → всегда Present Perfect.'),
  CH("I've lived here ___ ten years.", ['for', 'since', 'during'], 0, 'for + период (ten years), since + момент (2015).'),
  TR('Я уже проверил все работы.',
     ["I've already checked all the papers.", "I've already marked all the papers.", "I've already checked all the tests.", "I've already marked all the tests."],
     'already + результат сейчас → Present Perfect. «Работы» учеников — papers / tests; проверять работы — check или mark.'),
  TR('Мы знакомы пять лет.', ["We've known each other for five years."],
     'Длится до сих пор → Present Perfect. know — глагол состояния, поэтому have known (не have been knowing). «Знакомы» = know each other.'),
 ],
 'G:narrative-tenses': [
  G('When I got to the station, the train ___ (leave) already.', ['had left'], 'Поезд ушёл раньше, чем я пришёл → Past Perfect.'),
  G('I ___ (walk) along the street when I ___ (see) an old friend.', [['was walking'], ['saw']], 'Длительный фон (was walking) прерван коротким действием (saw).'),
  G('She was tired because she ___ (study) all night.', ['had been studying'], 'Длительное действие ДО момента в прошлом, видна причина → Past Perfect Continuous.'),
  G('By the time the teacher arrived, we ___ (finish) the task.', ['had finished', 'had already finished'], 'By the time + прошлое → действие закончилось раньше → Past Perfect.'),
  G('While the students ___ (write) the test, the fire alarm ___ (go) off.', [['were writing'], ['went']], 'While + процесс (Past Continuous), прерывание — Past Simple.'),
  G('He ___ (never / see) a kangaroo before he went to Australia.', ['had never seen'], 'До поездки (раньше другого прошлого) → Past Perfect: had never seen.'),
  CH('I ___ TV when the phone rang.', ['watched', 'was watching', 'had watched'], 1, 'Процесс, который прервал звонок → Past Continuous.'),
  CH('When we arrived, the film ___, so we missed the beginning.', ['already started', 'had already started', 'was already starting'], 1, 'Фильм начался раньше нашего прихода → Past Perfect.'),
  CH('Her eyes were red — she ___.', ['had been crying', 'has cried', 'was cried'], 0, 'Видимый результат длительного действия в прошлом → had been crying.'),
  CH('First he ___ the door, then he turned on the light.', ['opened', 'had been opening', 'was opening'], 0, 'Цепочка действий по порядку → Past Simple.'),
  TR('Когда я пришёл домой, мама уже приготовила ужин.',
     ['When I came home, my mum had already cooked dinner.', 'When I got home, my mum had already cooked dinner.',
      'When I got home, my mother had already made dinner.', 'When I came home, my mother had already made dinner.'],
     'Ужин приготовлен РАНЬШЕ, чем я пришёл → Past Perfect (had cooked). Приход — Past Simple.'),
  TR('Я читал, когда погас свет.', ['I was reading when the lights went out.', 'I was reading when the light went out.', 'I was reading when the lights went off.'],
     'Фон-процесс → Past Continuous (was reading), короткое событие → Past Simple (went out).'),
 ],
 'G:used-to-would': [
  G('I ___ (use to / wear) glasses, but now I wear contact lenses.', ['used to wear'], 'Прошлое, которого больше нет → used to + глагол.'),
  G("We ___ (not / use to) have a TV when I was small.", ["didn't use to", 'did not use to'], 'Отрицание: didn\'t use to (без -d после did).'),
  G("I'm a night owl, so I'm not used to ___ (get) up early.", ['getting'], 'be used to + -ing = привык к чему-то.'),
  G("When I moved to London, I couldn't get used to ___ (drive) on the left.", ['driving'], 'get used to + -ing = привыкать.'),
  G('___ you use to play chess as a child?', ['did'], 'Вопрос: Did you use to…? (без -d).'),
  CH('When we were kids, we ___ play football every evening.', ['would', 'were used to', 'are used to'], 0, 'Повторяющееся действие в прошлом → would (или used to).'),
  CH('She ___ live in Paris.', ['used to', 'would', 'was used to'], 0, 'live — состояние; would с состояниями не используется → used to.'),
  CH("Don't worry, you'll soon get used to ___ in a big school.", ['teach', 'teaching', 'taught'], 1, 'get used to + -ing.'),
  CH("I ___ like coffee, but now I love it.", ["didn't use to", "wouldn't", "didn't used to"], 0, 'didn\'t use to — правильная форма; would не с like (состояние).'),
  CH('He is used to ___ hard; he has done it all his life.', ['work', 'working', 'worked'], 1, 'be used to + -ing.'),
  TR('Раньше я преподавал в университете.', ['I used to teach at a university.', 'I used to teach at university.', 'I used to work at a university.'],
     '«Раньше…, а теперь нет» → used to + глагол.'),
  TR('Я уже привык вставать в шесть.', ["I've already got used to getting up at six.", "I'm already used to getting up at six.", "I've got used to getting up at six (already)."],
     'Привык (состояние) → be used to + -ing; процесс привыкания → get used to. После to здесь -ing, потому что to — предлог.'),
 ],
 'B1:questions': [
  G('Where ___ your sister work?', ['does'], 'she/he → does; смысловой глагол без -s: does … work.'),
  G('What ___ you doing when I called?', ['were'], 'Past Continuous в вопросе: were you doing.'),
  G('Who ___ (write) this message?', ['wrote'], 'Вопрос к подлежащему (Кто?) → без did: Who wrote…?'),
  G('What ___ (happen) to you yesterday?', ['happened'], 'What — подлежащее → без did: What happened?'),
  G('How long ___ it take to get to school?', ['does'], 'it → does: How long does it take…?'),
  G('Can you tell me where the station ___ (be)?', ['is'], 'Косвенный вопрос (Can you tell me…) → прямой порядок слов: where the station is.'),
  CH("You're from Armenia, ___?", ["aren't you", "don't you", "isn't it"], 0, 'Хвостик повторяет глагол с отрицанием: You are → aren\'t you?'),
  CH('Do you know what time ___?', ['it is', 'is it', 'does it'], 0, 'После Do you know… — порядок как в утверждении: what time it is.'),
  CH('Who ___ the window?', ['broke', 'did break', 'did broke'], 0, 'Вопрос к подлежащему → без did: Who broke…?'),
  CH('What ___ about?', ['is this book', 'this book is', 'does this book'], 0, 'Прямой вопрос: глагол перед подлежащим → What is this book about?'),
  TR('Сколько лет ты изучаешь английский?',
     ['How long have you been learning English?', 'How long have you been studying English?', 'How many years have you been learning English?'],
     '«Сколько уже… до сих пор» → How long + Present Perfect Continuous. Не How many years do you learn.'),
  TR('Кто тебе это сказал?', ['Who told you that?', 'Who told you this?'], 'Вопрос к подлежащему → без did: Who told you? tell + кому без to.'),
 ],
 'B1:past-simple': [
  G('I ___ (visit) my grandmother last weekend.', ['visited'], 'last weekend → Past Simple, правильный глагол + -ed.'),
  G('She ___ (buy) a new phone yesterday.', ['bought'], 'buy — неправильный: buy — bought — bought.'),
  G("We ___ (not / go) to the cinema last night — we were too tired.", ["didn't go", 'did not go'], 'Отрицание в Past Simple: didn\'t + начальная форма (не didn\'t went).'),
  G('___ you watch the match on Saturday?', ['did'], 'Вопрос в Past Simple: Did you watch…?'),
  G('He ___ (break) his leg when he was skiing.', ['broke'], 'break — broke — broken.'),
  G("I ___ (not / see) you at the party. Where were you?", ["didn't see", 'did not see'], 'didn\'t + see (начальная форма).'),
  CH('When ___ to Yerevan?', ['did you move', 'you moved', 'did you moved'], 0, 'Вопрос: did + подлежащее + начальная форма.'),
  CH('I ___ a great book last month.', ['read', 'readed', 'have read'], 0, 'last month → Past Simple; read — read — read (неправильный).'),
  CH('They ___ at home yesterday.', ["weren't", "didn't", "wasn't"], 0, 'be в прошлом: they were / weren\'t.'),
  CH('She ___ me the answer.', ['told', 'said', 'telled'], 0, 'tell somebody (told me); say something (to somebody).'),
  TR('Вчера я проверил тридцать контрольных.',
     ['Yesterday I checked thirty tests.', 'I checked thirty tests yesterday.', 'I marked thirty tests yesterday.', 'I checked thirty test papers yesterday.'],
     'Вчера → Past Simple. yesterday можно в начале или в конце.'),
  TR('Где ты был в субботу?', ['Where were you on Saturday?'], 'Глагол be в прошлом: were you. Дни недели — с on.'),
 ],
 'B1:present-perfect': [
  G("I ___ (just / finish) my lunch.", ['have just finished'], 'just = только что → Present Perfect; just между have и глаголом.'),
  G('She ___ (never / try) sushi.', ['has never tried'], 'Опыт за жизнь → Present Perfect, never между has и глаголом.'),
  G('___ you done your homework yet?', ['have'], 'Вопрос с yet → Present Perfect: Have you done…?'),
  G("My parents ___ (go) to Italy. They'll be back next week.", ['have gone'], 'have gone to = уехали и ещё там. have been to = были и вернулись.'),
  G('I ___ (be) to Italy twice.', ['have been'], 'Опыт, был и вернулся → have been to.'),
  G('We ___ (have) this flat for three years.', ['have had'], 'have = иметь (состояние) + for → have had.'),
  CH("I've ___ finished.", ['already', 'yet', 'ever'], 0, 'already — в утверждениях; yet — в вопросах и отрицаниях.'),
  CH('Have you ___ been to Spain?', ['ever', 'never', 'yet'], 0, 'Have you ever…? — «когда-нибудь».'),
  CH('He ___ the job last year.', ['got', 'has got', 'has been getting'], 0, 'last year → Past Simple.'),
  CH("I haven't seen him ___ Monday.", ['since', 'for', 'from'], 0, 'since + момент (Monday); for + период.'),
  TR('Я только что закончил урок.', ["I've just finished the lesson.", "I've just finished my lesson.", "I've just finished class."],
     '«Только что» → just + Present Perfect.'),
  TR('Ты когда-нибудь был в Японии?', ['Have you ever been to Japan?'], 'Опыт → Have you ever been to…? (to, не in).'),
 ],
 'B1:past-cont': [
  G('At 8 o\'clock yesterday I ___ (have) dinner.', ['was having'], 'В точный момент в прошлом шёл процесс → Past Continuous.'),
  G('They ___ (play) football when it started to rain.', ['were playing'], 'Процесс (were playing) прерван событием (started).'),
  G('While I ___ (sleep), someone stole my bag.', ['was sleeping'], 'While + процесс → Past Continuous.'),
  G('What ___ you doing at this time yesterday?', ['were'], 'What were you doing…? — вопрос о процессе в момент прошлого.'),
  G('I ___ (hurt) my leg while I was playing tennis.', ['hurt'], 'Короткое событие → Past Simple; hurt — hurt — hurt.'),
  G("She ___ (listen) to music, so she didn't hear the doorbell.", ['was listening'], 'Фон-процесс → was listening.'),
  CH('When the teacher came in, the students ___.', ['were talking', 'talked', 'was talking'], 0, 'Процесс уже шёл, когда учитель вошёл; students → were.'),
  CH('I ___ him while I was walking home.', ['met', 'was meeting', 'meet'], 0, 'Короткое событие на фоне процесса → Past Simple.'),
  CH('The sun ___ and the birds were singing.', ['was shining', 'shone', 'were shining'], 0, 'Описание фона → Past Continuous; the sun → was.'),
  CH('What were you doing when I ___ you?', ['called', 'was calling', 'were calling'], 0, 'Звонок — короткое событие → called.'),
  TR('Когда ты позвонил, я готовил ужин.',
     ['When you called, I was cooking dinner.', 'When you called, I was making dinner.', 'I was cooking dinner when you called.', 'When you phoned, I was cooking dinner.'],
     'Процесс (готовил) прерван звонком → was cooking + called.'),
  TR('Что ты делал вчера в шесть вечера?',
     ["What were you doing at six (o'clock) yesterday evening?", "What were you doing yesterday at six (o'clock) in the evening?",
      'What were you doing at six pm yesterday?'],
     'Процесс в точный момент прошлого → What were you doing…?'),
 ],
}

if __name__ == '__main__':
    import sys
    sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
    from practice_bank2 import MORE
    for t, items in MORE.items():
        BANK[t] = BANK[t] + items
    from practice_bank3 import VOCAB   # 1.12.1: лексика недель 1–4
    for t, items in VOCAB.items():
        BANK[t] = BANK.get(t, []) + items
    from practice_bank4 import GP      # 1.15.0: блок «Герундий, инфинитив и предлоги»
    for t, items in GP.items():
        BANK[t] = BANK.get(t, []) + items
    import json as _j                  # 1.19.0: недели 5–40 (src/*.txt → src/bank.json, собирает build.py)
    with open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'src', 'bank.json'), encoding='utf-8') as fh:
        for t, items in _j.load(fh).items():
            BANK[t] = BANK.get(t, []) + items
    root = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
    out = os.path.join(root, 'static', 'course', 'practice.json')
    for t, items in BANK.items():
        for it in items:
            if it['type'] == 'gap':
                n = it['q'].count('___')
                assert n >= 1, it
                if n > 1:
                    assert len(it['answers']) == n and all(isinstance(a, list) for a in it['answers']), it
            if it['type'] == 'transform':
                assert it['q'].count('___') == 1 and it['key'], it
            if it['type'] == 'choose':
                assert 0 <= it['answer'] < len(it['options']), it
    json.dump({'version': 1, 'topics': BANK}, open(out, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    print(out, sum(len(v) for v in BANK.values()), 'items')
