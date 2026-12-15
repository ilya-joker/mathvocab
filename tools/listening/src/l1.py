TESTS = []
def T(**k): TESTS.append(k)

# ---------------------------------------------------------------- 1
T(id="evening-course", n=1, part=1, week=1, title="Joining an evening course", titleRu="Запись на вечерний курс",
  topicRu="Образование", kindRu="Телефонный разговор",
  about="Мужчина звонит в центр образования для взрослых, чтобы записаться на вечерний курс.",
  speakers={"N": ("Narrator", "af_heart"), "W": ("Receptionist", "bf_emma"), "M": ("Daniel", "am_michael")},
  script="""
N: Part 1. You will hear a telephone conversation between a receptionist at an adult education centre and a man who wants to join an evening course. First, you have some time to look at questions 1 to 6. [30]
N: Now listen carefully and answer questions 1 to 6.
W: Good afternoon, Riverside Learning Centre. How can I help you?
M: Hi. I'd like to sign up for one of your evening courses, if there are still places.
W: Of course. Which course were you thinking of?
M: Well, I was looking at Chess for Beginners, but I see it runs on Tuesdays, and I play five-a-side football on Tuesdays, so that's no good. The other one I liked was the Introduction to Astronomy.
W: Astronomy, yes, that's very popular this year, but we still have a few places. That one's on Thursday evenings, from seven until nine.
M: Thursday is perfect. When does it start?
W: The brochure says the tenth of September, but I'm afraid that's changed. The tutor is away that week, so the first session is now on the seventeenth.
M: The seventeenth of September. Fine. That actually gives me a bit more time.
W: Lovely. Can I take your name, please?
M: Yes, it's Daniel Kendrick.
W: Could you spell your surname for me?
M: Sure. It's K, E, N, D, R, I, C, K.
W: Thank you. And your address?
M: Twenty-two Clifton Road, here in Bristol.
W: And the postcode?
M: It's {BS8 4QT|B, S, eight, four, Q, T}.
W: Let me just read that back. {BS8 4QT|B, S, eight, four, Q, T}.
M: That's right.
W: Now, the fee. The full price for the ten-week course is two hundred and twenty pounds.
M: Oh. That's a bit more than I expected.
W: But if you book before the end of this month, there's an early-booking discount, so you'd pay one hundred and eighty-five pounds.
M: Great, I'll book now then. One hundred and eighty-five it is.
N: Before the conversation continues, you have some time to look at questions 7 to 10. [30]
N: Now listen and answer questions 7 to 10.
W: Let me give you some practical information. The first lesson isn't in the main building, because the classrooms there are being painted. It'll be in the library, on the ground floor.
M: The library. OK, I know where that is.
W: Most of the course is indoors, but in week three the group goes up onto the roof to look at the sky. So the tutor asks everyone to bring a torch, ideally one with a red light, because white light makes it harder for your eyes to adjust to the dark.
M: A torch. I'm sure I've got one somewhere.
W: What about parking? Will you be driving?
M: Probably, yes. Is there a car park?
W: There is. It's pay and display during the day, but parking is free after six p.m., so you won't need to pay for evening classes.
M: That's good to know.
W: And one last thing. There's a course book, which you can buy at the university bookshop on Park Street. If you show your receipt from us, they'll give you fifteen percent off.
M: My receipt. I'll make sure I keep it. Thanks very much for your help.
W: You're welcome, Mr Kendrick. See you on the seventeenth.
N: That is the end of Part 1. You now have half a minute to check your answers. [30]
""",
  groups=[
    dict(type="notes", q=(1, 6), title="Evening course enrolment form",
         instr="Complete the form below. Write ONE WORD AND/OR A NUMBER for each answer.",
         body="""Course: Introduction to {1}
Day: {2} evenings, 7–9 p.m.
Start date: {3} September
Name: Daniel {4}
Address: 22 Clifton Road, Bristol
Postcode: {5}
Fee (with early-booking discount): £{6}"""),
    dict(type="notes", q=(7, 10), title="Practical information",
         instr="Complete the notes below. Write ONE WORD AND/OR A NUMBER for each answer.",
         body="""- First lesson: in the {7} (ground floor)
- Week 3: bring a {8} (with a red light if possible)
- Parking is free after {9} p.m.
- Course book: show your {10} at the bookshop to get 15% off"""),
  ],
  answers={
    1: (["astronomy"], "The other one I liked was the Introduction to Astronomy"),
    2: (["Thursday", "Thursdays"], "That one's on Thursday evenings"),
    3: (["17", "17th", "seventeenth", "the 17th"], "the first session is now on the seventeenth"),
    4: (["Kendrick"], "K, E, N, D, R, I, C, K", True),
    5: (["BS8 4QT", "BS84QT"], "It's BS8 4QT", True),
    6: (["185", "185.00", "one hundred and eighty-five"], "so you'd pay one hundred and eighty-five pounds"),
    7: (["library", "the library"], "It'll be in the library"),
    8: (["torch", "flashlight"], "bring a torch"),
    9: (["6", "six", "6 p.m.", "6pm"], "parking is free after six p.m."),
    10: (["receipt"], "If you show your receipt from us"),
  },
  glossary=[
    ("sign up for", "записаться на", "I'd like to sign up for one of your evening courses."),
    ("brochure", "буклет, проспект", "The brochure says the tenth of September."),
    ("tutor", "преподаватель (курса)", "The tutor is away that week."),
    ("fee", "плата (за обучение)", "Now, the fee."),
    ("early-booking discount", "скидка за раннее бронирование", "There's an early-booking discount."),
    ("adjust to", "привыкнуть, приспособиться к", "White light makes it harder for your eyes to adjust to the dark."),
    ("pay and display", "платная парковка (талон за стекло)", "It's pay and display during the day."),
    ("receipt", "чек, квитанция", "If you show your receipt from us, they'll give you fifteen percent off."),
  ])

