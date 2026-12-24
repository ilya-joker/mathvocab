# Раздел «6 минут»: группа «Роботы и искусственный интеллект» (выпуски 4–6). Тексты написаны для MathVocab.
# Формат полей — в tools/six/build.py. {показать|произнести} — если на письме и вслух по-разному.
# Факты проверены 24.12.2026: Mata v. Avianca (2023), OpenAI «Why language models hallucinate» (2025),
# полумарафоны роботов в Пекине (2025, 2026), матч AlphaGo — Ли Седоль (2016).
EPISODES = []
def E(**k): EPISODES.append(dict(group="Роботы и искусственный интеллект", **k))

# ---------------------------------------------------------------- 4
E(id="confident-chatbots", n=4, icon="topic_ai", topicRu="Искусственный интеллект", title="Confident but wrong", titleRu="Почему чат-боты выдумывают факты",
  about="Чат-бот может назвать книгу, которой нет, и ни разу не засомневаться. Почему он не говорит «не знаю»?",
  speakers=dict(M=("Zoe", "af_nova"), O=("Emily", "bf_alice"), L=("Adam", "bm_fable")),
  script="""
M: Hello and welcome to Six Minutes. I'm Zoe.
O: And I'm Emily. One topic, six useful words, and about six minutes of your time. Zoe, you look annoyed.
M: I am, a little. Last night I asked a chatbot to recommend a good novel about mathematicians. It gave me a title, an author and a lovely description. I spent half an hour looking for that book.
O: And you couldn't find it?
M: Nobody could find it, because it doesn't exist! The chatbot made it up. The author is real, but she never wrote that book.
O: To make something up is to invent it, like a child who makes up a story about a broken window. And that's our topic today. Why do chatbots make things up, and why do they sound so sure of themselves? Here's my question. In twenty twenty-three, two lawyers in New York used {ChatGPT|Chat G P T} to prepare a document for a judge. It mentioned earlier court cases that had never happened. How many of the cases did the judge call bogus, or false? Was it, a, two, b, six, or c, fifteen?
M: Oh dear. Surely a lawyer would notice fifteen. I'll say a, two.
O: We'll see. Now, the first thing to understand is that a chatbot isn't a library. It doesn't open a book and read you the answer.
M: So what does it do?
O: It has seen an enormous amount of text, and it has learned which words usually follow other words. When you ask a question, it builds the answer piece by piece. Each time, it chooses a piece that fits well with everything before it.
M: So it's looking for something that sounds right, not something that is right.
O: Very often those are the same thing. If you ask for the capital of France, the answer that sounds right is right. The trouble starts with rare facts. Then the chatbot gives you something plausible.
M: Plausible. If something is plausible, it seems likely to be true. My book was very plausible. It had exactly the kind of title that a novel about mathematicians would have.
O: And that's why these mistakes are so hard to notice. Let's hear from Adam, who works in a university library.
L: Almost every week, a student comes to my desk with a list of articles and asks me to find them. The names of the authors are real, and so are the names of the journals. But some of the articles were never written. The students are usually embarrassed. I tell them that it's fine to use a chatbot for ideas, but if you want to cite something, you have to hold it in your hands first.
M: To cite something. That means to mention a book or an article as proof of what you're saying.
O: Yes, students cite articles, and lawyers cite earlier cases. And a real source is the whole point of it.
M: What I don't understand is why the chatbot doesn't just say, sorry, I don't know. I say that ten times a day.
O: Researchers have thought about that. In twenty twenty-five, a team at the company OpenAI compared it to a multiple-choice test. Imagine that you don't know the answer to a question. If you leave it empty, how many points do you get?
M: Zero, of course.
O: And if you guess?
M: Then I might be lucky. So I always guess. Everybody does.
O: So do chatbots. In many of the tests that people use to compare them, a correct guess gets a point, but, I don't know, gets nothing. So a program that guesses looks better than a program that admits it isn't sure.
M: To admit something is to say that it's true, although you don't really want to. It isn't easy to admit that you don't know. Not for people, either!
O: No, and we have a second problem. We trust people who sound confident. When somebody is confident, they're sure about what they're saying, and they show it.
M: With a person, that's often a useful sign. If my friend isn't sure, I can hear it in her voice. She stops, or she says, I think so.
O: But a chatbot may sound just as confident when it's wrong as when it's right. The style of the answer tells you nothing about its quality.
M: So should we stop asking them questions?
O: I don't think so. They're great when you can check the answer easily yourself. For example, ask for ten ways to explain fractions, and choose the one you like. But if it's a date, a number, a name or a medicine, double-check it.
M: Double-check, so check it a second time, to be completely certain.
O: And use a different source. If you just ask the same chatbot, are you sure, it may say sorry and invent something new.
M: That's exactly what mine did! It gave me another book that doesn't exist. Right, what about those lawyers, Emily?
O: I asked how many of their cases the judge called bogus, and you said two. The answer is b, six. One of the lawyers had even asked the chatbot whether a case was real, and it told him that it was. In the end, they were fined five thousand dollars.
M: What an expensive conversation! Let's go over today's words. If you make something up, you invent it.
O: Something plausible seems likely to be true, but it isn't always true.
M: To cite a source is to mention it as proof.
O: When you admit something, you say that it's true, even if you'd prefer not to.
M: A confident person is sure, and sounds sure.
O: And to double-check is to check something again, just to be certain.
M: That's all for today. And everything in this programme was double-checked, I promise. Goodbye!
O: Bye!
""",
  quiz=dict(q="In 2023, two lawyers in New York gave a judge a document prepared with ChatGPT. How many of the court cases in it did the judge call bogus?",
            options=["2", "6", "15"], a=1,
            why="Судья назвал вымышленными шесть дел (Mata v. Avianca, 2023). Штраф составил 5000 долларов."),
  questions=[
    ("What was wrong with the book that the chatbot recommended?", ["It was too difficult.", "It had never been written.", "It wasn't about mathematicians."], 1,
     "she never wrote that book"),
    ("How does a chatbot build its answer?", ["It copies a page from a library.", "It asks other programs.", "It adds pieces that fit what came before."], 2,
     "it chooses a piece that fits well with everything before it"),
    ("What does Adam tell the students?", ["Only cite something you have really seen.", "Never use a chatbot.", "Write to the authors of the articles."], 0,
     "if you want to cite something, you have to hold it in your hands first"),
    ("Why is guessing a good strategy for a chatbot in many tests?", ["Guesses are faster.", "Saying \"I don't know\" gets no points.", "The questions are always easy."], 1,
     "a correct guess gets a point"),
    ("Why shouldn't you just ask the same chatbot if it is sure?", ["It may invent something new.", "It will stop working.", "It always repeats the same answer."], 0,
     "it may say sorry and invent something new"),
  ],
  vocab=[
    ("make up", "выдумать, сочинить", "to invent something that isn't true", "Why do chatbots make things up, and why do they sound so sure of themselves?", "Don't ___ an excuse. Just tell me what happened.", "make up"),
    ("plausible", "правдоподобный", "seeming likely to be true", "Then the chatbot gives you something plausible.", "Her explanation sounds ___, but let's look at the numbers.", "plausible"),
    ("cite", "ссылаться на, приводить как источник", "to mention a book or an article as proof", "To cite a source is to mention it as proof.", "You should ___ at least three articles in your essay.", "cite"),
    ("admit", "признавать(ся)", "to say that something is true, although you don't want to", "It isn't easy to admit that you don't know.", "I have to ___ that I didn't do the homework.", "admit"),
    ("confident", "уверенный", "sure about something, and showing it", "We trust people who sound confident.", "She felt ___ before the exam because she had practised a lot.", "confident"),
    ("double-check", "перепроверить", "to check something again to be certain", "And to double-check is to check something again, just to be certain.", "Always ___ your answer before you hand in the test.", "double-check"),
  ])

