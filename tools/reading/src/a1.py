ARTICLES = []
def A(**k): ARTICLES.append(k)

A(id="cube-maths", title="The Hidden Mathematics of the Rubik's Cube", topic="Puzzles", topicRu="Головоломки", emoji="🧊",
text="""When Ernő Rubik, a Hungarian professor of architecture, built the first version of his cube in 1974, he did not set out to create a toy. He wanted a model that would help his students understand how objects move in three dimensions. Only after he had scrambled it did he realise that putting it back together was a serious challenge. It reportedly took him about a month to solve his own invention.

The difficulty comes from the sheer number of possible positions. A standard cube can be arranged in roughly 43 quintillion different ways, which is a 20-digit number. If you could turn a cube once every second, it would take you far longer than the age of the universe to go through every position. This is why random twisting almost never solves it.

Mathematicians soon noticed that the cube is a perfect illustration of group theory, the branch of algebra that studies symmetry. Each move can be combined with any other move, every move can be undone, and the order in which you do things matters. Turning the top face and then the right face gives a different result from doing it the other way round. In mathematical language, the moves do not commute.

For decades, people argued about one question: what is the smallest number of moves that is always enough to solve any position? This value became known as "God's number". In 2010, a team of researchers finally proved that it is 20. Their proof relied on clever mathematics combined with a huge amount of computer time donated by Google. They split the problem into billions of smaller cases and checked each one.

Of course, human solvers do not search for the shortest solution. Instead, they learn algorithms, which are fixed sequences of moves that change a small part of the cube while leaving the rest untouched. Beginners might use a method with only a few algorithms and take a couple of minutes. Top speedcubers memorise well over a hundred and can recognise a pattern in a fraction of a second. The current world records are well under four seconds, a time that would have seemed impossible to the cube's inventor.

What makes the puzzle so appealing is that it rewards both intuition and systematic thinking. You can spend an evening discovering your own techniques, or you can study the theory behind them. Either way, you are doing mathematics, even if it does not feel like it.""",
glossary=[
("set out to do something", ["set out to create"], "намереваться, ставить целью", "to start doing something with a particular aim", "He set out to create a simple teaching tool.", "Он намеревался создать простое учебное пособие."),
("scramble", ["scrambled"], "перемешать, запутать", "to mix things up so that they are no longer in order", "Once you have scrambled the cube, try to solve it without help.", "Когда перемешаешь кубик, попробуй собрать его без помощи."),
("reportedly", ["reportedly"], "по имеющимся сведениям", "according to what people say, although it is not certain", "The match was reportedly watched by ten million people.", "Матч, по имеющимся данным, смотрели десять миллионов человек."),
("sheer", ["sheer number"], "огромный, явный (для усиления)", "used to emphasise how large or extreme something is", "The sheer number of options can be overwhelming.", "Огромное количество вариантов может ошеломить."),
("illustration", ["illustration"], "наглядный пример, иллюстрация", "an example that helps to explain or prove something", "This problem is a good illustration of the rule.", "Эта задача — хорошая иллюстрация правила."),
("undo", ["undone"], "отменить", "to reverse the effect of an action", "Every move can be undone by turning the face back.", "Любой ход можно отменить, повернув грань обратно."),
("the other way round", ["the other way round"], "наоборот", "in the opposite order or direction", "Multiply first and then add, not the other way round.", "Сначала умножай, а потом складывай, а не наоборот."),
("rely on", ["relied on"], "опираться на, зависеть от", "to need something in order to work or succeed", "The proof relied on a computer search.", "Доказательство опиралось на компьютерный перебор."),
("donate", ["donated"], "пожертвовать, безвозмездно предоставить", "to give something to help a person or organisation", "The company donated computer time to the project.", "Компания безвозмездно предоставила проекту машинное время."),
("memorise", ["memorise"], "запоминать наизусть", "to learn something so that you remember it exactly", "Speedcubers memorise dozens of algorithms.", "Спидкуберы запоминают десятки алгоритмов."),
("in a fraction of a second", ["in a fraction of a second"], "за долю секунды", "extremely quickly", "She recognised the pattern in a fraction of a second.", "Она распознала узор за долю секунды."),
("appealing", ["appealing"], "привлекательный", "attractive or interesting", "What makes the game so appealing is its simplicity.", "Игра так привлекательна благодаря своей простоте."),
],
questions=[
("Why did Rubik originally build the cube?", ["To sell it as a toy", "To help students understand movement in three dimensions", "To test a mathematical theory"], 1, "В тексте: he wanted a model that would help his students understand how objects move in three dimensions."),
("What does the text say about random twisting?", ["It eventually solves the cube in a few hours", "It almost never solves the cube", "It is how most beginners learn"], 1, "Позиций так много, что случайные повороты почти никогда не собирают кубик."),
("What does 'the moves do not commute' mean here?", ["The order of moves changes the result", "Moves cannot be undone", "Some moves are impossible"], 0, "Верх, потом право ≠ право, потом верх: порядок важен."),
("How was God's number proved?", ["By a single mathematician with pen and paper", "By mathematics plus a huge amount of donated computer time", "By speedcubers testing every position by hand"], 1, "Proof relied on clever mathematics combined with a huge amount of computer time donated by Google."),
("According to the writer, why is the puzzle appealing?", ["It is easy to solve quickly", "It rewards both intuition and systematic thinking", "It requires no memory at all"], 1, "Последний абзац: rewards both intuition and systematic thinking."),
])

