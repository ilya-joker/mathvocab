ARTICLES = []
def A(**k): ARTICLES.append(k)

A(id="blue-sky", title="Why Is the Sky Blue and the Sunset Red?", topic="Science", topicRu="Наука", emoji="🌅",
text="""It is one of the first scientific questions that children ask, and many adults still find it hard to answer: why is the sky blue? The answer involves the nature of light, the size of molecules and a little bit of mathematics.

Sunlight looks white, but it is actually a mixture of all the colours of the rainbow. Each colour corresponds to a different wavelength. Red light has the longest wavelength that we can see, and violet and blue have the shortest. When sunlight enters the atmosphere, it collides with the tiny molecules of nitrogen and oxygen that make up the air. These molecules scatter the light, sending it off in all directions.

The key point is that this scattering is not equal for all colours. In the nineteenth century, the British physicist Lord Rayleigh showed that the amount of scattering depends very strongly on wavelength: it is proportional to one over the wavelength to the fourth power. Because blue light has a wavelength roughly two thirds of that of red light, it is scattered several times more. So wherever you look in the sky, you see blue light that has been bounced towards you by the air.

You might reasonably ask why the sky is not violet, since violet light is scattered even more than blue. There are several reasons. The Sun emits less violet light than blue in the first place, some of it is absorbed high in the atmosphere, and our eyes are much more sensitive to blue. The combination of these factors makes the sky appear blue to us.

Sunsets work on the same principle. When the Sun is low on the horizon, its light has to travel through a much thicker layer of atmosphere before it reaches your eyes. Along the way, most of the blue light is scattered out of the beam, leaving mainly the longer wavelengths: yellow, orange and red. Dust, smoke and tiny water droplets can make the effect even stronger, which is why sunsets after a volcanic eruption or a forest fire can be spectacular.

The same physics explains why clouds are white. The water droplets in clouds are much larger than air molecules, and they scatter all wavelengths more or less equally. When all the colours are mixed together, the result is white.

Next time you watch a sunset, you can enjoy it as both a beautiful view and an elegant piece of physics. The colours are a direct consequence of a simple mathematical law.""",
glossary=[
("involve", ["involves"], "включать, затрагивать", "to include something as a necessary part", "The answer involves some simple mathematics.", "Для ответа нужно немного простой математики."),
("correspond to", ["corresponds to"], "соответствовать", "to match or be equal to something", "Each colour corresponds to a different wavelength.", "Каждый цвет соответствует своей длине волны."),
("wavelength", ["wavelength"], "длина волны", "the distance between two waves of light or sound", "Red light has a long wavelength.", "У красного света большая длина волны."),
("collide with", ["collides with"], "сталкиваться с", "to hit something while moving", "Light collides with molecules in the air.", "Свет сталкивается с молекулами воздуха."),
("scatter", ["scatter"], "рассеивать", "to send something in many different directions", "Air molecules scatter blue light.", "Молекулы воздуха рассеивают синий свет."),
("proportional to", ["proportional to"], "пропорционально", "changing at the same rate as something else", "The force is proportional to the mass.", "Сила пропорциональна массе."),
("in the first place", ["in the first place"], "изначально, прежде всего", "from the beginning; before anything else happens", "The Sun emits less violet light in the first place.", "Солнце изначально испускает меньше фиолетового света."),
("absorb", ["absorbed"], "поглощать", "to take in a liquid, gas, light or heat", "Some light is absorbed by the atmosphere.", "Часть света поглощается атмосферой."),
("sensitive", ["sensitive"], "чувствительный", "able to notice very small changes", "Our eyes are more sensitive to blue than to violet.", "Наши глаза чувствительнее к синему, чем к фиолетовому."),
("spectacular", ["spectacular"], "впечатляющий, захватывающий", "extremely impressive to look at", "The sunset over the sea was spectacular.", "Закат над морем был впечатляющим."),
("more or less", ["more or less"], "более или менее, примерно", "almost; approximately", "The two methods give more or less the same answer.", "Два метода дают примерно один и тот же ответ."),
("consequence", ["consequence"], "следствие", "a result of a particular action or situation", "This is a direct consequence of the law.", "Это прямое следствие закона."),
],
questions=[
("What happens when sunlight meets air molecules?", ["It is completely absorbed", "It is scattered in all directions", "It turns white"], 1, "These molecules scatter the light."),
("Why is blue light scattered more than red?", ["Scattering depends very strongly on wavelength, and blue's is shorter", "Blue light is brighter", "Red light travels faster"], 0, "proportional to one over the wavelength to the fourth power."),
("Which is NOT given as a reason why the sky is not violet?", ["Our eyes are more sensitive to blue", "The Sun emits less violet light", "Violet light is scattered less than blue"], 2, "Фиолетовый, наоборот, рассеивается сильнее, чем синий."),
("Why are sunsets red?", ["The Sun becomes colder in the evening", "Light passes through more atmosphere, losing most of its blue", "Clouds reflect red light"], 1, "travel through a much thicker layer of atmosphere ... most of the blue light is scattered out."),
("Why are clouds white?", ["Large droplets scatter all colours more or less equally", "Clouds are made of ice", "Clouds absorb blue light"], 0, "scatter all wavelengths more or less equally."),
])

