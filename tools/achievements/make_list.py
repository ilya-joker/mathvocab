# -*- coding: utf-8 -*-
import json
STYLE = ("Generate one image: a single square video game achievement icon, exactly 1:1, 1024x1024 pixels. "
 "Style: painterly semi-realistic digital art in the spirit of PC game achievement badges; one bold central emblem filling about 70% of the frame, "
 "dramatic rim lighting and a soft glow, dark navy-blue background with a subtle radial gradient and faint vignette that fills the whole square edge to edge, "
 "rich saturated colours, high contrast, crisp clean silhouette that stays readable when shrunk to 64x64 pixels. "
 "Strict rules: no text, no letters, no numbers, no captions; no frame, no border, no rounded corners, no badge outline, no user-interface elements; "
 "only one icon, not a grid or a set; no watermark.")
TIER = {
 'common':   ('Обычная',     'bronze and warm copper tones'),
 'rare':     ('Редкая',      'polished silver and cool steel-blue tones'),
 'epic':     ('Эпическая',   'shining gold and amber tones'),
 'legend':   ('Легендарная', 'radiant platinum with cyan and magenta energy highlights'),
 'secret':   ('Секретная',   'mysterious violet and deep purple tones with tiny sparkles'),
}
# code, deck(both/math/en), tier, hidden, title, condition, scene
A = [
# --- Общие (в каждом разделе свои) ---
('first_session','both','common',0,'Первый шаг','Завершить первую тренировку','a small rocket lifting off from a launch pad with a bright trail of fire'),
('streak_3','both','common',0,'Разогрев','Заниматься 3 дня подряд','a small campfire with three bright flames'),
('streak_7','both','rare',0,'Неделя без пропусков','Заниматься 7 дней подряд','a desk calendar page with seven glowing checkmarks arranged in a row'),
('streak_30','both','epic',0,'Месяц силы','Заниматься 30 дней подряд','a large blazing flame inside a crystal shield'),
('streak_100','both','legend',0,'Сто дней огня','Заниматься 100 дней подряд','a phoenix rising from a ring of fire, wings spread wide'),
('goal','both','common',0,'Цель дня','Выполнить дневную цель','an arrow hitting the exact centre of a target'),
('goal_30','both','epic',0,'Железная дисциплина','Выполнить дневную цель в 30 разных днях','a heavy iron anvil with a glowing target symbol engraved on it'),
('perfect','both','rare',0,'Без единой ошибки','Тренировка от 10 слов без ошибок','a flawless faceted diamond floating above a pedestal'),
('perfect_5','both','epic',0,'Ювелир','5 тренировок от 10 слов без ошибок','five small diamonds arranged in a crown shape'),
('learned_10','both','common',0,'Первая десятка','Выучить 10 слов','a tiny green sprout emerging from soil'),
('learned_50','both','common',0,'Полсотни','Выучить 50 слов','a young leafy plant with several leaves in a pot'),
('learned_100','both','rare',0,'Сотня в кармане','Выучить 100 слов','a sturdy young tree with a full green crown'),
('learned_250','both','epic',0,'Ходячий словарь','Выучить 250 слов','a glowing brain made of interlinked book pages'),
('learned_500','both','epic',0,'Библиотекарь','Выучить 500 слов','a tall bookshelf full of glowing books'),
('learned_1000','both','legend',0,'Великое древо','Выучить 1000 слов','an enormous ancient tree whose leaves are tiny glowing pages'),
('words_100','both','common',0,'Коллекционер','Собрать 100 слов в словаре','an open treasure chest filled with small cards'),
('words_500','both','rare',0,'Хранитель знаний','Собрать 500 слов в словаре','a large vault door slightly open with light pouring out'),
('all_modes','both','rare',0,'Универсал','Пройти тренировку в каждом основном режиме','a multi-faceted twenty-sided die with glowing edges'),
('sessions_100','both','epic',0,'Сто тренировок','Завершить 100 тренировок','a flexed armoured gauntlet holding a book'),
('xp_1000','both','common',0,'Тысячник','Набрать 1000 очков','a single shining star'),
('xp_5000','both','rare',0,'Звезда','Набрать 5000 очков','a bright star with a smaller star orbiting it'),
('xp_10000','both','epic',0,'Созвездие','Набрать 10 000 очков','a constellation of linked stars forming a crown'),
('xp_25000','both','legend',0,'Сверхновая','Набрать 25 000 очков','an exploding supernova with shockwave rings'),
# --- На слух ---
('listen_first','both','common',0,'Навострил уши','Пройти первую тренировку «На слух»','a stylised ear with sound waves flowing into it'),
('listen_all','both','rare',0,'Тонкий слух','Пройти все три режима «На слух»: слушание, правописание, диктант','three concentric sound waves around a tuning fork'),
('dictation_perfect','both','epic',0,'Безупречный диктант','Диктант от 10 предложений без ошибок','a fountain pen writing a glowing line next to a headphone'),
# --- Математика ---
('topic_calculus','math','rare',0,'Повелитель пределов','Выучить 50 слов с тегом Calculus','a glowing integral sign curve surrounded by a smooth function graph'),
('topic_geometry','math','rare',0,'Геометр','Выучить 50 слов с тегом Geometry','a compass and set square drawing a perfect circle around a triangle'),
('topic_algebra','math','rare',0,'Алгебраист','Выучить 50 слов с тегом Algebra','a balance scale with two equal glowing weights'),
('topic_stats','math','rare',0,'Повелитель вероятностей','Выучить 30 слов с тегами Probability / Statistics','two dice next to a glowing bell-shaped curve'),
('topic_vectors','math','rare',0,'Линейный алгебраист','Выучить 30 слов с тегами Vectors / Matrices','three glowing arrows from one origin forming 3D axes inside a grid cube'),
('topic_phrases','math','epic',0,'Голос учителя','Выучить 50 «Explanation phrase» и «Classroom phrases»','a chalkboard with a glowing speech bubble in front of it'),
# --- Английский: курс ---
('course_diag','en','common',0,'Точка отсчёта','Пройти входную диагностику','a compass rose with a glowing needle'),
('lesson_first','en','common',0,'Первый урок','Завершить первый урок курса','an open notebook with a quill pen'),
('lessons_10','en','rare',0,'Набираю ход','Завершить 10 уроков курса','a stack of books with a small flag on top'),
('lesson_perfect','en','rare',0,'Отличник','Пройти урок на 100%','a golden medal with a laurel wreath'),
('block_1','en','epic',0,'Первая вершина','Пройти первый блок курса (недели 1–4)','a mountain peak with a planted flag at sunrise'),
('course_done','en','legend',0,'Уровень B2','Пройти весь курс (40 недель)','a majestic castle on a mountain top under a glowing sky, banners flying'),
# --- Английский: чтение ---
('read_first','en','common',0,'Первая статья','Прочитать первую статью','an open book with soft light rising from its pages'),
('read_5','en','rare',0,'Книжный червь','Прочитать 5 статей','a friendly cartoon bookworm wearing round glasses on top of a book'),
('read_topics','en','rare',0,'Широкий кругозор','Прочитать статьи на 5 разных тем','a globe surrounded by small orbiting books'),
('read_all','en','epic',0,'Всё прочитано','Прочитать все статьи раздела «Чтение»','a grand library hall with glowing shelves in perspective'),
# --- Секретные ---
('night_owl','both','secret',1,'Сова','Позаниматься после полуночи','an owl with glowing eyes sitting on a crescent moon'),
('early_bird','both','secret',1,'Жаворонок','Позаниматься до 7 утра','a small bird singing on a branch in front of a rising sun'),
('comeback','both','secret',1,'Возвращение','Вернуться к занятиям после перерыва в 7+ дней','a boomerang flying back along a glowing curved path'),
('marathon','both','secret',1,'Марафонец','Завершить 5 тренировок за один день','a running shoe with motion streaks and a lightning bolt'),
('double_day','both','secret',1,'Два мира','В один день позаниматься и математикой, и английским','two interlocking rings, one made of math symbols and one made of letters glowing'),
]
assert len({a[0] for a in A})==len(A)
groups=[('both',0,'Общие (у математики и у английского свои)'),('both',1,None)]
def sect(title, rows):
    out=[f'\n## {title}\n']
    for code,deck,tier,hid,t,cond,scene in rows:
        tn,tc=TIER[tier]
        p=f"{STYLE} Subject: {scene}. Colour palette of the emblem: {tc}; the background stays dark navy-blue."
        out.append(f"### {t} — `{code}.png`\n{tn}{' · скрытая до получения' if hid else ''}. Условие: {cond}.\n\n```\n{p}\n```\n")
    return out