A(id="spaced-repetition", title="The Forgetting Curve and How to Beat It", topic="Learning", topicRu="Обучение", emoji="🧠",
text="""In the 1880s, a German psychologist named Hermann Ebbinghaus carried out an unusual experiment on himself. He created long lists of nonsense syllables, such as "WID" or "ZOF", learned them by heart, and then tested how many he could still remember after different periods of time. Because the syllables had no meaning, he could measure memory without the help of previous knowledge.

The results were rather depressing. Ebbinghaus found that he forgot a large part of what he had learned within the first hour, and much of the rest within a day. After that, forgetting slowed down, but it never completely stopped. When he plotted these results on a graph, he got a curve that drops steeply at first and then levels off. Today it is known as the forgetting curve.

However, Ebbinghaus also made a more encouraging discovery. Each time he reviewed a list, he forgot it more slowly than before. In other words, every review made the memory more durable. Even better, reviews were most effective when they were spread out over time rather than crammed into a single session. This is called the spacing effect, and it is one of the most reliable findings in the whole of psychology.

Why does spacing work? One explanation is that remembering something which is already slightly fading requires effort, and this effort strengthens the memory. If you review a word five minutes after learning it, it is still fresh, so the review is easy and does little good. If you wait until you have nearly forgotten it, the act of recalling it sends a stronger signal to your brain that this information matters.

Modern flashcard apps are built on exactly this principle. They show you a card just before you are likely to forget it. If you remember it, the next interval becomes longer: perhaps three days, then a week, then a month. If you get it wrong, the card comes back sooner. As a result, you spend your time on the words you find difficult instead of the ones you already know well.

The practical lesson is simple. Cramming the night before an exam may help you pass, but most of that knowledge will be gone within weeks. Short, regular sessions over a longer period take less total time and produce memories that last. For a language learner, ten minutes a day with well-timed reviews is worth far more than a long weekend marathon once a month.""",
glossary=[
("carry out", ["carried out"], "проводить (эксперимент, исследование)", "to do a task, experiment or piece of research", "The researchers carried out a series of tests.", "Исследователи провели серию тестов."),
("learn by heart", ["learned them by heart"], "выучить наизусть", "to learn something so well that you can say it from memory", "We had a list of verbs and learned them by heart.", "У нас был список глаголов, и мы выучили их наизусть."),
("depressing", ["depressing"], "удручающий", "making you feel sad or without hope", "The first test results were rather depressing.", "Первые результаты теста были довольно удручающими."),
("level off", ["levels off"], "выравниваться, стабилизироваться", "to stop rising or falling and stay at the same level", "The curve drops quickly and then levels off.", "Кривая резко падает, а затем выравнивается."),
("encouraging", ["encouraging"], "обнадёживающий", "giving you hope or confidence", "The results of the second test were more encouraging.", "Результаты второго теста были более обнадёживающими."),
("durable", ["durable"], "прочный, долговечный", "able to last for a long time", "Regular practice makes your knowledge more durable.", "Регулярная практика делает знания более прочными."),
("cram", ["crammed", "cramming"], "зубрить в последний момент; впихивать", "to study a lot in a short time just before an exam", "Cramming the night before rarely works for long.", "Зубрёжка в последнюю ночь редко работает надолго."),
("reliable", ["reliable"], "надёжный, достоверный", "that can be trusted to be correct or to work well", "This is one of the most reliable findings in psychology.", "Это один из самых надёжных выводов в психологии."),
("fade", ["fading"], "угасать, тускнеть", "to slowly become weaker and disappear", "The memory was fading, but she could still recall it.", "Воспоминание угасало, но она всё ещё могла его вспомнить."),
("recall", ["recalling"], "вспоминать, извлекать из памяти", "to remember something on purpose", "Recalling a word is harder than recognising it.", "Вспомнить слово сложнее, чем узнать его."),
("interval", ["interval"], "интервал, промежуток", "a period of time between two events", "The interval between reviews gets longer each time.", "Интервал между повторениями каждый раз увеличивается."),
("be worth", ["is worth"], "стоить, иметь ценность", "to be useful or valuable enough to do or have", "A short daily review is worth more than one long session.", "Короткое ежедневное повторение ценнее, чем одно длинное занятие."),
],
questions=[
("Why did Ebbinghaus use nonsense syllables?", ["They were easier to pronounce", "They let him measure memory without previous knowledge helping", "They were popular in German schools"], 1, "Слоги без смысла — чтобы прежние знания не помогали запоминанию."),
("What is the shape of the forgetting curve?", ["It falls steadily at the same speed", "It drops steeply at first and then levels off", "It rises after the first day"], 1, "drops steeply at first and then levels off."),
("What is the spacing effect?", ["Reviews work better when spread out over time", "Long sessions are better than short ones", "People remember words better with pictures"], 0, "reviews were most effective when they were spread out over time."),
("Why is reviewing a word five minutes after learning it not very useful?", ["Because the brain is tired", "Because it is still fresh, so recalling it takes little effort", "Because the app does not allow it"], 1, "it is still fresh, so the review is easy and does little good."),
("What happens in a flashcard app when you get a card wrong?", ["The card is deleted", "The interval becomes longer", "The card comes back sooner"], 2, "If you get it wrong, the card comes back sooner."),
])