A(id="protege-effect", title="Want to Learn Something? Teach It", topic="Psychology of learning", topicRu="Психология обучения", emoji="🧑‍🏫",
text="""Many teachers say that they only truly understood their subject when they started teaching it. This is not just a modest remark. Psychologists have studied the phenomenon and given it a name: the protégé effect. People who learn material in order to teach it to someone else tend to understand it more deeply and remember it longer than people who learn it just for a test.

In one well-known type of experiment, students are divided into two groups and given the same text to study. One group is told they will be tested on it. The other is told they will have to teach it to another student. In fact, neither group ends up teaching anyone, and everyone takes the same test. Even so, the students who expected to teach usually do better. Simply preparing to explain something changes the way we process information.

Why does this happen? When you expect to teach, you naturally start to organise the material. You look for the main ideas, think about how they connect and try to predict what questions a learner might ask. This kind of active, structured processing is exactly what helps information move into long-term memory. In contrast, a student preparing only for a test often relies on rereading and highlighting, which feels productive but leads to shallow learning.

Actually explaining the material brings further benefits. When you try to put an idea into your own words, gaps in your understanding become obvious very quickly. You may realise halfway through an explanation that you cannot justify a step you thought you understood. This uncomfortable moment is valuable, because it shows you exactly what you need to study again. The physicist Richard Feynman was famous for a similar method: if you cannot explain something in simple language, you do not really understand it.

There is also an emotional side. Feeling responsible for someone else's learning can increase motivation. Researchers have found that students sometimes work harder to teach a virtual character in a computer program than they do to learn for themselves.

The good news is that you do not need a real class to use this effect. You can explain a grammar rule out loud to an imaginary student, record a short video, or write a summary as if it were for a younger learner. For someone learning English, this has a double benefit. You strengthen your understanding of the topic and, at the same time, practise speaking or writing in the language. In other words, teaching is one of the best ways to learn.""",
glossary=[
("modest", ["modest"], "скромный", "not talking much about your own abilities or achievements", "He gave a modest answer about his success.", "Он скромно ответил о своём успехе."),
("phenomenon", ["phenomenon"], "явление", "something that exists or happens, especially something unusual", "Scientists have studied this phenomenon for years.", "Учёные годами изучают это явление."),
("tend to", ["tend to"], "иметь тенденцию, как правило", "to usually do something or be likely to do something", "Students tend to forget formulas they do not use.", "Ученики, как правило, забывают формулы, которыми не пользуются."),
("end up", ["ends up"], "в итоге оказаться, закончить тем, что", "to finally be in a particular situation", "He ends up explaining the rule to the whole class.", "В итоге он объясняет правило всему классу."),
("process", ["process"], "обрабатывать (информацию)", "to deal with information by thinking about it", "The brain needs time to process new information.", "Мозгу нужно время, чтобы обработать новую информацию."),
("in contrast", ["in contrast"], "напротив, в отличие от этого", "used to show a difference between two things", "In contrast, the second group did much worse.", "Напротив, вторая группа справилась намного хуже."),
("shallow", ["shallow"], "поверхностный", "not showing serious or deep understanding", "Rereading often leads to shallow learning.", "Перечитывание часто ведёт к поверхностному обучению."),
("gap", ["gaps"], "пробел", "a piece of knowledge that is missing", "The test showed several gaps in my grammar.", "Тест показал несколько пробелов в моей грамматике."),
("justify", ["justify"], "обосновать", "to give a good reason for something", "Can you justify this step in the proof?", "Можешь обосновать этот шаг в доказательстве?"),
("valuable", ["valuable"], "ценный", "very useful or important", "Mistakes are valuable if you learn from them.", "Ошибки ценны, если на них учиться."),
("motivation", ["motivation"], "мотивация", "the wish or enthusiasm to do something", "Teaching others can increase your motivation.", "Обучение других может повысить твою мотивацию."),
("out loud", ["out loud"], "вслух", "in a voice that other people can hear", "Explain the rule out loud to yourself.", "Объясни правило себе вслух."),
],
questions=[
("What is the protégé effect?", ["Learning in order to teach helps you understand and remember better", "Teachers learn faster than students", "Students learn best from older students"], 0, "People who learn material in order to teach it ... understand it more deeply and remember it longer."),
("What is surprising about the experiment described?", ["Nobody actually teaches, but the group expecting to teach still does better", "The test group did better", "Both groups taught each other"], 0, "neither group ends up teaching anyone ... the students who expected to teach usually do better."),
("Why do rereading and highlighting lead to shallow learning?", ["They take too much time", "They feel productive but do not involve active, structured processing", "They are only useful for maths"], 1, "feels productive but leads to shallow learning."),
("What is valuable about failing to explain a step?", ["It shows exactly what you need to study again", "It makes the learner feel better", "It proves the topic is too difficult"], 0, "it shows you exactly what you need to study again."),
("How can an English learner use this effect without a class?", ["By explaining a rule out loud to an imaginary student", "By only doing tests", "By rereading the textbook"], 0, "explain a grammar rule out loud to an imaginary student."),
])

