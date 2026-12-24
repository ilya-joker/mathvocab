# Раздел «6 минут» (1.20.0): первые три выпуска. Тексты написаны для MathVocab.
# Формат полей — в tools/six/build.py. {показать|произнести} — если на письме и вслух по-разному.
EPISODES = []
def E(**k): EPISODES.append(dict(group="Математика, шахматы, спорт", **k))

# ---------------------------------------------------------------- 1
E(id="birthday-paradox", n=1, icon="topic_maths", topicRu="Математика", title="The birthday surprise", titleRu="Парадокс дней рождения",
  about="Сколько людей должно быть в комнате, чтобы у двоих, скорее всего, совпал день рождения? И почему интуиция тут подводит.",
  speakers=dict(M=("Maya", "af_heart"), O=("Ryan", "am_fenrir"), L=("Grace", "bf_isabella")),
  script="""
M: Hello and welcome to Six Minutes, the programme where we take one topic, six useful words and about six minutes of your time. I'm Maya.
O: And I'm Ryan. Maya, a strange thing happened to me last night. I was at a dinner with some friends, about twenty-five people, and it turned out that two of them had the same birthday. The ninth of March. What a coincidence!
M: A coincidence, when two things happen together by chance and it feels surprising. But was it really so surprising, Ryan? That's our topic today: birthdays, probability, and why our brains are so bad at guessing.
O: You're going to spoil my story with maths, aren't you?
M: I'm going to make it better with maths. Here's my question for you. How many people do you need in a room before it's more likely than not that two of them share a birthday? Is it, a, twenty-three, b, a hundred, or c, a hundred and eighty-three?
O: Well, there are three hundred and sixty-five days in a year, and half of that is about a hundred and eighty-three. So my answer is c, a hundred and eighty-three.
M: OK. We'll find out at the end of the programme. You answered very quickly, though. Did you calculate that, or was it a gut feeling?
O: It was a gut feeling. I mean, I just felt it was right, without really thinking about it.
M: That's exactly what a gut feeling is. And in everyday life it often helps us. But with probability, it can lead us the wrong way. Let's hear from Grace, who teaches maths at a secondary school. She tries this experiment with every new class.
L: I ask my students to guess, and most of them say a hundred or more. Then we go round the room and everybody says their birthday. There are thirty students in the class, and in most years we find a match. They always think it's a trick. The problem is that they assume I'm asking about their own birthday. I'm not. I'm asking about any two people in the room.
O: So the students assume something. They believe it's true without checking it.
M: Yes, to assume is to think that something is true although nobody has actually told you so. And this is the key to the whole puzzle. When Ryan hears the question, he imagines one person, probably himself, looking for a partner.
O: That's true. I was thinking, who has the same birthday as me?
M: And that really is rare. If you walk into a room with twenty-two other people, the chance that one of them shares your birthday is only about six per cent. But we don't care about you, Ryan.
O: Charming!
M: We care about pairs. Imagine three people: Anna, Ben and Carl. How many pairs can you make?
O: Anna and Ben, Anna and Carl, Ben and Carl. Three pairs.
M: Now add a fourth person, and you get six pairs. With ten people, there are already forty-five. The number of people grows slowly, but the number of pairs grows very fast. It all adds up.
O: It adds up. So lots of small amounts together become something large.
M: Right. Every pair has only a tiny chance of a match. But when you have hundreds of pairs, all those tiny chances add up, and suddenly a match isn't surprising at all.
O: I have to say, that feels wrong, even though I understand it.
M: There's a good word for that. It's counterintuitive. A counterintuitive idea is true, but it's the opposite of what you'd expect.
O: Counterintuitive. So is this only a party trick, or is it useful for something?
M: It's very useful. In computer security, for example, a file can be given a short code, a bit like a birthday. Engineers have to make sure that two different files don't get the same code. If they trusted their gut feeling, they'd choose codes that are much too short.
O: Because the number of pairs is so big.
M: Exactly. And it helps us to think about strange events in general. Someone dreams about an old friend, and the next day that friend calls. It feels like magic. But think how many people there are, and how many dreams they have every night. The odds that it never happens to anybody are extremely low.
O: The odds. That means how likely something is to happen. I've heard it in sport. People say the odds are against us when a team will probably lose.
M: Perfect example. And speaking of sport, here's something you can check yourself. In a football match there are eleven players in each team, plus one referee. That's twenty-three people on the pitch.
O: Twenty-three? Hang on. That was one of your answers!
M: It was. So let's go back to the question. How many people do you need before a shared birthday is more likely than not?
O: And I said a hundred and eighty-three. I have a feeling that I'm very wrong.
M: You are, I'm afraid. The answer is a, twenty-three. Twenty-three people make two hundred and fifty-three pairs, and the chance of a match is just over fifty per cent. With fifty people, it's about ninety-seven per cent.
O: So at my dinner, with twenty-five people, a match was more likely than no match. My amazing story isn't amazing at all.
M: Sorry, Ryan. Let's finish with today's words. A coincidence is a surprising event that happens by chance.
O: A gut feeling is something you believe without thinking it through.
M: To assume means to accept that something is true without checking.
O: When small amounts add up, they grow into something big.
M: A counterintuitive idea is true, but it isn't what you'd expect.
O: And the odds tell you how likely something is.
M: That's all from us. Next time you're in a room with twenty-three people, ask them about their birthdays. Goodbye!
O: Bye!
""",
  quiz=dict(q="How many people do you need in a room before it's more likely than not that two of them share a birthday?",
            options=["23", "100", "183"], a=0,
            why="23 человека — это 253 пары, и вероятность совпадения чуть больше 50 %. При 50 людях — около 97 %."),
  questions=[
    ("Why does Ryan tell the story about the dinner?", ["Two guests had the same birthday.", "It was his own birthday.", "He met a maths teacher there."], 0,
     "it turned out that two of them had the same birthday"),
    ("What mistake do Grace's students make?", ["They count the days of the year wrongly.", "They think the question is about their own birthday.", "They don't want to say when they were born."], 1,
     "they assume I'm asking about their own birthday"),
    ("How likely is it that one of 22 other people shares your own birthday?", ["about 6%", "about 23%", "just over 50%"], 0,
     "the chance that one of them shares your birthday is only about six per cent"),
    ("Why does the chance of a match grow so fast?", ["Some birthdays are more common.", "The number of pairs grows quickly.", "People with the same birthday become friends."], 1,
     "the number of pairs grows very fast"),
    ("Why is this idea useful in computer security?", ["It helps to remember passwords.", "It shows how old a file is.", "It shows how long codes need to be."], 2,
     "they'd choose codes that are much too short"),
  ],
  vocab=[
    ("coincidence", "совпадение", "a surprising event that happens by chance", "What a coincidence!", "We both booked the same hotel. It was pure ___.", "coincidence"),
    ("gut feeling", "интуиция, внутреннее чувство", "something you believe without thinking it through", "It was a gut feeling.", "I had no proof, just a ___ that the answer was wrong.", "gut feeling"),
    ("assume", "предполагать, считать само собой разумеющимся", "to accept that something is true without checking", "So the students assume something.", "Don't ___ that everyone in the class knows this formula.", "assume"),
    ("add up", "накапливаться, складываться", "to grow from small amounts into something big", "When small amounts add up, they grow into something big.", "Ten minutes of practice a day will soon ___.", "add up"),
    ("counterintuitive", "противоречащий интуиции", "true, but the opposite of what you would expect", "It's counterintuitive.", "It sounds ___, but resting more can make you stronger.", "counterintuitive"),
    ("the odds", "шансы, вероятность", "how likely something is to happen", "And the odds tell you how likely something is.", "What are ___ of rolling two sixes in a row?", "the odds"),
  ])

