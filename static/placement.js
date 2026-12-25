'use strict';
/* =====================================================================
   MathVocab — «Английский»: входной тест. Показывает, с какого уровня (A1–C1) и блока начать.
   5 ступеней по 6 вопросов, от A1 к C1. Ступень пройдена, если верных 4 и больше из 6; не пройдена — тест заканчивается,
   и это уровень, с которого стоит начать. Вариант «Не знаю» считается ошибкой: так результат честнее угадывания.
   Карточку теста на странице курса рисует course.js (placementCardHtml, bindPlacementCard).
   Незаконченный тест и результат хранятся на этом компьютере: localStorage mv_placement, mv_placement_result.
   ===================================================================== */
const PL_PASS = 4;
// [вопрос, варианты (первый — верный), блок программы этого уровня, пояснение]
const PL_ITEMS = {
  a1: [
    ['My sister ___ a doctor.', ['is', 'are', 'be', 'am'], 1, 'she → is'],
    ['___ are my friends Tom and Ann.', ['These', 'This', 'That', 'It'], 1, 'два человека → these'],
    ['He ___ coffee every morning.', ['drinks', 'drink', 'is drink', 'drinking'], 2, 'he, привычка → drinks'],
    ['There ___ two chairs in the kitchen.', ['are', 'is', 'have', 'be'], 2, 'two chairs → there are'],
    ['It’s cold today. Take your ___!', ['coat', 'coast', 'cook', 'cost'], 3, 'coat — пальто'],
    ['We ___ to the cinema yesterday.', ['went', 'go', 'goed', 'are going'], 3, 'yesterday → went'],
  ],
  a2: [
    ['I ___ TV when you called.', ['was watching', 'watched', 'am watching', 'have watched'], 1, 'процесс в прошлом → was watching'],
    ['Where ___ you go on holiday last year?', ['did', 'were', 'do', 'have'], 1, 'last year → did'],
    ['This bag is ___ than that one.', ['cheaper', 'more cheap', 'cheapest', 'as cheap'], 2, 'than → cheaper'],
    ['Can I try this shirt on? — Sure, the ___ room is over there.', ['fitting', 'waiting', 'living', 'meeting'], 2, 'fitting room — примерочная'],
    ['Have you ever ___ Chinese food?', ['eaten', 'ate', 'eat', 'eating'], 3, 'have + третья форма → eaten'],
    ['If it rains, we ___ at home.', ['will stay', 'stayed', 'would stay', 'staying'], 3, 'реальное условие → will'],
  ],
  b1: [
    ['I ___ him since we were at school.', ['have known', 'know', 'knew', 'am knowing'], 1, 'since → have known'],
    ['When we got to the station, the train ___.', ['had already left', 'has already left', 'already leaves', 'was already leave'], 1, 'раньше другого прошедшего → had left'],
    ['If I ___ more time, I would learn Italian.', ['had', 'have', 'will have', 'would have'], 2, 'воображаемое условие → had'],
    ['We should protect the ___ and use less plastic.', ['environment', 'surrounding', 'nature reserve', 'weather'], 2, 'environment — окружающая среда'],
    ['She told me that she ___ tired.', ['was', 'is being', 'has', 'be'], 3, 'told me → was'],
    ['I’m saving ___ for a new laptop.', ['up', 'out', 'in', 'on'], 3, 'save up for — копить на'],
  ],
  b2: [
    ['By next June she ___ here for ten years.', ['will have been working', 'will work', 'has been working', 'is working'], 2, 'by + будущее, длительность → will have been working'],
    ['You ___ have told me earlier! Now it’s too late.', ['should', 'must', 'can', 'would'], 4, 'упрёк → should have'],
    ['If we had left earlier, we ___ the flight.', ['wouldn’t have missed', 'wouldn’t miss', 'didn’t miss', 'hadn’t missed'], 5, '3-й тип → wouldn’t have missed'],
    ['I’m going to have my car ___ tomorrow.', ['repaired', 'repair', 'to repair', 'repairing'], 6, 'have sth done → repaired'],
    ['He denied ___ the window.', ['breaking', 'to break', 'break', 'that broke'], 7, 'deny + -ing'],
    ['The meeting has been put ___ until Friday because the manager is ill.', ['off', 'out', 'away', 'up'], 9, 'put off — перенести'],
  ],
  c1: [
    ['Not until I got home ___ that my phone was missing.', ['did I realise', 'I realised', 'I did realise', 'had I realise'], 1, 'Not until в начале → инверсия'],
    ['The findings should be treated with ___, as the sample was small.', ['caution', 'precaution', 'attention', 'suspense'], 1, 'treat with caution — относиться с осторожностью'],
    ['___ I known about the delay, I would have taken a later train.', ['Had', 'If', 'Should', 'Were'], 2, 'if I had known → Had I known'],
    ['It is essential that every member ___ informed.', ['be', 'is being', 'was', 'would be'], 2, 'essential that → сослагательное be'],
    ['___ by the critics, the film was nevertheless a huge success.', ['Panned', 'Panning', 'Having panned', 'To pan'], 3, 'фильм разнесли критики → причастие прошедшего времени'],
    ['The minister is ___ to have known about the problem for months.', ['alleged', 'accused', 'blamed', 'claimed that'], 3, 'is alleged to have known — якобы знал'],
  ],
};
const PL_LEVELS = Object.keys(PL_ITEMS);
const PL = { on: false, st: null };