A(id="llm-learn", title="How Do Language Models Learn to Write?", topic="AI", topicRu="Искусственный интеллект", emoji="🤖",
text="""When you chat with an AI assistant, it can feel as if there is someone on the other side who understands you. In reality, the system behind it, known as a large language model, was trained to do something that sounds surprisingly simple: predict the next word.

During training, the model is shown an enormous amount of text taken from books, websites, articles and code. It reads a piece of text, tries to guess what comes next, and then checks its guess against the real continuation. If the guess is wrong, the model adjusts millions or even billions of internal numbers, called parameters, so that next time its prediction will be slightly better. This process is repeated an almost unimaginable number of times.

You might expect that a system trained only to guess words would produce nothing more than plausible nonsense. Yet to predict text well, the model has to pick up a great deal about the world. To guess the end of the sentence "The capital of France is…", it needs to have absorbed some geography. To continue a maths solution, it has to follow the logic of the previous steps. Grammar, facts and patterns of reasoning all emerge because they make predictions more accurate.

Predicting text, however, is not the same as being helpful. A model that has only been trained on internet text might continue your question with another question, or copy the tone of a rude online forum. That is why developers add a second stage of training. Human reviewers write example answers and compare different responses, and the model is rewarded for replies that are clear, honest and useful. This step shapes a raw text predictor into an assistant.

It is important to understand the limitations of this approach. Because the model generates the most likely continuation, it can sometimes produce statements that sound confident but are simply wrong. Researchers call this "hallucination". The model also does not automatically know about events that happened after its training data was collected, unless it is given tools such as web search.

For a language learner, these systems can be a useful partner. They can explain grammar, suggest more natural phrasing or play the role of a conversation partner at any time of day. Still, it is wise to treat their answers the way you would treat advice from a well-read friend: usually helpful, occasionally mistaken, and always worth checking when the details really matter.""",
glossary=[
("predict", ["predict"], "предсказывать", "to say what will happen before it happens", "The model learns to predict the next word.", "Модель учится предсказывать следующее слово."),
("enormous", ["enormous"], "огромный", "extremely large", "The model was trained on an enormous amount of text.", "Модель обучили на огромном объёме текста."),
("adjust", ["adjusts"], "корректировать, настраивать", "to change something slightly to make it better", "The model adjusts its parameters after every mistake.", "Модель корректирует свои параметры после каждой ошибки."),
("plausible", ["plausible"], "правдоподобный", "seeming reasonable or likely to be true", "The answer sounded plausible, but it was wrong.", "Ответ звучал правдоподобно, но был неверным."),
("pick up", ["pick up"], "усвоить, нахвататься", "to learn something without studying it formally", "Children pick up new words very quickly.", "Дети очень быстро усваивают новые слова."),
("absorb", ["absorbed"], "впитать, усвоить", "to take in information and understand it", "He had absorbed a lot of grammar just by reading.", "Он усвоил много грамматики, просто читая."),
("emerge", ["emerge"], "возникать, появляться", "to appear or become known", "New abilities emerge as the model grows.", "По мере роста модели возникают новые способности."),
("accurate", ["accurate"], "точный", "correct and exact", "Her calculations were accurate to two decimal places.", "Её вычисления были точны до двух знаков после запятой."),
("reward", ["rewarded"], "вознаграждать", "to give something good to someone because of their behaviour", "Students are rewarded for clear explanations.", "Учеников поощряют за понятные объяснения."),
("limitation", ["limitations"], "ограничение", "a weakness or a limit on what something can do", "Every method has its limitations.", "У любого метода есть свои ограничения."),
("confident", ["confident"], "уверенный", "feeling or showing certainty", "He gave a confident answer, but it was wrong.", "Он дал уверенный ответ, но тот был неверным."),
("well-read", ["well-read"], "начитанный", "having read a lot and knowing a lot", "My grandfather was a well-read man.", "Мой дедушка был начитанным человеком."),
],
questions=[
("What is a language model mainly trained to do?", ["Translate between languages", "Predict the next word", "Search the internet"], 1, "trained to ... predict the next word."),
("What happens when the model's guess is wrong?", ["It deletes the text", "It adjusts its internal parameters", "A human corrects the sentence"], 1, "the model adjusts ... parameters."),
("Why does the model learn facts and grammar?", ["They are added by hand later", "They make its predictions more accurate", "It copies them from a dictionary"], 1, "all emerge because they make predictions more accurate."),
("What is the purpose of the second stage of training?", ["To make the model faster", "To turn a text predictor into a helpful assistant", "To teach it new languages"], 1, "This step shapes a raw text predictor into an assistant."),
("What does the writer advise learners to do?", ["Never use AI for learning", "Trust every answer completely", "Use it, but check details that matter"], 2, "always worth checking when the details really matter."),
])

