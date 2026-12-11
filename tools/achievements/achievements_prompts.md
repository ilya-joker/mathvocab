# Достижения MathVocab в стиле Steam: список и промпты для картинок

Всего 48 картинок. Одна картинка = один промпт. Скопируйте блок кода целиком в Gemini (или другой генератор): все требования уже внутри промпта. Полученную картинку сохраните под именем из заголовка.

## Требования к картинкам

1. **Формат:** квадрат 1:1, PNG (JPG тоже подойдёт). Генерируйте в максимальном размере (1024×1024 или больше), я сам уменьшу до 256×256 и 128×128.
2. **Имя файла** = код из заголовка, например `streak_7.png`. По имени я пойму, куда картинка относится.
3. **Без текста и цифр** на картинке: генераторы искажают буквы, а название и условие приложение напишет само.
4. **Без рамки:** рамку, свечение по редкости и серый вид «ещё не получено» приложение сделает само. Поэтому нужна только **одна** цветная картинка на достижение, серую версию делать не надо.
5. **Единый стиль:** первая часть каждого промпта одинаковая (тёмно-синий фон, крупная эмблема по центру, живопись). Не меняйте её, тогда иконки будут выглядеть как один набор. Если генератор поддерживает seed или «style reference», возьмите первую удачную картинку как образец для остальных.
6. **Цвет = редкость** (как в Steam: чем реже, тем ярче): обычная — бронза, редкая — серебро, эпическая — золото, легендарная — платина с бирюзовым свечением, секретная — фиолетовая.
7. **Проверка:** уменьшите картинку до размера ногтя. Если ещё понятно, что на ней, то всё хорошо.
8. **Куда положить:** в папку `S:\YandexDisk\Yandex.Disk\MathVocab\achievements_src\` (создайте её). Можно присылать частями: чего не будет, я временно покажу как эмодзи.

## Как будет работать (после картинок)

- Всплывающее окно справа внизу, как в Steam: иконка, «Достижение получено!», название, свой звук.
- Звук будет **свой**, в духе Steam (короткий мягкий «динь» с подъёмом). Оригинальный звук Steam защищён авторским правом, поэтому копировать его я не буду.
- Экран «Достижения»: полученные цветные с датой, неполученные серые с полосой прогресса (например «37 / 50 дней»), процент выполнения всего набора, секретные показаны как «Скрытое достижение», пока не получены.
- Достижения считаются отдельно в «Математике» и в «Английском». Уже полученные старые достижения сохранятся (коды те же).


## Общие (у каждого раздела свои)

### Первый шаг — `first_session.png`
Обычная. Условие: Завершить первую тренировку.

```
Generate one image: a single square video game achievement icon, exactly 1:1, 1024x1024 pixels. Style: painterly semi-realistic digital art in the spirit of PC game achievement badges; one bold central emblem filling about 70% of the frame, dramatic rim lighting and a soft glow, dark navy-blue background with a subtle radial gradient and faint vignette that fills the whole square edge to edge, rich saturated colours, high contrast, crisp clean silhouette that stays readable when shrunk to 64x64 pixels. Strict rules: no text, no letters, no numbers, no captions; no frame, no border, no rounded corners, no badge outline, no user-interface elements; only one icon, not a grid or a set; no watermark. Subject: a small rocket lifting off from a launch pad with a bright trail of fire. Colour palette of the emblem: bronze and warm copper tones; the background stays dark navy-blue.
```

### Разогрев — `streak_3.png`
Обычная. Условие: Заниматься 3 дня подряд.

```
Generate one image: a single square video game achievement icon, exactly 1:1, 1024x1024 pixels. Style: painterly semi-realistic digital art in the spirit of PC game achievement badges; one bold central emblem filling about 70% of the frame, dramatic rim lighting and a soft glow, dark navy-blue background with a subtle radial gradient and faint vignette that fills the whole square edge to edge, rich saturated colours, high contrast, crisp clean silhouette that stays readable when shrunk to 64x64 pixels. Strict rules: no text, no letters, no numbers, no captions; no frame, no border, no rounded corners, no badge outline, no user-interface elements; only one icon, not a grid or a set; no watermark. Subject: a small campfire with three bright flames. Colour palette of the emblem: bronze and warm copper tones; the background stays dark navy-blue.
```

### Неделя без пропусков — `streak_7.png`
Редкая. Условие: Заниматься 7 дней подряд.

```
Generate one image: a single square video game achievement icon, exactly 1:1, 1024x1024 pixels. Style: painterly semi-realistic digital art in the spirit of PC game achievement badges; one bold central emblem filling about 70% of the frame, dramatic rim lighting and a soft glow, dark navy-blue background with a subtle radial gradient and faint vignette that fills the whole square edge to edge, rich saturated colours, high contrast, crisp clean silhouette that stays readable when shrunk to 64x64 pixels. Strict rules: no text, no letters, no numbers, no captions; no frame, no border, no rounded corners, no badge outline, no user-interface elements; only one icon, not a grid or a set; no watermark. Subject: a desk calendar page with seven glowing checkmarks arranged in a row. Colour palette of the emblem: polished silver and cool steel-blue tones; the background stays dark navy-blue.
```

### Месяц силы — `streak_30.png`
Эпическая. Условие: Заниматься 30 дней подряд.

```
Generate one image: a single square video game achievement icon, exactly 1:1, 1024x1024 pixels. Style: painterly semi-realistic digital art in the spirit of PC game achievement badges; one bold central emblem filling about 70% of the frame, dramatic rim lighting and a soft glow, dark navy-blue background with a subtle radial gradient and faint vignette that fills the whole square edge to edge, rich saturated colours, high contrast, crisp clean silhouette that stays readable when shrunk to 64x64 pixels. Strict rules: no text, no letters, no numbers, no captions; no frame, no border, no rounded corners, no badge outline, no user-interface elements; only one icon, not a grid or a set; no watermark. Subject: a large blazing flame inside a crystal shield. Colour palette of the emblem: shining gold and amber tones; the background stays dark navy-blue.
```

### Сто дней огня — `streak_100.png`
Легендарная. Условие: Заниматься 100 дней подряд.

```
Generate one image: a single square video game achievement icon, exactly 1:1, 1024x1024 pixels. Style: painterly semi-realistic digital art in the spirit of PC game achievement badges; one bold central emblem filling about 70% of the frame, dramatic rim lighting and a soft glow, dark navy-blue background with a subtle radial gradient and faint vignette that fills the whole square edge to edge, rich saturated colours, high contrast, crisp clean silhouette that stays readable when shrunk to 64x64 pixels. Strict rules: no text, no letters, no numbers, no captions; no frame, no border, no rounded corners, no badge outline, no user-interface elements; only one icon, not a grid or a set; no watermark. Subject: a phoenix rising from a ring of fire, wings spread wide. Colour palette of the emblem: radiant platinum with cyan and magenta energy highlights; the background stays dark navy-blue.
```

### Цель дня — `goal.png`
Обычная. Условие: Выполнить дневную цель.

```
Generate one image: a single square video game achievement icon, exactly 1:1, 1024x1024 pixels. Style: painterly semi-realistic digital art in the spirit of PC game achievement badges; one bold central emblem filling about 70% of the frame, dramatic rim lighting and a soft glow, dark navy-blue background with a subtle radial gradient and faint vignette that fills the whole square edge to edge, rich saturated colours, high contrast, crisp clean silhouette that stays readable when shrunk to 64x64 pixels. Strict rules: no text, no letters, no numbers, no captions; no frame, no border, no rounded corners, no badge outline, no user-interface elements; only one icon, not a grid or a set; no watermark. Subject: an arrow hitting the exact centre of a target. Colour palette of the emblem: bronze and warm copper tones; the background stays dark navy-blue.
```

### Железная дисциплина — `goal_30.png`
Эпическая. Условие: Выполнить дневную цель в 30 разных днях.

```
Generate one image: a single square video game achievement icon, exactly 1:1, 1024x1024 pixels. Style: painterly semi-realistic digital art in the spirit of PC game achievement badges; one bold central emblem filling about 70% of the frame, dramatic rim lighting and a soft glow, dark navy-blue background with a subtle radial gradient and faint vignette that fills the whole square edge to edge, rich saturated colours, high contrast, crisp clean silhouette that stays readable when shrunk to 64x64 pixels. Strict rules: no text, no letters, no numbers, no captions; no frame, no border, no rounded corners, no badge outline, no user-interface elements; only one icon, not a grid or a set; no watermark. Subject: a heavy iron anvil with a glowing target symbol engraved on it. Colour palette of the emblem: shining gold and amber tones; the background stays dark navy-blue.
```

### Без единой ошибки — `perfect.png`
Редкая. Условие: Тренировка от 10 слов без ошибок.

```
Generate one image: a single square video game achievement icon, exactly 1:1, 1024x1024 pixels. Style: painterly semi-realistic digital art in the spirit of PC game achievement badges; one bold central emblem filling about 70% of the frame, dramatic rim lighting and a soft glow, dark navy-blue background with a subtle radial gradient and faint vignette that fills the whole square edge to edge, rich saturated colours, high contrast, crisp clean silhouette that stays readable when shrunk to 64x64 pixels. Strict rules: no text, no letters, no numbers, no captions; no frame, no border, no rounded corners, no badge outline, no user-interface elements; only one icon, not a grid or a set; no watermark. Subject: a flawless faceted diamond floating above a pedestal. Colour palette of the emblem: polished silver and cool steel-blue tones; the background stays dark navy-blue.
```

### Ювелир — `perfect_5.png`
Эпическая. Условие: 5 тренировок от 10 слов без ошибок.

```
Generate one image: a single square video game achievement icon, exactly 1:1, 1024x1024 pixels. Style: painterly semi-realistic digital art in the spirit of PC game achievement badges; one bold central emblem filling about 70% of the frame, dramatic rim lighting and a soft glow, dark navy-blue background with a subtle radial gradient and faint vignette that fills the whole square edge to edge, rich saturated colours, high contrast, crisp clean silhouette that stays readable when shrunk to 64x64 pixels. Strict rules: no text, no letters, no numbers, no captions; no frame, no border, no rounded corners, no badge outline, no user-interface elements; only one icon, not a grid or a set; no watermark. Subject: five small diamonds arranged in a crown shape. Colour palette of the emblem: shining gold and amber tones; the background stays dark navy-blue.
```

### Первая десятка — `learned_10.png`
Обычная. Условие: Выучить 10 слов.

```
Generate one image: a single square video game achievement icon, exactly 1:1, 1024x1024 pixels. Style: painterly semi-realistic digital art in the spirit of PC game achievement badges; one bold central emblem filling about 70% of the frame, dramatic rim lighting and a soft glow, dark navy-blue background with a subtle radial gradient and faint vignette that fills the whole square edge to edge, rich saturated colours, high contrast, crisp clean silhouette that stays readable when shrunk to 64x64 pixels. Strict rules: no text, no letters, no numbers, no captions; no frame, no border, no rounded corners, no badge outline, no user-interface elements; only one icon, not a grid or a set; no watermark. Subject: a tiny green sprout emerging from soil. Colour palette of the emblem: bronze and warm copper tones; the background stays dark navy-blue.
```

### Полсотни — `learned_50.png`
Обычная. Условие: Выучить 50 слов.

```
Generate one image: a single square video game achievement icon, exactly 1:1, 1024x1024 pixels. Style: painterly semi-realistic digital art in the spirit of PC game achievement badges; one bold central emblem filling about 70% of the frame, dramatic rim lighting and a soft glow, dark navy-blue background with a subtle radial gradient and faint vignette that fills the whole square edge to edge, rich saturated colours, high contrast, crisp clean silhouette that stays readable when shrunk to 64x64 pixels. Strict rules: no text, no letters, no numbers, no captions; no frame, no border, no rounded corners, no badge outline, no user-interface elements; only one icon, not a grid or a set; no watermark. Subject: a young leafy plant with several leaves in a pot. Colour palette of the emblem: bronze and warm copper tones; the background stays dark navy-blue.
```

### Сотня в кармане — `learned_100.png`
Редкая. Условие: Выучить 100 слов.

```
Generate one image: a single square video game achievement icon, exactly 1:1, 1024x1024 pixels. Style: painterly semi-realistic digital art in the spirit of PC game achievement badges; one bold central emblem filling about 70% of the frame, dramatic rim lighting and a soft glow, dark navy-blue background with a subtle radial gradient and faint vignette that fills the whole square edge to edge, rich saturated colours, high contrast, crisp clean silhouette that stays readable when shrunk to 64x64 pixels. Strict rules: no text, no letters, no numbers, no captions; no frame, no border, no rounded corners, no badge outline, no user-interface elements; only one icon, not a grid or a set; no watermark. Subject: a sturdy young tree with a full green crown. Colour palette of the emblem: polished silver and cool steel-blue tones; the background stays dark navy-blue.
```

### Ходячий словарь — `learned_250.png`
Эпическая. Условие: Выучить 250 слов.

```
Generate one image: a single square video game achievement icon, exactly 1:1, 1024x1024 pixels. Style: painterly semi-realistic digital art in the spirit of PC game achievement badges; one bold central emblem filling about 70% of the frame, dramatic rim lighting and a soft glow, dark navy-blue background with a subtle radial gradient and faint vignette that fills the whole square edge to edge, rich saturated colours, high contrast, crisp clean silhouette that stays readable when shrunk to 64x64 pixels. Strict rules: no text, no letters, no numbers, no captions; no frame, no border, no rounded corners, no badge outline, no user-interface elements; only one icon, not a grid or a set; no watermark. Subject: a glowing brain made of interlinked book pages. Colour palette of the emblem: shining gold and amber tones; the background stays dark navy-blue.
```

### Библиотекарь — `learned_500.png`
Эпическая. Условие: Выучить 500 слов.

```
Generate one image: a single square video game achievement icon, exactly 1:1, 1024x1024 pixels. Style: painterly semi-realistic digital art in the spirit of PC game achievement badges; one bold central emblem filling about 70% of the frame, dramatic rim lighting and a soft glow, dark navy-blue background with a subtle radial gradient and faint vignette that fills the whole square edge to edge, rich saturated colours, high contrast, crisp clean silhouette that stays readable when shrunk to 64x64 pixels. Strict rules: no text, no letters, no numbers, no captions; no frame, no border, no rounded corners, no badge outline, no user-interface elements; only one icon, not a grid or a set; no watermark. Subject: a tall bookshelf full of glowing books. Colour palette of the emblem: shining gold and amber tones; the background stays dark navy-blue.
```

### Великое древо — `learned_1000.png`
Легендарная. Условие: Выучить 1000 слов.

```
Generate one image: a single square video game achievement icon, exactly 1:1, 1024x1024 pixels. Style: painterly semi-realistic digital art in the spirit of PC game achievement badges; one bold central emblem filling about 70% of the frame, dramatic rim lighting and a soft glow, dark navy-blue background with a subtle radial gradient and faint vignette that fills the whole square edge to edge, rich saturated colours, high contrast, crisp clean silhouette that stays readable when shrunk to 64x64 pixels. Strict rules: no text, no letters, no numbers, no captions; no frame, no border, no rounded corners, no badge outline, no user-interface elements; only one icon, not a grid or a set; no watermark. Subject: an enormous ancient tree whose leaves are tiny glowing pages. Colour palette of the emblem: radiant platinum with cyan and magenta energy highlights; the background stays dark navy-blue.
```

### Коллекционер — `words_100.png`
Обычная. Условие: Собрать 100 слов в словаре.

```
Generate one image: a single square video game achievement icon, exactly 1:1, 1024x1024 pixels. Style: painterly semi-realistic digital art in the spirit of PC game achievement badges; one bold central emblem filling about 70% of the frame, dramatic rim lighting and a soft glow, dark navy-blue background with a subtle radial gradient and faint vignette that fills the whole square edge to edge, rich saturated colours, high contrast, crisp clean silhouette that stays readable when shrunk to 64x64 pixels. Strict rules: no text, no letters, no numbers, no captions; no frame, no border, no rounded corners, no badge outline, no user-interface elements; only one icon, not a grid or a set; no watermark. Subject: an open treasure chest filled with small cards. Colour palette of the emblem: bronze and warm copper tones; the background stays dark navy-blue.
```

### Хранитель знаний — `words_500.png`
Редкая. Условие: Собрать 500 слов в словаре.

```
Generate one image: a single square video game achievement icon, exactly 1:1, 1024x1024 pixels. Style: painterly semi-realistic digital art in the spirit of PC game achievement badges; one bold central emblem filling about 70% of the frame, dramatic rim lighting and a soft glow, dark navy-blue background with a subtle radial gradient and faint vignette that fills the whole square edge to edge, rich saturated colours, high contrast, crisp clean silhouette that stays readable when shrunk to 64x64 pixels. Strict rules: no text, no letters, no numbers, no captions; no frame, no border, no rounded corners, no badge outline, no user-interface elements; only one icon, not a grid or a set; no watermark. Subject: a large vault door slightly open with light pouring out. Colour palette of the emblem: polished silver and cool steel-blue tones; the background stays dark navy-blue.
```

### Универсал — `all_modes.png`
Редкая. Условие: Пройти тренировку в каждом основном режиме.

```
Generate one image: a single square video game achievement icon, exactly 1:1, 1024x1024 pixels. Style: painterly semi-realistic digital art in the spirit of PC game achievement badges; one bold central emblem filling about 70% of the frame, dramatic rim lighting and a soft glow, dark navy-blue background with a subtle radial gradient and faint vignette that fills the whole square edge to edge, rich saturated colours, high contrast, crisp clean silhouette that stays readable when shrunk to 64x64 pixels. Strict rules: no text, no letters, no numbers, no captions; no frame, no border, no rounded corners, no badge outline, no user-interface elements; only one icon, not a grid or a set; no watermark. Subject: a multi-faceted twenty-sided die with glowing edges. Colour palette of the emblem: polished silver and cool steel-blue tones; the background stays dark navy-blue.
```

### Сто тренировок — `sessions_100.png`
Эпическая. Условие: Завершить 100 тренировок.

```
Generate one image: a single square video game achievement icon, exactly 1:1, 1024x1024 pixels. Style: painterly semi-realistic digital art in the spirit of PC game achievement badges; one bold central emblem filling about 70% of the frame, dramatic rim lighting and a soft glow, dark navy-blue background with a subtle radial gradient and faint vignette that fills the whole square edge to edge, rich saturated colours, high contrast, crisp clean silhouette that stays readable when shrunk to 64x64 pixels. Strict rules: no text, no letters, no numbers, no captions; no frame, no border, no rounded corners, no badge outline, no user-interface elements; only one icon, not a grid or a set; no watermark. Subject: a flexed armoured gauntlet holding a book. Colour palette of the emblem: shining gold and amber tones; the background stays dark navy-blue.
```

### Тысячник — `xp_1000.png`
Обычная. Условие: Набрать 1000 очков.

```
Generate one image: a single square video game achievement icon, exactly 1:1, 1024x1024 pixels. Style: painterly semi-realistic digital art in the spirit of PC game achievement badges; one bold central emblem filling about 70% of the frame, dramatic rim lighting and a soft glow, dark navy-blue background with a subtle radial gradient and faint vignette that fills the whole square edge to edge, rich saturated colours, high contrast, crisp clean silhouette that stays readable when shrunk to 64x64 pixels. Strict rules: no text, no letters, no numbers, no captions; no frame, no border, no rounded corners, no badge outline, no user-interface elements; only one icon, not a grid or a set; no watermark. Subject: a single shining star. Colour palette of the emblem: bronze and warm copper tones; the background stays dark navy-blue.
```

### Звезда — `xp_5000.png`
Редкая. Условие: Набрать 5000 очков.

```
Generate one image: a single square video game achievement icon, exactly 1:1, 1024x1024 pixels. Style: painterly semi-realistic digital art in the spirit of PC game achievement badges; one bold central emblem filling about 70% of the frame, dramatic rim lighting and a soft glow, dark navy-blue background with a subtle radial gradient and faint vignette that fills the whole square edge to edge, rich saturated colours, high contrast, crisp clean silhouette that stays readable when shrunk to 64x64 pixels. Strict rules: no text, no letters, no numbers, no captions; no frame, no border, no rounded corners, no badge outline, no user-interface elements; only one icon, not a grid or a set; no watermark. Subject: a bright star with a smaller star orbiting it. Colour palette of the emblem: polished silver and cool steel-blue tones; the background stays dark navy-blue.
```

### Созвездие — `xp_10000.png`
Эпическая. Условие: Набрать 10 000 очков.

```
Generate one image: a single square video game achievement icon, exactly 1:1, 1024x1024 pixels. Style: painterly semi-realistic digital art in the spirit of PC game achievement badges; one bold central emblem filling about 70% of the frame, dramatic rim lighting and a soft glow, dark navy-blue background with a subtle radial gradient and faint vignette that fills the whole square edge to edge, rich saturated colours, high contrast, crisp clean silhouette that stays readable when shrunk to 64x64 pixels. Strict rules: no text, no letters, no numbers, no captions; no frame, no border, no rounded corners, no badge outline, no user-interface elements; only one icon, not a grid or a set; no watermark. Subject: a constellation of linked stars forming a crown. Colour palette of the emblem: shining gold and amber tones; the background stays dark navy-blue.
```

### Сверхновая — `xp_25000.png`
Легендарная. Условие: Набрать 25 000 очков.

```
Generate one image: a single square video game achievement icon, exactly 1:1, 1024x1024 pixels. Style: painterly semi-realistic digital art in the spirit of PC game achievement badges; one bold central emblem filling about 70% of the frame, dramatic rim lighting and a soft glow, dark navy-blue background with a subtle radial gradient and faint vignette that fills the whole square edge to edge, rich saturated colours, high contrast, crisp clean silhouette that stays readable when shrunk to 64x64 pixels. Strict rules: no text, no letters, no numbers, no captions; no frame, no border, no rounded corners, no badge outline, no user-interface elements; only one icon, not a grid or a set; no watermark. Subject: an exploding supernova with shockwave rings. Colour palette of the emblem: radiant platinum with cyan and magenta energy highlights; the background stays dark navy-blue.
```


## На слух

### Навострил уши — `listen_first.png`
Обычная. Условие: Пройти первую тренировку «На слух».

```
Generate one image: a single square video game achievement icon, exactly 1:1, 1024x1024 pixels. Style: painterly semi-realistic digital art in the spirit of PC game achievement badges; one bold central emblem filling about 70% of the frame, dramatic rim lighting and a soft glow, dark navy-blue background with a subtle radial gradient and faint vignette that fills the whole square edge to edge, rich saturated colours, high contrast, crisp clean silhouette that stays readable when shrunk to 64x64 pixels. Strict rules: no text, no letters, no numbers, no captions; no frame, no border, no rounded corners, no badge outline, no user-interface elements; only one icon, not a grid or a set; no watermark. Subject: a stylised ear with sound waves flowing into it. Colour palette of the emblem: bronze and warm copper tones; the background stays dark navy-blue.
```

### Тонкий слух — `listen_all.png`
Редкая. Условие: Пройти все три режима «На слух»: слушание, правописание, диктант.

```
Generate one image: a single square video game achievement icon, exactly 1:1, 1024x1024 pixels. Style: painterly semi-realistic digital art in the spirit of PC game achievement badges; one bold central emblem filling about 70% of the frame, dramatic rim lighting and a soft glow, dark navy-blue background with a subtle radial gradient and faint vignette that fills the whole square edge to edge, rich saturated colours, high contrast, crisp clean silhouette that stays readable when shrunk to 64x64 pixels. Strict rules: no text, no letters, no numbers, no captions; no frame, no border, no rounded corners, no badge outline, no user-interface elements; only one icon, not a grid or a set; no watermark. Subject: three concentric sound waves around a tuning fork. Colour palette of the emblem: polished silver and cool steel-blue tones; the background stays dark navy-blue.
```

### Безупречный диктант — `dictation_perfect.png`
Эпическая. Условие: Диктант от 10 предложений без ошибок.

```
Generate one image: a single square video game achievement icon, exactly 1:1, 1024x1024 pixels. Style: painterly semi-realistic digital art in the spirit of PC game achievement badges; one bold central emblem filling about 70% of the frame, dramatic rim lighting and a soft glow, dark navy-blue background with a subtle radial gradient and faint vignette that fills the whole square edge to edge, rich saturated colours, high contrast, crisp clean silhouette that stays readable when shrunk to 64x64 pixels. Strict rules: no text, no letters, no numbers, no captions; no frame, no border, no rounded corners, no badge outline, no user-interface elements; only one icon, not a grid or a set; no watermark. Subject: a fountain pen writing a glowing line next to a headphone. Colour palette of the emblem: shining gold and amber tones; the background stays dark navy-blue.
```


## Только «Математика»

### Начни с себя — `first_launch.png`
Обычная. Условие: Впервые открыть MathVocab.

```
Generate one image: a single square video game achievement icon, exactly 1:1, 1024x1024 pixels. Style: painterly semi-realistic digital art in the spirit of PC game achievement badges; one bold central emblem filling about 70% of the frame, dramatic rim lighting and a soft glow, dark navy-blue background with a subtle radial gradient and faint vignette that fills the whole square edge to edge, rich saturated colours, high contrast, crisp clean silhouette that stays readable when shrunk to 64x64 pixels. Strict rules: no text, no letters, no numbers, no captions; no frame, no border, no rounded corners, no badge outline, no user-interface elements; only one icon, not a grid or a set; no watermark. Subject: an open wooden door with warm sunrise light pouring through it onto a stone path. Colour palette of the emblem: bronze and warm copper tones; the background stays dark navy-blue.
```

### Повелитель пределов — `topic_calculus.png`
Редкая. Условие: Выучить 50 слов с тегом Calculus.

```
Generate one image: a single square video game achievement icon, exactly 1:1, 1024x1024 pixels. Style: painterly semi-realistic digital art in the spirit of PC game achievement badges; one bold central emblem filling about 70% of the frame, dramatic rim lighting and a soft glow, dark navy-blue background with a subtle radial gradient and faint vignette that fills the whole square edge to edge, rich saturated colours, high contrast, crisp clean silhouette that stays readable when shrunk to 64x64 pixels. Strict rules: no text, no letters, no numbers, no captions; no frame, no border, no rounded corners, no badge outline, no user-interface elements; only one icon, not a grid or a set; no watermark. Subject: a glowing integral sign curve surrounded by a smooth function graph. Colour palette of the emblem: polished silver and cool steel-blue tones; the background stays dark navy-blue.
```

### Геометр — `topic_geometry.png`
Редкая. Условие: Выучить 50 слов с тегом Geometry.

```
Generate one image: a single square video game achievement icon, exactly 1:1, 1024x1024 pixels. Style: painterly semi-realistic digital art in the spirit of PC game achievement badges; one bold central emblem filling about 70% of the frame, dramatic rim lighting and a soft glow, dark navy-blue background with a subtle radial gradient and faint vignette that fills the whole square edge to edge, rich saturated colours, high contrast, crisp clean silhouette that stays readable when shrunk to 64x64 pixels. Strict rules: no text, no letters, no numbers, no captions; no frame, no border, no rounded corners, no badge outline, no user-interface elements; only one icon, not a grid or a set; no watermark. Subject: a compass and set square drawing a perfect circle around a triangle. Colour palette of the emblem: polished silver and cool steel-blue tones; the background stays dark navy-blue.
```

### Алгебраист — `topic_algebra.png`
Редкая. Условие: Выучить 50 слов с тегом Algebra.

```
Generate one image: a single square video game achievement icon, exactly 1:1, 1024x1024 pixels. Style: painterly semi-realistic digital art in the spirit of PC game achievement badges; one bold central emblem filling about 70% of the frame, dramatic rim lighting and a soft glow, dark navy-blue background with a subtle radial gradient and faint vignette that fills the whole square edge to edge, rich saturated colours, high contrast, crisp clean silhouette that stays readable when shrunk to 64x64 pixels. Strict rules: no text, no letters, no numbers, no captions; no frame, no border, no rounded corners, no badge outline, no user-interface elements; only one icon, not a grid or a set; no watermark. Subject: a balance scale with two equal glowing weights. Colour palette of the emblem: polished silver and cool steel-blue tones; the background stays dark navy-blue.
```

### Повелитель вероятностей — `topic_stats.png`
Редкая. Условие: Выучить 30 слов с тегами Probability / Statistics.

```
Generate one image: a single square video game achievement icon, exactly 1:1, 1024x1024 pixels. Style: painterly semi-realistic digital art in the spirit of PC game achievement badges; one bold central emblem filling about 70% of the frame, dramatic rim lighting and a soft glow, dark navy-blue background with a subtle radial gradient and faint vignette that fills the whole square edge to edge, rich saturated colours, high contrast, crisp clean silhouette that stays readable when shrunk to 64x64 pixels. Strict rules: no text, no letters, no numbers, no captions; no frame, no border, no rounded corners, no badge outline, no user-interface elements; only one icon, not a grid or a set; no watermark. Subject: two dice next to a glowing bell-shaped curve. Colour palette of the emblem: polished silver and cool steel-blue tones; the background stays dark navy-blue.
```

### Линейный алгебраист — `topic_vectors.png`
Редкая. Условие: Выучить 30 слов с тегами Vectors / Matrices.

```
Generate one image: a single square video game achievement icon, exactly 1:1, 1024x1024 pixels. Style: painterly semi-realistic digital art in the spirit of PC game achievement badges; one bold central emblem filling about 70% of the frame, dramatic rim lighting and a soft glow, dark navy-blue background with a subtle radial gradient and faint vignette that fills the whole square edge to edge, rich saturated colours, high contrast, crisp clean silhouette that stays readable when shrunk to 64x64 pixels. Strict rules: no text, no letters, no numbers, no captions; no frame, no border, no rounded corners, no badge outline, no user-interface elements; only one icon, not a grid or a set; no watermark. Subject: three glowing arrows from one origin forming 3D axes inside a grid cube. Colour palette of the emblem: polished silver and cool steel-blue tones; the background stays dark navy-blue.
```

### Голос учителя — `topic_phrases.png`
Эпическая. Условие: Выучить 50 «Explanation phrase» и «Classroom phrases».

```
Generate one image: a single square video game achievement icon, exactly 1:1, 1024x1024 pixels. Style: painterly semi-realistic digital art in the spirit of PC game achievement badges; one bold central emblem filling about 70% of the frame, dramatic rim lighting and a soft glow, dark navy-blue background with a subtle radial gradient and faint vignette that fills the whole square edge to edge, rich saturated colours, high contrast, crisp clean silhouette that stays readable when shrunk to 64x64 pixels. Strict rules: no text, no letters, no numbers, no captions; no frame, no border, no rounded corners, no badge outline, no user-interface elements; only one icon, not a grid or a set; no watermark. Subject: a chalkboard with a glowing speech bubble in front of it. Colour palette of the emblem: shining gold and amber tones; the background stays dark navy-blue.
```


## Только «Английский»: курс и чтение

### Точка отсчёта — `course_diag.png`
Обычная. Условие: Пройти входную диагностику.

```
Generate one image: a single square video game achievement icon, exactly 1:1, 1024x1024 pixels. Style: painterly semi-realistic digital art in the spirit of PC game achievement badges; one bold central emblem filling about 70% of the frame, dramatic rim lighting and a soft glow, dark navy-blue background with a subtle radial gradient and faint vignette that fills the whole square edge to edge, rich saturated colours, high contrast, crisp clean silhouette that stays readable when shrunk to 64x64 pixels. Strict rules: no text, no letters, no numbers, no captions; no frame, no border, no rounded corners, no badge outline, no user-interface elements; only one icon, not a grid or a set; no watermark. Subject: a compass rose with a glowing needle. Colour palette of the emblem: bronze and warm copper tones; the background stays dark navy-blue.
```

### Первый урок — `lesson_first.png`
Обычная. Условие: Завершить первый урок курса.

```
Generate one image: a single square video game achievement icon, exactly 1:1, 1024x1024 pixels. Style: painterly semi-realistic digital art in the spirit of PC game achievement badges; one bold central emblem filling about 70% of the frame, dramatic rim lighting and a soft glow, dark navy-blue background with a subtle radial gradient and faint vignette that fills the whole square edge to edge, rich saturated colours, high contrast, crisp clean silhouette that stays readable when shrunk to 64x64 pixels. Strict rules: no text, no letters, no numbers, no captions; no frame, no border, no rounded corners, no badge outline, no user-interface elements; only one icon, not a grid or a set; no watermark. Subject: an open notebook with a quill pen. Colour palette of the emblem: bronze and warm copper tones; the background stays dark navy-blue.
```

### Набираю ход — `lessons_10.png`
Редкая. Условие: Завершить 10 уроков курса.

```
Generate one image: a single square video game achievement icon, exactly 1:1, 1024x1024 pixels. Style: painterly semi-realistic digital art in the spirit of PC game achievement badges; one bold central emblem filling about 70% of the frame, dramatic rim lighting and a soft glow, dark navy-blue background with a subtle radial gradient and faint vignette that fills the whole square edge to edge, rich saturated colours, high contrast, crisp clean silhouette that stays readable when shrunk to 64x64 pixels. Strict rules: no text, no letters, no numbers, no captions; no frame, no border, no rounded corners, no badge outline, no user-interface elements; only one icon, not a grid or a set; no watermark. Subject: a stack of books with a small flag on top. Colour palette of the emblem: polished silver and cool steel-blue tones; the background stays dark navy-blue.
```

### Отличник — `lesson_perfect.png`
Редкая. Условие: Пройти урок на 100%.

```
Generate one image: a single square video game achievement icon, exactly 1:1, 1024x1024 pixels. Style: painterly semi-realistic digital art in the spirit of PC game achievement badges; one bold central emblem filling about 70% of the frame, dramatic rim lighting and a soft glow, dark navy-blue background with a subtle radial gradient and faint vignette that fills the whole square edge to edge, rich saturated colours, high contrast, crisp clean silhouette that stays readable when shrunk to 64x64 pixels. Strict rules: no text, no letters, no numbers, no captions; no frame, no border, no rounded corners, no badge outline, no user-interface elements; only one icon, not a grid or a set; no watermark. Subject: a golden medal with a laurel wreath. Colour palette of the emblem: polished silver and cool steel-blue tones; the background stays dark navy-blue.
```

### Первая вершина — `block_1.png`
Эпическая. Условие: Пройти первый блок курса (недели 1–4).

```
Generate one image: a single square video game achievement icon, exactly 1:1, 1024x1024 pixels. Style: painterly semi-realistic digital art in the spirit of PC game achievement badges; one bold central emblem filling about 70% of the frame, dramatic rim lighting and a soft glow, dark navy-blue background with a subtle radial gradient and faint vignette that fills the whole square edge to edge, rich saturated colours, high contrast, crisp clean silhouette that stays readable when shrunk to 64x64 pixels. Strict rules: no text, no letters, no numbers, no captions; no frame, no border, no rounded corners, no badge outline, no user-interface elements; only one icon, not a grid or a set; no watermark. Subject: a mountain peak with a planted flag at sunrise. Colour palette of the emblem: shining gold and amber tones; the background stays dark navy-blue.
```

### Уровень B2 — `course_done.png`
Легендарная. Условие: Пройти весь курс (40 недель).

```
Generate one image: a single square video game achievement icon, exactly 1:1, 1024x1024 pixels. Style: painterly semi-realistic digital art in the spirit of PC game achievement badges; one bold central emblem filling about 70% of the frame, dramatic rim lighting and a soft glow, dark navy-blue background with a subtle radial gradient and faint vignette that fills the whole square edge to edge, rich saturated colours, high contrast, crisp clean silhouette that stays readable when shrunk to 64x64 pixels. Strict rules: no text, no letters, no numbers, no captions; no frame, no border, no rounded corners, no badge outline, no user-interface elements; only one icon, not a grid or a set; no watermark. Subject: a majestic castle on a mountain top under a glowing sky, banners flying. Colour palette of the emblem: radiant platinum with cyan and magenta energy highlights; the background stays dark navy-blue.
```

### Первая статья — `read_first.png`
Обычная. Условие: Прочитать первую статью.

```
Generate one image: a single square video game achievement icon, exactly 1:1, 1024x1024 pixels. Style: painterly semi-realistic digital art in the spirit of PC game achievement badges; one bold central emblem filling about 70% of the frame, dramatic rim lighting and a soft glow, dark navy-blue background with a subtle radial gradient and faint vignette that fills the whole square edge to edge, rich saturated colours, high contrast, crisp clean silhouette that stays readable when shrunk to 64x64 pixels. Strict rules: no text, no letters, no numbers, no captions; no frame, no border, no rounded corners, no badge outline, no user-interface elements; only one icon, not a grid or a set; no watermark. Subject: an open book with soft light rising from its pages. Colour palette of the emblem: bronze and warm copper tones; the background stays dark navy-blue.
```

### Книжный червь — `read_5.png`
Редкая. Условие: Прочитать 5 статей.

```
Generate one image: a single square video game achievement icon, exactly 1:1, 1024x1024 pixels. Style: painterly semi-realistic digital art in the spirit of PC game achievement badges; one bold central emblem filling about 70% of the frame, dramatic rim lighting and a soft glow, dark navy-blue background with a subtle radial gradient and faint vignette that fills the whole square edge to edge, rich saturated colours, high contrast, crisp clean silhouette that stays readable when shrunk to 64x64 pixels. Strict rules: no text, no letters, no numbers, no captions; no frame, no border, no rounded corners, no badge outline, no user-interface elements; only one icon, not a grid or a set; no watermark. Subject: a friendly cartoon bookworm wearing round glasses on top of a book. Colour palette of the emblem: polished silver and cool steel-blue tones; the background stays dark navy-blue.
```

### Широкий кругозор — `read_topics.png`
Редкая. Условие: Прочитать статьи на 5 разных тем.

```
Generate one image: a single square video game achievement icon, exactly 1:1, 1024x1024 pixels. Style: painterly semi-realistic digital art in the spirit of PC game achievement badges; one bold central emblem filling about 70% of the frame, dramatic rim lighting and a soft glow, dark navy-blue background with a subtle radial gradient and faint vignette that fills the whole square edge to edge, rich saturated colours, high contrast, crisp clean silhouette that stays readable when shrunk to 64x64 pixels. Strict rules: no text, no letters, no numbers, no captions; no frame, no border, no rounded corners, no badge outline, no user-interface elements; only one icon, not a grid or a set; no watermark. Subject: a globe surrounded by small orbiting books. Colour palette of the emblem: polished silver and cool steel-blue tones; the background stays dark navy-blue.
```

### Всё прочитано — `read_all.png`
Эпическая. Условие: Прочитать все статьи раздела «Чтение».

```
Generate one image: a single square video game achievement icon, exactly 1:1, 1024x1024 pixels. Style: painterly semi-realistic digital art in the spirit of PC game achievement badges; one bold central emblem filling about 70% of the frame, dramatic rim lighting and a soft glow, dark navy-blue background with a subtle radial gradient and faint vignette that fills the whole square edge to edge, rich saturated colours, high contrast, crisp clean silhouette that stays readable when shrunk to 64x64 pixels. Strict rules: no text, no letters, no numbers, no captions; no frame, no border, no rounded corners, no badge outline, no user-interface elements; only one icon, not a grid or a set; no watermark. Subject: a grand library hall with glowing shelves in perspective. Colour palette of the emblem: shining gold and amber tones; the background stays dark navy-blue.
```


## Секретные

### Сова — `night_owl.png`
Секретная · скрытая до получения. Условие: Позаниматься после полуночи.

```
Generate one image: a single square video game achievement icon, exactly 1:1, 1024x1024 pixels. Style: painterly semi-realistic digital art in the spirit of PC game achievement badges; one bold central emblem filling about 70% of the frame, dramatic rim lighting and a soft glow, dark navy-blue background with a subtle radial gradient and faint vignette that fills the whole square edge to edge, rich saturated colours, high contrast, crisp clean silhouette that stays readable when shrunk to 64x64 pixels. Strict rules: no text, no letters, no numbers, no captions; no frame, no border, no rounded corners, no badge outline, no user-interface elements; only one icon, not a grid or a set; no watermark. Subject: an owl with glowing eyes sitting on a crescent moon. Colour palette of the emblem: mysterious violet and deep purple tones with tiny sparkles; the background stays dark navy-blue.
```

### Жаворонок — `early_bird.png`
Секретная · скрытая до получения. Условие: Позаниматься до 7 утра.

```
Generate one image: a single square video game achievement icon, exactly 1:1, 1024x1024 pixels. Style: painterly semi-realistic digital art in the spirit of PC game achievement badges; one bold central emblem filling about 70% of the frame, dramatic rim lighting and a soft glow, dark navy-blue background with a subtle radial gradient and faint vignette that fills the whole square edge to edge, rich saturated colours, high contrast, crisp clean silhouette that stays readable when shrunk to 64x64 pixels. Strict rules: no text, no letters, no numbers, no captions; no frame, no border, no rounded corners, no badge outline, no user-interface elements; only one icon, not a grid or a set; no watermark. Subject: a small bird singing on a branch in front of a rising sun. Colour palette of the emblem: mysterious violet and deep purple tones with tiny sparkles; the background stays dark navy-blue.
```

### Возвращение — `comeback.png`
Секретная · скрытая до получения. Условие: Вернуться к занятиям после перерыва в 7+ дней.

```
Generate one image: a single square video game achievement icon, exactly 1:1, 1024x1024 pixels. Style: painterly semi-realistic digital art in the spirit of PC game achievement badges; one bold central emblem filling about 70% of the frame, dramatic rim lighting and a soft glow, dark navy-blue background with a subtle radial gradient and faint vignette that fills the whole square edge to edge, rich saturated colours, high contrast, crisp clean silhouette that stays readable when shrunk to 64x64 pixels. Strict rules: no text, no letters, no numbers, no captions; no frame, no border, no rounded corners, no badge outline, no user-interface elements; only one icon, not a grid or a set; no watermark. Subject: a boomerang flying back along a glowing curved path. Colour palette of the emblem: mysterious violet and deep purple tones with tiny sparkles; the background stays dark navy-blue.
```

### Марафонец — `marathon.png`
Секретная · скрытая до получения. Условие: Завершить 5 тренировок за один день.

```
Generate one image: a single square video game achievement icon, exactly 1:1, 1024x1024 pixels. Style: painterly semi-realistic digital art in the spirit of PC game achievement badges; one bold central emblem filling about 70% of the frame, dramatic rim lighting and a soft glow, dark navy-blue background with a subtle radial gradient and faint vignette that fills the whole square edge to edge, rich saturated colours, high contrast, crisp clean silhouette that stays readable when shrunk to 64x64 pixels. Strict rules: no text, no letters, no numbers, no captions; no frame, no border, no rounded corners, no badge outline, no user-interface elements; only one icon, not a grid or a set; no watermark. Subject: a running shoe with motion streaks and a lightning bolt. Colour palette of the emblem: mysterious violet and deep purple tones with tiny sparkles; the background stays dark navy-blue.
```

### Два мира — `double_day.png`
Секретная · скрытая до получения. Условие: В один день позаниматься и математикой, и английским.

```
Generate one image: a single square video game achievement icon, exactly 1:1, 1024x1024 pixels. Style: painterly semi-realistic digital art in the spirit of PC game achievement badges; one bold central emblem filling about 70% of the frame, dramatic rim lighting and a soft glow, dark navy-blue background with a subtle radial gradient and faint vignette that fills the whole square edge to edge, rich saturated colours, high contrast, crisp clean silhouette that stays readable when shrunk to 64x64 pixels. Strict rules: no text, no letters, no numbers, no captions; no frame, no border, no rounded corners, no badge outline, no user-interface elements; only one icon, not a grid or a set; no watermark. Subject: two interlocking rings, one made of math symbols and one made of letters glowing. Colour palette of the emblem: mysterious violet and deep purple tones with tiny sparkles; the background stays dark navy-blue.
```
