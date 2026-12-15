TESTS = []
def T(**k): TESTS.append(k)

# ---------------------------------------------------------------- 5
T(id="speedcubing-records", n=5, part=4, week=6, title="How speedcubing records changed", titleRu="Как менялись рекорды спидкубинга",
  topicRu="Изменения и графики", kindRu="Лекция",
  about="Лекция о том, как за сорок лет менялись рекорды по сборке кубика Рубика и почему график рекордов выглядит именно так.",
  speakers={"N": ("Narrator", "af_heart"), "L": ("Lecturer", "af_sarah")},
  script="""
N: Part 4. You will hear a lecture about the history of speedcubing, the sport of solving a Rubik's Cube as fast as possible. First, you have some time to look at questions 1 to 10. [45]
N: Now listen carefully and answer questions 1 to 10.
L: Good morning. In today's session on how to describe change over time, I'm going to use an unusual example: the world record for solving a Rubik's Cube. If you plot the record on a graph, it tells a surprisingly interesting story.
L: Let's start at the beginning. The first world championship took place in nineteen eighty-two, in Budapest, the home city of the cube's inventor. The winner solved the cube in just under twenty-three seconds, which was astonishing at the time.
L: You might expect the record to fall steadily after that, but it didn't. In fact, for about twenty years, almost nothing happened. The cube went out of fashion, sales collapsed, and there were no official competitions at all. On our graph, that period is simply a flat line.
L: Things changed around two thousand and three, and the main reason was the internet. Fans who had been working alone could suddenly share their ideas online. Video was especially important. Instead of reading complicated diagrams, beginners could watch experts and copy their methods, move by move.
L: At the same time, the cubes themselves improved enormously. The original cube was stiff, and it often got stuck in the middle of a turn. Modern speed cubes are much smoother, and since about two thousand and sixteen, most of them contain tiny magnets. The magnets make the cube more stable, so that each face clicks neatly into place.
L: So from two thousand and three, the line on the graph drops sharply. The record went from around twenty seconds to under ten seconds in just a few years.
L: Now here's a problem for anyone describing this data. Some single records are surprisingly low, around three seconds. But a single solve depends heavily on luck. Every competitor gets a randomly mixed cube, and occasionally the mix happens to be very easy. For that reason, many people think the average of five solves is a better measure of real skill, and the official rankings show it next to the single record.
L: If we look at the shape of the whole graph, the pattern is clear. After the steep fall, the improvements become smaller and smaller every year. Mathematicians would say the curve is approaching a limit.
L: So what is that limit? It's no longer the cube, and it's not the methods, which are now extremely well developed. Most experts believe the real limit is the human hand. Your fingers can only move so fast, and that is what will finally stop the record from falling.
L: Next week, we'll look at graphs that go the other way, and rise. But for now, any questions?
N: That is the end of Part 4. You now have half a minute to check your answers. [30]
""",
  groups=[
    dict(type="notes", q=(1, 10), title="Speedcubing: a graph of change",
         instr="Complete the notes below. Write ONE WORD AND/OR A NUMBER for each answer.",
         body="""# The beginning
- First world championship: 1982, in {1}
- Winning time: just under {2} seconds
# About 20 years with almost no change
- The cube went out of fashion and {3} collapsed
# The fast fall (from about 2003)
- Main reason: the {4}
- Beginners could watch videos and copy experts' {5}
- Since about 2016, most cubes contain {6}, which make them more stable
# Measuring skill
- A single solve depends a lot on {7}
- So the {8} of five solves is often seen as a better measure
# The future
- Improvements are getting {9} every year
- The real limit is probably the human {10}"""),
  ],
  answers={
    1: (["Budapest"], "in Budapest"),
    2: (["23", "twenty-three"], "just under twenty-three seconds"),
    3: (["sales"], "sales collapsed"),
    4: (["internet", "the internet"], "the main reason was the internet"),
    5: (["methods"], "copy their methods"),
    6: (["magnets", "magnet"], "most of them contain tiny magnets"),
    7: (["luck"], "a single solve depends heavily on luck"),
    8: (["average"], "the average of five solves is a better measure"),
    9: (["smaller"], "the improvements become smaller and smaller"),
    10: (["hand", "hands"], "the real limit is the human hand"),
  },
  glossary=[
    ("plot", "нанести на график", "If you plot the record on a graph, it tells an interesting story."),
    ("astonishing", "поразительный", "That was astonishing at the time."),
    ("steadily", "постепенно, равномерно", "You might expect the record to fall steadily."),
    ("go out of fashion", "выйти из моды", "Toys can go out of fashion very quickly."),
    ("collapse", "резко упасть, рухнуть", "Sales collapsed."),
    ("stiff", "тугой, жёсткий", "The original cube was stiff."),
    ("drop sharply", "резко падать", "After 2003, the record began to drop sharply."),
    ("approach a limit", "приближаться к пределу", "The records slowly approach a limit."),
  ])

