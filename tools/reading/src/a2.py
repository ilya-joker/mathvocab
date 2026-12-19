ARTICLES = []
def A(**k): ARTICLES.append(k)

A(id="primes", title="Why Prime Numbers Still Keep Their Secrets", topic="Maths", topicRu="Математика", emoji="🔢",
text="""Prime numbers are the numbers greater than one that can only be divided by one and by themselves: 2, 3, 5, 7, 11, 13 and so on. They are often described as the atoms of arithmetic, because every whole number greater than one can be written as a product of primes in exactly one way. Twelve, for example, is 2 × 2 × 3, and no other combination of primes will give you twelve.

People have been studying primes for more than two thousand years. Around 300 BC, Euclid proved that there are infinitely many of them. His argument is so elegant that it is still taught in schools today. Suppose there were only a finite list of primes. Multiply them all together and add one. The new number cannot be divided by any prime on the list, because it always leaves a remainder of one. So either it is a prime itself, or it is divisible by some prime missing from the list. Either way, the list was incomplete.

Yet despite this ancient result, primes remain mysterious. They seem to appear almost at random. Sometimes two primes are separated by only two, like 17 and 19, or 41 and 43. These pairs are called twin primes. Nobody has yet been able to prove whether there are infinitely many of them, although most mathematicians are convinced that there are. In 2013, an almost unknown mathematician named Yitang Zhang made a breakthrough by proving that there are infinitely many pairs of primes separated by less than seventy million. Within a year, other researchers had reduced that number to 246.

Another famous unsolved problem is the Goldbach conjecture, which states that every even number greater than two is the sum of two primes. It has been checked by computers for numbers up to an enormous size, and no exception has ever been found. Still, a check is not a proof, and the conjecture remains open after almost three hundred years.

Primes are not just a playground for pure mathematicians. Modern online security depends on them. When you pay for something on the internet, your data is often protected by methods based on a simple fact: multiplying two large primes is easy, but taking the result and finding the original primes is extremely hard.

So the next time you see a number like 91, ask yourself whether it is prime. (It isn't: it is 7 × 13.) You will be asking the same kind of question that has kept mathematicians busy for centuries.""",
glossary=[
("divide by", ["divided by"], "делить на", "to calculate how many times one number contains another", "Twelve can be divided by three.", "Двенадцать делится на три."),
("product", ["product"], "произведение", "the number you get when you multiply numbers together", "Every number is a product of primes.", "Любое число — произведение простых."),
("infinitely many", ["infinitely many"], "бесконечно много", "an unlimited number of", "Euclid proved that there are infinitely many primes.", "Евклид доказал, что простых чисел бесконечно много."),
("elegant", ["elegant"], "изящный", "clever and simple in an attractive way", "It is an elegant proof that fits in five lines.", "Это изящное доказательство, умещающееся в пять строк."),
("remainder", ["remainder"], "остаток", "the number left over when one number does not divide exactly into another", "Seven divided by two gives a remainder of one.", "При делении семи на два получается остаток один."),
("be convinced", ["are convinced"], "быть убеждённым", "to be completely sure that something is true", "Most experts are convinced that the conjecture is true.", "Большинство экспертов убеждены, что гипотеза верна."),
("breakthrough", ["breakthrough"], "прорыв", "an important discovery that helps solve a problem", "Her work was a breakthrough in number theory.", "Её работа стала прорывом в теории чисел."),
("conjecture", ["conjecture"], "гипотеза (математическая)", "a statement believed to be true but not yet proved", "The conjecture has not been proved yet.", "Гипотеза ещё не доказана."),
("exception", ["exception"], "исключение", "something that does not follow the general rule", "There is no exception to this rule.", "У этого правила нет исключений."),
("remain open", ["remains open"], "оставаться нерешённым", "to still not have an answer", "The question remains open after many years.", "Вопрос остаётся открытым уже много лет."),
("depend on", ["depends on"], "зависеть от", "to need something in order to exist or work", "Online security depends on prime numbers.", "Безопасность в интернете зависит от простых чисел."),
("keep somebody busy", ["kept mathematicians busy"], "занимать, не давать скучать", "to give someone a lot to do", "This problem has kept mathematicians busy for years.", "Эта задача годами занимала математиков."),
],
questions=[
("Why are primes called 'the atoms of arithmetic'?", ["They are very small", "Every whole number above one is a unique product of primes", "They were discovered by physicists"], 1, "every whole number greater than one can be written as a product of primes in exactly one way."),
("In Euclid's proof, why can the new number not be divided by any prime on the list?", ["It is always even", "It always leaves a remainder of one", "It is too large"], 1, "it always leaves a remainder of one."),
("What did Yitang Zhang prove?", ["There are infinitely many twin primes", "There are infinitely many prime pairs with a gap below seventy million", "The Goldbach conjecture"], 1, "infinitely many pairs ... separated by less than seventy million."),
("Why is the Goldbach conjecture still open?", ["Computers found an exception", "Checking many numbers is not a proof", "Nobody has tried to check it"], 1, "a check is not a proof."),
("Why are primes important for online security?", ["Finding the prime factors of a large product is very hard", "Primes are easy to guess", "Banks use only small primes"], 0, "multiplying is easy, but finding the original primes is extremely hard."),
])