# ---------------------------------------------------------------- 2
E(id="chess-memory", n=2, icon="topic_chess", topicRu="Шахматы", title="Do chess players have better memories?", titleRu="Как шахматисты запоминают позиции",
  about="Мастер смотрит на доску пять секунд и расставляет фигуры по памяти. У него особая память или дело в другом?",
  speakers=dict(M=("Alice", "bf_emma"), O=("Tom", "bm_fable"), L=("Nina", "af_sarah")),
  script="""
O: Hello, this is Six Minutes. I'm Tom.
M: And I'm Alice. One topic, six useful words, and about six minutes. What are we talking about today, Tom?
O: Chess, and memory. Do you play?
M: I know how the pieces move, but I usually lose in about ten minutes. And I can never remember what happened in the game.
O: Well, strong players can often remember every move of a game they played years ago. Some of them can even play blindfolded.
M: Blindfolded? With something covering their eyes, so that they can't see?
O: That's right. They don't look at the board at all. Somebody tells them the moves, and they keep the whole position in their head. And some players do this against many opponents at the same time. So here's today's question. In twenty sixteen, a grandmaster set a record by playing blindfolded against a large number of people at once. How many games did he play? Was it, a, eight, b, twenty-eight, or c, forty-eight?
M: I couldn't manage one! Eight already sounds impossible, but it's a record, so I'll say b, twenty-eight.
O: We'll check that later. First, let's ask why chess players can do this. Do they simply have better memories than you and me?
M: I'd guess so. If you can remember a whole chessboard, you must have a fantastic memory.
O: That's what psychologists wanted to know. In nineteen seventy-three, two American researchers, William Chase and Herbert Simon, published a famous experiment. They showed people a chess position for five seconds, and then asked them to put the pieces on an empty board from memory.
M: Five seconds? That's nothing.
O: For a beginner, it is nothing. Beginners could recall about four pieces. But a chess master could recall around sixteen, after just one look.
M: So he could recall them, he could bring them back from his memory. Well, that proves it. Chess masters have better memories!
O: Not so fast. The clever part comes next. The researchers did the same thing again, but this time they put the pieces on the board at random. It was a position that could never happen in a real game.
M: And what happened?
O: The master did almost as badly as the beginner. His amazing memory had nearly disappeared.
M: That's fascinating. So it wasn't really about memory. It was about understanding.
O: Yes. A real position is meaningful to a master. It has a reason, a story, a plan. A random position isn't meaningful, so there's nothing to hold on to.
M: Meaningful, so it has a sense or a purpose that you can understand. I suppose it's like language. I can remember a sentence of fifteen words quite easily. But fifteen words in a random order would be really hard.
O: That's a great comparison. And psychologists have a name for the way we do it. We put small pieces of information together into a larger group, and we remember the group. They call that group a chunk.
M: A chunk. In everyday English, a chunk is just a thick piece of something, like a chunk of bread or a chunk of cheese.
O: And here it's a piece of information. A beginner sees a king, a rook and three pawns. That's five things to remember. A master sees one thing, a castled king, because he has seen that pattern thousands of times.
M: So the master isn't remembering more things. He's remembering bigger things. Let's hear from Nina. She started playing chess at the age of thirty.
L: At first, I looked at every piece one by one, and it was exhausting. I couldn't make sense of the position at all. But after about a year of solving puzzles every day, something changed. Now I see some ideas at a glance. I look at the board and I just know that there's a weak square, or that the king is in danger. My memory for names is still terrible, though!
M: Poor Nina. I liked two of her phrases. She said that she couldn't make sense of the position. To make sense of something is to understand it, especially when it's difficult or confusing.
O: And now she sees ideas at a glance. That means immediately, with only a quick look.
M: What I really like is that her memory for names didn't get any better. So chess doesn't give you a super memory for everything.
O: No. The skill stays mostly inside chess. But the way it works is the same in many subjects. A musician sees a chord, not separate notes. A good reader sees words, not letters.
M: And a maths teacher looks at a long expression and sees the difference of two squares. The student next to him sees only letters and numbers.
O: Exactly. That's why it helps to solve many problems of the same type. You're not just practising. You're building chunks.
M: That makes me feel better about my chess. I don't need a new brain, I just need more puzzles. Now, what about your question, Tom?
O: I asked how many blindfold games a grandmaster played at the same time in twenty sixteen.
M: And I said twenty-eight.
O: It was even more than that. The answer is c, forty-eight. His name is Timur Gareyev, and he played forty-eight opponents in Las Vegas. It took more than twenty hours, and for much of that time he was riding an exercise bike.
M: On a bike? I don't believe it! Right, let's go over our six words. If you're blindfolded, your eyes are covered and you can't see.
O: To recall something is to bring it back from memory.
M: Something meaningful has a clear sense or purpose.
O: A chunk is a large piece of something, or a group of details that you remember as one.
M: When you make sense of something, you manage to understand it.
O: And if you see something at a glance, you see it immediately.
M: That's it for today. Go and solve a puzzle, and we'll see you next time. Goodbye!
O: Goodbye!
""",
  quiz=dict(q="In 2016, a grandmaster set a record by playing blindfolded against many people at once. How many games did he play?",
            options=["8", "28", "48"], a=2,
            why="Тимур Гареев сыграл вслепую 48 партий одновременно (Лас-Вегас, 2016). Это заняло больше двадцати часов."),
  questions=[
    ("What did people in the 1973 experiment have to do?", ["win a game in five seconds", "put pieces on a board from memory", "describe a famous game"], 1,
     "asked them to put the pieces on an empty board from memory"),
    ("What happened when the pieces were placed at random?", ["The master did almost as badly as the beginner.", "The beginner did better than before.", "Nobody wanted to continue."], 0,
     "The master did almost as badly as the beginner"),
    ("How does a master see a castled king?", ["as five separate pieces", "as a mistake", "as one familiar pattern"], 2,
     "A master sees one thing, a castled king"),
    ("What changed for Nina after a year of puzzles?", ["She began to remember names better.", "She started to notice ideas quickly.", "She stopped enjoying the game."], 1,
     "Now I see some ideas at a glance"),
    ("Why is it useful to solve many problems of the same type?", ["You build larger patterns in your memory.", "You become faster at writing.", "You learn to avoid difficult problems."], 0,
     "You're building chunks"),
  ],
  vocab=[
    ("blindfolded", "с завязанными глазами, вслепую", "with your eyes covered so that you cannot see", "Some of them can even play blindfolded.", "She can solve a Rubik's Cube ___.", "blindfolded"),
    ("recall", "вспомнить, воспроизвести по памяти", "to bring something back from memory", "Beginners could recall about four pieces.", "I know his face, but I can't ___ his name.", "recall"),
    ("meaningful", "осмысленный, имеющий смысл", "having a clear sense or purpose", "A real position is meaningful to a master.", "New words are easier to learn in a ___ sentence.", "meaningful"),
    ("chunk", "кусок; блок информации", "a large piece, or a group of details you remember as one", "They call that group a chunk.", "He divided the long number into one ___ of three digits and one of four.", "chunk"),
    ("make sense of", "разобраться в, понять", "to manage to understand something difficult", "She said that she couldn't make sense of the position.", "Can you help me ___ this graph?", "make sense of"),
    ("at a glance", "с первого взгляда", "immediately, with only a quick look", "Now I see some ideas at a glance.", "A good diagram shows you the main idea ___.", "at a glance"),
  ])