def rows(pred): return [a for a in A if pred(a)]
md=["# Достижения MathVocab в стиле Steam: список и промпты для картинок\n",
f"Всего {len(A)} картинок. Одна картинка = один промпт. Скопируйте блок кода целиком в Gemini (или другой генератор): все требования уже внутри промпта. Полученную картинку сохраните под именем из заголовка.\n",
"""## Требования к картинкам

1. **Формат:** квадрат 1:1, PNG (JPG тоже подойдёт). Генерируйте в максимальном размере (1024×1024 или больше), я сам уменьшу до 256×256 и 128×128.
2. **Имя файла** = код из заголовка, например `streak_7.png`. По имени я пойму, куда картинка относится.
3. **Без текста и цифр** на картинке: генераторы искажают буквы, а название и условие приложение напишет само.
4. **Без рамки:** рамку, свечение по редкости и серый вид «ещё не получено» приложение сделает само. Поэтому нужна только **одна** цветная картинка на достижение, серую версию делать не надо.
5. **Единый стиль:** первая часть каждого промпта одинаковая (тёмно-синий фон, крупная эмблема по центру, живопись). Не меняйте её, тогда иконки будут выглядеть как один набор. Если генератор поддерживает seed или «style reference», возьмите первую удачную картинку как образец для остальных.
6. **Цвет = редкость** (как в Steam: чем реже, тем ярче): обычная — бронза, редкая — серебро, эпическая — золото, легендарная — платина с бирюзовым свечением, секретная — фиолетовая.
7. **Проверка:** уменьшите картинку до размера ногтя. Если ещё понятно, что на ней, то всё хорошо.
8. **Куда положить:** в папку `S:\\YandexDisk\\Yandex.Disk\\MathVocab\\achievements_src\\` (создайте её). Можно присылать частями: чего не будет, я временно покажу как эмодзи.

## Как будет работать (после картинок)

- Всплывающее окно справа внизу, как в Steam: иконка, «Достижение получено!», название, свой звук.
- Звук будет **свой**, в духе Steam (короткий мягкий «динь» с подъёмом). Оригинальный звук Steam защищён авторским правом, поэтому копировать его я не буду.
- Экран «Достижения»: полученные цветные с датой, неполученные серые с полосой прогресса (например «37 / 50 дней»), процент выполнения всего набора, секретные показаны как «Скрытое достижение», пока не получены.
- Достижения считаются отдельно в «Математике» и в «Английском». Уже полученные старые достижения сохранятся (коды те же).
"""]
md+=sect('Общие (у каждого раздела свои)', rows(lambda a:a[1]=='both' and not a[3] and not a[0].startswith(('listen','dictation'))))
md+=sect('На слух', rows(lambda a:a[0].startswith(('listen','dictation'))))
md+=sect('Только «Математика»', rows(lambda a:a[1]=='math'))
md+=sect('Только «Английский»: курс и чтение', rows(lambda a:a[1]=='en'))
md+=sect('Секретные', rows(lambda a:a[3]))
open('/mnt/project-files/achievements/achievements_prompts.md','w',encoding='utf-8').write('\n'.join(md))
json.dump([dict(code=a[0],deck=a[1],tier=a[2],hidden=a[3],title=a[4],cond=a[5]) for a in A],open('/mnt/project-files/achievements/achievements_list.json','w',encoding='utf-8'),ensure_ascii=False,indent=1)
# plain prompts file
open('/mnt/project-files/achievements/prompts_only.txt','w',encoding='utf-8').write('\n\n'.join(f"===== Файл: {a[0]}.png  ({a[4]}) =====\n{STYLE} Subject: {a[6]}. Colour palette of the emblem: {TIER[a[2]][1]}; the background stays dark navy-blue." for a in A))
print(len(A))