const plResult = () => store.get('placement_result', null);
const plSaved = () => store.get('placement', null);
const plOk = (lv, i, ans) => ans === PL_ITEMS[lv][i][1][0];

function placementCardHtml() {
  const r = plResult(), going = plSaved();
  const t = r && C.raw.levels.find(l => l.id === r.level);
  return `<div class="card c-placement">
    <h3>${IC('choose')} Входной тест</h3>
    <p>${going ? `Тест начат: ступень ${going.stage + 1} из ${PL_LEVELS.length}. Можно продолжить с этого места.`
      : t ? `Результат от ${esc(r.day.split('-').reverse().join('.'))}: начинать с уровня <b>${esc(t.title)}</b>.`
        : 'Не знаете, с какого уровня начать? Тест подскажет уровень и блок. До 30 коротких вопросов, около 10 минут, без штрафов.'}</p>
    <div class="c-hero-btns">
      <button class="btn ${r && !going ? '' : 'primary'}" data-pl="${going ? 'resume' : 'start'}">${going ? '▶ Продолжить тест' : r ? '↺ Пройти ещё раз' : '▶ Пройти тест'}</button>
      ${t && !going && t.id !== courseLevel() ? `<button class="btn primary" data-level="${t.id}">Открыть программу ${esc(t.title)}</button>` : ''}
    </div></div>`;
}
function bindPlacementCard(box) {
  const b = $('[data-pl]', box);
  if (b) b.onclick = () => startPlacement(b.dataset.pl === 'resume');
}

function startPlacement(resume) {
  PL.st = (resume && plSaved()) || { stage: 0, answers: {} };
  renderPlacementStage();
}

function renderPlacementStage() {
  const st = PL.st, lv = PL_LEVELS[st.stage], items = PL_ITEMS[lv], box = $('#courseBox');
  const pick = st.answers[lv] || (st.answers[lv] = {});
  // порядок вариантов случайный, «Не знаю» всегда последним
  const opts = items.map(it => [...shuffle(it[1]), '']);
  box.innerHTML = `<div class="c-player">
    <div class="c-phead"><button class="btn small c-exit" id="plExit" title="Ответы сохранятся">⏸ Пауза</button>
      <div class="c-ptitle"><b>Входной тест</b><span class="muted small">ступень ${st.stage + 1} из ${PL_LEVELS.length}</span></div></div>
    <div class="bar"><div style="width:${pct(st.stage, PL_LEVELS.length)}%"></div></div>
    <div class="card c-step"><h3>Выберите вариант</h3>
      <p class="c-instr">Отвечайте без словаря. Не уверены совсем — нажмите «Не знаю»: так результат будет точнее.</p>
      <ol class="c-items">${items.map((it, i) => `<li class="c-item" data-i="${i}"><div class="c-q">${esc(it[0])}</div>
        <div class="c-opts">${opts[i].map(o => `<button class="c-opt ${pick[i] === o ? 'sel' : ''}" data-o="${esc(o)}">${o ? esc(o) : 'Не знаю'}</button>`).join('')}</div></li>`).join('')}</ol>
      <div class="c-actions"><button class="btn primary big" id="plNext">Дальше →</button></div>
    </div></div>`;
  $$('.c-item', box).forEach(li => $$('.c-opt', li).forEach(b => b.onclick = () => {
    pick[li.dataset.i] = b.dataset.o;
    $$('.c-opt', li).forEach(x => x.classList.toggle('sel', x === b));
    store.set('placement', st);
  }));
  $('#plExit').onclick = () => { store.set('placement', st); loadCourse().catch(e => toast(esc(e.message), 'err')); };
  $('#plNext').onclick = () => {
    const miss = items.findIndex((_, i) => pick[i] === undefined);
    if (miss >= 0) { toast('Ответьте на все вопросы или нажмите «Не знаю»'); $(`.c-item[data-i="${miss}"]`, box).scrollIntoView({ block: 'center' }); return; }
    const score = items.filter((_, i) => plOk(lv, i, pick[i])).length;
    if (score < PL_PASS || st.stage === PL_LEVELS.length - 1) return finishPlacement(lv);
    st.stage++; store.set('placement', st);
    renderPlacementStage();
  };
  window.scrollTo(0, 0);
}