# ---------------------------------------------------------------- 6
T(id="manga-festival", n=6, part=2, week=7, title="A comics and manga festival", titleRu="Фестиваль комиксов и манги",
  topicRu="СМИ", kindRu="Радиопередача",
  about="Ведущая местного радио беседует с организатором о фестивале комиксов и манги: что, где и когда.",
  speakers={"N": ("Narrator", "af_heart"), "P": ("Presenter", "af_aoede"), "O": ("Organiser", "bm_fable")},
  script="""
N: Part 2. You will hear part of a local radio programme. The presenter is talking to Martin Cole, who is organising a comics and manga festival. First, you have some time to look at questions 1 to 4. [30]
N: Now listen carefully and answer questions 1 to 4.
P: And now, something for all the comic fans out there. With me in the studio is Martin Cole, who's organising this year's Northbridge Comics and Manga Festival. Welcome, Martin.
O: Thanks for having me.
P: This is the festival's fifth year, isn't it?
O: That's right. It started as a small event in the back room of a bookshop. Last year, we had about four thousand visitors, and this year we're expecting nearly twice that.
P: Why do you think it's grown so fast?
O: Partly it's the streaming services. Lots of young people watch anime online, and then they want to read the original manga. But the main reason, I think, is that we've made the festival free. Before, tickets cost twelve pounds, and families just couldn't afford to bring three or four children.
P: So how do you pay for it?
O: The local council gives us a small grant, but most of the money now comes from the publishers. They pay to have stands at the festival, because it's a great place to sell new books.
P: And what's new this year?
O: For the first time, we'll have an exhibition of original drawings by Japanese artists. Some of them have never been shown outside Japan before.
N: Before the programme continues, you have some time to look at questions 5 to 10. [30]
N: Now listen and answer questions 5 to 10.
P: The festival takes place all over the town, doesn't it? Tell us where people should go.
O: Yes. The exhibition of original drawings will be in the library, on the first floor, because it's the only building with the right security.
O: If you'd like to try drawing yourself, there's a workshop with a professional artist. That's at the university, in the art department, because they've got the big tables and the good lights.
O: On Saturday evening, there's a film screening. We're showing a classic anime film on the big screen at the town hall. We wanted to use the cinema, but it was already booked for something else.
O: The cosplay parade, where people dress up as their favourite characters, starts in the park at midday on Sunday and finishes at the market square.
O: We've also got a talk by a translator, who'll explain how she turns Japanese jokes into English ones. That'll be at the cinema, actually, in screen two, on Sunday afternoon.
O: And finally, the comic quiz. That's always very popular, and it's at the library again this year, in the children's section on the ground floor.
P: Martin Cole, thank you, and good luck with the festival.
N: That is the end of Part 2. You now have half a minute to check your answers. [30]
""",
  groups=[
    dict(type="mcq", q=(1, 4), instr="Choose the correct letter, A, B or C.", items=[
      (1, "How many visitors does Martin expect this year?", ["about 4,000", "about 8,000", "about 12,000"]),
      (2, "According to Martin, the main reason the festival has grown is that", ["anime is popular on streaming services.", "there is no longer an entrance fee.", "it has moved to a bigger bookshop."]),
      (3, "Most of the festival's money now comes from", ["the local council.", "ticket sales.", "publishers."]),
      (4, "What is new at the festival this year?", ["original drawings from Japan", "a visit by a famous Japanese artist", "a shop selling Japanese books"]),
    ]),
    dict(type="match", q=(5, 10), instr="Where will each event take place? Choose SIX answers from the box and write the correct letter, A–E, next to questions 5–10. You may use any letter more than once.",
         options=[("A", "the library"), ("B", "the university"), ("C", "the town hall"), ("D", "the park"), ("E", "the cinema")],
         items=[(5, "exhibition of drawings"), (6, "drawing workshop"), (7, "film screening"), (8, "start of the cosplay parade"), (9, "talk by a translator"), (10, "comic quiz")]),
  ],
  answers={
    1: ("B", "this year we're expecting nearly twice that"),
    2: ("B", "the main reason, I think, is that we've made the festival free"),
    3: ("C", "most of the money now comes from the publishers"),
    4: ("A", "we'll have an exhibition of original drawings by Japanese artists"),
    5: ("A", "The exhibition of original drawings will be in the library"),
    6: ("B", "That's at the university, in the art department"),
    7: ("C", "on the big screen at the town hall"),
    8: ("D", "starts in the park at midday on Sunday"),
    9: ("E", "That'll be at the cinema, actually, in screen two"),
    10: ("A", "it's at the library again this year"),
  },
  glossary=[
    ("expect", "ожидать", "This year we're expecting nearly twice that."),
    ("afford", "позволить себе (по деньгам)", "Families just couldn't afford to bring three or four children."),
    ("grant", "грант, субсидия", "The local council gives us a small grant."),
    ("stand", "стенд", "They pay to have stands at the festival."),
    ("screening", "показ (фильма)", "On Saturday evening, there's a film screening."),
    ("booked", "забронирован, занят", "The cinema was already booked for something else."),
    ("dress up as", "наряжаться кем-то", "People dress up as their favourite characters."),
    ("security", "охрана, безопасность", "It's the only building with the right security."),
  ])