A(id="sleep-protein", title="Sleep, Protein and the Science of Recovery", topic="Sports science", topicRu="Спорт и питание", emoji="🥩",
text="""Ask a group of lifters about recovery and you will probably hear about expensive supplements, special drinks and complicated eating schedules. Ask a sports scientist, and the answer is likely to be much less exciting but far more effective: eat enough protein, eat enough in general, and sleep well.

Let us start with protein. Muscles are built from proteins, and training causes tiny amounts of damage that the body repairs and reinforces. To do this, it needs a steady supply of amino acids, the building blocks of protein. Research suggests that people who train with weights benefit from eating roughly 1.6 grams of protein per kilogram of body weight per day, although some may benefit from a little more. For a lifter weighing 80 kilograms, that means about 130 grams per day, which is easier to reach if it is spread across three or four meals.

Contrary to popular belief, timing is less important than the total amount. The idea that you must drink a protein shake within thirty minutes after training, or the workout is wasted, has been largely abandoned. Eating a decent meal within a few hours is perfectly sufficient for most people.

Protein alone is not enough, however. If you consistently eat fewer calories than you burn, your body has limited resources for building new tissue. This is why lifters who are trying to lose fat often find it hard to set personal records at the same time. Carbohydrates are also useful, because they refill the energy stores in your muscles and help you train hard in the next session.

Now for the most underrated factor: sleep. During deep sleep, the body releases growth hormone and carries out much of its repair work. Studies on athletes have shown that sleep deprivation reduces strength, slows reaction time and makes training feel harder. In one study, basketball players who extended their sleep to around ten hours a night became faster and more accurate. Lack of sleep also affects appetite, making unhealthy food more tempting.

Most adults need seven to nine hours of sleep, and athletes may need more. Simple habits help: going to bed at a consistent time, keeping the bedroom dark and cool, and avoiding screens and caffeine late in the evening.

None of this sounds revolutionary, and that is exactly the point. There is no secret trick. The lifters who make steady progress over many years are usually the ones who get the basics right, day after day.""",
glossary=[
("supplement", ["supplements"], "пищевая добавка", "something you eat or drink in addition to your normal food to improve health", "Many athletes spend too much money on supplements.", "Многие спортсмены тратят слишком много денег на добавки."),
("reinforce", ["reinforces"], "укреплять", "to make something stronger", "Training reinforces the muscles over time.", "Тренировки со временем укрепляют мышцы."),
("steady", ["steady"], "постоянный, равномерный", "happening at a regular rate, without stopping", "The body needs a steady supply of protein.", "Организму нужно постоянное поступление белка."),
("benefit from", ["benefit from"], "извлекать пользу из", "to get an advantage from something", "Most students benefit from regular revision.", "Большинству учеников регулярное повторение идёт на пользу."),
("contrary to popular belief", ["contrary to popular belief"], "вопреки распространённому мнению", "different from what most people think", "Contrary to popular belief, timing is not very important.", "Вопреки распространённому мнению, время приёма не очень важно."),
("abandon", ["abandoned"], "отказаться от, бросить", "to stop doing or believing something", "The old theory has been abandoned.", "От старой теории отказались."),
("sufficient", ["sufficient"], "достаточный", "enough for a particular purpose", "One meal after training is sufficient.", "Одного приёма пищи после тренировки достаточно."),
("consistently", ["consistently"], "постоянно, стабильно", "always in the same way", "She consistently gets the highest marks.", "Она стабильно получает самые высокие оценки."),
("underrated", ["underrated"], "недооценённый", "better or more important than people think", "Sleep is the most underrated part of training.", "Сон — самая недооценённая часть тренировок."),
("sleep deprivation", ["sleep deprivation"], "недосыпание", "not getting enough sleep", "Sleep deprivation reduces strength and focus.", "Недосыпание снижает силу и концентрацию."),
("tempting", ["tempting"], "соблазнительный", "making you want to do or have something, even if it is not good for you", "Fast food is tempting when you are tired.", "Фастфуд соблазнителен, когда ты устал."),
("get the basics right", ["get the basics right"], "делать правильно основы", "to do the simple but important things correctly", "To make progress, you have to get the basics right.", "Чтобы прогрессировать, нужно как следует освоить основы."),
],
questions=[
("What does a sports scientist say is most important for recovery?", ["Expensive supplements", "Enough protein, enough food and good sleep", "Special drinks after training"], 1, "eat enough protein, eat enough in general, and sleep well."),
("About how much protein per day would an 80 kg lifter need, according to the text?", ["About 80 grams", "About 130 grams", "About 200 grams"], 1, "For a lifter weighing 80 kilograms, that means about 130 grams per day."),
("What does the text say about drinking a shake within thirty minutes after training?", ["It is essential", "The idea has been largely abandoned", "It doubles muscle growth"], 1, "has been largely abandoned."),
("Why is it hard to set records while losing fat?", ["Protein stops working", "The body has limited resources when you eat fewer calories than you burn", "Carbohydrates are not allowed"], 1, "limited resources for building new tissue."),
("What happened to the basketball players who slept longer?", ["They became faster and more accurate", "They gained weight", "Nothing changed"], 0, "became faster and more accurate."),
])