# ---------------------------------------------------------------- 3
E(id="strength-first", n=3, icon="topic_powerlifting", topicRu="Пауэрлифтинг", title="Stronger before bigger", titleRu="Почему сила растёт раньше мышц",
  about="Новичок за месяц прибавляет в приседе, а мышцы почти не изменились. Откуда берётся сила?",
  speakers=dict(M=("Kate", "af_bella"), O=("Max", "am_puck"), L=("Julia", "af_kore")),
  script="""
M: Hello, I'm Kate, and this is Six Minutes.
O: And I'm Max. One topic, six useful words, and about six minutes to learn them. Kate, you look tired today.
M: I am! I joined a gym six weeks ago, and this morning I had a training session before work. But I have good news. On my first day, I could squat with thirty kilos. Today I did fifty.
O: Fifty? That's a huge difference. But, if you don't mind me saying so, you don't look any different.
M: Thank you, Max! But you're right, and that's our topic. Why do beginners get stronger so quickly, when their muscles have hardly grown? I'll start with a question. Imagine that you train only your right arm for several weeks, and your left arm does nothing at all. What happens to the strength of your left arm? Does it, a, go down, b, stay the same, or c, go up?
O: Well, the left arm isn't doing any work. So I suppose it stays the same. I'll say b.
M: We'll come back to that. First, let's talk about gains. In the gym, gains are the improvements that you get from training.
O: As in, no pain, no gain?
M: Yes, that's the old saying, although pain isn't actually a good sign. When people talk about their gains, they usually mean bigger muscles or heavier weights. And in the first few weeks, those two things don't go together.
O: So the weights go up, but the muscles stay nearly the same. Then where does the strength come from?
M: Mostly from the nervous system. A muscle is made of thousands of fibres, and they're controlled by nerves. When you lift something, your brain sends a signal and recruits a certain number of those fibres.
O: Recruits? I thought companies recruit people, when they need new workers.
M: It's the same idea. To recruit means to bring somebody in to do a job. An untrained person can't use all the fibres very well. With practice, the brain learns to recruit more of them, and to do it faster.
O: So it's as if you have a big team, but on the first day half of them are asleep.
M: That's a nice way to put it. Training wakes the team up. And I said untrained. An untrained person is someone who hasn't practised or prepared for something yet.
O: That's me, completely untrained. Is it only about waking up more fibres?
M: No, there's another part, and it's coordination. That's the ability to make different parts of the body work together smoothly. A squat looks simple, but your legs, your back and your stomach all have to work at the right moment.
O: So in the first weeks, you're not really building a body. You're learning a skill.
M: Exactly, a bit like learning to ride a bike. Let's hear from Julia. She's been lifting for eight years, and she remembers her first months very well.
L: The first three months were amazing. I added weight to the bar almost every week, and I thought it would go on for ever. Then I hit a plateau. For about two months, nothing moved at all. My coach told me to be patient, to eat more and to sleep more. I didn't believe him, but it paid off. By the end of the year, I was lifting more than I'd ever expected.
O: Julia hit a plateau. Isn't a plateau a kind of hill with a flat top?
M: Yes, in geography it is. And that's a good picture, because you've been climbing, and suddenly the ground is flat. A plateau is a period when you stop making progress.
O: I know that feeling from learning languages. But then she said that it paid off.
M: If something pays off, it brings a good result, often after a long time. Julia was patient, she ate and slept properly, and her patience paid off.
O: So why did the plateau come? Was it because her brain had finished learning?
M: That's part of the story. The quick changes in the nervous system slow down, and after that, more of the progress has to come from the muscles themselves. And muscle grows slowly. We usually need a couple of months of regular training before we can clearly see it in the mirror.
O: So if somebody gives up after four weeks because they can't see any difference, they're stopping much too early.
M: They are. The change has already started, but it's on the inside. Now, shall we go back to my question?
O: You asked what happens to the left arm if you train only the right one. And I said it stays the same.
M: That sounds logical, but the answer is c, it goes up. The arm that didn't train gets stronger too. The effect isn't huge, usually around ten per cent, but scientists have seen it in many studies.
O: But how is that possible? The left arm did nothing!
M: The arm did nothing, but the brain was working. The nervous system learns the movement, and some of that learning helps the other side. It can even be useful after an injury. If one arm is in plaster, training the healthy arm may help the injured one to lose less strength.
O: That's brilliant. So, let's repeat our words. Gains are the improvements that you get from training.
M: To recruit is to bring people, or muscle fibres, in to do a job.
O: Someone untrained hasn't practised or prepared yet.
M: Coordination is the ability to move different parts of the body together smoothly.
O: A plateau is a period with no progress.
M: And if something pays off, it brings a good result in the end.
O: Like listening to this programme! That's all we have time for. Goodbye!
M: Bye, everyone, and enjoy your training!
""",
  quiz=dict(q="You train only your right arm for several weeks. What happens to the strength of your left arm?",
            options=["It goes down.", "It stays the same.", "It goes up."], a=2,
            why="Нетренированная рука тоже становится сильнее, обычно примерно на 10 %: движению учится нервная система."),
  questions=[
    ("What surprises Max about Kate's progress?", ["She is much stronger but looks the same.", "She trains before work every day.", "She has never been to a gym before."], 0,
     "you don't look any different"),
    ("Where does a beginner's strength mostly come from?", ["from bigger muscles", "from the nervous system", "from eating more"], 1,
     "Mostly from the nervous system"),
    ("What does Kate compare the first weeks of squatting to?", ["climbing a hill", "working in a team", "learning to ride a bike"], 2,
     "a bit like learning to ride a bike"),
    ("What did Julia's coach tell her to do on the plateau?", ["to be patient, and to eat and sleep more", "to train twice a day", "to change her sport"], 0,
     "My coach told me to be patient, to eat more and to sleep more"),
    ("Why is it a mistake to give up after four weeks?", ["The gym is cheaper after a month.", "The body is already changing on the inside.", "The muscles are already at their biggest."], 1,
     "The change has already started, but it's on the inside"),
  ],
  vocab=[
    ("gains", "прирост, прогресс (в тренировках)", "the improvements that you get from training", "First, let's talk about gains.", "She made big ___ in her first year of lifting.", "gains"),
    ("recruit", "привлекать, задействовать; нанимать", "to bring somebody in to do a job", "To recruit means to bring somebody in to do a job.", "The school wants to ___ two new maths teachers.", "recruit"),
    ("untrained", "неподготовленный, нетренированный", "not having practised or prepared for something", "That's me, completely untrained.", "To an ___ eye, the two graphs look the same.", "untrained"),
    ("coordination", "координация", "the ability to move parts of the body together smoothly", "No, there's another part, and it's coordination.", "Juggling is great for your ___.", "coordination"),
    ("plateau", "плато, застой", "a period when you stop making progress", "Then I hit a plateau.", "My English reached a ___, so I changed the way I study.", "plateau"),
    ("pay off", "окупиться, дать результат", "to bring a good result, often after a long time", "If something pays off, it brings a good result, often after a long time.", "Be patient. All this hard work will ___.", "pay off"),
  ])
