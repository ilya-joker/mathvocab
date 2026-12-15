TESTS = []
def T(**k): TESTS.append(k)

MAP3 = """<svg viewBox="0 0 600 400" xmlns="http://www.w3.org/2000/svg" font-family="sans-serif" font-size="14">
<rect x="0" y="0" width="600" height="400" rx="10" fill="var(--map-bg,#eef3e8)" stroke="var(--map-line,#8a9a7a)"/>
<line x1="10" y1="28" x2="590" y2="28" stroke="var(--map-line,#666)" stroke-width="3"/>
<line x1="10" y1="40" x2="590" y2="40" stroke="var(--map-line,#666)" stroke-width="3"/>
<g stroke="var(--map-line,#666)" stroke-width="2">""" + "".join(f'<line x1="{x}" y1="24" x2="{x}" y2="44"/>' for x in range(20, 600, 24)) + """</g>
<text x="20" y="18" fill="var(--map-text,#333)">railway line</text>
<rect x="250" y="48" width="100" height="26" fill="var(--map-bld,#d8d2c4)" stroke="var(--map-line,#666)"/>
<text x="300" y="66" text-anchor="middle" fill="var(--map-text,#333)">Platform</text>
<rect x="285" y="74" width="30" height="300" fill="var(--map-path,#e7dcc0)"/>
<text x="300" y="230" text-anchor="middle" fill="var(--map-text,#333)" transform="rotate(-90 300 230)">main path</text>
<rect x="400" y="150" width="130" height="90" fill="var(--map-bld,#d8d2c4)" stroke="var(--map-line,#666)"/>
<text x="465" y="200" text-anchor="middle" fill="var(--map-text,#333)">Engine shed</text>
<ellipse cx="140" cy="215" rx="70" ry="45" fill="var(--map-water,#bcd7ee)" stroke="var(--map-line,#7a9ab8)"/>
<text x="140" y="220" text-anchor="middle" fill="var(--map-text,#333)">Pond</text>
<rect x="170" y="315" width="95" height="45" fill="var(--map-bld,#d8d2c4)" stroke="var(--map-line,#666)"/>
<text x="217" y="342" text-anchor="middle" fill="var(--map-text,#333)">Ticket office</text>
<rect x="270" y="374" width="60" height="22" fill="var(--map-path,#e7dcc0)" stroke="var(--map-line,#666)"/>
<text x="300" y="390" text-anchor="middle" fill="var(--map-text,#333)">Entrance</text>
<text x="560" y="390" text-anchor="middle" fill="var(--map-text,#333)" font-size="18">N ↑</text>
""" + "".join(f'<g class="map-l" data-l="{l}"><circle cx="{x}" cy="{y}" r="15" fill="var(--map-pin,#fff)" stroke="var(--map-pinline,#c0392b)" stroke-width="2.5"/><text x="{x}" y="{y + 5}" text-anchor="middle" font-weight="bold" font-size="15" fill="var(--map-pinline,#c0392b)">{l}</text></g>'
  for l, x, y in [("A", 235, 255), ("B", 360, 335), ("C", 110, 95), ("D", 360, 195), ("E", 545, 330), ("F", 40, 215), ("G", 215, 75), ("H", 568, 195)]) + "</svg>"