# ---------------------------------------------------------------- 2
T(id="robot-project", n=2, part=3, week=2, title="A robot that sorts recycling", titleRu="Робот для сортировки мусора",
  topicRu="Наука и технологии", kindRu="Обсуждение учебного проекта",
  about="Двое студентов обсуждают с преподавателем свой проект — робота-манипулятора, который сортирует отходы.",
  speakers={"N": ("Narrator", "af_heart"), "T": ("Dr Patel", "bm_george"), "A": ("Maya", "af_bella"), "B": ("Leo", "am_fenrir")},
  script="""
N: Part 3. You will hear two engineering students, Maya and Leo, talking to their tutor, Dr Patel, about their project. First, you have some time to look at questions 1 to 4. [30]
N: Now listen carefully and answer questions 1 to 4.
T: Come in, both of you. So, how is the recycling robot going?
A: Better than last week, I think. Can we start with why we picked it? You asked us to explain that in the report.
T: Yes, please.
B: Honestly, my first idea was a drone, because I worked with drones in my summer job. But drones are expensive to repair when they crash.
A: And the robot arm used parts that the department already had, so it cost us almost nothing. That was the main reason, really.
T: Sensible. And the first prototype?
B: The arm itself was fine. It was a bit slow, but that didn't really matter. The real problem was the camera. Anything shiny, like a can or a crisp packet, reflected the lights in the lab, and the camera just couldn't tell what it was looking at.
T: So how did you deal with that?
A: We talked about putting a soft lamp over the table, to stop the reflections. But in a real recycling centre you can't control the lighting. So instead we took about two thousand more photos of shiny objects and trained the software again.
B: Now it recognises cans nine times out of ten.
T: That's a big improvement. One thing about your draft report, though. You spend three pages on what the parts cost, but only half a page on how you tested the robot. I'd like to see much more detail about your testing method. That's what the examiners will be looking for.
A: OK, that's fair.
N: Before the conversation continues, you have some time to look at questions 5 to 10. [30]
N: Now listen and answer questions 5 to 10.
T: Let's go through the main parts. What do you think of the camera now?
B: After the extra training, it's actually much better than we expected. I didn't think a cheap webcam could do this well.
T: And the gripper, the hand at the end of the arm?
A: That's still our weak point. It drops about one object in five, and sometimes it doesn't open at all. It's just not reliable yet.
T: Could you design a new one?
A: Maybe next term. For now we'll keep it and write about the problem.
T: What about the motors?
B: They're fine. They're standard motors, so if one breaks, you can buy a new one for a few pounds and swap it in ten minutes. Very easy to replace.
T: And the software?
A: It works, but the code is a mess. We wrote it in a hurry. I think it needs to be completely redesigned before anyone else can use it.
T: Good, at least you know. Now, the presentation is in two weeks. What are you going to show?
B: We wanted to do a live demonstration, but if the gripper fails in front of everyone, that's a disaster.
A: So we'll show a short video of the robot sorting a box of rubbish instead. We filmed it last Friday.
T: Good idea. Anything else?
B: We were going to include our survey of students about recycling habits, but it isn't really about the robot.
A: Right. I'd rather compare our robot with a real industrial sorting machine. How fast it is, how accurate, that kind of thing. People like a comparison.
T: Excellent. A video and a comparison. I'll see you both next week.
N: That is the end of Part 3. You now have half a minute to check your answers. [30]
""",
  groups=[
    dict(type="mcq", q=(1, 4), instr="Choose the correct letter, A, B or C.", items=[
      (1, "Why did the students choose the robot arm project?", ["Leo had experience with robot arms from a summer job.", "It was very cheap to build.", "Dr Patel suggested it."]),
      (2, "What was the main problem with the first prototype?", ["The arm moved too slowly.", "The camera could not recognise shiny objects.", "The lights in the lab kept switching off."]),
      (3, "How did the students solve the problem?", ["They put a soft lamp over the table.", "They bought a more expensive camera.", "They trained the software with more photos."]),
      (4, "Dr Patel wants the report to include more about", ["the cost of the parts.", "the testing method.", "possible future uses."]),
    ]),
    dict(type="match", q=(5, 8), instr="What do the students say about each part of the robot? Choose FOUR answers from the box and write the correct letter, A–F, next to questions 5–8.",
         options=[("A", "too expensive"), ("B", "easy to replace"), ("C", "not reliable"), ("D", "better than expected"), ("E", "needs a new design"), ("F", "too heavy")],
         items=[(5, "the camera"), (6, "the gripper"), (7, "the motors"), (8, "the software")]),
    dict(type="two", q=(9, 10), instr="Choose TWO letters, A–E.",
         question="Which TWO things will the students include in their presentation?",
         options=["a video of the robot", "a table of costs", "a live demonstration", "the results of a survey", "a comparison with an industrial machine"]),
  ],
  answers={
    1: ("B", "it cost us almost nothing. That was the main reason"),
    2: ("B", "The real problem was the camera"),
    3: ("C", "we took about two thousand more photos of shiny objects and trained the software again"),
    4: ("B", "I'd like to see much more detail about your testing method"),
    5: ("D", "it's actually much better than we expected"),
    6: ("C", "It's just not reliable yet"),
    7: ("B", "Very easy to replace"),
    8: ("E", "it needs to be completely redesigned"),
    9: ("A", "we'll show a short video of the robot"),
    10: ("E", "I'd rather compare our robot with a real industrial sorting machine"),
  },
  glossary=[
    ("prototype", "прототип, опытный образец", "The first prototype had a problem with the camera."),
    ("reflect", "отражать", "Anything shiny reflected the lights in the lab."),
    ("tell what", "понять, различить что", "The camera just couldn't tell what it was looking at."),
    ("recognise", "распознавать", "Now it recognises cans nine times out of ten."),
    ("draft", "черновик", "One thing about your draft report, though."),
    ("reliable", "надёжный", "It's just not reliable yet."),
    ("swap", "поменять, заменить", "You can swap it in ten minutes."),
    ("in a hurry", "в спешке", "We wrote it in a hurry."),
  ])