A(id="zero-history", title="The Long Journey of Zero", topic="History of maths", topicRu="История математики", emoji="0️⃣",
text="""It is hard to imagine mathematics without zero. Yet for most of human history, people managed without it. The ancient Greeks, who produced brilliant geometry, had no symbol for zero, and the Romans had no way to write it at all. Try writing a number like 2025 in Roman numerals and you will notice that the empty place simply does not appear.

Zero actually has two different jobs, and they were invented separately. The first is as a placeholder. In our number system, the position of a digit tells you its value, so we need a way to show that a position is empty. Without a placeholder, 25, 205 and 250 would look the same. The Babylonians, more than two thousand years ago, began to leave a special mark in empty positions, but they used it only between other digits, never at the end of a number. Readers had to guess from the context.

The second job is much more radical: zero as a number in its own right, something you can add, subtract and multiply. This idea is usually credited to Indian mathematicians. In 628 AD, the astronomer Brahmagupta wrote down rules for calculating with zero, such as the fact that a number minus itself equals zero and that any number multiplied by zero gives zero. He struggled, however, with division by zero, a problem that still confuses students today.

From India, the decimal system with zero travelled to the Islamic world, where scholars such as al-Khwarizmi wrote about it in the ninth century. His name, by the way, gave us the word "algorithm". Several centuries later, the Italian mathematician Fibonacci introduced the system to Europe in a book published in 1202. He showed merchants how much easier it was to calculate with these new numerals than with Roman ones.

The reaction was not entirely positive. Some European cities actually banned the new numerals in official documents, partly because a zero could easily be changed into a six or a nine, making fraud easier. It took several hundred years before the system was fully accepted.

Once it was, however, the effect was enormous. Zero made modern arithmetic possible, and without it there would be no algebra, no calculus and no computers, which work entirely with zeros and ones. The next time you write a zero, remember that you are using one of the most powerful ideas humans have ever had.""",
glossary=[
("manage without", ["managed without"], "обходиться без", "to succeed in living or working without something", "People managed without zero for centuries.", "Люди веками обходились без нуля."),
("placeholder", ["placeholder"], "заполнитель, знак пустого места", "a symbol that marks a position which is empty", "In 205, the zero is a placeholder.", "В числе 205 ноль — знак пустого разряда."),
("radical", ["radical"], "радикальный, коренной", "new and very different from what existed before", "It was a radical idea for its time.", "Для своего времени это была радикальная идея."),
("in its own right", ["in its own right"], "сам по себе, самостоятельно", "because of its own qualities, not because of its link to something else", "Zero became a number in its own right.", "Ноль стал числом сам по себе."),
("be credited to", ["credited to"], "приписываться (кому-то)", "to be said to be the work of a particular person or group", "The idea is credited to Indian mathematicians.", "Эту идею приписывают индийским математикам."),
("struggle with", ["struggled"], "бороться с, с трудом справляться", "to find something very difficult", "Many students struggle with fractions.", "Многие ученики с трудом справляются с дробями."),
("confuse", ["confuses"], "запутывать, сбивать с толку", "to make someone unable to understand", "Division by zero confuses many students.", "Деление на ноль сбивает с толку многих учеников."),
("by the way", ["by the way"], "кстати", "used to add extra information", "By the way, his name gave us the word 'algorithm'.", "Кстати, от его имени произошло слово «алгоритм»."),
("introduce", ["introduced"], "вводить, знакомить с", "to bring something into use for the first time", "Fibonacci introduced the system to Europe.", "Фибоначчи познакомил Европу с этой системой."),
("merchant", ["merchants"], "купец, торговец", "a person who buys and sells goods", "Merchants quickly saw the advantages of the new numerals.", "Купцы быстро увидели преимущества новых цифр."),
("ban", ["banned"], "запрещать", "to officially say that something is not allowed", "Some cities banned the new numerals.", "Некоторые города запретили новые цифры."),
("fraud", ["fraud"], "мошенничество", "the crime of deceiving people to get money", "A zero could be changed to a nine, which made fraud easier.", "Ноль можно было превратить в девятку, что облегчало мошенничество."),
],
questions=[
("What problem did Roman numerals have?", ["They had no way to write zero", "They could not show large numbers", "They used only ten symbols"], 0, "the Romans had no way to write it at all."),
("What was the limitation of the Babylonian placeholder?", ["It was used only at the end of numbers", "It was never used at the end of a number", "It was the same as the digit one"], 1, "they used it only between other digits, never at the end of a number."),
("What did Brahmagupta do?", ["He wrote rules for calculating with zero", "He invented the word 'algorithm'", "He solved division by zero"], 0, "wrote down rules for calculating with zero."),
("Why did some European cities ban the new numerals?", ["They were too difficult", "A zero could be changed into a six or nine, making fraud easier", "Merchants preferred Roman numerals"], 1, "a zero could easily be changed into a six or a nine, making fraud easier."),
("Which statement best summarises the text?", ["Zero was invented by one person in Europe", "Zero developed over centuries in several cultures and changed mathematics", "Zero is not very important in modern maths"], 1, "Путь нуля: Вавилон → Индия → исламский мир → Европа."),
])