A(id="slow-travel", title="Slow Travel: Seeing More by Doing Less", topic="Travel", topicRu="Путешествия", emoji="🧳",
text="""Many people return from holiday more exhausted than when they left. They have visited six cities in ten days, spent hours in queues and trains, and taken hundreds of photos of famous buildings they barely had time to look at. In response to this, a growing number of travellers are choosing a different approach, often called slow travel.

The idea is simple: instead of trying to see as much as possible, you spend more time in fewer places. Rather than rushing through a country, you might rent a flat in one town for two weeks and explore it at a relaxed pace. You shop at the local market, find a favourite café and walk through neighbourhoods that are not mentioned in guidebooks.

Supporters of slow travel argue that it leads to deeper experiences. When you stay in one place long enough, routines begin to form. The person at the bakery starts to recognise you. You notice how the town changes between a weekday morning and a Sunday evening. These small moments often turn out to be the most memorable part of a trip, much more than the crowded tourist sights.

There are practical advantages, too. Moving from place to place is tiring and expensive. Every new destination means packing, travelling and finding your way around. By staying longer, you save money on transport, and longer rentals are often cheaper per night than hotels. Slow travel can also be better for the environment, especially if it replaces several short flights with a single train journey.

For language learners, slow travel offers a particular opportunity. A short visit rarely gives you the chance to have real conversations. But if you stay for a couple of weeks, you will need to deal with everyday situations: asking a neighbour for advice, explaining a problem to a landlord or chatting with a shop assistant. These are exactly the kinds of interactions that build confidence in a foreign language. Some travellers even combine their trip with a short language course or volunteer work.

Of course, slow travel is not for everyone. If you only have a few days off a year, you may prefer to see the highlights quickly. And some people simply enjoy the energy of constant movement. But even a small change can make a difference. Next time you plan a trip, try removing one destination from your list and spending the extra time simply living somewhere. You may find that you come home with fewer photos but far better memories.""",
glossary=[
("exhausted", ["exhausted"], "измученный, обессиленный", "extremely tired", "After the exam I felt completely exhausted.", "После экзамена я чувствовал себя полностью обессиленным."),
("barely", ["barely"], "едва, почти не", "only just; almost not", "I barely had time to look at the paintings.", "У меня почти не было времени посмотреть картины."),
("at a relaxed pace", ["at a relaxed pace"], "в спокойном темпе", "slowly, without hurrying", "We explored the town at a relaxed pace.", "Мы исследовали город в спокойном темпе."),
("argue", ["argue"], "утверждать, доказывать", "to give reasons why you think something is true", "Experts argue that slow learning is more effective.", "Эксперты утверждают, что медленное обучение эффективнее."),
("turn out", ["turn out"], "оказываться", "to happen in a particular way, or to be discovered to be", "Small moments often turn out to be the best.", "Лучшими часто оказываются мелкие, незаметные моменты."),
("memorable", ["memorable"], "запоминающийся", "likely to be remembered because it is special", "It was the most memorable trip of my life.", "Это была самая запоминающаяся поездка в моей жизни."),
("destination", ["destination"], "пункт назначения", "the place someone is travelling to", "Rome was our final destination.", "Рим был нашим конечным пунктом назначения."),
("find your way around", ["finding your way around"], "ориентироваться", "to learn where things are in a new place", "Finding your way around a new city takes time.", "Чтобы научиться ориентироваться в новом городе, нужно время."),
("deal with", ["deal with"], "справляться с, иметь дело с", "to take action to solve a problem or handle a situation", "You will have to deal with everyday problems in English.", "Тебе придётся справляться с бытовыми проблемами на английском."),
("landlord", ["landlord"], "арендодатель", "a person who rents a flat or house to someone", "I called the landlord about the broken heater.", "Я позвонил арендодателю насчёт сломанного обогревателя."),
("highlight", ["highlights"], "самое интересное, главные моменты", "the most important or exciting part of something", "We only had time for the highlights of the city.", "У нас было время только на самое интересное в городе."),
("make a difference", ["make a difference"], "иметь значение, менять ситуацию", "to have an important effect", "Even ten minutes a day can make a difference.", "Даже десять минут в день могут изменить ситуацию."),
],
questions=[
("What problem does the first paragraph describe?", ["Holidays that are too short", "People coming back from holiday more tired than before", "Expensive hotels"], 1, "return from holiday more exhausted than when they left."),
("What is the main idea of slow travel?", ["Travelling only by train", "Spending more time in fewer places", "Avoiding all tourist sights"], 1, "you spend more time in fewer places."),
("Which is given as a practical advantage?", ["Longer rentals are often cheaper per night", "Hotels give discounts to slow travellers", "You do not need to pack"], 0, "longer rentals are often cheaper per night than hotels."),
("Why is slow travel useful for language learners?", ["It forces them to have real everyday conversations", "Tourist guides speak slowly", "It includes a free language course"], 0, "you will need to deal with everyday situations."),
("What does the writer suggest at the end?", ["Always travel for a month", "Remove one destination and spend the time living somewhere", "Stop taking photos"], 1, "try removing one destination from your list."),
])

