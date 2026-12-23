import json, os, sys
out = sys.argv[1]; course_dir = sys.argv[2]
blocks = [
 ("Настоящее и прошлое", [
  ("Present Simple vs Continuous", "Образование и учёба", "B1: вопросы · письмо: email родителям"),
  ("Present Perfect vs Past Simple", "Наука и технологии", "B1: Past Simple · речь: как я начал преподавать"),
  ("Past Continuous, Past Perfect", "Путешествия + фразовые глаголы 1", "B1: ever/never/just/yet · история"),
  ("used to / would + тест блока", "Повторение слов блока", "B1: Past Continuous · отзыв")]),
 ("Будущее и вопросы", [
  ("Будущее: will, going to, Present Cont.", "Хобби и спорт", "B1: планы (Present Cont.) · речь"),
  ("Future Continuous / Perfect", "Изменения и графики", "B1: 1-е условное + when · описание графика"),
  ("Вопросы, tags, косвенные вопросы", "СМИ", "B1: вопросы без вспомогательного · речь"),
  ("Предлоги + тест блока", "Повторение слов блока", "B1: предлоги · эссе «за и против»")]),
 ("Существительные, артикли, сравнение", [
  ("Артикли", "Люди и общество", "B1: артикли · речь"),
  ("Исчисляемые, кванторы", "Сходство и различие", "B1: too much/many, enough · письмо"),
  ("Сравнения, so/such/too/enough", "Статистика и числа", "B1: степени сравнения · отчёт"),
  ("Тест блока", "Повторение слов блока", "B1: местоимения · речь: две фотографии")]),
 ("Модальные глаголы", [
  ("Модальные: можно, нужно, советую", "Здоровье", "B1: can/have to/must · речь"),
  ("must / might / can't be", "Закон и преступность", "B1: may/might/will · речь"),
  ("should have / must have", "Животные и адаптация", "B1: модальные с перфектом · эссе"),
  ("Тест блока", "Повторение слов блока", "B1: Present Perfect · речь: обсуждение")]),
 ("Условные и нереальное", [
  ("Условные 0/1/2, unless, in case", "Погода и экология", "B1: 2-й тип · речь"),
  ("3-й тип и смешанные", "Причина и следствие", "B1: Past Perfect · отчёт"),
  ("wish, if only, would rather", "Проблемы и решения", "B1: wish · речь"),
  ("Тест блока (Use of English ч. 4)", "Повторение слов блока", "B1: 3-й тип · эссе")]),
 ("Пассив и формы глагола", [
  ("Пассив во всех временах", "Наука и научный метод", "B1: пассив · описание процесса"),
  ("have sth done, it is said that", "Еда", "B1: дополнения · речь"),
  ("-ing или инфинитив", "Работа и бизнес", "B1: глагольные модели · письмо"),
  ("Тест блока", "Повторение слов блока", "B1: артикли · речь")]),
 ("Косвенная речь", [
  ("Косвенная речь: утверждения", "Общение", "B1: косвенная речь · речь"),
  ("Косвенные вопросы и просьбы", "Деньги и покупки", "B1: косвенные вопросы · жалоба"),
  ("Глаголы-сообщения", "Связки и «указатели»", "B1: Past Perfect · речь"),
  ("Тест блока", "Повторение слов блока", "B1: вопросы · статья")]),
 ("Сложные предложения", [
  ("Определительные придаточные", "Развлечения", "B1: relative clauses · речь"),
  ("Причастные обороты", "Наречия для точности", "B1: цель, причина · отзыв"),
  ("although, despite, whereas, so that", "Идеи и мнения", "B1: союзы · эссе"),
  ("Тест блока", "Повторение слов блока", "B1: пассив · речь")]),
 ("Акцент и стиль", [
  ("Инверсия", "Мода и дизайн", "B1: so do I / neither · речь"),
  ("What I need is…, It was … that", "Болезни и травмы", "B1: прилагательные и наречия · письмо"),
  ("could / managed to / was able to", "Фразовые глаголы: итог", "B1: used to · речь"),
  ("Тест блока", "Повторение слов блока", "B1: условные · email")]),
 ("Итог B2", [
  ("Use of English ч. 1–4", "Идиомы для преподавателя", "Слабые темы · речь"),
  ("Письмо: эссе + email", "Повторение", "Слабые темы · письмо"),
  ("Речь: все 4 части", "Повторение", "Слабые темы · речь"),
  ("Пробный экзамен", "Итог по словам", "План на следующий круг")]),
]
idx = {"version": 1, "title": "Английский B2", "sessions_per_week": 3,
       "topics": {}, "blocks": []}