A(id="progressive-overload", title="Progressive Overload: The Simple Idea Behind Strength", topic="Powerlifting", topicRu="Пауэрлифтинг", emoji="🏋️",
text="""There is an old Greek legend about a wrestler called Milo of Croton. As a young man, he supposedly started carrying a newborn calf on his shoulders every day. As the calf grew, so did Milo's strength, until one day he was carrying a fully grown bull. Whether or not the story is true, it describes the single most important principle in strength training: progressive overload.

The idea is straightforward. Your body adapts to the demands you place on it. If you lift the same weight for the same number of repetitions week after week, your muscles and nervous system have no reason to change. To keep getting stronger, you need to gradually increase the challenge, giving your body a reason to adapt again.

In powerlifting, which consists of three lifts, the squat, the bench press and the deadlift, the most obvious way to apply this principle is to add weight to the bar. But it is not the only way. You can also perform more repetitions with the same weight, do an extra set, or improve your technique so that the same weight moves faster and more smoothly. All of these are forms of overload.

Beginners are in a fortunate position. For the first few months, many of them can add a small amount of weight to every session. This rapid progress happens largely because the nervous system is learning to coordinate the muscles more efficiently. Unfortunately, it does not last forever. Intermediate and advanced lifters have to plan their training more carefully, often in cycles of several weeks, with heavier and lighter periods.

A common mistake is to think that more is always better. Strength does not grow during the workout itself, but during recovery afterwards. If you increase the load too quickly, or never give yourself an easier week, you risk injury and fatigue that can set you back for months. Experienced coaches often say that the best programme is the one you can stick to for years without getting hurt.

The beauty of progressive overload is that it applies far beyond the gym. Learning a language, practising an instrument or solving harder and harder maths problems all follow the same pattern: steady, manageable increases in difficulty, combined with enough rest to let the progress settle in. Milo's calf is a reminder that small daily steps, repeated with patience, can lead to remarkable results.""",
glossary=[
("supposedly", ["supposedly"], "якобы, предположительно", "according to what is generally believed, although it may not be true", "He supposedly trained every single day.", "Он якобы тренировался каждый день."),
("straightforward", ["straightforward"], "простой, понятный", "easy to understand or do", "The rule is straightforward, but applying it is hard.", "Правило простое, но применять его трудно."),
("adapt", ["adapts", "adapt"], "приспосабливаться, адаптироваться", "to change in order to deal with a new situation", "Your body adapts to heavier weights over time.", "Со временем тело адаптируется к большим весам."),
("gradually", ["gradually"], "постепенно", "slowly, over a period of time", "We gradually increased the difficulty of the problems.", "Мы постепенно увеличивали сложность задач."),
("consist of", ["consists of"], "состоять из", "to be made of particular parts", "The competition consists of three lifts.", "Соревнования состоят из трёх упражнений."),
("fortunate", ["fortunate"], "удачливый, везучий", "lucky", "Beginners are fortunate because they progress fast.", "Новичкам везёт, потому что они быстро прогрессируют."),
("coordinate", ["coordinate"], "координировать, согласовывать", "to make different parts work together effectively", "It takes time to coordinate all the muscles in a squat.", "Нужно время, чтобы скоординировать все мышцы в приседе."),
("recovery", ["recovery"], "восстановление", "the process of returning to a normal or healthy state", "Strength grows during recovery, not during training.", "Сила растёт во время восстановления, а не во время тренировки."),
("fatigue", ["fatigue"], "усталость, утомление", "a feeling of being extremely tired", "Too much training leads to fatigue.", "Слишком много тренировок ведёт к утомлению."),
("set somebody back", ["set you back"], "отбросить назад, задержать", "to delay the progress of someone or something", "A back injury can set you back for months.", "Из-за травмы спины можно откатиться назад на несколько месяцев."),
("stick to", ["stick to"], "придерживаться", "to continue doing or following something", "Choose a plan you can stick to.", "Выбери план, которого сможешь придерживаться."),
("remarkable", ["remarkable"], "замечательный, поразительный", "unusual or surprising in a way that deserves attention", "She made remarkable progress in one year.", "За год она добилась поразительного прогресса."),
],
questions=[
("What does the story of Milo illustrate?", ["The danger of heavy lifting", "Progressive overload", "The importance of diet"], 1, "describes ... the single most important principle: progressive overload."),
("Why do you need to increase the challenge gradually?", ["To give your body a reason to adapt again", "To make training shorter", "To avoid learning new technique"], 0, "giving your body a reason to adapt again."),
("Which of these is NOT mentioned as a form of overload?", ["Doing more repetitions", "Improving technique", "Training without rest days"], 2, "Отдых без выходных не упоминается как перегрузка — наоборот, отдых важен."),
("Why do beginners progress so fast?", ["Their nervous system learns to coordinate muscles better", "They use lighter bars", "They train more often than advanced lifters"], 0, "because the nervous system is learning to coordinate the muscles."),
("What does the writer say about 'more is always better'?", ["It is the key to success", "It is a mistake that can cause injury and fatigue", "It works only for beginners"], 1, "A common mistake ... you risk injury and fatigue."),
])