A(id="cliffhanger", title="The Art of the Cliffhanger", topic="TV series", topicRu="Сериалы", emoji="📺",
text="""You promise yourself that this will be the last episode tonight. Then, in the final minute, a character opens a door, gasps, and the screen goes black. Before you know it, it is two in the morning and you have watched three more episodes. If this sounds familiar, you have experienced the power of the cliffhanger.

The term itself comes from the nineteenth century, when novels were often published in instalments in magazines. In one famous serial by Thomas Hardy, a character is literally left hanging from a cliff at the end of a chapter. Readers had to wait for the next issue to find out whether he survived. Writers quickly realised that an unresolved ending was the best way to make sure people bought the next magazine.

Psychologists have a possible explanation for why cliffhangers work so well. In the 1920s, the Soviet psychologist Bluma Zeigarnik noticed that waiters remembered unpaid orders in great detail but forgot them as soon as they had been paid. Her experiments suggested that people remember unfinished tasks better than finished ones. An incomplete story creates a kind of mental tension that we want to resolve. This idea is now known as the Zeigarnik effect, although later research has shown that it is not as strong or as universal as was once thought.

Television writers use several kinds of cliffhangers. The most obvious is physical danger: a hero in a burning building or a car going off a road. Others are emotional, such as a sudden confession or a betrayal. Some of the most effective are revelations that change everything we thought we knew, forcing us to reinterpret earlier episodes.

The rise of streaming services has changed the way cliffhangers are used. When a new episode came out only once a week, a cliffhanger had to keep the audience thinking for seven days. Now that whole seasons are often released at once, the next episode starts automatically within seconds. Some critics argue that this has made writers rely on cheap tricks, ending every episode with a shock simply to keep viewers watching.

Used well, however, a cliffhanger is not a trick but a promise. It tells the audience that the story matters and that the answer will be worth waiting for. The danger comes when writers fail to keep that promise. Viewers will forgive almost anything except a cliffhanger that leads nowhere. So the next time you find yourself clicking "next episode" at midnight, remember that you are part of a storytelling tradition that is more than 150 years old.""",
glossary=[
("gasp", ["gasps"], "ахнуть, задохнуться (от удивления)", "to breathe in suddenly because you are surprised or shocked", "She gasps when she sees the letter.", "Она ахает, когда видит письмо."),
("before you know it", ["before you know it"], "не успеешь оглянуться", "very soon; very quickly", "Before you know it, the holidays will be over.", "Не успеешь оглянуться, как каникулы закончатся."),
("instalment", ["instalments"], "выпуск, часть (публикуемая частями)", "one of the parts of a story published or broadcast separately", "The novel was published in weekly instalments.", "Роман публиковался еженедельными выпусками."),
("literally", ["literally"], "буквально", "in the real or basic sense of a word", "He was literally hanging from a cliff.", "Он буквально висел на краю обрыва."),
("unresolved", ["unresolved"], "нерешённый, незавершённый", "not yet settled or answered", "The episode ended with an unresolved question.", "Серия закончилась нерешённым вопросом."),
("tension", ["tension"], "напряжение", "a feeling of nervousness or excitement before something happens", "The music increases the tension.", "Музыка усиливает напряжение."),
("confession", ["confession"], "признание", "a statement in which someone admits something", "Her confession shocked everyone.", "Её признание всех потрясло."),
("betrayal", ["betrayal"], "предательство", "the act of not being loyal to someone who trusts you", "The story is about friendship and betrayal.", "Эта история о дружбе и предательстве."),
("revelation", ["revelations"], "откровение, неожиданное открытие", "a surprising fact that is made known", "The final episode was full of revelations.", "Последняя серия была полна неожиданных открытий."),
("reinterpret", ["reinterpret"], "переосмыслить", "to understand something in a new or different way", "The ending made me reinterpret the whole series.", "Финал заставил меня переосмыслить весь сериал."),
("release", ["released"], "выпускать (фильм, сериал)", "to make a film, series or product available to the public", "All the episodes were released on the same day.", "Все серии были выпущены в один день."),
("lead nowhere", ["leads nowhere"], "ни к чему не вести", "to have no useful result", "A plot that leads nowhere disappoints viewers.", "Сюжет, который ни к чему не ведёт, разочаровывает зрителей."),
],
questions=[
("Where does the term 'cliffhanger' come from?", ["A TV show from the 1950s", "A serialised novel in which a character hangs from a cliff", "A mountain-climbing film"], 1, "In one famous serial by Thomas Hardy, a character is literally left hanging from a cliff."),
("What did Bluma Zeigarnik notice about waiters?", ["They forgot unpaid orders", "They remembered unpaid orders but forgot paid ones", "They remembered every order for days"], 1, "remembered unpaid orders in great detail but forgot them as soon as they had been paid."),
("What does later research say about the Zeigarnik effect?", ["It is stronger than first thought", "It is not as strong or universal as once thought", "It does not exist at all"], 1, "not as strong or as universal as was once thought."),
("How has streaming changed cliffhangers, according to critics?", ["Writers rely more on cheap shocks", "Cliffhangers have disappeared", "Episodes have become longer"], 0, "made writers rely on cheap tricks."),
("What will viewers NOT forgive?", ["A slow first episode", "A cliffhanger that leads nowhere", "A long wait between seasons"], 1, "except a cliffhanger that leads nowhere."),
])