# ---------------------------------------------------------------- 3
T(id="railway-museum", n=3, part=2, week=3, title="Welcome to the railway museum", titleRu="Музей железной дороги",
  topicRu="Путешествия и транспорт", kindRu="Монолог экскурсовода",
  about="Экскурсовод рассказывает посетителям, где что находится в музее железной дороги и что их ждёт сегодня.",
  speakers={"N": ("Narrator", "af_heart"), "G": ("Guide", "bf_emma")},
  script="""
N: Part 2. You will hear a guide talking to a group of visitors at a railway museum. First, you have some time to look at questions 1 to 5. [30]
N: Now listen carefully and answer questions 1 to 5.
G: Good morning, everyone, and welcome to the Old Harbour Railway Museum. My name's Helen, and I'm one of the volunteers here. Before you explore, let me tell you where everything is. Have a look at the map in your leaflet.
G: You've just come in through the entrance at the bottom of the map, and you've already bought your tickets at the ticket office on your left. Directly opposite the ticket office, on the right as you come in, is the gift shop. Most people leave it until the end of their visit, which is a good idea, because it closes half an hour before the museum.
G: If you walk up the main path, you'll come to the platform at the far end, next to the railway line. Just to the left of the platform, there's our café. It's very popular because you can sit by the window and watch the trains come in while you eat.
G: Halfway up the main path, on the right-hand side, you'll see a small building just in front of the engine shed. That's the model railway room. Children love it, and to be honest, so do most adults.
G: Now, a lot of people ask about the picnic area. You might think it's the grass next to the path, beside the pond, but please don't eat there, because that area is for the first-aid tent on busy days. The picnic area is on the far side of the pond, right next to the fence on the west side of the site.
G: And finally, the signal box. To find it, walk past the engine shed and keep going east. It's right behind the shed, on the far side, next to the fence. From the top floor you get a wonderful view of the whole site.
N: Before the talk continues, you have some time to look at questions 6 to 10. [30]
N: Now listen and answer questions 6 to 10.
G: Now, a few things about today. The steam train ride normally leaves at eleven o'clock, but this morning our engineers are repairing part of the track, so today the first ride will be at half past twelve. There's another one at a quarter past two, but that one is usually full.
G: Many of you have asked whether you can stand on the footplate, which is where the driver works. Visitors under sixteen are welcome to do that, as long as they're with an adult. You don't need a special ticket.
G: There's something new this year, too. We've opened a driving simulator. You wear a virtual reality headset and drive a steam engine along a real route from the nineteen-twenties. It's in the engine shed, and it's free.
G: You might be wondering who runs all this. Some people imagine we're all retired railway workers, but in fact only a few of us are. Most of our volunteers are students from the local college who are studying engineering. They get practical experience, and we get a lot of energy.
G: Just one last thing. Please remember that we're open every day in summer, but we close completely in January for repairs. We're open on bank holidays, though, and on Mondays too. Right. Enjoy your visit!
N: That is the end of Part 2. You now have half a minute to check your answers. [30]
""",
  groups=[
    dict(type="map", q=(1, 5), title="Old Harbour Railway Museum", instr="Label the map below. Write the correct letter, A–H, next to questions 1–5.",
         svg=MAP3, options=list("ABCDEFGH"),
         items=[(1, "Gift shop"), (2, "Café"), (3, "Model railway room"), (4, "Picnic area"), (5, "Signal box")]),
    dict(type="mcq", q=(6, 10), instr="Choose the correct letter, A, B or C.", items=[
      (6, "Today, the first steam train ride leaves at", ["11.00.", "12.30.", "2.15."]),
      (7, "Visitors under sixteen who want to stand on the footplate", ["are not allowed to.", "must be with an adult.", "need a special ticket."]),
      (8, "What is new at the museum this year?", ["a restaurant", "a virtual reality simulator", "evening tours"]),
      (9, "Most of the museum's volunteers are", ["retired railway workers.", "engineering students.", "local teachers."]),
      (10, "The museum is closed", ["on Mondays.", "on bank holidays.", "in January."]),
    ]),
  ],
  answers={
    1: ("B", "Directly opposite the ticket office, on the right as you come in, is the gift shop"),
    2: ("G", "Just to the left of the platform, there's our café"),
    3: ("D", "on the right-hand side, you'll see a small building just in front of the engine shed"),
    4: ("F", "The picnic area is on the far side of the pond, right next to the fence"),
    5: ("H", "It's right behind the shed, on the far side"),
    6: ("B", "today the first ride will be at half past twelve"),
    7: ("B", "as long as they're with an adult"),
    8: ("B", "You wear a virtual reality headset"),
    9: ("B", "Most of our volunteers are students from the local college who are studying engineering"),
    10: ("C", "we close completely in January"),
  },
  glossary=[
    ("volunteer", "волонтёр", "I'm one of the volunteers here."),
    ("leaflet", "листовка, буклет", "Have a look at the map in your leaflet."),
    ("directly opposite", "прямо напротив", "Directly opposite the ticket office is the gift shop."),
    ("halfway up", "на полпути (вверх)", "Halfway up the main path, you'll see a small building."),
    ("on the far side of", "на дальней стороне", "The picnic area is on the far side of the pond."),
    ("track", "железнодорожный путь", "Our engineers are repairing part of the track."),
    ("as long as", "при условии, что", "They are welcome, as long as they're with an adult."),
    ("bank holiday", "государственный праздник (выходной в Британии)", "We're open on bank holidays."),
  ])