A(id="penicillin", title="The Mould That Changed Medicine", topic="History of science", topicRu="История науки", emoji="🧫",
text="""In September 1928, the Scottish scientist Alexander Fleming returned to his laboratory in London after a summer holiday. He was not known for being particularly tidy, and he had left several dishes of bacteria on his bench. As he sorted through them, he noticed something odd. One dish had been contaminated by a blue-green mould, and around the mould there was a clear ring where the bacteria had died.

Many scientists would have thrown the dish away as a failed experiment. Fleming, however, was curious. He grew the mould, which belonged to a group called Penicillium, and found that it produced a substance that killed many types of harmful bacteria. He called it penicillin and published his findings in 1929.

It is often said that Fleming discovered penicillin by accident, and this is partly true. But luck alone was not enough. As the French scientist Louis Pasteur once said, "chance favours the prepared mind". Fleming had spent years searching for substances that could fight infection, so he immediately recognised the importance of what he saw.

Surprisingly, the story almost ended there. Penicillin was very difficult to produce in large quantities and hard to purify, and Fleming was unable to turn it into a practical medicine. For about ten years, his discovery attracted relatively little attention. It was only at the end of the 1930s that a team at Oxford, led by Howard Florey and Ernst Chain, took up the research again. They developed methods to extract and purify penicillin and tested it on mice and then on human patients, with dramatic results.

The timing was critical. During the Second World War, infected wounds killed huge numbers of soldiers. With support from the United States, scientists and companies found ways to grow the mould in giant tanks, and by 1944 there was enough penicillin to treat many of the wounded. In 1945, Fleming, Florey and Chain shared the Nobel Prize in Physiology or Medicine.

Antibiotics have since saved many millions of lives. Yet Fleming himself warned about a danger in his Nobel lecture: if people use penicillin carelessly, bacteria can become resistant to it. Today, antibiotic resistance is one of the biggest threats to global health. The story of penicillin is therefore not only about a lucky discovery, but also about the patient teamwork needed to use it and the responsibility that comes with it.""",
glossary=[
("contaminate", ["contaminated"], "загрязнять, заражать", "to make something dirty or harmful by adding a substance", "The sample was contaminated by mould.", "Образец был заражён плесенью."),
("mould", ["mould"], "плесень", "a soft green or blue growth on old food or damp surfaces", "There was blue mould on the old bread.", "На старом хлебе была голубая плесень."),
("substance", ["substance"], "вещество", "a type of solid, liquid or gas", "The mould produced a substance that killed bacteria.", "Плесень выделяла вещество, убивающее бактерии."),
("harmful", ["harmful"], "вредный", "causing damage or injury", "Some bacteria are harmful to humans.", "Некоторые бактерии вредны для человека."),
("by accident", ["by accident"], "случайно", "without being planned", "He discovered it by accident.", "Он открыл это случайно."),
("infection", ["infection"], "инфекция", "a disease caused by bacteria or a virus", "The wound developed an infection.", "В ране развилась инфекция."),
("purify", ["purify"], "очищать", "to remove dirty or harmful substances from something", "It was hard to purify the drug.", "Препарат было трудно очистить."),
("take up", ["took up"], "взяться за, возобновить", "to start doing something or to continue it after someone else", "A new team took up the research.", "Новая команда взялась за исследование."),
("extract", ["extract"], "извлекать, выделять", "to remove a substance from something", "They learned to extract the drug from the mould.", "Они научились выделять препарат из плесени."),
("critical", ["critical"], "решающий, критически важный", "extremely important", "Timing was critical for the project.", "Для проекта решающее значение имели сроки."),
("resistant", ["resistant"], "устойчивый", "not harmed or affected by something", "Some bacteria have become resistant to antibiotics.", "Некоторые бактерии стали устойчивыми к антибиотикам."),
("threat", ["threats"], "угроза", "something that may cause harm or danger", "Resistance is one of the biggest threats to health.", "Резистентность — одна из главных угроз здоровью."),
],
questions=[
("What did Fleming notice on the contaminated dish?", ["The bacteria had grown faster near the mould", "There was a clear ring around the mould where bacteria had died", "The mould had changed colour"], 1, "around the mould there was a clear ring where the bacteria had died."),
("What does 'chance favours the prepared mind' mean in this context?", ["Fleming was lucky but also ready to recognise what he saw", "Only lucky scientists make discoveries", "Preparation is more important than experiments"], 0, "Fleming had spent years searching ... so he immediately recognised the importance."),
("Why did penicillin attract little attention for about ten years?", ["It did not work on bacteria", "It was hard to produce and purify", "Fleming kept it secret"], 1, "very difficult to produce in large quantities and hard to purify."),
("What did the Oxford team contribute?", ["They discovered the mould", "They developed ways to extract and purify penicillin and tested it", "They built the first giant tanks in Britain"], 1, "developed methods to extract and purify penicillin and tested it."),
("What danger did Fleming warn about?", ["Bacteria becoming resistant to penicillin", "Penicillin being too expensive", "Mould spreading in hospitals"], 0, "bacteria can become resistant to it."),
])

