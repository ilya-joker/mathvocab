TESTS = []
def T(**k): TESTS.append(k)

# ---------------------------------------------------------------- 7
T(id="study-survey", n=7, part=3, week=9, title="A survey about how students study", titleRu="Опрос: как учатся студенты",
  topicRu="Люди и общество", kindRu="Обсуждение учебного проекта",
  about="Двое студентов-психологов обсуждают результаты своего опроса о том, как однокурсники готовятся к экзаменам.",
  speakers={"N": ("Narrator", "af_heart"), "J": ("Jack", "am_michael"), "K": ("Sophie", "bf_isabella")},
  script="""
N: Part 3. You will hear two psychology students, Jack and Sophie, discussing a survey they carried out for their project. First, you have some time to look at questions 1 to 5. [30]
N: Now listen carefully and answer questions 1 to 5.
J: So, we've got all the answers back. A hundred and twenty students, which is more than we hoped for.
K: It is. Shall we go through the study methods one by one and decide what to say about each?
J: Good idea. Let's start with re-reading notes.
K: That was the most common method by far. Almost everyone said they do it. But when we asked how well it works for them, most people weren't sure. That's interesting, because research says it's one of the least effective methods.
J: Right. What about flashcards?
K: Fewer people use them, but the ones who do were really positive. They said flashcards are the method they'd recommend to a friend.
J: And highlighting? I was surprised by that one.
K: Me too. Lots of people said they'd stopped highlighting. Several wrote that they used to colour whole pages at school and then realised it didn't help.
J: Then there's teaching others. Explaining a topic to a friend.
K: Hardly anyone does it regularly. But the few who did said it took a lot of time. They liked it, but they said they couldn't do it before every exam.
J: And finally, practice tests.
K: That's the one that surprised me most. The students who use practice tests had the highest exam marks in the whole survey, by quite a long way.
N: Before the conversation continues, you have some time to look at questions 6 to 10. [30]
N: Now listen and answer questions 6 to 10.
J: Now, what went wrong? I think the main weakness of the survey is the people we asked.
K: You mean the sample size? A hundred and twenty is fine.
J: No, I mean who they were. They were all first-year students from our own department. We can't say anything about students in general.
K: Fair point. We should mention that in the limitations section.
J: And what about the presentation? Should we just show the numbers?
K: I'd rather start with a question to the audience. Ask them how they study, and then show them what the research says. It gets people involved.
J: Nice. And who should we send the results to? I thought maybe the student newspaper.
K: Maybe later. I think first we should give them to the study skills centre. They run workshops for first-years, and they could actually use the results.
J: Agreed. Now, for the next stage, Dr Lewis said we should add something. Which two things do you think?
K: Well, we didn't ask how much time people spend studying. That's a big gap.
J: True. And I'd like to repeat the survey after the exams, to see whether people's habits change.
K: What about interviewing teachers?
J: I don't think there's time for that. Let's stick with the time question and the second survey.
N: That is the end of Part 3. You now have half a minute to check your answers. [30]
""",
  groups=[
    dict(type="match", q=(1, 5), instr="What did the students find out about each study method? Choose FIVE answers from the box and write the correct letter, A–G, next to questions 1–5.",
         options=[("A", "Many students have given it up."), ("B", "Users were unsure if it helps."), ("C", "It takes too long to do often."), ("D", "Users would recommend it."), ("E", "It was linked to the best results."), ("F", "Nobody had heard of it."), ("G", "It is too expensive.")],
         items=[(1, "re-reading notes"), (2, "flashcards"), (3, "highlighting"), (4, "teaching others"), (5, "practice tests")]),
    dict(type="mcq", q=(6, 8), instr="Choose the correct letter, A, B or C.", items=[
      (6, "What does Jack think is the main weakness of the survey?", ["Too few students took part.", "All the students came from the same group.", "Some questions were difficult to understand."]),
      (7, "How does Sophie want to begin the presentation?", ["by asking the audience a question", "by showing a graph of the results", "by explaining the research"]),
      (8, "Who will the students send their results to first?", ["the student newspaper", "Dr Lewis", "the study skills centre"]),
    ]),
    dict(type="two", q=(9, 10), instr="Choose TWO letters, A–E.",
         question="Which TWO things will the students add in the next stage of the project?",
         options=["interviews with teachers", "a question about study time", "a second survey after the exams", "students from other universities", "a comparison with school pupils"]),
  ],
  answers={
    1: ("B", "most people weren't sure"),
    2: ("D", "flashcards are the method they'd recommend to a friend"),
    3: ("A", "Lots of people said they'd stopped highlighting"),
    4: ("C", "they couldn't do it before every exam"),
    5: ("E", "had the highest exam marks in the whole survey"),
    6: ("B", "They were all first-year students from our own department"),
    7: ("A", "I'd rather start with a question to the audience"),
    8: ("C", "first we should give them to the study skills centre"),
    9: ("B", "we didn't ask how much time people spend studying"),
    10: ("C", "I'd like to repeat the survey after the exams"),
  },
  glossary=[
    ("carry out", "проводить (исследование, опрос)", "We want to carry out a second survey after the exams."),
    ("by far", "намного, с большим отрывом", "That was the most common method by far."),
    ("effective", "эффективный", "It's one of the least effective methods."),
    ("hardly anyone", "почти никто", "Hardly anyone does it regularly."),
    ("weakness", "слабое место", "The main weakness of the survey is the people we asked."),
    ("sample size", "размер выборки", "You mean the sample size?"),
    ("audience", "аудитория, слушатели", "I'd rather start with a question to the audience."),
    ("stick with", "остановиться на, придерживаться", "Let's stick with the time question."),
  ])