# ---------------------------------------------------------------- 4
T(id="strength-club", n=4, part=1, week=5, title="Joining a strength club", titleRu="Запись в клуб пауэрлифтинга",
  topicRu="Хобби и спорт", kindRu="Телефонный разговор",
  about="Девушка звонит в спортивный клуб, чтобы узнать про абонемент и занятия пауэрлифтингом для начинающих.",
  speakers={"N": ("Narrator", "af_heart"), "R": ("Receptionist", "am_puck"), "C": ("Anna", "af_nicole")},
  script="""
N: Part 1. You will hear a woman phoning a sports club to ask about membership. First, you have some time to look at questions 1 to 5. [30]
N: Now listen carefully and answer questions 1 to 5.
R: Ironworks Strength Club, Sam speaking.
C: Hi, Sam. I've just moved to the area, and I'm interested in joining. I've done some weight training before, but I'd like to try powerlifting properly.
R: Great, you're in the right place. Let me tell you about membership. The minimum is three months. People used to be able to join for one month, but we stopped that last year.
C: Three months is fine. How much is it?
R: It's thirty-two pounds a month. There's also a joining fee of ten pounds, but that's only paid once.
C: OK. And do I need some kind of introduction before I start?
R: Yes, everyone has an induction session with one of our coaches. We do them on Wednesday evenings and Saturday mornings, but Wednesday is fully booked for the next few weeks, so it would have to be Saturday.
C: Saturday's good for me.
R: Your coach would be Jo Brennan. She's a former national champion.
C: Sorry, what was the surname?
R: Brennan. B, R, E, double N, A, N.
C: Brennan. Got it. Is there anything I should bring?
R: Just normal gym clothes, and shoes with a flat sole. Running shoes are too soft for heavy lifting, so please don't wear those.
C: Flat shoes. I think I've got some.
N: Before the conversation continues, you have some time to look at questions 6 to 10. [30]
N: Now listen and answer questions 6 to 10.
C: Could you tell me a bit about the beginners' class?
R: Sure. It's twice a week, and we keep the group small. The maximum is eight people, so the coach can watch everyone's technique.
C: That sounds good. Do members ever compete?
R: Some do. We don't do anything in the summer, but we have our own club competition every November. It's very friendly, and lots of beginners take part.
C: Maybe one day! What about other facilities? Is there a sauna?
R: There is, but it costs a little extra. The changing rooms have lockers, which are free, but you'll need to bring your own padlock.
C: Right. And can I try a session before I pay for three months?
R: Yes, you can have one free trial. Just bring some photo ID and a completed health form. You can download the form from our website.
C: A health form. OK. Last question. Is there any way to make it cheaper?
R: There's no student discount, I'm afraid, but if you pay annually, for the whole year at once, you get two months free.
C: That's worth thinking about. Thanks, Sam, you've been really helpful.
N: That is the end of Part 1. You now have half a minute to check your answers. [30]
""",
  groups=[
    dict(type="notes", q=(1, 5), title="Ironworks Strength Club",
         instr="Complete the notes below. Write ONE WORD AND/OR A NUMBER for each answer.",
         body="""# Membership
- Minimum length: {1} months
- Cost: £{2} per month (+ £10 joining fee)
# Induction
- Day: {3} morning
- Coach: Jo {4}
- Bring gym clothes and shoes with a {5} sole"""),
    dict(type="notes", q=(6, 10), title="Other information",
         instr="Complete the notes below. Write NO MORE THAN TWO WORDS AND/OR A NUMBER for each answer.",
         body="""- Beginners' class: maximum of {6} people
- Club competition: every {7}
- Lockers are free, but bring a {8}
- Free trial: bring photo ID and a {9}
- Two months free if you pay {10}"""),
  ],
  answers={
    1: (["3", "three"], "The minimum is three months"),
    2: (["32", "thirty-two", "32.00"], "It's thirty-two pounds a month"),
    3: (["Saturday"], "so it would have to be Saturday"),
    4: (["Brennan"], "B, R, E, double N, A, N", True),
    5: (["flat"], "shoes with a flat sole"),
    6: (["8", "eight"], "The maximum is eight people"),
    7: (["November"], "we have our own club competition every November"),
    8: (["padlock", "lock"], "you'll need to bring your own padlock"),
    9: (["health form", "completed health form"], "a completed health form"),
    10: (["annually", "yearly", "for the year", "for a year", "every year", "for the whole year"], "if you pay annually"),
  },
  glossary=[
    ("membership", "членство, абонемент", "I'd like to ask about membership."),
    ("joining fee", "вступительный взнос", "There's also a joining fee of ten pounds."),
    ("induction", "вводное занятие, инструктаж", "Everyone has an induction session with one of our coaches."),
    ("fully booked", "всё занято, мест нет", "Wednesday is fully booked for the next few weeks."),
    ("former", "бывший", "She's a former national champion."),
    ("sole", "подошва", "Shoes with a flat sole."),
    ("take part", "участвовать", "Lots of beginners take part."),
    ("padlock", "навесной замок", "You'll need to bring your own padlock."),
  ])