A(id="webb-telescope", title="Looking Back in Time with the Webb Telescope", topic="Space", topicRu="Космос", emoji="🔭",
text="""When you look at a distant star, you are not seeing it as it is now, but as it was when its light set off towards you. Light travels incredibly fast, but space is so vast that light from faraway galaxies can take billions of years to reach us. This means that every powerful telescope is also a kind of time machine. The James Webb Space Telescope, launched on Christmas Day in 2021, is the most powerful of them all.

Webb was designed to answer some very ambitious questions. How did the first galaxies form after the Big Bang? How are stars and planets born? Could planets around other stars have atmospheres that might support life? To answer them, it needs to see extremely faint and distant objects.

There is a complication, however. As the universe expands, light from the most distant galaxies is stretched to longer wavelengths. By the time it reaches us, light that started out as visible or ultraviolet has shifted into the infrared, which our eyes cannot see. That is why Webb observes mainly in infrared. Infrared light also passes through clouds of dust, allowing the telescope to look inside regions where new stars are forming.

Observing in infrared creates its own challenge: warm objects give off infrared radiation, so the telescope itself must be kept extremely cold. Webb has a sunshield about the size of a tennis court, made of five thin layers, which blocks heat from the Sun, Earth and Moon. Behind it, the instruments operate at around minus 230 degrees Celsius. The telescope does not orbit Earth like the Hubble Space Telescope. Instead, it sits about 1.5 million kilometres away, at a point where it can keep the Sun, Earth and Moon on one side.

The main mirror is 6.5 metres across, far too large to fit inside a rocket in one piece. Engineers solved this by building it from 18 hexagonal segments that folded up for launch and then opened in space, like a giant origami. The unfolding involved hundreds of steps, each of which had to work perfectly, because no astronaut could travel that far to repair it.

So far, Webb has exceeded expectations. It has spotted galaxies that existed only a few hundred million years after the Big Bang, some of them surprisingly bright and mature, which has forced astronomers to rethink how quickly galaxies grew. It has also detected water vapour and other molecules in the atmospheres of planets outside our solar system. Every new image is a reminder of how much of the universe is still waiting to be understood.""",
glossary=[
("set off", ["set off"], "отправиться в путь", "to start a journey", "We set off early in the morning.", "Мы отправились в путь рано утром."),
("vast", ["vast"], "огромный, бескрайний", "extremely large in area or size", "Space is so vast that light takes years to cross it.", "Космос настолько огромен, что свету нужны годы, чтобы пересечь его."),
("ambitious", ["ambitious"], "амбициозный", "needing a lot of effort and skill to achieve", "It was an ambitious project from the start.", "С самого начала это был амбициозный проект."),
("faint", ["faint"], "слабый, едва заметный", "difficult to see, hear or smell", "The galaxy was too faint to see with a normal telescope.", "Галактика была слишком тусклой для обычного телескопа."),
("complication", ["complication"], "осложнение, трудность", "something that makes a situation more difficult", "There is one more complication to consider.", "Есть ещё одна трудность, которую нужно учесть."),
("expand", ["expands"], "расширяться", "to become larger", "The universe expands in every direction.", "Вселенная расширяется во всех направлениях."),
("give off", ["give off"], "испускать, выделять", "to produce heat, light, gas or a smell", "Warm objects give off infrared radiation.", "Тёплые предметы испускают инфракрасное излучение."),
("orbit", ["orbit"], "вращаться по орбите", "to move in a curved path around a planet or star", "Hubble needs about 95 minutes to orbit Earth.", "Хабблу нужно около 95 минут, чтобы облететь Землю."),
("segment", ["segments"], "сегмент, часть", "one of the parts that something is divided into", "The mirror is made of 18 segments.", "Зеркало состоит из 18 сегментов."),
("exceed expectations", ["exceeded expectations"], "превзойти ожидания", "to be better than people thought it would be", "The results exceeded expectations.", "Результаты превзошли ожидания."),
("spot", ["spotted"], "заметить, обнаружить", "to see or notice something, especially something difficult to see", "The telescope spotted a very old galaxy.", "Телескоп обнаружил очень древнюю галактику."),
("detect", ["detected"], "обнаружить (приборами)", "to discover or notice something, often using special equipment", "Scientists detected water vapour in the atmosphere.", "Учёные обнаружили водяной пар в атмосфере."),
],
questions=[
("Why is a telescope 'a kind of time machine'?", ["It can travel to the past", "We see distant objects as they were when their light left them", "It records events before they happen"], 1, "you are ... seeing it as it was when its light set off towards you."),
("Why does Webb observe mainly in infrared?", ["Light from distant galaxies is stretched into the infrared", "Infrared cameras are cheaper", "Visible light cannot travel in space"], 0, "light ... has shifted into the infrared."),
("What is the sunshield for?", ["To protect astronauts", "To keep the telescope extremely cold", "To produce electricity"], 1, "warm objects give off infrared ... the telescope itself must be kept extremely cold."),
("How did engineers fit the large mirror into a rocket?", ["They made it from segments that folded up", "They built it in space", "They used a smaller mirror"], 0, "18 hexagonal segments that folded up for launch."),
("What surprising result is mentioned?", ["Some very early galaxies were bright and mature", "There is no water outside the solar system", "The Big Bang happened later than thought"], 0, "surprisingly bright and mature ... forced astronomers to rethink."),
])