A(id="speedrunning", title="Why Speedrunners Break Games on Purpose", topic="Video games", topicRu="Компьютерные игры", emoji="🎮",
text="""Most players finish a video game in twenty or thirty hours. Speedrunners try to finish the same game in as little time as possible, sometimes in just a few minutes. To do so, they do not simply play faster. They study the game in extraordinary detail, looking for anything that might save even a fraction of a second.

Some of the time saved comes from perfect execution: taking the shortest path, never missing a jump and knowing exactly when every enemy will appear. But the most dramatic improvements usually come from glitches, which are errors in the game's code. A player might discover that jumping at a particular angle into a wall lets them pass straight through it, skipping an entire level. In some famous cases, runners have found ways to make the game jump directly to the final credits.

Finding such tricks is rarely a matter of luck. Experienced runners read the game's code, test the same move thousands of times and share their discoveries with the community. A single trick may be the result of months of cooperation between dozens of people in different countries. In this sense, speedrunning resembles scientific research: someone forms a hypothesis about how the game works, designs an experiment, and publishes the results so that others can confirm and build on them.

The community also takes fairness very seriously. Runs are divided into categories with clear rules. For example, an "any%" run allows any method to reach the end, while a "100%" run requires the player to collect every item. Records must be submitted with a full video, and moderators check them carefully. When cheating has been discovered, even famous names have had their records removed.

Why would anyone spend hundreds of hours shaving seconds off a time? For many runners, the appeal is the same as in any sport: the satisfaction of mastering a difficult skill and competing against others. For viewers, speedruns are a form of entertainment. Charity marathons, in which runners perform live for a week, regularly raise millions of dollars.

There is also something deeply creative about it. Game designers build a world with rules, and speedrunners treat those rules as a puzzle to be solved in unexpected ways. What looks like breaking the game is, in fact, a way of understanding it better than its creators ever did.""",
glossary=[
("extraordinary", ["extraordinary"], "необычайный, исключительный", "very unusual or surprising", "They study the game in extraordinary detail.", "Они изучают игру в мельчайших подробностях."),
("execution", ["execution"], "исполнение, выполнение", "the way in which something is done or performed", "Good execution matters as much as a good plan.", "Хорошее исполнение важно не меньше хорошего плана."),
("glitch", ["glitches"], "сбой, глюк", "a small fault that stops something working properly", "The runner used two glitches to skip a level.", "Раннер использовал два глюка, чтобы пропустить уровень."),
("skip", ["skipping"], "пропускать", "to avoid something by moving past it", "Skipping the tutorial saves five minutes.", "Пропуск обучения экономит пять минут."),
("a matter of", ["a matter of luck"], "вопрос (чего-либо), дело (чего-либо)", "something that depends on a particular thing", "Solving it is not a matter of luck.", "Решить это — не вопрос удачи."),
("resemble", ["resembles"], "напоминать, быть похожим", "to look like or be similar to something", "Speedrunning resembles scientific research.", "Спидраннинг напоминает научное исследование."),
("hypothesis", ["hypothesis"], "гипотеза", "an idea that is suggested as an explanation and needs to be tested", "We tested the hypothesis with a simple experiment.", "Мы проверили гипотезу простым экспериментом."),
("build on", ["build on"], "развивать, опираться на (достигнутое)", "to use a success as a base for further progress", "Other players can build on this discovery.", "Другие игроки могут развить это открытие."),
("submit", ["submitted"], "подавать, представлять", "to give something officially so that it can be considered", "Homework must be submitted by Friday.", "Домашнее задание нужно сдать до пятницы."),
("shave off", ["shaving seconds off"], "срезать, сократить (немного)", "to reduce something by a very small amount", "He spent a year shaving seconds off his record.", "Целый год он по секунде улучшал свой рекорд."),
("master", ["mastering"], "овладеть в совершенстве", "to learn how to do something very well", "Mastering a new skill takes time.", "Овладение новым навыком требует времени."),
("raise money", ["raise millions of dollars"], "собирать деньги", "to collect money for a particular purpose", "The marathon helped raise millions of dollars for charity.", "Марафон помог собрать миллионы долларов на благотворительность."),
],
questions=[
("Where do the biggest time savings usually come from?", ["Playing on an easier difficulty", "Glitches in the game's code", "Faster computers"], 1, "the most dramatic improvements usually come from glitches."),
("Why does the writer compare speedrunning to science?", ["Runners form hypotheses, test them and share results", "Many runners are scientists", "Games are used in laboratories"], 0, "forms a hypothesis ... designs an experiment, and publishes the results."),
("What is the difference between 'any%' and '100%'?", ["100% allows any method, any% does not", "any% allows any method to reach the end, 100% requires collecting every item", "They are two names for the same category"], 1, "any% — любым способом до конца; 100% — собрать все предметы."),
("How are records checked?", ["Players send a full video that moderators check", "The game reports the time automatically", "Records are never checked"], 0, "Records must be submitted with a full video, and moderators check them."),
("What is the writer's final point?", ["Speedrunners destroy games", "Breaking a game is a way of understanding it deeply", "Game designers dislike speedrunners"], 1, "a way of understanding it better than its creators ever did."),
])