# ---------------------------------------------------------------- 8
T(id="nightingale-charts", n=8, part=4, week=11, title="Florence Nightingale and the power of charts", titleRu="Флоренс Найтингейл и сила диаграмм",
  topicRu="Статистика и числа", kindRu="Лекция",
  about="Лекция о том, как медсестра Флоренс Найтингейл с помощью статистики и диаграмм изменила работу больниц.",
  speakers={"N": ("Narrator", "af_heart"), "L": ("Lecturer", "bm_george")},
  script="""
N: Part 4. You will hear a lecture about Florence Nightingale and her use of statistics. First, you have some time to look at questions 1 to 10. [45]
N: Now listen carefully and answer questions 1 to 10.
L: Good afternoon. Most people know Florence Nightingale as a nurse, the lady with the lamp. Fewer people know that she was also a brilliant statistician, and that she used numbers to save thousands of lives. That's our topic today.
L: Nightingale was born in eighteen twenty, into a rich British family. Unusually for a girl at that time, she was taught mathematics, and she loved it. Her family wanted her to marry, but she was determined to work as a nurse.
L: In eighteen fifty-four, during the Crimean War, she was sent to a military hospital in Scutari, which is now part of Istanbul. She arrived with a team of thirty-eight nurses. What she found was shocking. The hospital was dirty and overcrowded, the water was contaminated, and there was almost no fresh air.
L: Nightingale noticed something that the army had not. Far more soldiers were dying from disease than from their injuries. In the first winter of the war, the number of deaths from diseases such as cholera was around ten times higher than the number from wounds.
L: Conditions improved after a government commission cleaned the hospital and repaired the drains in the spring of eighteen fifty-five. After that, the death rate fell dramatically, from about forty-two percent to around two percent.
L: When she returned to Britain, Nightingale wanted to make sure the government understood this. But she knew that politicians would not read long tables of numbers. So she presented the data as a picture. Her most famous diagram is often called the rose diagram, because of its shape. It's a circle divided into twelve sections, one for each month, and the size of each section shows how many soldiers died.
L: The diagram used colour very cleverly. Deaths from disease were shown in blue, and they filled most of the picture, so anyone could see the problem immediately.
L: Her work had real results. Hospitals across Britain changed the way they were designed, with more windows and better drains. And in eighteen fifty-nine, she became the first woman to be elected a member of the Royal Statistical Society.
L: So the lesson for us is this. Good data is not enough. You also have to present it in a way that your audience can understand.
N: That is the end of Part 4. You now have half a minute to check your answers. [30]
""",
  groups=[
    dict(type="notes", q=(1, 10), title="Florence Nightingale: nurse and statistician",
         instr="Complete the notes below. Write ONE WORD AND/OR A NUMBER for each answer.",
         body="""# Early life
- Born in {1} into a rich family
- Unusually for a girl, she studied {2}
# Scutari, 1854
- Arrived with a team of {3} nurses
- Problems: dirt, too many patients, bad water, no fresh {4}
- Most soldiers died from {5}, not from injuries
- After the hospital was cleaned (1855), the death rate fell to about {6}%
# The rose diagram
- Made for {7}, who would not read long tables
- A circle with twelve sections, one for each {8}
- Deaths from disease were shown in {9}
# Results
- Hospitals were built with more windows and better {10}"""),
  ],
  answers={
    1: (["1820"], "Nightingale was born in eighteen twenty"),
    2: (["mathematics", "maths", "math"], "she was taught mathematics"),
    3: (["38", "thirty-eight"], "a team of thirty-eight nurses"),
    4: (["air"], "there was almost no fresh air"),
    5: (["disease", "diseases"], "Far more soldiers were dying from disease than from their injuries"),
    6: (["2", "two"], "to around two percent"),
    7: (["politicians"], "she knew that politicians would not read long tables of numbers"),
    8: (["month"], "one for each month"),
    9: (["blue"], "Deaths from disease were shown in blue"),
    10: (["drains"], "with more windows and better drains"),
  },
  glossary=[
    ("statistician", "статистик", "She was also a brilliant statistician."),
    ("determined", "полный решимости", "She was determined to work as a nurse."),
    ("overcrowded", "переполненный", "The hospital was dirty and overcrowded."),
    ("contaminated", "загрязнённый, заражённый", "The water was contaminated."),
    ("wound", "рана", "Deaths from wounds were far fewer."),
    ("drain", "сток, канализация", "A commission repaired the drains."),
    ("death rate", "смертность", "The death rate fell dramatically."),
    ("dramatically", "резко, значительно", "The death rate fell dramatically."),
  ])