function finishPlacement(level) {
  const ans = PL.st.answers, d = new Date(), p = n => String(n).padStart(2, '0');
  const scores = PL_LEVELS.filter(lv => ans[lv]).map(lv => [lv, PL_ITEMS[lv].filter((_, i) => plOk(lv, i, ans[lv][i])).length]);
  const last = scores[scores.length - 1][1], passedAll = last >= PL_PASS;
  const wrong = PL_ITEMS[level].map((it, i) => [it, ans[level][i]]).filter(([it, a]) => a !== it[1][0]);
  const info = C.raw.levels.find(l => l.id === level);
  const blocks = level === 'b2' ? C.raw.b2.blocks : info.blocks;
  const block = blocks.find(b => b.n === (wrong.length ? Math.min(...wrong.map(([it]) => it[2])) : 1)) || blocks[0];
  // раньше первого ошибочного блока темы проверены одним-двумя вопросами — пропускать их не советуем, только проверить себя
  const ready = block.weeks.some(w => w.lessons.some(l => l.ready));
  store.set('placement_result', { level, block: block.n, scores, day: `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}` });
  store.set('placement', null);
  const title = id => C.raw.levels.find(l => l.id === id).title;
  const allWrong = PL_LEVELS.filter(lv => ans[lv]).flatMap(lv => PL_ITEMS[lv].map((it, i) => [it, ans[lv][i]])).filter(([it, a]) => a !== it[1][0]);
  $('#courseBox').innerHTML = `<div class="card c-done">
    <div class="c-done-emoji">${IC('trophy', 'ico-big')}</div>
    <h2>Начинайте с уровня ${esc(info.title)}</h2>
    <p class="c-done-title">${passedAll ? 'Вы прошли все ступени, включая C1. Программа C1 поможет отточить стиль и закрыть отдельные пробелы.' : esc(info.desc)}</p>
    <div class="c-topics" style="justify-content:center">${scores.map(([lv, n]) => `<span class="c-topic ${n >= PL_PASS ? 'good' : 'weak'}">${esc(title(lv))} <b>${n} из ${PL_ITEMS[lv].length}</b></span>`).join('')}</div>
    <p>${wrong.length ? 'Первая тема, где были ошибки' : 'Ошибок на этой ступени нет, начните по порядку'}: <b>блок ${block.n}. ${esc(block.title)}</b>.${block.n > 1 ? ' Блоки до него пройдите быстро: если тест блока даётся легко, идите дальше.' : ''}</p>
    <p>Чтобы точнее выбрать блок, начните с диагностики уровня: 40 вопросов по всем десяти блокам, около 25 минут. Она стоит первой в программе.</p>
    ${ready ? '' : '<p class="c-warn">Уроки этого блока ещё готовятся.</p>'}
    <div class="c-hero-btns"><button class="btn primary big" id="plOpen">▶ Открыть программу ${esc(info.title)}</button>
      <button class="btn big" id="plAgain">↺ Пройти ещё раз</button></div>
    ${allWrong.length ? `<details class="c-can"><summary>Разобрать ошибки (${allWrong.length})</summary><ul>${allWrong.map(([it, a]) =>
    `<li>${esc(it[0]).replace('___', `<b>${esc(it[1][0])}</b>`)}<div class="muted small">${a ? `ваш ответ: ${esc(a)} · ` : ''}${esc(it[3])}</div></li>`).join('')}</ul></details>` : ''}
    <p class="muted small">Тест короткий и проверяет грамматику и слова, но не речь и не понимание на слух. Если уроки кажутся слишком лёгкими или трудными, уровень можно сменить в любой момент.</p>
  </div>`;
  $('#plOpen').onclick = async () => {
    await setCourseLevel(level);
    const el = $$('.c-block')[block.n - 1];
    if (el) { el.open = true; el.scrollIntoView({ block: 'start' }); }
  };
  $('#plAgain').onclick = () => startPlacement(false);
  window.scrollTo(0, 0);
}