# ---------------------------------------------------------------- 5
E(id="humanoid-robots", n=5, icon="topic_robotics", topicRu="Роботы", title="Why give a robot legs?", titleRu="Зачем роботам человеческое тело",
  about="Робот может пробежать полумарафон, но сложить полотенце ему трудно. Почему простое для нас так сложно для машин?",
  speakers=dict(M=("Nora", "bf_lily"), O=("Jack", "am_fenrir"), L=("Sophie", "af_aoede")),
  script="""
O: Hello, this is Six Minutes, and I'm Jack.
M: I'm Nora. One topic, six useful words, and about six minutes. Jack, if you had a robot at home, what would it do?
O: The ironing. I hate ironing. And the washing-up, and cleaning the bathroom.
M: So all the chores. A chore is a small job that you have to do regularly, and usually it's boring. Well, many companies are now building robots that look a bit like us, with two arms, two legs and a head. They're called humanoid robots, and that's today's topic. Why do they need a human body, and why is it so difficult to build one?
O: I've seen videos of them dancing. They look amazing.
M: They do. But a video shows you the best attempt, not the twenty attempts before it. So here's my question. In April twenty twenty-five, humanoid robots ran a half marathon in Beijing, on the same day as thousands of people. That's about twenty-one kilometres. Twenty-one robots started. How many of them finished? Was it, a, six, b, thirteen, or c, all twenty-one?
O: I'm sure that some of them had problems, but a robot doesn't get tired. I'll say b, thirteen.
M: OK, we'll find out later. Let's start with the body. Why two legs? Wheels are cheaper and faster, and they never fall over.
O: That's what I was going to ask. My washing machine doesn't have legs, and it's very good at its job.
M: Ha! True. The main argument is that our world was built for people. Think of stairs, door handles, narrow corridors, tools, and shelves at the height of our eyes. If a robot has the same shape as we do, it can use all of that, and we don't have to rebuild the house.
O: So one robot could do many different jobs in the same kitchen.
M: That's the dream. The problem is that walking is much harder than it looks. When you walk, you're falling forward a little with every step, and then catching yourself. You have to keep your balance all the time.
O: To keep your balance is to stay steady, so that you don't fall. I don't even think about it.
M: Exactly, and neither do I. For us, walking is effortless. It seems to need no effort at all. But that's only because your brain is doing the hard work for you, and it has practised since you were a baby.
O: So effortless doesn't mean simple. It only looks easy from the outside.
M: That's a very good way to say it. Let's hear from Sophie. She's an engineer, and she teaches robots to work with their hands.
L: People are always impressed when a robot does a somersault. But honestly, I'm more impressed when it folds a towel. A towel changes its shape every time you touch it. My first robot was so clumsy that it dropped everything, and once it broke four of my mugs in one afternoon. My daughter was three years old at that time, and she was better at it than the robot. We take our hands for granted. I certainly don't any more.
O: Her robot was clumsy. That's me in the morning. A clumsy person drops things and walks into the furniture.
M: And I loved the end. We take our hands for granted. When you take something for granted, you're so used to it that you forget how valuable it is.
O: Like hot water. You only notice it when it's gone. But Nora, this is strange. Computers can beat anyone at chess, and they do millions of calculations in a second. Why is a towel so difficult?
M: You've just described a famous idea. It's called Moravec's paradox, after the scientist Hans Moravec, who wrote about it in the nineteen eighties. The things that are hard for us, such as chess or long calculations, are quite easy for a machine. And the things that a small child can do, such as walking or picking up a toy, are extremely hard for it.
O: Why is that?
M: One explanation is evolution. Our bodies have been learning to see and to move for hundreds of millions of years. Chess and algebra are very new. So the old skills feel easy, but there's a huge amount of work hidden inside them.
O: So when a pupil says that algebra is hard, they're right. In a way, our brains weren't made for it.
M: And when they walk to the board without tripping over a bag, they're doing something that engineers still dream about.
O: To trip over something is to hit it with your foot and fall, or nearly fall. I trip over my cat every day.
M: Poor cat! And that's a real question about safety. A home is full of cats, toys and children, and a heavy robot mustn't fall on any of them. That's why most of these robots are being tried in factories first.
O: So no ironing for me this year. Let's go back to the race. Twenty-one robots started, and I said that thirteen finished.
M: The answer is a, only six. The winner needed about two hours and forty minutes, and the best human was much faster. But listen to this. One year later, in the same city, a robot finished in just over fifty minutes. That's faster than the human world record.
O: In one year? That's incredible! But can it fold a towel?
M: I wouldn't bet on it. Let's repeat our words. A chore is a boring job that you have to do regularly.
O: When you keep your balance, you stay steady and don't fall.
M: Something effortless looks easy, as if it needs no work.
O: A clumsy person often drops things or knocks them over.
M: If you take something for granted, you forget how valuable it is.
O: And if you trip over something, you catch your foot on it and may fall.
M: That's our programme. Thank your hands today, they're brilliant. Goodbye!
O: Goodbye!
""",
  quiz=dict(q="In April 2025, 21 humanoid robots started a half marathon in Beijing. How many of them finished?",
            options=["6", "13", "21"], a=0,
            why="До финиша дошли только шесть. Победитель бежал около 2 ч 40 мин, а через год робот пробежал ту же дистанцию за 50 с небольшим минут."),
  questions=[
    ("What is the main argument for a human shape?", ["Such robots are cheaper.", "The world around us was built for people.", "People are afraid of wheels."], 1,
     "our world was built for people"),
    ("Why does walking feel easy to us?", ["The brain does the hard work for us.", "Our legs are very light.", "We do it slowly."], 0,
     "your brain is doing the hard work for you"),
    ("Why is a towel difficult for a robot?", ["It is too heavy.", "It is usually wet.", "It keeps changing its shape."], 2,
     "A towel changes its shape every time you touch it"),
    ("What does Moravec's paradox say?", ["Things a child can do are hard for machines.", "Robots learn faster than children.", "Chess is hard for computers."], 0,
     "the things that a small child can do"),
    ("Where are most humanoid robots being tried first?", ["in hospitals", "in family homes", "in factories"], 2,
     "most of these robots are being tried in factories first"),
  ],
  vocab=[
    ("chore", "рутинное домашнее дело", "a small, boring job that you have to do regularly", "A chore is a boring job that you have to do regularly.", "Washing the dishes is my least favourite ___.", "chore"),
    ("keep your balance", "удерживать равновесие", "to stay steady so that you don't fall", "You have to keep your balance all the time.", "It's hard to ___ on ice.", "keep your balance"),
    ("effortless", "лёгкий, не требующий усилий", "looking easy, as if it needs no work", "For us, walking is effortless.", "Good dancers make every movement look ___.", "effortless"),
    ("clumsy", "неуклюжий", "often dropping things or knocking them over", "Her robot was clumsy.", "I'm so ___ today. That's the second cup I've broken.", "clumsy"),
    ("take for granted", "принимать как должное", "to forget how valuable something is because you are used to it", "If you take something for granted, you forget how valuable it is.", "Clean water is something we often ___.", "take for granted"),
    ("trip over", "споткнуться о", "to catch your foot on something and fall or nearly fall", "I trip over my cat every day.", "Move your bag, or somebody will ___ it.", "trip over"),
  ])