names = {
 'G:present-simple-cont': 'Present Simple / Continuous', 'G:present-perfect': 'Present Perfect / Past Simple',
 'G:narrative-tenses': 'Прошедшие времена в рассказе', 'G:used-to-would': 'used to / would / be used to',
 'G:future': 'Будущее время', 'G:future-perf-cont': 'Future Continuous / Perfect', 'G:questions': 'Вопросы (B2)',
 'G:prepositions': 'Предлоги', 'G:articles': 'Артикли', 'G:quantifiers': 'Кванторы', 'G:comparison': 'Сравнения',
 'G:modals': 'Модальные глаголы', 'G:modals-deduction': 'Модальные: предположения', 'G:modal-perfect': 'Модальные с перфектом',
 'G:conditionals': 'Условные предложения', 'G:mixed-conditionals': 'Смешанные условные', 'G:wish': 'wish / if only',
 'G:passive': 'Пассив', 'G:causative': 'have sth done', 'G:gerund-infinitive': '-ing или инфинитив',
 'G:reported-speech': 'Косвенная речь', 'G:reporting-verbs': 'Глаголы-сообщения', 'G:relative-clauses': 'Придаточные (who, which)',
 'G:participle-clauses': 'Причастные обороты', 'G:linkers': 'Связки', 'G:inversion': 'Инверсия', 'G:emphasis': 'Выделение',
 'B1:questions': 'B1: вопросы', 'B1:past-simple': 'B1: Past Simple', 'B1:present-perfect': 'B1: Present Perfect',
 'B1:past-cont': 'B1: Past Continuous', 'B1:pres-cont-future': 'B1: планы (Present Cont.)', 'B1:first-cond': 'B1: 1-е условное',
 'B1:articles': 'B1: артикли', 'B1:quantity': 'B1: much/many, enough', 'B1:comparatives': 'B1: степени сравнения',
 'B1:modals': 'B1: модальные', 'B1:second-cond': 'B1: 2-е условное', 'B1:past-perfect': 'B1: Past Perfect',
 'B1:passive': 'B1: пассив', 'B1:reported-speech': 'B1: косвенная речь', 'B1:relative-clauses': 'B1: who / which / that',
 'B1:verb-patterns': 'B1: глагольные модели', 'B1:prepositions': 'B1: предлоги', 'B1:pronouns': 'B1: местоимения',
 'V:education': 'Слова: образование', 'V:science-tech': 'Слова: наука и технологии', 'V:travel': 'Слова: путешествия',
 'V:phrasal-verbs': 'Фразовые глаголы', 'R:reading': 'Чтение', 'L:dictation': 'Диктант',
 'G:prep-ing': 'Предлог + -ing', 'G:verb-prep': 'Глагол + предлог', 'G:adj-prep': 'Прилагательное + предлог',
 'G:ability-past': 'could / managed to / was able to',
 'B1:modal-perfect': 'B1: should have, must have',
 'B1:wish': 'B1: wish',
 'B1:third-cond': 'B1: 3-е условное',
 'B1:objects': 'B1: дополнения (explain to sb)',
 'B1:indirect-questions': 'B1: косвенные вопросы',
 'B1:purpose': 'B1: цель, причина, результат',
 'B1:linkers': 'B1: союзы',
 'B1:so-do-i': 'B1: So do I / Neither do I',
 'B1:adverbs': 'B1: прилагательные и наречия',
 'B1:used-to': 'B1: used to',
 'B1:conditionals': 'B1: условные',
 'V:hobbies-sport': 'Слова: хобби и спорт',
 'V:graphs': 'Слова: графики и изменения',
 'V:media': 'Слова: СМИ',
 'V:people-society': 'Слова: люди и общество',
 'V:compare': 'Слова: сходство и различие',
 'V:statistics': 'Слова: статистика и числа',
 'V:health': 'Слова: здоровье',
 'V:crime': 'Слова: закон и преступность',
 'V:nature-animals': 'Слова: животные и природа',
 'V:weather-environment': 'Слова: погода и экология',
 'V:cause-effect': 'Слова: причина и следствие',
 'V:problems': 'Слова: проблемы и решения',
 'V:research': 'Слова: научный метод',
 'V:food': 'Слова: еда',
 'V:work-business': 'Слова: работа и бизнес',
 'V:communication': 'Слова: общение',
 'V:money': 'Слова: деньги и покупки',
 'V:linkers': 'Слова: связки',
 'V:entertainment': 'Слова: развлечения',
 'V:adverbs': 'Слова: наречия точности',
 'V:ideas': 'Слова: идеи и мнения',
 'V:fashion-design': 'Слова: мода и дизайн',
 'V:illness': 'Слова: болезни и травмы',
 'V:idioms': 'Идиомы',
}
idx['topics'] = names
ready = {f[:-5] for f in os.listdir(course_dir) if f.endswith('.json')}
week = 0
for bi, (bt, weeks) in enumerate(blocks, 1):
    B = {"n": bi, "title": bt, "weeks": []}
    for (a, b, c) in weeks:
        week += 1
        W = {"n": week, "lessons": []}
        for letter, label, t in (('a', 'А · Грамматика', a), ('b', 'Б · Слова и текст', b), ('c', 'В · Повторение и речь', c)):
            lid = f"w{week:02d}{letter}"
            L = {"id": lid, "label": label, "title": t, "ready": lid in ready}
            if lid in ready:
                L["title"] = json.load(open(os.path.join(course_dir, lid + '.json'), encoding='utf-8'))['title']
            W["lessons"].append(L)
        B["weeks"].append(W)
    idx['blocks'].append(B)
# 1.15.0: тематические блоки вне 40 недель (можно проходить в любое время)
EXTRAS = [("gp", "Герундий, инфинитив и предлоги", "Темы, которые нужно просто знать: после каких слов -ing или to, какие предлоги идут с глаголами, прилагательными и существительными.",
           [("gp1", "Занятие 1"), ("gp2", "Занятие 2"), ("gp3", "Занятие 3"), ("gp4", "Занятие 4"), ("gp5", "Итог")])]
idx['extras'] = []
for xid, xt, xd, ls in EXTRAS:
    X = {"id": xid, "title": xt, "desc": xd, "lessons": []}
    for lid, label in ls:
        L = {"id": lid, "label": label, "title": label, "ready": lid in ready}
        if lid in ready:
            L["title"] = json.load(open(os.path.join(course_dir, lid + '.json'), encoding='utf-8'))['title']
        X["lessons"].append(L)
    idx['extras'].append(X)
idx['diag'] = {"id": "diag", "title": "Диагностика: B1 и B2", "ready": "diag" in ready}
json.dump(idx, open(out, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print('weeks', week, 'ready', sorted(ready))