A(id="chess-computers", title="How Computers Changed the Way We Play Chess", topic="Chess", topicRu="Шахматы", emoji="♟️",
text="""For centuries, chess was seen as the ultimate test of human intelligence. So when the IBM computer Deep Blue defeated the world champion Garry Kasparov in a six-game match in 1997, many people felt that something important had been lost. Newspapers asked whether machines would soon be smarter than humans in every way.

Deep Blue did not think like a person. It relied on brute force, examining around two hundred million positions per second and using rules written by human experts to judge which positions were good. It had no real understanding of the game. Nevertheless, its calculating power was enough to beat the strongest player in the world, if only by a narrow margin.

Over the following twenty years, chess engines improved so much that even the best grandmasters no longer have any realistic chance against them. Then, in 2017, a program called AlphaZero showed a completely different approach. Instead of being given expert knowledge, it was told only the rules of the game. It then played millions of games against itself, gradually learning which moves led to success. Within hours, it was strong enough to beat one of the leading traditional engines. Even more interesting was its style. AlphaZero was willing to sacrifice material for long-term advantages in a way that strong human players found beautiful and almost human.

Rather than destroying interest in chess, computers have transformed it. Today, every serious player prepares with an engine. Ideas that were once considered dubious have been rehabilitated after computers showed that they work, and the general level of play has risen. Young players can access world-class analysis on their phones, which partly explains why champions are becoming younger.

The internet has also made chess more popular than ever. Millions of people play online every day, and streamers attract huge audiences by playing fast games and explaining their thinking out loud. Popular TV series about chess have inspired many newcomers to try the game.

However, technology has created new problems too. Because engines are so strong, cheating has become a serious concern, especially in online games. Tournaments now use special software to detect suspicious moves, and some over-the-board events scan players for electronic devices.

Perhaps the biggest lesson from the story of chess is that being beaten by a machine does not make an activity meaningless. People still run marathons even though cars are faster. In the same way, the beauty of chess lies in the human struggle: the nerves, the mistakes and the moments of inspiration that no engine can feel.""",
glossary=[
("ultimate", ["ultimate"], "высший, предельный", "the best or most extreme of its kind", "Chess was seen as the ultimate test of intelligence.", "Шахматы считались высшей проверкой интеллекта."),
("defeat", ["defeated"], "победить", "to win against someone in a game, competition or war", "The computer defeated the champion.", "Компьютер победил чемпиона."),
("brute force", ["brute force"], "грубая сила, полный перебор", "using a lot of power or calculation rather than clever methods", "The program solved the puzzle by brute force.", "Программа решила головоломку полным перебором."),
("by a narrow margin", ["by a narrow margin"], "с небольшим перевесом", "by a very small difference", "She won the election by a narrow margin.", "Она выиграла выборы с небольшим перевесом."),
("approach", ["approach"], "подход", "a way of dealing with a problem", "Let's try a different approach to this problem.", "Давайте попробуем другой подход к этой задаче."),
("sacrifice", ["sacrifice"], "жертвовать", "to give up something valuable to get an advantage", "He decided to sacrifice a pawn to attack the king.", "Он решил пожертвовать пешку ради атаки на короля."),
("transform", ["transformed"], "преобразить, изменить", "to change something completely", "The internet has transformed the way we learn.", "Интернет преобразил то, как мы учимся."),
("dubious", ["dubious"], "сомнительный", "probably not good, true or reliable", "This method seemed dubious at first.", "Сначала этот метод казался сомнительным."),
("inspire", ["inspired"], "вдохновлять", "to make someone want to do something", "The series inspired many people to learn chess.", "Сериал вдохновил многих людей научиться играть в шахматы."),
("concern", ["concern"], "беспокойство, проблема", "a feeling of worry, or a thing that causes worry", "Cheating is a serious concern online.", "Читерство — серьёзная проблема в онлайн-играх."),
("suspicious", ["suspicious"], "подозрительный", "making you think something is wrong or illegal", "The software looks for suspicious moves.", "Программа ищет подозрительные ходы."),
("lie in", ["lies in"], "заключаться в", "to exist or be found in", "The beauty of chess lies in the human struggle.", "Красота шахмат заключается в человеческой борьбе."),
],
questions=[
("How did Deep Blue choose its moves?", ["By understanding chess like a human", "By calculating millions of positions with expert-written rules", "By learning from games against itself"], 1, "brute force, examining ... positions per second and using rules written by human experts."),
("What was new about AlphaZero?", ["It was given only the rules and learned by playing itself", "It was faster than Deep Blue at brute force", "It was designed by grandmasters"], 0, "it was told only the rules ... played millions of games against itself."),
("How did strong players describe AlphaZero's style?", ["Boring and defensive", "Beautiful and almost human", "Random"], 1, "found beautiful and almost human."),
("What is one reason champions are becoming younger?", ["Tournaments have age limits", "Young players can access world-class analysis on their phones", "Older players stopped playing"], 1, "Young players can access world-class analysis on their phones."),
("What is the writer's main conclusion?", ["Humans should stop playing chess", "Being beaten by machines does not make chess meaningless", "Engines should be banned"], 1, "being beaten by a machine does not make an activity meaningless."),
])