A(id="manga-world", title="How Manga Won Readers Around the World", topic="Manga", topicRu="Манга", emoji="📚",
text="""Walk into a bookshop in Paris, São Paulo or Moscow today, and you will probably find a whole section devoted to manga, Japanese comics that are read from right to left. A few decades ago, few people outside Japan had heard of them. Now they are a global phenomenon, and in some countries they outsell local comics by a wide margin.

Manga as we know it took shape after the Second World War. The most influential figure was Osamu Tezuka, often called "the god of manga". Inspired partly by American animated films, he used techniques borrowed from cinema: close-ups, unusual angles and sequences of panels that slowed down or sped up the action. His stories, such as Astro Boy, dealt with serious themes like war, discrimination and what it means to be human, showing that comics did not have to be just for children.

One reason for manga's success is the way it is produced. Most series first appear in weekly or monthly magazines, each containing chapters from many different stories. Readers vote for their favourites, and unpopular series can be cancelled within months. This system is brutal for artists, who often work under enormous pressure with small teams of assistants, but it means that only the stories readers really love survive. Popular chapters are later collected into volumes, and the most successful series are adapted into anime, films and games.

Another strength is variety. In many Western countries, comics were for a long time dominated by superheroes. Manga, by contrast, covers almost every imaginable subject: sport, cooking, history, romance, horror, office life and even board games. There are long-running series about volleyball, about a young chef, and about a boy who becomes obsessed with the game of Go. Whatever your interests, there is likely to be a manga about them.

The internet played a major role in the global spread. Fans translated chapters themselves and shared them online, often within days of their release in Japan. Although this was unofficial, it created a huge international audience. Publishers eventually responded by releasing official translations much faster, sometimes on the same day as the Japanese edition.

For learners of English, manga can be surprisingly useful. Official English translations use natural, conversational language, and the pictures help you understand words you do not know. Because each chapter is short, it is easy to read a little every day. And if you choose a story you genuinely care about, you will want to find out what happens next, which is the best motivation any reader can have.""",
glossary=[
("devoted to", ["devoted to"], "посвящённый", "used only for a particular purpose or subject", "There is a whole section devoted to manga.", "Там целый раздел, посвящённый манге."),
("outsell", ["outsell"], "продаваться лучше", "to be sold in larger quantities than something else", "Manga outsell local comics in some countries.", "В некоторых странах манга продаётся лучше местных комиксов."),
("take shape", ["took shape"], "оформиться, принять форму", "to develop and become more clear or definite", "The plan took shape over several months.", "План оформился за несколько месяцев."),
("influential", ["influential"], "влиятельный", "having a lot of influence on people or events", "He was the most influential artist of his time.", "Он был самым влиятельным художником своего времени."),
("discrimination", ["discrimination"], "дискриминация", "unfair treatment of people because of their race, sex, age, etc.", "The story deals with discrimination and war.", "История затрагивает дискриминацию и войну."),
("cancel", ["cancelled"], "отменить, закрыть", "to decide that something will not continue or happen", "The series was cancelled after ten chapters.", "Серию закрыли после десяти глав."),
("brutal", ["brutal"], "жестокий, беспощадный", "very harsh and unpleasant", "The competition is brutal.", "Конкуренция беспощадная."),
("adapt", ["adapted into"], "адаптировать, экранизировать", "to change a book or story so it can be made into a film, series, etc.", "The manga was adapted into an anime.", "Мангу экранизировали в виде аниме."),
("be dominated by", ["dominated by"], "находиться под преобладанием", "to be mostly controlled or filled by something", "The market was dominated by superheroes.", "На рынке преобладали супергерои."),
("obsessed with", ["obsessed with"], "одержимый", "thinking about something all the time", "He became obsessed with the game of Go.", "Он стал одержим игрой го."),
("spread", ["spread"], "распространение", "the growth of something so that it affects a larger area or more people", "The internet helped the spread of manga.", "Интернет помог распространению манги."),
("genuinely", ["genuinely"], "искренне, по-настоящему", "really; truly", "Choose a book you genuinely care about.", "Выбери книгу, которая тебе по-настоящему интересна."),
],
questions=[
("Why is Osamu Tezuka important?", ["He invented reading from right to left", "He shaped modern manga, using cinema techniques and serious themes", "He founded the first manga magazine in the US"], 1, "used techniques borrowed from cinema ... dealt with serious themes."),
("How do magazines decide which series continue?", ["Readers vote, and unpopular series can be cancelled", "Editors choose randomly", "Artists decide themselves"], 0, "Readers vote for their favourites, and unpopular series can be cancelled."),
("What does the writer say about the variety of manga?", ["It is mostly about superheroes", "It covers almost every imaginable subject", "It is only for children"], 1, "covers almost every imaginable subject."),
("How did publishers respond to fan translations?", ["They took legal action only", "They released official translations much faster", "They stopped publishing abroad"], 1, "releasing official translations much faster."),
("Why can manga help English learners?", ["The pictures help understanding and chapters are short", "They use very formal English", "They come with grammar exercises"], 0, "the pictures help you understand words ... each chapter is short."),
])