# ---------------------------------------------------------------- 6
E(id="move-37", n=6, icon="topic_games", topicRu="Игры и ИИ", title="The move nobody expected", titleRu="Ход 37: как программа удивила чемпиона",
  about="В 2016 году программа сделала в игре го ход, который приняли за ошибку. Что было дальше и чему она научила людей?",
  speakers=dict(M=("Claire", "af_jessica"), O=("Luke", "am_puck"), L=("Mia", "af_alloy")),
  script="""
M: Hello, I'm Claire, and you're listening to Six Minutes.
O: And I'm Luke. One topic, six useful words, and about six minutes. Today we're going to talk about a single move in a game.
M: One move? Is that enough for a whole programme?
O: It is when the move surprised the whole world. The game is called Go. Have you ever played it?
M: No, but I've seen it. Two players put black and white stones on a big board, and each of them tries to surround more space than the other.
O: That's it. The rules are simple, but the game is enormous. There are more possible positions in Go than there are atoms in the universe that we can see. For a long time, people believed that a computer would need many more years to beat a top player.
M: But a computer beat the world chess champion in the nineteen nineties, didn't it?
O: Yes, in nineteen ninety-seven. But you can't win at Go just by calculating everything. There's simply too much. And then, in March twenty sixteen, a program called {AlphaGo|Alpha Go} played five games in Seoul against Lee Sedol, one of the greatest players in history. So here's my question. How many of those five games did the human win? Was it, a, none, b, one, or c, two?
M: I know that the computer won the match. I'll be kind to the human and say c, two.
O: We'll find out at the end. Before the match, most experts thought that Lee would win easily. Some people said that he was unbeatable.
M: Unbeatable, so nobody could beat him. I suppose he was a bit worried after the first game.
O: He was, because he lost it. And then came game two, and move thirty-seven. The program put a stone in a place where a strong human player almost never would. The experts who were describing the game on television thought it was a mistake.
M: A big mistake?
O: They weren't sure. In a game, a really bad, careless mistake is called a blunder. And for a few minutes, move thirty-seven looked a lot like a blunder.
M: What did Lee do?
O: He looked at the board for a very long time. And slowly, everybody understood that the move was brilliant. Much later in the game, that stone became very useful. The team behind it looked at the numbers, and the program itself had calculated that a human would play that move only one time in ten thousand.
M: So it knew that people wouldn't do it, and it did it anyway. But how did it come up with an idea like that?
O: To come up with something is to think of a new idea or a plan. And that's the interesting part. First, the program studied a huge number of games between people. But then it played against itself, again and again, millions of times. So it could find ideas that no teacher had ever shown it.
M: Let's hear from Mia, who has played Go at a club since she was a child.
L: I watched that game live, in the middle of the night. When I saw the move, I laughed, because my teacher had always told me not to play there. In hindsight, it was the most important lesson of my life. We had all been repeating the same rules for years, and nobody had asked whether they were true. Now I try strange moves too. Most of them are terrible, but it's much more fun.
M: In hindsight. That's when you look back at something and understand it better than you did at the time.
O: In hindsight, everything is clear. It's a pity that we can't have it before the exam!
M: And Mia isn't the only one who changed, is she?
O: No. Researchers have compared many years of professional games. After programs like this appeared, people began to make better decisions, and they tried more new ideas. The machine didn't finish the game. It opened it.
M: That's a nice thought. It's like a pupil who solves a problem in a way that isn't in the textbook. The first reaction is, that's wrong. And then you look again.
O: Every teacher knows that feeling. But don't think that the program was perfect. In game four, Lee found a wonderful move of his own, number seventy-eight. The program didn't expect it, and it started to play badly. After a while, it resigned.
M: To resign means to leave your job, doesn't it?
O: It does, but in a game, when you resign, you stop playing and accept that you've lost.
M: So he found a flaw. A weak point in something that seems perfect.
O: Exactly, a flaw. And there's a funny story about that. In twenty twenty-three, an amateur player from America beat one of the strongest Go programs in fourteen games out of fifteen. He used a flaw that another computer had found. He made a big, slow circle around the program's stones, and it didn't notice the danger.
M: A child would notice that!
O: Probably. So even a very strong program can be blind in one small corner. Now, back to my question. How many games did Lee Sedol win?
M: Well, I said two, but you've only told me about one.
O: And the answer is b, one. The program won the match by four games to one. But that one victory made Lee very happy. He said that he wouldn't exchange it for anything in the world.
M: I like him! Let's finish with our words. If someone is unbeatable, nobody can beat them.
O: A blunder is a big, careless mistake.
M: To come up with an idea is to think of it yourself.
O: In hindsight means looking back, when you already know what happened.
M: When you resign from a game, you accept that you've lost.
O: And a flaw is a weak point or a mistake in something.
M: That's all from us. Next time somebody makes a strange move, wait a little before you laugh. Goodbye!
O: Bye!
""",
  quiz=dict(q="In 2016, AlphaGo played five games of Go against Lee Sedol. How many of them did the human win?",
            options=["none", "one", "two"], a=1,
            why="Ли Седоль выиграл одну партию, четвёртую: счёт матча 4:1 в пользу AlphaGo."),
  questions=[
    ("Why can't a computer win at Go just by calculating everything?", ["The rules are too complicated.", "There are too many positions.", "The games are too short."], 1,
     "There are more possible positions in Go than there are atoms"),
    ("What did the experts on television think of move 37 at first?", ["that it was a mistake", "that it was brilliant", "that it was against the rules"], 0,
     "thought it was a mistake"),
    ("How did the program find ideas that nobody had shown it?", ["It asked professional players.", "It read books about Go.", "It played against itself millions of times."], 2,
     "it played against itself, again and again, millions of times"),
    ("What did Mia learn from that game?", ["to question the old rules", "to play faster", "to stop playing at night"], 0,
     "nobody had asked whether they were true"),
    ("How did an amateur beat a strong Go program in 2023?", ["He played very fast.", "He used a weakness that a computer had found.", "He repeated move 37."], 1,
     "He used a flaw that another computer had found"),
  ],
  vocab=[
    ("unbeatable", "непобедимый", "impossible to beat", "Some people said that he was unbeatable.", "At home our team is almost ___.", "unbeatable"),
    ("blunder", "грубая ошибка", "a big, careless mistake", "A blunder is a big, careless mistake.", "I lost my queen because of one stupid ___.", "blunder"),
    ("come up with", "придумать, предложить (идею)", "to think of an idea or a plan", "But how did it come up with an idea like that?", "Can you ___ a better solution?", "come up with"),
    ("in hindsight", "задним числом, оглядываясь назад", "looking back, when you already know what happened", "In hindsight, everything is clear.", "___, I should have started with the easier question.", "In hindsight"),
    ("resign", "сдаться (в игре); уйти с должности", "to stop playing and accept that you have lost", "When you resign from a game, you accept that you've lost.", "He was a rook down, so he decided to ___.", "resign"),
    ("flaw", "изъян, слабое место", "a weak point or a mistake in something", "And a flaw is a weak point or a mistake in something.", "There is a ___ in this proof: you divided by zero.", "flaw"),
  ])