A(id="walking-robots", title="Why Walking Is So Hard for Robots", topic="Robotics", topicRu="Робототехника", emoji="🦾",
text="""Robots can assemble cars with incredible precision and beat humans at chess, yet for decades they struggled with something a toddler can do: walk across an uneven room without falling over. This contrast has a name. It is called Moravec's paradox, after the roboticist Hans Moravec, who pointed out that the tasks we find hardest, like advanced mathematics, are often easy for computers, while the tasks we find effortless are extremely difficult to program.

Walking looks simple because our brains do most of the work unconsciously. In reality, every step is a controlled fall. When you walk, you lean forward, start to fall, and catch yourself with your other leg. At the same time, your brain combines information from your eyes, your inner ear and thousands of sensors in your muscles and joints. It adjusts the position of your body dozens of times per second, compensating for slippery floors, slopes and unexpected pushes.

Early walking robots avoided this problem by moving very slowly and always keeping their weight above their feet. This kind of walking is called static balance. It is stable but painfully slow, and it fails as soon as the ground is not flat. The robots looked stiff and mechanical, and a small step or a loose cable could bring them down.

Modern robots use dynamic balance, which is much closer to the way humans and animals move. They constantly measure their speed, tilt and the forces on their feet, and calculate how to place the next step to stay upright. Some of the most impressive four-legged robots can now walk on ice, climb stairs and recover when someone kicks them.

A major change in recent years has been the use of machine learning. Instead of programming every movement by hand, engineers create a detailed simulation of the robot and let it practise walking millions of times in a virtual world. The robot is rewarded for moving forward without falling and gradually discovers an effective way to walk. The skills learned in simulation are then transferred to the real machine, sometimes with surprisingly little adjustment.

There are still many challenges. Batteries limit how long robots can operate, and their hands remain clumsy compared with human hands. But the progress is undeniable. Robots that can move safely through homes, hospitals and disaster zones are no longer science fiction. It may turn out that teaching machines to do "easy" things was the hardest problem of all.""",
glossary=[
("assemble", ["assemble"], "собирать (конструкцию)", "to put together the parts of something", "The robots assemble cars in a factory.", "Роботы собирают машины на заводе."),
("precision", ["precision"], "точность", "the quality of being very exact", "The machine works with incredible precision.", "Машина работает с невероятной точностью."),
("uneven", ["uneven"], "неровный", "not flat or smooth", "It is hard to walk on uneven ground.", "Трудно ходить по неровной земле."),
("point out", ["pointed out"], "указать, отметить", "to tell someone about a fact they did not know or had not noticed", "She pointed out a mistake in my calculation.", "Она указала на ошибку в моём вычислении."),
("effortless", ["effortless"], "лёгкий, не требующий усилий", "needing no effort, or appearing to need no effort", "Walking feels effortless to most people.", "Большинству людей ходьба даётся без усилий."),
("unconsciously", ["unconsciously"], "бессознательно", "without being aware of it", "We control our balance unconsciously.", "Мы контролируем равновесие бессознательно."),
("compensate for", ["compensating for"], "компенсировать", "to reduce the bad effect of something", "The robot was compensating for the slippery floor.", "Робот подстраивался под скользкий пол."),
("stiff", ["stiff"], "скованный, жёсткий", "not moving easily or naturally", "The old robots looked stiff and slow.", "Старые роботы выглядели скованными и медленными."),
("upright", ["upright"], "прямо, вертикально", "standing straight up, not lying down", "The robot managed to stay upright.", "Роботу удалось удержаться в вертикальном положении."),
("simulation", ["simulation"], "моделирование, симуляция", "a computer model of a real situation", "The robot learned to walk in a simulation.", "Робот научился ходить в симуляции."),
("clumsy", ["clumsy"], "неуклюжий", "moving in an awkward way, often dropping or breaking things", "Robot hands are still clumsy.", "Руки роботов всё ещё неуклюжи."),
("undeniable", ["undeniable"], "неоспоримый", "certainly true", "The progress of the last ten years is undeniable.", "Прогресс последних десяти лет неоспорим."),
],
questions=[
("What is Moravec's paradox?", ["Tasks easy for humans are often hard for computers, and vice versa", "Robots will never be able to walk", "Mathematics is easy for everyone"], 0, "tasks we find hardest ... are often easy for computers, while the tasks we find effortless are extremely difficult."),
("Why does the writer call every step 'a controlled fall'?", ["Because people often fall", "Because you lean forward, start to fall and catch yourself", "Because robots fall a lot"], 1, "you lean forward, start to fall, and catch yourself with your other leg."),
("What was the problem with static balance?", ["It was too fast", "It was slow and failed on uneven ground", "It required machine learning"], 1, "painfully slow, and it fails as soon as the ground is not flat."),
("How does machine learning help robots walk?", ["Engineers program every movement by hand", "Robots practise millions of times in simulation", "Robots copy videos of humans"], 1, "let it practise walking millions of times in a virtual world."),
("Which challenge is still mentioned?", ["Robots cannot climb stairs", "Batteries and clumsy hands", "Robots cannot be programmed"], 1, "Batteries limit ... hands remain clumsy."),
])