A(id="tolkien-languages", title="How Tolkien Built a World from Words", topic="Fantasy", topicRu="Фэнтези", emoji="🧝",
text="""Most writers invent a story first and then give their characters names. J.R.R. Tolkien did it the other way round. Long before he wrote The Hobbit or The Lord of the Rings, he was inventing languages simply because he enjoyed it. The stories, he later said, were created largely to provide a world in which those languages could exist.

Tolkien was a professional philologist, a scholar who studies the history of languages. He taught Old English at Oxford and was fascinated by the way words change over centuries. He also knew Finnish, Welsh, Old Norse and several other languages. When he built Quenya and Sindarin, the two main Elvish languages, he borrowed sounds and patterns from Finnish and Welsh, which he found especially beautiful.

What makes his languages remarkable is that they have a history. Tolkien did not just invent a vocabulary. He imagined an ancient original language and then worked out, step by step, how it would have developed among different groups of Elves who lived apart for thousands of years. As a result, related words in Quenya and Sindarin differ in regular, predictable ways, just as English and German words do. A real linguist can study them as if they were natural languages.

This depth gives Middle-earth its unusual sense of reality. Place names, personal names and old songs feel consistent because they come from a coherent system. When readers come across a phrase in Elvish, they may not understand it, but they can sense that it means something. Even the names of hobbits are carefully chosen to sound English and slightly old-fashioned, reflecting their quiet, rural life.

Tolkien also used language to reveal character. The way a person speaks in his books often tells you who they are. Orcs speak in a rough, modern way, full of slang and insults. Ancient characters speak more formally, with old-fashioned grammar. When the same character moves between registers, it usually signals a change of mood or situation.

For a learner of English, there is something encouraging in Tolkien's story. His enormous creative achievement began with a simple love of words: how they sound, where they come from and how they connect. Noticing these things, whether in Elvish or in ordinary English, is not a boring academic exercise. It is one of the most enjoyable ways to make a language your own.""",
glossary=[
("invent", ["inventing", "invent"], "изобретать, придумывать", "to create something that has never existed before", "He enjoyed inventing new words for his stories.", "Ему нравилось придумывать новые слова для своих историй."),
("scholar", ["scholar"], "учёный (гуманитарий)", "a person who studies a subject in great detail, especially at a university", "She is a respected scholar of medieval history.", "Она — уважаемый исследователь средневековой истории."),
("be fascinated by", ["was fascinated by"], "быть очарованным, увлечённым", "to be extremely interested in something", "He was fascinated by the history of words.", "Он был увлечён историей слов."),
("borrow", ["borrowed"], "заимствовать", "to take a word or idea from another language or source", "English borrowed many words from French.", "Английский заимствовал много слов из французского."),
("work out", ["worked out"], "вычислить, разработать, понять", "to find the answer to something by thinking carefully", "She worked out the answer without a calculator.", "Она вычислила ответ без калькулятора."),
("predictable", ["predictable"], "предсказуемый", "happening in a way that you expect", "The pattern is regular and predictable.", "Закономерность регулярная и предсказуемая."),
("consistent", ["consistent"], "последовательный, согласованный", "always behaving or appearing in the same way; not contradicting itself", "The names feel consistent across the whole book.", "Имена во всей книге звучат единообразно."),
("coherent", ["coherent"], "связный, логичный", "logical and well organised, with all parts fitting together", "Your argument must be clear and coherent.", "Твой аргумент должен быть ясным и логичным."),
("come across", ["come across"], "наткнуться, встретить", "to find or meet something by chance", "I often come across new words when I read.", "Я часто натыкаюсь на новые слова, когда читаю."),
("reveal", ["reveal"], "раскрывать, показывать", "to show something that was hidden", "The way he speaks can reveal his character.", "То, как он говорит, может раскрыть его характер."),
("register", ["registers"], "регистр, стиль речи", "the level of formality of language in a particular situation", "A letter to a bank needs a formal register.", "Письмо в банк нужно писать в официальном стиле."),
("achievement", ["achievement"], "достижение", "something difficult that you succeed in doing", "Passing the exam was a great achievement.", "Сдать экзамен было большим достижением."),
],
questions=[
("According to Tolkien, why did he create his stories?", ["To earn money as a writer", "To give his languages a world to exist in", "To teach Old English"], 1, "created largely to provide a world in which those languages could exist."),
("Which real languages influenced the Elvish languages most?", ["Finnish and Welsh", "Latin and Greek", "German and French"], 0, "borrowed sounds and patterns from Finnish and Welsh."),
("What makes Tolkien's languages special?", ["They are very easy to learn", "They have a developed history, like natural languages", "They have no grammar"], 1, "they have a history ... as if they were natural languages."),
("How do Orcs speak in his books?", ["Formally, with old grammar", "In a rough, modern way with slang", "Only in Elvish"], 1, "Orcs speak in a rough, modern way, full of slang and insults."),
("What is the writer's message for learners?", ["Noticing how words work is an enjoyable way to learn", "Learners should study Elvish", "Academic study of words is boring"], 0, "Noticing these things ... is one of the most enjoyable ways to make a language your own."),
])
