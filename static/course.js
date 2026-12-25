'use strict';
/* =====================================================================
   MathVocab — раздел «Английский»: курс B2 (вкладка «📘 Курс»).
   Уроки лежат в static/course/*.json (формат описан в LESSON_FORMAT.md),
   результаты хранятся в english.db (API /api/course/...).
   Использует утилиты из app.js: $, $$, esc, api, toast, shuffle, store, speak.
   ===================================================================== */

const C = {
  index: null,        // course/index.json
  progress: null,     // ответ /api/course/progress
  lesson: null,       // открытый урок
  step: 0,
  score: 0, total: 0, // по проверенным шагам
  topics: {},         // topic → [верно, всего]
  answers: {},        // что ввёл пользователь (сохраняется в результат: письма и т.п.)
  startedAt: null,
  stepDone: false,
  rec: null,          // запись голоса
};

// ---------------------------------------------------------------------
// Загрузка
// ---------------------------------------------------------------------
async function fetchJson(url) {
  const r = await fetch(url, { cache: 'no-store' });
  if (!r.ok) throw new Error('Не найден файл курса: ' + url);
  return r.json();
}

// Уровни A1–C1. B2 (40 недель) лежит в index.json, остальные — в levels.json (собирает tools/course/build_levels.py).
// C.index — всегда программа выбранного уровня; темы и работа над ошибками общие для всех уровней.
const LEVEL_IDS = ['a1', 'a2', 'b1', 'b2', 'c1'];
const courseLevel = () => { const v = store.get('course_level', 'b2'); return LEVEL_IDS.includes(v) ? v : 'b2'; };
async function loadIndex() {
  if (!C.raw) {
    const [b2, lv] = await Promise.all([fetchJson('/static/course/index.json'), fetchJson('/static/course/levels.json')]);
    C.raw = { b2, levels: lv.levels, topics: { ...b2.topics, ...lv.topics } };
  }
  const id = courseLevel(), info = C.raw.levels.find(l => l.id === id);
  C.index = id === 'b2' ? { ...C.raw.b2, info, topics: C.raw.topics }
    : { version: 1, title: 'Английский ' + info.title, info, topics: C.raw.topics, blocks: info.blocks, extras: [], diag: info.diag || null };
  return C.index;
}
/** Выбрать уровень программы: 'a1' … 'c1'. Вызывается кнопками уровня и входным тестом. */
async function setCourseLevel(id) {
  if (!LEVEL_IDS.includes(id)) return;
  store.set('course_level', id);
  await loadIndex();
  if (S.tab === 'course') await loadCourse(); else showTab('course');
}
async function loadBank() {
  const [a, b] = await Promise.all(['practice', 'practice-levels'].map(f => fetchJson(`/static/course/${f}.json`).catch(() => ({ topics: {} }))));
  return { topics: { ...b.topics, ...a.topics } };
}

async function loadCourse() {
  if (DECK !== 'en') { showTab('home'); return; }
  if (C.lesson) return;   // идёт урок — не сбрасываем
  if (!C.index) await loadIndex();
  C.progress = await api('course/progress');
  await studiedTopics();
  renderCourseHome();
}

// 1.9.8: повторяем только темы пройденных занятий (диагностика тему «пройденной» не делает)
async function studiedTopics() {
  const out = new Set();
  for (const id of Object.keys((C.progress && C.progress.lessons) || {}).filter(id => !/diag$/.test(id))) {   // занятия всех уровней
    let L2; try { L2 = await fetchJson(`/static/course/${encodeURIComponent(id)}.json`); } catch (_) { continue; }
    if (L2.topic) out.add(L2.topic);
    for (const st of L2.steps || []) {
      if (st.topic) out.add(st.topic);
      for (const it of st.items || []) if (it && it.topic) out.add(it.topic);
    }
  }
  C.studied = out;
  return out;
}
const isStudied = t => !!(C.studied && C.studied.has(t));
const studiedMistakes = () => Object.values(mistakesAll()).filter(m => isStudied(m.topic));

const allLessons = () => {
  const out = [];
  if (C.index.diag) out.push({ ...C.index.diag, week: 0, label: 'Диагностика' });
  for (const b of C.index.blocks) for (const w of b.weeks) for (const l of w.lessons) out.push({ ...l, week: w.n, block: b.n });
  for (const x of C.index.extras || []) for (const l of x.lessons) out.push({ ...l, week: 0, extra: x.id });   // 1.15.0: тематические блоки
  return out;
};
const doneOf = id => C.progress && C.progress.lessons[id];
const pct = (a, b) => (b ? Math.round(100 * a / b) : 0);

function nextLesson() {
  return allLessons().find(l => l.ready && !doneOf(l.id)) || null;
}

// ---------------------------------------------------------------------
// Главная курса
// ---------------------------------------------------------------------
function renderCourseHome() {
  const box = $('#courseBox');
  const lessons = allLessons();
  const ready = lessons.filter(l => l.ready);
  const done = lessons.filter(l => doneOf(l.id));
  const next = nextLesson();
  const curWeek = next ? next.week : (done.length ? Math.max(...done.map(l => l.week)) : 0);
  const p = C.progress;

  // слабые темы: от 5 заданий и меньше 70 %
  const names = C.index.topics || {};
  const weak = (p.topics || []).filter(t => isStudied(t.topic) && t.total >= 5 && t.correct / t.total < 0.7)
    .sort((a, b) => a.correct / a.total - b.correct / b.total);
  const strong = (p.topics || []).filter(t => t.total >= 5 && t.correct / t.total >= 0.85);
  const lessonsWithTopic = topic => ready.filter(l => (l.topics || []).includes(topic));

  // 1.9.0: занятие на паузе — главное в шапке
  const pausedList = Object.entries(pausedAll()).filter(([id]) => ready.some(l => l.id === id)).sort((a, b) => b[1].ts - a[1].ts);
  const paused = pausedList.length ? { ...ready.find(l => l.id === pausedList[0][0]), p: pausedList[0][1] } : null;
  const mk = studiedMistakes();
  const mkTopics = {};
  mk.forEach(m => { mkTopics[m.topic] = (mkTopics[m.topic] || 0) + 1; });

  // 1.9.1: одна «Работа над ошибками» — темы с ошибками и слабые темы вместе
  const pctOf = id => { const t = (p.topics || []).find(x => x.topic === id); return t && t.total ? pct(t.correct, t.total) : null; };
  const fixTopics = [...new Set([...Object.keys(mkTopics), ...weak.map(t => t.topic)])]
    .map(id => ({ topic: id, n: mkTopics[id] || 0, pct: pctOf(id) }))
    .sort((a, b) => b.n - a.n || (a.pct ?? 100) - (b.pct ?? 100));
  const weekDots = [0, 1, 2].map(i => `<span class="c-dot ${i < p.lessons_last7 ? 'on' : ''}"></span>`).join('');

  const info = C.index.info, weeksN = C.index.blocks.reduce((a, b) => a + b.weeks.length, 0);
  box.innerHTML = `
    ${levelPickHtml(info)}
    ${typeof placementCardHtml === 'function' ? placementCardHtml() : ''}
    <div class="card c-hero">
      <div class="c-hero-main">
        <div class="c-kicker">Английский ${esc(info.title)} · неделя ${Math.max(1, curWeek)} из ${weeksN}</div>
        ${paused ? `<h2>${IC('pause')} ${(paused.title.startsWith(paused.label) ? '' : esc(paused.label) + ': ') + esc(paused.title)}</h2>
        <div class="muted small">На паузе: шаг ${Math.min(paused.p.step + 1, paused.p.steps)} из ${paused.p.steps}${paused.p.total ? ` · верно ${paused.p.score} из ${paused.p.total}` : ''}</div>`
        : `<h2>${next ? (next.title.startsWith(next.label) ? '' : esc(next.label) + ': ') + esc(next.title) : ready.length ? 'Все готовые занятия пройдены ' + IC('party') : 'Уроки этого уровня готовятся'}</h2>
        <div class="muted small">${next ? (next.week ? `Неделя ${next.week}` : 'Начните с диагностики: около 25 минут, без штрафов') : ready.length < lessons.length ? 'Новые недели появятся в следующих обновлениях' : 'Можно переходить на следующий уровень'}</div>`}
        <div class="c-hero-btns">
          ${paused ? `<button class="btn primary big" data-open="${esc(paused.id)}">▶ Продолжить</button>
            <button class="btn big" data-fresh="${esc(paused.id)}" title="Начать это занятие с первого шага">↺ Начать заново</button>`
          : next ? `<button class="btn primary big" data-open="${esc(next.id)}">▶ Начать занятие</button>` : ''}
          <button class="btn big" id="cReview" title="Слабые темы и пройденная грамматика по кругу, в конце — немного слов">${IC('review')} Повторить грамматику</button>
        </div>
      </div>
      <div class="c-hero-side">
        <div class="c-big">${done.length}<span>/${lessons.length}</span></div>
        <div class="muted small">занятий пройдено</div>
        <div class="bar"><div style="width:${pct(done.length, lessons.length)}%"></div></div>
        <div class="c-week">За 7 дней: ${weekDots} <span class="muted small">${p.lessons_last7} из 3</span></div>
      </div>
    </div>

    ${fixTopics.length ? `<div class="card c-fixcard">
      <h3>${IC('mistakes')} Работа над ошибками</h3>
      <p>Темы, которые стоит подтянуть: ваши ошибки из занятий${weak.length ? ' и темы, где из последних 20 ответов верных меньше 70 %' : ''}.
        В тренировке — сначала задания, где вы ошиблись (до 6), потом новые похожие задания на ту же тему; задания не повторяются, пока не пройдены все.
        Решённое верно уходит из списка ошибок.</p>
      <div class="c-topics">${fixTopics.map(t => `<span class="c-topic weak" data-practice="${esc(t.topic)}" title="Тренировать только эту тему">${esc(names[t.topic] || t.topic)}${t.pct !== null ? ` <b>${t.pct}%</b>` : ''}${t.n ? ` · ошибок: <b>${t.n}</b>` : ''}</span>`).join('')}</div>
      <div class="c-hero-btns"><button class="btn primary" id="cPractice">${IC('mistakes')} Начать${fixTopics.length > 1 ? ' (все темы)' : ''}</button></div>
    </div>` : ''}

    ${(() => { // 1.10.0: ошибки аудирования — своя «Работа над ошибками» во вкладке «Аудирование»
      const n = Object.keys(store.get('listening_mistakes', {})).length;
      return n ? `<div class="card c-fixcard ls-fixlink"><h3>${IC('mode_listen')} Аудирование: работа над ошибками</h3>
        <p>Вопросов с ошибками: <b>${n}</b>. К каждому — свой кусочек записи, слушайте сколько нужно.</p>
        <button class="btn primary" id="cLsFix">${IC('mistakes')} Разобрать</button></div>` : '';
    })()}

    ${(() => { // 1.11.0: ошибки в неправильных глаголах — «Работа над ошибками» во вкладке «Неправильные глаголы»
      const n = store.get('irr_err_n', 0);
      return n ? `<div class="card c-fixcard ir-fixlink"><h3>${IC('write')} Неправильные глаголы: работа над ошибками</h3>
        <p>Глаголов с ошибками: <b>${n}</b>.</p>
        <button class="btn primary" id="cIrFix">${IC('mistakes')} Разобрать</button></div>` : '';
    })()}

    ${weak.length || strong.length ? `<div class="card">
      <h3>Темы: процент верных ответов</h3>
      <p class="muted small">По последним 20 ответам на тему (в занятиях и в работе над ошибками) — так видно, как вы знаете тему сейчас, и до 100 % можно дойти.
        Красные (меньше 70 %) попадают в «Работу над ошибками» выше.</p>
      ${weak.length ? `<div class="c-topics">${weak.map(t => topicChip(t, names, 'weak', [])).join('')}</div>` : ''}
      ${strong.length ? `<div class="c-topics">${strong.slice(0, 12).map(t => topicChip(t, names, 'good', [])).join('')}</div>` : ''}
    </div>` : ''}

    ${(C.index.extras || []).map(extraBlockHtml).join('')}

    <div class="card">
      <h3>Программа</h3>
      <p class="muted small">${esc(info.week)}${/карточки/.test(info.week) ? '' : ' Каждая 4-я неделя — повторение и тест блока. Слова и фразы из занятий сами попадают в карточки раздела «Английский».'}</p>
      ${(C._next = nextLessonId(), '')}
      ${C.index.diag ? lessonRow({ ...C.index.diag, label: 'Диагностика' }, 'c-diag') : ''}
      ${C.index.blocks.map(b => `
        <details class="c-block" ${b.weeks.some(w => w.n === curWeek) || (curWeek === 0 && b.n === 1) ? 'open' : ''}>
          <summary><b>Блок ${b.n}. ${esc(b.title)}</b>
            <span class="muted small">${blockDone(b)}</span></summary>
          ${(b.can || []).length ? `<div class="c-can"><b>После блока вы сможете:</b><ul>${b.can.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>` : ''}
          ${b.weeks.map(w => `<div class="c-week-row ${w.n === curWeek ? 'cur' : ''} ${w.n % 4 === 0 ? 'review' : ''}">
            <div class="c-wn">Неделя ${w.n}${w.n % 4 === 0 ? ' · повторение' : ''}</div>
            <div class="c-lessons">${w.lessons.map(l => lessonRow(l)).join('')}</div></div>`).join('')}
        </details>`).join('')}
    </div>

    <div class="card c-voice">
      <h3>${IC('speaker')} Озвучка</h3>
      <div class="setup-grid">
        <label>Озвучка <select id="cEngine">
          <option value="neural" ${store.get('tts_engine', 'neural') !== 'windows' ? 'selected' : ''}>Живой голос (записан заранее)</option>
          <option value="windows" ${store.get('tts_engine', 'neural') === 'windows' ? 'selected' : ''}>Голос Windows</option>
        </select></label>
        <label>Голос Windows <select id="cVoice"></select></label>
        <label>Скорость <select id="cRate">
          ${['0.7', '0.8', '0.9', '1', '1.1'].map(r => `<option value="${r}" ${String(store.get('tts_rate', '0.9')) === r ? 'selected' : ''}>${r}×</option>`).join('')}
        </select></label>
        <div><button class="btn" id="cVoiceTest">▶ Проверить</button></div>
      </div>
      <p class="muted small">Живой голос записан заранее для всех фраз и текстов курса и работает без интернета.
        Для слов, у которых записи нет (например, добавленных вручную), читает голос Windows — его можно выбрать здесь.</p>
    </div>`;

  $$('[data-open]', box).forEach(b => b.onclick = () => openLesson(b.dataset.open));
  $$('[data-level]', box).forEach(b => b.onclick = () => setCourseLevel(b.dataset.level).catch(e => toast(esc(e.message), 'err')));
  if (typeof bindPlacementCard === 'function') bindPlacementCard(box);
  $$('[data-pt-open]', box).forEach(b => b.onclick = () => showTab('patterns'));   // 1.16.0
  $$('[data-fresh]', box).forEach(b => b.onclick = async () => {
    if (!await confirmBox('Начать заново?', 'Сохранённый на паузе прогресс этого занятия будет сброшен.', 'Начать заново', 'danger')) return;
    openLesson(b.dataset.fresh, { fresh: true });
  });
  $$('[data-practice]', box).forEach(b => b.onclick = () => startPractice({ topics: [b.dataset.practice] }));
  if ($('#cPractice')) $('#cPractice').onclick = () => startPractice({});
  if ($('#cLsFix')) $('#cLsFix').onclick = async () => { showTab('listening'); if (typeof startLsFix === 'function') { LS.test = null; await startLsFix(); } };
  if ($('#cIrFix')) $('#cIrFix').onclick = () => { if (typeof irOpenFix === 'function') irOpenFix(); };
  $('#cReview').onclick = () => startPractice({ review: true });
  fillVoices();
  $('#cVoice').onchange = e => store.set('tts_voice', e.target.value);
  $('#cEngine').onchange = e => store.set('tts_engine', e.target.value);
  $('#cRate').onchange = e => store.set('tts_rate', e.target.value);
  $('#cVoiceTest').onclick = () => speak('Today we are going to revise the present perfect. Have you done your homework?');
}

/** Выбор уровня: A1 · A2 · B1 · B2 · C1, под кнопками — для кого уровень и чему он учит. */
function levelPickHtml(info) {
  const n = l => (l.id === 'b2' ? C.raw.b2 : l).blocks.flatMap(b => b.weeks.flatMap(w => w.lessons));
  return `<div class="card c-levels">
    <h3>${IC('course')} Уровень</h3>
    <div class="c-lvrow">${C.raw.levels.map(l => { const ls = n(l), d = ls.filter(x => doneOf(x.id)).length;
      return `<button class="c-lv ${l.id === info.id ? 'on' : ''}" data-level="${l.id}" aria-pressed="${l.id === info.id}"><b>${esc(l.title)}</b><span>${esc(l.name)}</span><small>${d ? `${d} из ${ls.length}` : `${ls.length} занятий`}</small></button>`; }).join('')}</div>
    <p class="muted small">${esc(info.desc)}</p>
    ${(info.can || []).length ? `<details class="c-can"><summary>Что вы сможете после уровня ${esc(info.title)}</summary><ul>${info.can.map(x => `<li>${esc(x)}</li>`).join('')}</ul></details>` : ''}
  </div>`;
}

/* 1.15.0: тематический блок вне 40 недель (например, «Герундий, инфинитив и предлоги») — проходится в любое время */
function extraBlockHtml(x) {
  const ls = x.lessons || [];
  const done = ls.filter(l => doneOf(l.id)).length;
  const nx = ls.find(l => l.ready && !doneOf(l.id));
  const rows = ls.map(l => lessonRow(l, nx && nx.id === l.id ? 'next' : '')).join('');
  return `<div class="card c-xblock">
    <h3>${IC('course')} Тематический блок: ${esc(x.title)}</h3>
    <p class="muted small">${esc(x.desc || '')} Можно проходить в любое время, параллельно с программой.</p>
    ${x.id === 'gp' ? `<div class="c-explain">${IC('hint')} Сначала запомните конструкции в тренажёре — карточки, квизы и повторение по расписанию.
      Занятия блока — итоговая проверка. <button class="btn small" data-pt-open>${IC('mode_cloze')} Тренажёр «Герундий и предлоги»</button></div>` : ''}
    <div class="c-lessons c-xlessons">${rows}</div>
    <div class="c-hero-btns">${nx ? `<button class="btn primary" data-open="${esc(nx.id)}">▶ ${done ? 'Продолжить блок' : 'Начать блок'}: ${esc(nx.label)}</button>`
      : `<span class="muted small">Блок пройден ${IC('party')} Темы блока теперь попадают в «Повторить грамматику».</span>`}
      <span class="muted small">${done} из ${ls.length}</span></div>
  </div>`;
}

function topicChip(t, names, cls, lessons) {
  const l = lessons[lessons.length - 1];
  // 1.9.0: слабая тема → работа над ошибками по ней (а не повтор всего урока)
  const act = l ? `data-open="${esc(l.id)}" title="Открыть занятие: ${esc(l.title)}"` : `title="По последним ${t.total} ответам${t.all_total ? `; за всё время ${pct(t.all_correct, t.all_total)}% из ${t.all_total}` : ''}"`;
  return `<span class="c-topic ${cls}" ${act}>
    ${esc(names[t.topic] || t.topic)} <b>${pct(t.correct, t.total)}%</b></span>`;
}

function blockDone(b) {
  const ls = b.weeks.flatMap(w => w.lessons);
  const d = ls.filter(l => doneOf(l.id)).length;
  return d ? `${d} из ${ls.length}` : ls.some(l => l.ready) ? '' : 'скоро';
}

/** Первое готовое и ещё не пройденное занятие — его подсвечиваем как «следующее». */
function nextLessonId() {
  const all = [...(C.index.diag ? [C.index.diag] : []), ...C.index.blocks.flatMap(b => b.weeks.flatMap(w => w.lessons))];
  const n = all.find(l => l.ready && !doneOf(l.id));
  return n ? n.id : null;
}
const lessonType = l => (/diag$/.test(l.id) ? 't-diag' : /^gp/.test(l.id) ? (/5$/.test(l.id) ? 't-c' : 't-a') : /a$/.test(l.id) ? 't-a' : /b$/.test(l.id) ? 't-b' : /c$/.test(l.id) ? 't-c' : '');

function lessonRow(l, cls = '') {
  const d = doneOf(l.id);
  cls += ' ' + lessonType(l) + (l.id === C._next ? ' next' : '');
  const st = d ? `<span class="c-score ${d.best_score / Math.max(1, d.total) >= 0.8 ? 'good' : d.best_score / Math.max(1, d.total) >= 0.6 ? 'mid' : 'bad'}">${pct(d.best_score, d.total)}%</span>` : '';
  if (!l.ready) return `<div class="c-lesson off ${cls}"><span class="c-lab">${esc(l.label)}</span><span>${esc(l.title)}</span><span class="muted small">скоро</span></div>`;
  const p = pausedOf(l.id);
  const ps = p ? `<span class="c-paused" title="Занятие на паузе — нажмите, чтобы продолжить">${IC('pause')} шаг ${Math.min(p.step + 1, p.steps)}/${p.steps}</span>` : '';
  return `<button class="c-lesson ${d ? 'done' : ''} ${cls}" data-open="${esc(l.id)}">
    <span class="c-lab">${p ? IC('pause') : d ? '✔' : '▶'} ${esc(l.label)}</span><span class="c-title">${esc(l.title)}</span>${st}${ps}${l.id === C._next && !p ? '<span class="c-next">следующее</span>' : ''}</button>`;
}

function fillVoices() {
  const sel = $('#cVoice');
  if (!sel) return;
  const vs = enVoices();
  const cur = store.get('tts_voice', '');
  sel.innerHTML = vs.length ? vs.map(v => `<option value="${esc(v.name)}" ${v.name === cur ? 'selected' : ''}>${esc(v.name)} (${esc(v.lang)})</option>`).join('')
    : '<option value="">Английских голосов не найдено</option>';
}
if (window.speechSynthesis) speechSynthesis.onvoiceschanged = () => fillVoices();

// ---------------------------------------------------------------------
// Урок: открыть, шаги, итог
// ---------------------------------------------------------------------
async function openLesson(id, { fresh = false } = {}) {
  let L;
  try { L = await fetchJson(`/static/course/${encodeURIComponent(id)}.json`); }
  catch (e) { toast(esc(e.message), 'err'); return; }
  Object.assign(C, { lesson: L, step: 0, score: 0, total: 0, topics: {}, answers: {}, startedAt: nowIso(), stepDone: false, snaps: [], _restore: null });
  // 1.9.0: занятие на паузе — продолжаем с того же шага
  const p = pausedOf(id);
  if (p && fresh) clearPause(id);
  else if (p && p.steps === L.steps.length && p.step <= L.steps.length) {
    Object.assign(C, { step: p.step, score: p.score, total: p.total, topics: p.topics || {}, answers: p.answers || {},
      startedAt: p.startedAt || C.startedAt, snaps: p.snaps || [], _restore: p.inputs || null });
  }
  document.body.classList.add('in-lesson');
  renderStep();
}

// ---------------------------------------------------------------------
// 1.9.0: пауза — выйти посреди урока и потом продолжить с того же места
// (хранится на этом компьютере: localStorage mv_course_pause = { id урока: состояние })
// ---------------------------------------------------------------------
const pausedAll = () => store.get('course_pause', {});
const pausedOf = id => pausedAll()[id] || null;
function clearPause(id) { const all = pausedAll(); if (all[id]) { delete all[id]; store.set('course_pause', all); } }
/** Что введено на текущем шаге (поля и выбранные варианты) — чтобы вернуть после паузы. */
function collectInputs() {
  const body = $('#cBody');
  if (!body) return null;
  return {
    step: C.step,
    vals: $$('input.c-in, textarea.c-ta', body).map(x => x.value),
    sel: $$('.c-item', body).map(li => { const b = $('.c-opt.sel', li); return b ? +b.dataset.k : -1; }),
  };
}
function restoreInputs(r) {
  const body = $('#cBody');
  if (!r || r.step !== C.step || !body) return;
  $$('input.c-in, textarea.c-ta', body).forEach((x, i) => { if (r.vals && r.vals[i]) x.value = r.vals[i]; });
  $$('.c-item', body).forEach((li, i) => { const k = r.sel && r.sel[i]; if (k >= 0) { const b = $(`.c-opt[data-k="${k}"]`, li); if (b) b.click(); } });
}
function savePause() {
  const L = C.lesson;
  if (!L || L.kind === 'practice' || C.step >= L.steps.length) return;
  const type = L.steps[C.step].type;
  // шаг уже проверен — продолжим со следующего; иначе — с начала этого шага (с тем, что успели ввести)
  const checked = SCORED.has(type) && C.stepDone;
  const step = checked ? C.step + 1 : C.step;
  const base = checked ? { score: C.score, total: C.total, topics: C.topics } : (C.snaps[C.step] || { score: C.score, total: C.total, topics: C.topics });
  const all = pausedAll();
  all[L.id] = {
    step, score: base.score, total: base.total, topics: base.topics, snaps: C.snaps.slice(0, step + 1),
    answers: C.answers, startedAt: C.startedAt, inputs: checked ? null : collectInputs(), steps: L.steps.length,
    title: L.title, ts: Date.now(),
  };
  store.set('course_pause', all);
}
window.addEventListener('beforeunload', () => { try { savePause(); } catch (_) { /* ничего */ } });

function nowIso() {
  const d = new Date(), p = n => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`;
}

async function closeLesson(ask = true) {
  const L = C.lesson;
  if (L && L.kind === 'practice') {
    if (ask && C.step < L.steps.length && C.total &&
      !await confirmBox('Закончить работу над ошибками?', 'Исправленные задания уже убраны из списка ошибок, остальные останутся.', 'Закончить', 'danger')) return;
  } else if (L && C.step < L.steps.length) {
    savePause();
    const p = pausedOf(L.id);
    if (p) toast(`${IC('pause')} Занятие на паузе (шаг ${Math.min(p.step + 1, p.steps)} из ${p.steps}). Продолжить можно в программе.`, 'ok', 4000);
  }
  stopRecording(); stopSpeech();
  C.lesson = null;
  document.body.classList.remove('in-lesson');
  loadCourse().catch(e => toast(esc(e.message), 'err'));
}

const STEP_NAMES = {
  theory: IC('reading') + ' Правило', choose: IC('choose') + ' Выберите вариант', gap: IC('edit') + ' Вставьте форму', transform: IC('review') + ' Перефразируйте',
  translate: IC('mode_translate') + ' Переведите', order: IC('mode_build') + ' Соберите предложение', vocab: IC('new_words') + ' Новые слова', text: IC('mode_listen') + ' Текст',
  dictation: IC('mode_dictation') + ' Диктант', speak: IC('mic') + ' Говорим', write: IC('write') + ' Пишем',
};

function renderStep() {
  const L = C.lesson;
  if (C.step >= L.steps.length) return finishLesson();
  const st = L.steps[C.step];
  // состояние счёта ДО этого шага — чтобы «Назад» и повторное прохождение шага не считали очки дважды
  C.snaps[C.step] = { score: C.score, total: C.total, topics: JSON.parse(JSON.stringify(C.topics)) };
  C.stepDone = !SCORED.has(st.type);
  C.stepRes = [0, 0];
  const box = $('#courseBox');
  box.innerHTML = `
    <div class="c-player">
      <div class="c-phead">
        <button class="btn small c-exit" id="cExit" title="${L.kind === 'practice' ? 'Закончить' : 'Пауза: выйти, потом продолжить с этого шага'}">${L.kind === 'practice' ? '✕ Закончить' : '⏸ Пауза'}</button>
        ${C.step > 0 ? '<button class="btn small c-exit" id="cBackTop" title="Предыдущий шаг (Alt+←)">← Назад</button>' : ''}
        <div class="c-ptitle"><b>${esc(L.title)}</b><span class="muted small">шаг ${C.step + 1} из ${L.steps.length}</span></div>
        <div class="c-pscore">${C.total ? `✔ ${C.score}/${C.total}` : ''}</div>
      </div>
      <div class="bar"><div style="width:${pct(C.step, L.steps.length)}%"></div></div>
      <div class="card c-step">
        <div class="c-stype">${STEP_NAMES[st.type] || st.type}</div>
        ${st.title ? `<h3>${esc(st.title)}</h3>` : ''}
        ${st.instruction ? `<p class="c-instr">${esc(st.instruction)}</p>` : ''}
        ${C.step === 0 && (L.can || []).length ? `<div class="c-can"><b>После занятия я могу:</b><ul>${L.can.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>` : ''}
        <div id="cBody"></div>
        <div class="c-actions">
          ${C.step > 0 ? '<button class="btn big c-back" id="cBack" title="Предыдущий шаг (Alt+←)">← Назад</button>' : '<button class="btn big c-back" id="cBack2" title="Выйти к списку занятий (прогресс сохранится)">⏸ Пауза</button>'}
          <button class="btn primary big" id="cCheck">Проверить</button>
          <button class="btn primary big hidden" id="cNext">Дальше →</button>
        </div>
      </div>
    </div>`;
  $('#cExit').onclick = () => closeLesson(true);
  if ($('#cBack2')) $('#cBack2').onclick = () => closeLesson(true);
  if ($('#cBack')) $('#cBack').onclick = () => prevStep();
  if ($('#cBackTop')) $('#cBackTop').onclick = () => prevStep();
  const r = RENDER[st.type];
  const api_ = r ? r(st, $('#cBody')) : { check: null };
  const check = $('#cCheck'), next = $('#cNext');
  const stepNo = C.step;
  if (api_.check) {
    check.onclick = async () => {
      if (C._checking || C.stepDone) return;
      C.stepRes = [0, 0];
      let res = api_.check();
      if (res && typeof res.then === 'function') {
        // 1.9.0: проверка ИИ (перевод) — ждём, показываем секунды
        C._checking = true; check.disabled = true;
        const t0 = Date.now();
        check.innerHTML = 'Проверяю… <span class="ai-sec">0 с</span>';
        const tick = setInterval(() => { const x = $('.ai-sec', check); if (x) x.textContent = Math.round((Date.now() - t0) / 1000) + ' с'; }, 500);
        try { res = await res; } catch (e) { res = false; toast(esc(e.message), 'err'); }
        finally { clearInterval(tick); C._checking = false; check.disabled = false; check.textContent = 'Проверить'; }
        if (C.lesson !== L || C.step !== stepNo) return;   // уже ушли с этого шага
      }
      if (!res) return;
      check.classList.add('hidden'); next.classList.remove('hidden'); C.stepDone = true;
      updatePlayerScore();
      // 1.9.0: звук ответа, как в тренировках (Настройки → «Звук верного ответа» / «Звук ошибки»)
      // 1.12.1: Ilya хочет слышать «верно», когда шаг в основном решён: ≥ 2/3 заданий верно — звук верного ответа
      if (C.stepRes[0] + C.stepRes[1]) playSfx(C.stepRes[0] * 3 >= (C.stepRes[0] + C.stepRes[1]) * 2 ? 'ok' : 'bad');
      savePause();
      next.focus();
    };
  } else { check.classList.add('hidden'); next.classList.remove('hidden'); }
  if (C._restore) { restoreInputs(C._restore); C._restore = null; }
  let saveT = null;
  const autosave = () => { clearTimeout(saveT); saveT = setTimeout(() => { if (C.lesson === L && C.step === stepNo) savePause(); }, 400); };
  $('#cBody').addEventListener('input', autosave);
  $('#cBody').addEventListener('click', autosave);
  savePause();
  next.onclick = () => { stopRecording(); stopSpeech(); C.step++; renderStep(); window.scrollTo(0, 0); };
  window.scrollTo(0, 0);
}

/** Вернуться на предыдущий шаг: счёт откатывается к состоянию до него, шаг можно пройти заново. */
function prevStep() {
  if (!C.lesson || C.step <= 0) return;
  stopRecording(); stopSpeech();
  C.step--;
  const sn = C.snaps[C.step];
  if (sn) { C.score = sn.score; C.total = sn.total; C.topics = JSON.parse(JSON.stringify(sn.topics)); }
  renderStep(); window.scrollTo(0, 0);
}
// 1.12.1: Ctrl+Enter — «Проверить»; Ctrl+Пробел вне поля ввода — «Слушать текст» (шаг с текстом) или первая кнопка ▶ шага
document.addEventListener('keydown', e => {
  if (!C.lesson || !document.body.classList.contains('in-lesson') || e.defaultPrevented) return;
  const visible = b => b && b.offsetParent !== null && !b.disabled && !b.classList.contains('hidden');
  if (e.key === 'Enter' && e.ctrlKey && !e.altKey) {
    const b = $('#cCheck');
    if (visible(b)) { e.preventDefault(); b.click(); }
    return;
  }
  if (e.ctrlKey && !e.altKey && (e.code === 'Space' || e.key === ' ')) {
    const a = document.activeElement;
    if (a && /^(INPUT|TEXTAREA)$/.test(a.tagName)) return;   // у полей свои клавиши
    const b = $('#cPlayText') || $('#cBody [data-play]');
    if (visible(b)) { e.preventDefault(); b.click(); }
  }
});
// Alt+← — предыдущий шаг урока
document.addEventListener('keydown', e => {
  if (e.altKey && e.key === 'ArrowLeft' && C.lesson && document.body.classList.contains('in-lesson')) { e.preventDefault(); prevStep(); }
});

function updatePlayerScore() { const el = $('.c-pscore'); if (el) el.textContent = C.total ? `✔ ${C.score}/${C.total}` : ''; }

const SCORED = new Set(['choose', 'gap', 'transform', 'translate', 'order', 'text', 'dictation']);

function topicOf(item, st) { return item.topic || st.topic || C.lesson.topic || ''; }
function mark(item, st, ok) {
  C.total++; if (ok) C.score++;
  if (C.stepRes) C.stepRes[ok ? 0 : 1]++;
  const t = topicOf(item, st);
  if (t) { const v = C.topics[t] || (C.topics[t] = [0, 0]); v[1]++; if (ok) v[0]++; }
  trackMistake(item, st, ok);
}

// ---------------------------------------------------------------------
// 1.9.0: список ошибок для «Работы над ошибками» (localStorage mv_course_mistakes)
// Задание с ошибкой попадает в список; когда его решили верно (здесь или в уроке) — уходит.
// ---------------------------------------------------------------------
const MK_TYPES = new Set(['choose', 'gap', 'transform', 'translate', 'order']);
const mistakeKey = (item, type) => [type, item.pre || '', item.q || item.ru || item.answer || ''].join('|');
const mistakesAll = () => store.get('course_mistakes', {});
function trackMistake(item, st, ok) {
  const L = C.lesson;
  if (!L || L.kind === 'diag' || !MK_TYPES.has(st.type) || !(item.q || item.ru || item.answer)) return;
  const k = item._mk || mistakeKey(item, st.type);
  const all = mistakesAll();
  if (ok) {
    if (all[k]) { delete all[k]; store.set('course_mistakes', all); C.fixed = (C.fixed || 0) + 1; }
    return;
  }
  const { _mk, ...clean } = item;
  const old = all[k];
  all[k] = {
    k, type: st.type, title: (old && old.title) || st.title || '', instruction: (old && old.instruction) || st.instruction || '',
    example: (old && old.example) || st.example || null,
    topic: topicOf(item, st), item: clean, lesson: (old && old.lesson) || L.id, ts: Date.now(), n: ((old && old.n) || 0) + 1,
  };
  store.set('course_mistakes', all);
}

/** 1.12.1: темы занятия, по которым в банке есть готовые задания (для кнопки «Ещё задания»). */
function moreTopics(L) {
  const bank = (C.bank && C.bank.topics) || {};
  const out = new Set();
  if (L.topic) out.add(L.topic);
  for (const st of L.steps || []) {
    if (st.topic) out.add(st.topic);
    for (const it of st.items || []) if (it && it.topic) out.add(it.topic);
  }
  return [...out].filter(t => (bank[t] || []).length);
}
const moreBoxHtml = (tps, again = false) => {
  if (!tps.length) return '';
  const names = (C.index && C.index.topics) || {};
  const n = tps.reduce((a, t) => a + ((C.bank.topics[t] || []).length), 0);
  return `<div class="c-fixbox c-morebox">
    <b>${IC('practice')} ${again ? 'Хочешь ещё?' : 'Если захочется ещё'}</b>
    <p>Готовые задания на те же темы (${tps.map(t => esc(names[t] || t)).join(', ')}): всего в запасе ${n}, сначала те, что ещё не попадались. Всё озвучено, учебники не нужны.</p>
    <button class="btn" id="cMore">${IC('practice')} Ещё задания по теме</button>
  </div>`;
};

async function finishLesson() {
  const L = C.lesson;
  if (L.kind === 'practice') return finishPractice();
  clearPause(L.id);
  const box = $('#courseBox');
  box.innerHTML = '<div class="card"><p>Сохраняю результат…</p></div>';
  let r = null, added = 0;
  try {
    r = await api('course/result', 'POST', {
      lesson_id: L.id, score: C.score, total: C.total, topics: C.topics, started_at: C.startedAt, data: { answers: C.answers },
    });
  } catch (e) { toast('Результат не сохранён: ' + esc(e.message), 'err', 6000); }
  if (r) showAchievements(r.new_achievements);
  // карточки урока → в колоду «Английский»
  const cards = lessonCards(L);
  if (cards.length) {
    try {
      const imp = await api('import-json', 'POST', { text: JSON.stringify({ words: cards }), dry_run: false });
      added = (imp.added || []).length;
    } catch (e) { toast('Карточки не добавлены: ' + esc(e.message), 'err', 6000); }
  }
  if (!C.bank) C.bank = await loadBank();
  const more = L.kind === 'diag' ? [] : moreTopics(L);
  const p = pct(C.score, C.total);
  const fixHere = L.kind === 'diag' ? 0 : Object.values(mistakesAll()).filter(m => m.lesson === L.id).length;
  const weakHere = Object.entries(C.topics).filter(([, v]) => v[1] >= 3 && v[0] / v[1] < 0.7).map(([t]) => (C.index && C.index.topics[t]) || t);
  box.innerHTML = `
    <div class="card c-done">
      <div class="c-done-emoji">${!C.total ? IC('choose', 'ico-big') : p >= 85 ? IC('trophy','ico-big') : p >= 65 ? IC('thumbs_up', 'ico-big') : IC('muscle', 'ico-big')}</div>
      <h2>Занятие пройдено</h2>
      <p class="c-done-title">${esc(L.title)}</p>
      ${C.total ? `<div class="c-done-score">${C.score} из ${C.total} <span class="muted">(${p}%)</span></div>` : ''}
      ${r ? `<p>${IC('xp')} +${r.xp} очков${r.first_time ? ' (включая +10 за первое прохождение)' : ''} · ${IC('streak')} серия ${r.streak}</p>` : ''}
      ${cards.length ? `<p>${IC('add_cards')} В карточки «Английский» добавлено: <b>${added}</b>${added < cards.length ? ` (остальные уже были)` : ''}</p>` : ''}
      ${weakHere.length ? `<p class="c-warn">Стоит повторить: ${weakHere.map(esc).join(', ')}</p>` : ''}
      ${L.kind === 'diag' ? diagSummary() : ''}
      ${(L.can || []).length ? `<div class="c-can"><b>Проверьте себя. Теперь я могу:</b><div class="c-check">${L.can.map(x => `<label><input type="checkbox"> <span>${esc(x)}</span></label>`).join('')}</div></div>` : ''}
      ${fixHere ? `<div class="c-fixbox">
        <b>${IC('mistakes')} Работа над ошибками</b>
        <p>Заданий с ошибками в этом занятии: <b>${fixHere}</b>. Разберите их сейчас — вместе с похожими заданиями на те же темы.
          Каждое решённое верно уходит из списка ошибок.</p>
        <button class="btn primary" id="cFix">${IC('mistakes')} Начать работу над ошибками</button>
      </div>` : ''}
      ${moreBoxHtml(more)}
      <div class="c-hero-btns">
        <button class="btn primary big" id="cBack">← К программе</button>
        <button class="btn big" id="cAgain">${IC('review')} Пройти ещё раз</button>
      </div>
    </div>`;
  const id = L.id;
  C.lesson = null;
  document.body.classList.remove('in-lesson');
  $('#cBack').onclick = () => loadCourse();
  $('#cAgain').onclick = () => openLesson(id, { fresh: true });
  if ($('#cFix')) $('#cFix').onclick = () => startPractice({ lesson: id });
  if ($('#cMore')) $('#cMore').onclick = () => startPractice({ topics: more, more: id });
  if (r) updateTopBadges(r.streak, r.xp_after);
}

// ---------------------------------------------------------------------
// 1.9.0: «Работа над ошибками» — мини-занятие из своих ошибок + банк заданий по тем же темам
// (static/course/practice.json) + задания уроков по этим темам, если банка не хватает.
// ---------------------------------------------------------------------
const PRACTICE_LIMIT = 12;
const PRACTICE_TYPES = ['choose', 'gap', 'transform', 'translate', 'order'];
const PRACTICE_DEFAULT = {
  choose: ['Выберите вариант', 'Выберите правильный вариант.'],
  gap: ['Вставьте форму', 'Поставьте слово в скобках в нужную форму (если подсказки нет — впишите недостающее слово).'],
  transform: ['Трансформация (B2 First, часть 4)', 'Закончите второе предложение так, чтобы смысл не изменился. Используйте слово в капслоке, не меняя его. 2–5 слов.'],
  translate: ['Переведите', 'Переведите на английский.'],
  order: ['Соберите предложение', 'Нажимайте на слова по порядку.'],
};
function weakTopicIds() {
  const p = C.progress;
  return ((p && p.topics) || []).filter(t => isStudied(t.topic) && t.total >= 5 && t.correct / t.total < 0.7)
    .sort((a, b) => a.correct / a.total - b.correct / b.total).map(t => t.topic);
}
// 1.9.7: «Повторить грамматику» — слабые темы + пройденные темы по кругу (давно не повторявшиеся первыми)
async function reviewTopics() {
  const bankT = Object.keys((C.bank && C.bank.topics) || {}).filter(t => !t.startsWith('V:'));   // 1.12.1: лексика — не сюда
  const covered = await studiedTopics();
  const last = store.get('topic_review', {});
  const weak = weakTopicIds().filter(t => bankT.includes(t));
  const rest = [...covered].filter(t => bankT.includes(t) && !weak.includes(t))
    .sort((a, b) => (last[a] || 0) - (last[b] || 0));
  // одна-две слабые темы + самые «давние» из пройденных, всего до 3 тем за порцию
  const out = [...weak.slice(0, 2)];
  for (const t of [...rest, ...weak.slice(2)]) { if (out.length >= 3) break; out.push(t); }
  return out;
}

async function buildPractice({ topics = null, lesson = null, review = false, more = false } = {}) {
  if (!C.index) await loadIndex();
  if (!C.bank) C.bank = await loadBank();
  if (review) return buildReview();
  await studiedTopics();
  const seen = store.get('practice_seen', {});
  // 1) свои ошибки (сначала свежие); ошибки по ещё не пройденным темам ждут своего занятия
  const mk = more ? [] : (lesson ? Object.values(mistakesAll()) : studiedMistakes())
    .filter(m => (!lesson || m.lesson === lesson) && (!topics || topics.includes(m.topic)))
    .sort((a, b) => b.ts - a.ts);
  const picked = mk.slice(0, 6).map(m => ({
    type: m.type, title: m.title, instruction: m.instruction, example: m.example, item: { ...m.item, topic: m.topic, _mk: m.k },
  }));
  const have = new Set(picked.map(x => x.item._mk));
  let tps = topics || [...new Set([...mk.map(m => m.topic), ...(lesson ? [] : weakTopicIds())])];
  if (!tps.length) tps = weakTopicIds();
  const fill = pool => {
    // давно не встречавшиеся — первыми
    pool = shuffle(pool).sort((a, b) => (seen[mistakeKey(a.item, a.type)] || 0) - (seen[mistakeKey(b.item, b.type)] || 0));
    for (const x of pool) {
      if (picked.length >= PRACTICE_LIMIT) break;
      const k = mistakeKey(x.item, x.type);
      if (have.has(k)) continue;
      have.add(k); picked.push(x);
    }
  };
  // 2) банк дополнительных заданий (1.12.1: у задания банка может быть свой заголовок и инструкция)
  fill(tps.flatMap(t => ((C.bank.topics || {})[t] || []).map(it => {
    const { type, title, instruction, ...item } = it;
    return { type, title, instruction, item: { ...item, topic: t } };
  })));
  // 3) не хватило — задания из готовых уроков по этим темам (для «Ещё заданий» — только из других занятий)
  if (picked.length < 6 && tps.length) {
    const ids = allLessons().filter(l => l.ready && !/diag$/.test(l.id) && !(more && l.id === more)).map(l => l.id);
    const pool = [];
    for (const id of ids) {
      let L2; try { L2 = await fetchJson(`/static/course/${encodeURIComponent(id)}.json`); } catch (_) { continue; }
      for (const st of L2.steps) {
        if (!PRACTICE_TYPES.includes(st.type)) continue;
        for (const it of st.items || []) {
          const t = it.topic || st.topic || L2.topic;
          if (tps.includes(t)) pool.push({ type: st.type, title: st.title, instruction: st.instruction, example: st.example, item: { ...it, topic: t } });
        }
      }
    }
    fill(pool);
  }
  const now = Date.now();
  picked.forEach(x => { seen[mistakeKey(x.item, x.type)] = now; });
  store.set('practice_seen', seen);
  // шаги: по видам заданий (и по одинаковой инструкции)
  const steps = [];
  for (const type of PRACTICE_TYPES) {
    const groups = new Map();
    for (const x of picked.filter(y => y.type === type)) {
      const [t0, i0] = PRACTICE_DEFAULT[type];
      const instr = x.instruction || i0;
      if (!groups.has(instr)) groups.set(instr, { type, title: x.title || t0, instruction: instr, example: x.example || undefined, items: [] });
      groups.get(instr).items.push(x.item);
    }
    steps.push(...groups.values());
  }
  const names = C.index.topics || {};
  const one = topics && topics.length === 1 ? names[topics[0]] || topics[0] : '';
  if (more) {
    return { id: 'practice', kind: 'practice', more: true, title: 'Ещё задания: ' + (topics || []).map(t => names[t] || t).join(', '), steps, fromMistakes: 0 };
  }
  return { id: 'practice', kind: 'practice', title: 'Работа над ошибками' + (one ? ': ' + one : ''), steps, fromMistakes: picked.filter(x => x.item._mk).length };
}

async function buildReview() {
  const seen = store.get('practice_seen', {});
  const tps = await reviewTopics();
  const picked = [], have = new Set();
  // до 4 своих ошибок (любые темы, свежие первыми)
  studiedMistakes().sort((a, b) => b.ts - a.ts).slice(0, 4).forEach(m => {
    picked.push({ type: m.type, title: m.title, instruction: m.instruction, example: m.example, item: { ...m.item, topic: m.topic, _mk: m.k } });
    have.add(m.k);
  });
  // остальное — поровну из выбранных тем, давно не встречавшиеся задания первыми
  const pools = tps.map(t => shuffle(((C.bank.topics || {})[t] || []).map(it => { const { type, ...item } = it; return { type, item: { ...item, topic: t } }; }))
    .sort((a, b) => (seen[mistakeKey(a.item, a.type)] || 0) - (seen[mistakeKey(b.item, b.type)] || 0)));
  let i = 0, guard = 0;
  while (picked.length < PRACTICE_LIMIT && pools.some(p => p.length) && guard++ < 500) {
    const p = pools[i++ % pools.length];
    const x = p.shift();
    if (!x) continue;
    const k = mistakeKey(x.item, x.type);
    if (have.has(k)) continue;
    have.add(k); picked.push(x);
  }
  const now = Date.now();
  picked.forEach(x => { seen[mistakeKey(x.item, x.type)] = now; });
  store.set('practice_seen', seen);
  const last = store.get('topic_review', {});
  tps.forEach(t => { last[t] = now; });
  store.set('topic_review', last);
  const steps = [];
  for (const type of PRACTICE_TYPES) {
    const groups = new Map();
    for (const x of picked.filter(y => y.type === type)) {
      const [t0, i0] = PRACTICE_DEFAULT[type];
      const instr = x.instruction || i0;
      if (!groups.has(instr)) groups.set(instr, { type, title: x.title || t0, instruction: instr, example: x.example || undefined, items: [] });
      groups.get(instr).items.push(x.item);
    }
    steps.push(...groups.values());
  }
  const names = C.index.topics || {};
  return { id: 'practice', kind: 'practice', review: true, title: 'Повторение грамматики: ' + tps.map(t => names[t] || t).join(', '),
    steps, fromMistakes: picked.filter(x => x.item._mk).length };
}

async function startPractice(opts = {}) {
  let L;
  try { L = await buildPractice(opts); } catch (e) { toast(esc(e.message), 'err'); return; }
  if (!L.steps.length) {
    toast(opts.review ? 'Повторять пока нечего — сначала пройдите первое занятие с грамматикой.' : 'Для этой темы пока нет заданий — ошибок нет, а дополнительный банк ещё не написан.', '', 5000);
    return;
  }
  Object.assign(C, { lesson: L, step: 0, score: 0, total: 0, topics: {}, answers: {}, startedAt: nowIso(), stepDone: false, snaps: [], fixed: 0, practiceOpts: opts, _restore: null });
  document.body.classList.add('in-lesson');
  renderStep();
}

async function finishPractice() {
  const L = C.lesson;
  const box = $('#courseBox');
  box.innerHTML = '<div class="card"><p>Сохраняю результат…</p></div>';
  let r = null;
  try { r = await api('course/practice', 'POST', { score: C.score, total: C.total, topics: C.topics, started_at: C.startedAt }); }
  catch (e) { toast('Результат не сохранён: ' + esc(e.message), 'err', 6000); }
  if (r) showAchievements(r.new_achievements);
  const p = pct(C.score, C.total);
  const left = Object.keys(mistakesAll()).length;
  const opts = C.practiceOpts || {};
  box.innerHTML = `
    <div class="card c-done">
      <div class="c-done-emoji">${p >= 85 ? IC('trophy', 'ico-big') : p >= 65 ? IC('thumbs_up', 'ico-big') : IC('muscle', 'ico-big')}</div>
      <h2>${L.review ? 'Повторение готово' : L.more ? 'Готово!' : 'Работа над ошибками готова'}</h2>
      <p class="c-done-title">${esc(L.title)}</p>
      ${C.total ? `<div class="c-done-score">${C.score} из ${C.total} <span class="muted">(${p}%)</span></div>` : ''}
      ${L.fromMistakes ? `<p>Исправлено своих ошибок: <b>${C.fixed || 0}</b> из ${L.fromMistakes}</p>` : ''}
      ${r && r.xp ? `<p>${IC('xp')} +${r.xp} очков · ${IC('streak')} серия ${r.streak}</p>` : ''}
      <p class="muted small">${left ? `В списке ошибок осталось заданий: ${left}.` : 'Список ошибок пуст.'}</p>
      <div class="c-hero-btns">
        <button class="btn primary big" id="cBack">← К программе</button>
        <button class="btn big" id="cAgain">${IC(L.review ? 'review' : L.more ? 'practice' : 'mistakes')} Ещё порция</button>
        ${L.review ? `<button class="btn big" id="cWords" title="Короткая разминка: слова и фразы из занятий">${IC('practice')} + 5 слов</button>` : ''}
      </div>
    </div>`;
  C.lesson = null;
  document.body.classList.remove('in-lesson');
  $('#cBack').onclick = () => loadCourse();
  if ($('#cWords')) $('#cWords').onclick = () => startSession({ scope: 'today', size: 5, warmup: true });
  $('#cAgain').onclick = () => startPractice(opts.lesson ? { topics: [...new Set(L.steps.flatMap(s => s.items.map(i => i.topic)))] } : opts);
  if (r) updateTopBadges(r.streak, r.xp_after);
}

function diagSummary() {
  const names = (C.index && C.index.topics) || {};
  const rows = Object.entries(C.topics).sort((a, b) => a[1][0] / a[1][1] - b[1][0] / b[1][1]);
  return `<div class="c-extra"><b>Результат по темам</b> (красные — будем повторять чаще):
    <div class="c-topics">${rows.map(([t, v]) => `<span class="c-topic ${v[0] / v[1] < 0.7 ? 'weak' : 'good'}">${esc(names[t] || t)} <b>${v[0]}/${v[1]}</b></span>`).join('')}</div></div>`;
}

function lessonCards(L) {
  const tagW = L.level ? `EN ${L.level.toUpperCase()} W${String(L.week).padStart(2, '0')}` : L.week ? `EN W${String(L.week).padStart(2, '0')}` : 'EN';
  const out = [];
  for (const st of L.steps) {
    if (st.type !== 'vocab') continue;
    for (const it of st.items || []) {
      out.push({
        term: it.term, translation: it.translation, definition: it.definition || '', notes: it.note || '',
        examples: (it.examples || []).filter(e => e.en), tags: [tagW, it.tag || 'Vocab'],
      });
    }
  }
  for (const c of L.cards || []) out.push({ ...c, notes: c.notes || c.note || '', tags: c.tags && c.tags.length ? c.tags : [tagW] });
  return out.filter(c => c.term && c.translation);
}

// ---------------------------------------------------------------------
// Проверка ответов
// ---------------------------------------------------------------------
const NUMS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve',
  'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen', 'twenty'];

/** Базовая чистка: регистр, кавычки, знаки препинания, пробелы, числа словами. */
function canon(s) {
  return spokenNorm(s).toLowerCase()   // 1.12.2: 12 − 5 = 7 ↔ twelve minus five equals seven
    .replace(/[’‘`´]/g, "'").replace(/[“”«»"]/g, '')
    .replace(/\bcan not\b/g, 'cannot')
    // 1.9.0: сокращения без апострофа (dont, doesnt, cant) — частая «клавиатурная» небрежность
    .replace(/\b(do|does|did|is|are|was|were|have|has|had|could|would|should|must|need)nt\b/g, "$1n't")
    .replace(/\bcant\b/g, "can't").replace(/\bwont\b/g, "won't")
    .replace(/[.,!?;:—–]/g, ' ').replace(/(^|\s)-+|-+(\s|$)/g, ' ')
    .replace(/\b(\d{1,2})\b/g, (m, d) => (+d <= 20 ? NUMS[+d] : m))
    .replace(/\s+/g, ' ').trim();
}

/** Все варианты строки с раскрытыми сокращениями: "she's" → "she is", "she has"; "I'd" → "I would", "I had". */
function variants(s) {
  let list = [canon(s)
    .replace(/\bwon't\b/g, 'will not').replace(/\bcan't\b/g, 'cannot').replace(/\bshan't\b/g, 'shall not')
    .replace(/\bain't\b/g, 'is not').replace(/n't\b/g, ' not')
    .replace(/'m\b/g, ' am').replace(/'re\b/g, ' are').replace(/'ve\b/g, ' have').replace(/'ll\b/g, ' will')];
  for (const [re, opts] of [[/'d\b/, [' would', ' had']], [/'s\b/, [' is', ' has', "'s"]]]) {
    const out = [];
    for (const v of list) {
      if (!re.test(v)) { out.push(v); continue; }
      // раскрываем каждое вхождение по очереди (ограничиваем рост)
      let cur = [v];
      for (let k = 0; k < 3 && cur.some(x => re.test(x)); k++) {
        cur = cur.flatMap(x => (re.test(x) ? opts.map(o => x.replace(re, o === "'s" ? '\u0001' : o)) : [x]));
      }
      out.push(...cur.map(x => x.replace(/\u0001/g, "'s")));
    }
    list = out.slice(0, 64);
  }
  return new Set(list.map(x => x.replace(/\s+/g, ' ').trim()));
}

/** Ответ с необязательными словами в скобках: "I have been teaching (here) for five years" */
function expandOptional(a) {
  let list = [String(a)];
  for (let k = 0; k < 4 && list.some(x => /\([^)]*\)/.test(x)); k++) {
    list = list.flatMap(x => {
      const m = x.match(/\(([^)]*)\)/);
      if (!m) return [x];
      return [x.replace(m[0], m[1]), x.replace(m[0], '')];
    });
  }
  return list;
}

/** 1.9.1: ответ без скобок необязательных слов: «I think (that) …» → «I think that …» (так он записан живым голосом). */
const plainAns = a => expandOptional(String(a || ''))[0].replace(/\s+/g, ' ').replace(/\s+([.,!?])/g, '$1').trim();

/**
 * Совпадает ли ответ с одним из правильных. Возвращает { ok, near, typos, best }.
 * typos: true — 1.9.0: прощаем опечатки в отдельных словах ([{ g, r }] — что написано / как надо),
 * если слово не превратилось в другую грамматическую форму (work ↔ works, drive ↔ drove — это ошибка).
 */
function matchAnswer(given, answers, { fuzzy = false, typos = false } = {}) {
  const g = variants(given);
  const all = answers.flatMap(expandOptional);
  for (const a of all) {
    for (const v of variants(a)) if (g.has(v)) return { ok: true, best: a };
  }
  if (typos) {
    for (const a of all) {
      for (const v of variants(a)) {
        const aw = v.split(' ');
        for (const gv of g) {
          const gw = gv.split(' ');
          if (gw.length !== aw.length) continue;
          const t = [];
          if (gw.every((w, i) => w === aw[i] || (typoOk(w, aw[i]) && t.push({ g: w, r: aw[i] })))) return { ok: true, typos: t, best: a };
        }
      }
    }
  }
  // 1.9.9: верная форма, но лишний/пропущенный артикль (doesn't eat a) — засчитываем с пометкой
  if (typos) {
    const ART = new Set(['a', 'an', 'the']);
    const strip = v => v.split(' ').filter(w => w && !ART.has(w));
    for (const a of all) {
      for (const v of variants(a)) {
        if (/\b(a few|a little|few|little)\b/.test(v)) continue;   // a few / few — разный смысл
        const aw = strip(v);
        if (!aw.length) continue;                                   // ответ — сам артикль
        for (const gv of g) {
          const gw = strip(gv);
          if (gw.length !== aw.length) continue;
          const t = [];
          if (!gw.every((w, i) => w === aw[i] || (typoOk(w, aw[i]) && t.push({ g: w, r: aw[i] })))) continue;
          const cnt = x => x.split(' ').filter(w => ART.has(w)).reduce((m, w) => (m[w] = (m[w] || 0) + 1, m), {});
          const ca = cnt(v), cg = cnt(gv);
          const extra = Object.keys(cg).filter(w => cg[w] > (ca[w] || 0));
          const missing = Object.keys(ca).filter(w => ca[w] > (cg[w] || 0));
          return { ok: true, typos: t, art: { extra, missing }, best: a };
        }
      }
    }
  }
  if (fuzzy) {
    const g0 = [...g][0];
    for (const a of all) {
      const a0 = [...variants(a)][0];
      if (a0.length >= 15 && levC(g0, a0) === 1) return { ok: true, near: true, best: a };
    }
  }
  return { ok: false, best: answers[0] };
}

// --- 1.9.0: опечатка или другая форма слова? ---
// Служебные слова короткие, и «опечатка» в них почти всегда меняет грамматику (is/it, an/a, on/in, has/had).
const FUNC_WORDS = new Set(('a an the am is are was were be been being have has had having do does did done will would shall should can could ' +
  'may might must not no to of in on at for by with from up out off into onto than then that this these those there their they them he she it ' +
  'we you i me my your his her its our us who whom whose which what when where why how if as so but or and any some much many more most ' +
  'less least very too also just yet ever never since ago').split(' '));
// неправильные глаголы: формы одной строки — разные формы, а не опечатки (drive/drove, write/wrote)
const IRREG = {};
('be was were been|begin began begun|break broke broken|bring brought|build built|buy bought|catch caught|choose chose chosen|come came|' +
 'cost|cut|do did done|draw drew drawn|drink drank drunk|drive drove driven|eat ate eaten|fall fell fallen|feel felt|fight fought|find found|' +
 'fly flew flown|forget forgot forgotten|get got gotten|give gave given|go went gone|grow grew grown|have had|hear heard|hide hid hidden|' +
 'hit|hold held|hurt|keep kept|know knew known|lead led|learn learnt learned|leave left|lend lent|let|lie lay lain|lose lost|make made|' +
 'mean meant|meet met|pay paid|put|read|ride rode ridden|ring rang rung|rise rose risen|run ran|say said|see saw seen|sell sold|send sent|' +
 'set|shake shook shaken|shine shone|shoot shot|show showed shown|shut|sing sang sung|sink sank sunk|sit sat|sleep slept|speak spoke spoken|' +
 'spend spent|stand stood|steal stole stolen|swim swam swum|take took taken|teach taught|tear tore torn|tell told|think thought|throw threw thrown|' +
 'understand understood|wake woke woken|wear wore worn|win won|write wrote written|fit|forgive forgave forgiven|freeze froze frozen|bite bit bitten|' +
 'blow blew blown|bend bent|burn burnt burned|dream dreamt dreamed|feed fed|hang hung|lay laid|light lit|mistake mistook mistaken|spell spelt spelled|' +
 'spill spilt spilled|stick stuck|strike struck|sweep swept|swing swung|bear bore born borne|beat beaten|become became|bet|bleed bled|breed bred|' +
 'dig dug|forbid forbade forbidden|deal dealt|overcome overcame|quit|seek sought|sew sewed sewn|shrink shrank shrunk|spin spun|split|spread|' +
 'sting stung|swear swore sworn|upset|weep wept|wind wound|withdraw withdrew withdrawn').split('|')
  .forEach((row, i) => row.split(' ').forEach(f => { (IRREG[f] || (IRREG[f] = new Set())).add(i); }));
const sameIrreg = (a, b) => !!(IRREG[a] && IRREG[b] && [...IRREG[a]].some(i => IRREG[b].has(i)));

/** Правильные формы глагола/существительного по правилам правописания. */
const CVC = w => /^[^aeiou]*[aeiou][^aeiouwxy]$/.test(w);
const ing = b => (/ie$/.test(b) ? b.slice(0, -2) + 'ying' : /[^aeio]e$/.test(b) ? b.slice(0, -1) + 'ing' : CVC(b) ? b + b.slice(-1) + 'ing' : b + 'ing');
const ed = b => (/e$/.test(b) ? b + 'd' : /[^aeiou]y$/.test(b) ? b.slice(0, -1) + 'ied' : CVC(b) ? b + b.slice(-1) + 'ed' : b + 'ed');
const es = b => (/(s|sh|ch|x|z|o)$/.test(b) ? b + 'es' : /[^aeiou]y$/.test(b) ? b.slice(0, -1) + 'ies' : b + 's');
function formsOf(word) {
  // возможные начальные формы, из которых правильно получается word
  const cands = new Set([word]);
  const strip = (suf, alts) => { if (word.endsWith(suf) && word.length - suf.length >= 2) { const b = word.slice(0, -suf.length); alts(b).forEach(x => cands.add(x)); } };
  strip('ing', b => [b, b + 'e', b.replace(/(.)\1$/, '$1'), b.replace(/y$/, 'ie')]);
  strip('ed', b => [b, b + 'e', b.replace(/(.)\1$/, '$1'), b.replace(/i$/, 'y')]);
  strip('d', b => [b]);
  strip('es', b => [b, b.replace(/i$/, 'y')]);
  strip('s', b => [b]);
  const out = new Set([word]);
  for (const b of cands) {
    if (b !== word && ![ing(b), ed(b), es(b)].includes(word)) continue;   // кандидат не даёт word по правилам
    [b, ing(b), ed(b), es(b)].forEach(x => out.add(x));
  }
  return out;
}
/** Расстояние с перестановкой соседних букв (beleive → believe = 1). */
function osa(a, b) {
  if (Math.abs(a.length - b.length) > 2) return 9;
  const d = Array.from({ length: a.length + 1 }, (_, i) => Array.from({ length: b.length + 1 }, (_, j) => (i ? (j ? 0 : i) : j)));
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      const c = a[i - 1] === b[j - 1] ? 0 : 1;
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + c);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
    }
  }
  return d[a.length][b.length];
}
/** Слово g — опечатка в r (засчитываем), а не другое слово / другая форма? */
function typoOk(g, r) {
  if (g === r) return true;
  if (r.length < 4 || g.length < 3 || FUNC_WORDS.has(r) || FUNC_WORDS.has(g) || /\d|'/.test(r + g)) return false;
  const d = osa(g, r);
  if (d > (r.length >= 8 ? 2 : 1)) return false;
  if (formsOf(r).has(g) || formsOf(g).has(r) || sameIrreg(g, r)) return false;
  return true;
}
const artHtml = a => (a && (a.extra.length || a.missing.length)
  ? `<div class="c-typo">✔ Форма верная — засчитано, но с артиклем ошибка: ${[
    ...a.extra.map(w => `лишний <s>${esc(w)}</s>`), ...a.missing.map(w => `нужен <b>${esc(w)}</b>`)].join(', ')}</div>` : '');
const typoHtml = t => (t && t.length ? `<div class="c-typo">✔ Засчитано, но есть опечатк${t.length > 1 ? 'и' : 'а'}: ${t.map(x => `<s>${esc(x.g)}</s> → <b>${esc(x.r)}</b>`).join(', ')}</div>` : '');

function levC(a, b) {
  if (Math.abs(a.length - b.length) > 2) return 9;
  const dp = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    let prev = dp[0]; dp[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const tmp = dp[j];
      dp[j] = Math.min(dp[j] + 1, dp[j - 1] + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1));
      prev = tmp;
    }
  }
  return dp[b.length];
}

/** Свои варианты ответа, которые пользователь отметил как верные. */
const myAnswersKey = (st, i) => `${C.lesson.id}:${C.step}:${i}`;
const myAnswers = key => (store.get('my_answers', {})[key] || []);
function addMyAnswer(key, text) {
  const all = store.get('my_answers', {});
  (all[key] || (all[key] = [])).push(text);
  store.set('my_answers', all);
}

// ---------------------------------------------------------------------
// Шаги
// ---------------------------------------------------------------------
// 1.19.0: полное предложение для «выбора»; вариант «—» (ничего не нужно) просто убирает пропуск. То же самое в tools/course/gen_audio.py
function chooseFull(it) {
  if (!it.q.includes('___')) return '';
  const o = it.options[it.answer];
  if (o !== '—') return joinShort(it.q.replace('___', o));
  const s = it.q.replace('___', '').replace(/\s+/g, ' ').replace(/\s+([.,!?])/g, '$1').trim();
  return s.charAt(0).toUpperCase() + s.slice(1);
}
// 1.19.0: «I 'll» после подстановки ответа → «I'll»; русские подсказки (в скобках или «Эссе:» в начале) вслух не читаются. То же самое в tools/course/gen_audio.py
const joinShort = s => s.replace(/(\w) '(ll|re|ve|s|d|m)\b/g, "$1'$2");
const spokenPart = s => s.replace(/\s*\([^()]*[А-Яа-яЁё][^()]*\)/g, '').replace(/^[^:]*[А-Яа-яЁё][^:]*:\s*/, '');
const sayBtn = (text, label = IC('speaker')) => !/[A-Za-z]/.test(text) ? '' : `<button class="say" type="button" data-say="${esc(text)}" title="Послушать">${label}</button>`;
/** Список исправлений ИИ: было → стало — пояснение. */
const aiMistakesHtml = list => ((list || []).length ? `<ul class="ai-mistakes">${list.map(m =>
  `<li${m.not_found ? ' class="nf" title="Этого фрагмента нет в тексте — возможно, ИИ ошибся"' : ''}><s>${esc(m.wrong)}</s> → <b>${esc(m.right)}</b>${m.note ? ` <span class="muted">— ${esc(m.note)}</span>` : ''}${m.not_found ? ' <span class="muted">(в тексте не найдено?)</span>' : ''}</li>`).join('')}</ul>` : '');
const explainHtml = it => (it.explain ? `<div class="c-explain">${IC('hint')} ${esc(it.explain)}</div>` : '');
/** Безопасный HTML правила: только разрешённые теги, без атрибутов. */
function safeHtml(h) {
  return String(h || '').replace(/<(\/?)([a-zA-Z0-9]+)[^>]*>/g, (m, sl, tag) =>
    (['p', 'b', 'i', 'ul', 'ol', 'li', 'table', 'tr', 'th', 'td', 'br'].includes(tag.toLowerCase()) ? `<${sl}${tag.toLowerCase()}>` : ''))
    .replace(/<(?!\/?(p|b|i|ul|ol|li|table|tr|th|td|br)>)/g, '&lt;');
}
/** Предложение с ___ → HTML с полями ввода */
function gapHtml(q, cls = 'c-in') {
  return esc(q).split('___').map((part, i, arr) => part + (i < arr.length - 1 ? `<input class="${cls}" data-g="${i}" autocomplete="off" spellcheck="false">` : '')).join('');
}

const RENDER = {
  theory(st, el) {
    el.innerHTML = `
      <div class="c-theory">${safeHtml(st.html)}</div>
      ${(st.examples || []).length ? `<h4>Примеры</h4><div class="c-examples">${st.examples.map(e => `
        <div class="c-ex">${sayBtn(e.en)}<div><div>${esc(e.en)}</div>${e.ru ? `<div class="muted small">${esc(e.ru)}</div>` : ''}</div></div>`).join('')}</div>` : ''}
      ${(st.traps || []).length ? `<h4>${IC('mistakes')} Ловушки</h4><div class="c-traps">${st.traps.map(t => `
        <div class="c-trap"><div class="no">✘ ${esc(t.wrong)}</div><div class="ok">✔ ${esc(t.right)} ${sayBtn(t.right)}</div>${t.why ? `<div class="muted small">${esc(t.why)}</div>` : ''}</div>`).join('')}</div>` : ''}`;
    return {};
  },

  choose(st, el) {
    const items = st.items || [];
    const pick = {};
    el.innerHTML = `<ol class="c-items">${items.map((it, i) => `
      <li class="c-item" data-i="${i}"><div class="c-q">${esc(it.q)}</div>
        <div class="c-opts">${it.options.map((o, k) => `<button class="c-opt" data-k="${k}">${esc(o)}</button>`).join('')}</div>
        <div class="c-fb"></div></li>`).join('')}</ol>`;
    $$('.c-item', el).forEach(li => $$('.c-opt', li).forEach(b => b.onclick = () => {
      if (C.stepDone) return;
      pick[li.dataset.i] = +b.dataset.k;
      $$('.c-opt', li).forEach(x => x.classList.toggle('sel', x === b));
    }));
    return {
      check() {
        const missing = items.findIndex((_, i) => pick[i] === undefined);
        if (missing >= 0 && !C._confirmEmpty) { toast('Ответьте на все пункты (или нажмите «Проверить» ещё раз)'); C._confirmEmpty = true; return false; }
        C._confirmEmpty = false;
        items.forEach((it, i) => {
          const li = $(`.c-item[data-i="${i}"]`, el);
          const ok = pick[i] === it.answer;
          mark(it, st, ok);
          $$('.c-opt', li).forEach((x, k) => { x.disabled = true; x.classList.toggle('right', k === it.answer); x.classList.toggle('wrong', k === pick[i] && !ok); });
          li.classList.add(ok ? 'is-ok' : 'is-bad');
          const full = chooseFull(it);
          $('.c-fb', li).innerHTML = (ok ? '' : `<div class="no">Верно: <b>${esc(it.options[it.answer])}</b></div>`) +
            (full ? `<div class="c-full">${sayBtn(spokenPart(full))} ${esc(full)}</div>` : '') + explainHtml(it);
        });
        return true;
      },
    };
  },

  gap(st, el) { return gapLike(st, el, false); },
  transform(st, el) {
    const r = gapLike(st, el, true);
    store.set('howto_transform_seen', store.get('howto_transform_seen', 0) + 1);
    return r;
  },

  translate(st, el) {
    const items = st.items || [];
    el.innerHTML = `<ol class="c-items">${items.map((it, i) => `
      <li class="c-item" data-i="${i}"><div class="c-q">🇷🇺 ${esc(it.ru)}</div>
        <textarea class="c-ta" rows="2" spellcheck="false" placeholder="По-английски…"></textarea>
        <div class="c-fb"></div></li>`).join('')}</ol>
      ${aiReady() ? `<p class="muted small c-ai-hint">${IC('hint')} Переводы, не совпавшие с эталоном, проверит ${esc(S.ai.provider_name)}: другие верные слова и порядок тоже засчитываются.</p>` : ''}`;
    // ответ показан → оценка и объяснение по одному пункту
    const show = (it, i, given, res, ai, again = false) => {
      const li = $(`.c-item[data-i="${i}"]`, el);
      const key = myAnswersKey(st, i);
      const ok = ai ? ai.verdict !== 'wrong' : res.ok;
      if (!again) mark(it, st, ok);
      else if (ok && li.classList.contains('is-bad')) {
        // 1.9.10: повторная проверка ИИ засчитала то, что раньше было ошибкой
        C.score++;
        if (C.stepRes) { C.stepRes[0]++; C.stepRes[1]--; }
        const t = topicOf(it, st); if (t && C.topics[t]) C.topics[t][0]++;
        trackMistake(it, st, true);
        updatePlayerScore();
      }
      li.classList.remove('is-ok', 'is-bad');
      li.classList.add(ok ? 'is-ok' : 'is-bad');
      const others = it.answers.filter(a => a !== res.best).slice(0, 3);
      let head;
      if (ai) {
        const fixed = ai.corrected && canon(ai.corrected) !== canon(given);
        head = (ai.verdict === 'correct' ? `<div class="ok">✔ Верно${res.ok ? '' : ' — хоть и не так, как в эталоне'}</div>`
          : ai.verdict === 'typos' ? '<div class="ok">✔ Засчитано, но есть опечатки</div>' : '<div class="no">✘ Есть ошибка</div>') +
          aiMistakesHtml(ai.mistakes) +
          (fixed ? `<div class="ai-fixed"><small>Твой перевод, исправленный</small>${esc(ai.corrected)}</div>` : '') +
          (ai.why ? `<div class="c-why">${IC('hint')} ${esc(ai.why)}</div>` : '') +
          `<div class="muted small c-ref">Эталон: ${sayBtn(plainAns(res.best))} ${esc(res.best)}</div>`;
      } else {
        head = (res.ok ? `<div class="ok">✔ Верно${res.near ? ' (с опечаткой — сравните)' : ''}</div>${typoHtml(res.typos)}${artHtml(res.art)}` : '<div class="no">✘ Эталон:</div>') +
          `<div class="c-full">${sayBtn(plainAns(res.best))} <b>${esc(res.best)}</b></div>`;
      }
      $('.c-fb', li).innerHTML = head +
        (!ai && others.length ? `<div class="muted small">Тоже верно: ${others.map(esc).join(' · ')}</div>` : '') +
        explainHtml(it) +
        (!ok && given ? `<button class="btn small ghost c-mine">Мой вариант тоже верен</button>` : '');
      const mine = $('.c-mine', li);
      if (mine) mine.onclick = () => {
        addMyAnswer(key, given); C.score++;
        const t = topicOf(it, st); if (t && C.topics[t]) C.topics[t][0]++;
        trackMistake(it, st, true);
        li.classList.replace('is-bad', 'is-ok'); mine.replaceWith(Object.assign(document.createElement('div'), { className: 'ok small', textContent: '✔ Засчитано и запомнено' }));
        updatePlayerScore();
      };
    };
    return {
      check() {
        const rows = items.map((it, i) => {
          const ta = $(`.c-item[data-i="${i}"] textarea`, el);
          ta.readOnly = true;
          const given = ta.value.trim();
          const res = given ? matchAnswer(given, [...it.answers, ...myAnswers(myAnswersKey(st, i))], { fuzzy: true, typos: true }) : { ok: false, best: it.answers[0] };
          return { it, i, given, res };
        });
        const ask = rows.filter(r => !r.res.ok && r.given);
        const stepNo = C.step;
        const finish = (aiItems, err, meta, again = false) => {
          if (again && (C.step !== stepNo || !el.isConnected)) return true;   // уже ушли с этого шага
          (again ? ask : rows).forEach(r => show(r.it, r.i, r.given, r.res, aiItems && aiItems[r.i], again));
          const note = $('.c-ai-hint', el) || $('.ai-err', el);
          if (err) {
            const box = document.createElement('div');
            box.className = 'ai-check ai-err';
            box.innerHTML = `Проверка ИИ не сработала: ${esc(err)}<br><span class="muted">Сравните с эталоном сами; если ваш вариант верен — «Мой вариант тоже верен». Или попробуйте ещё раз.</span>
              <div><button class="btn small c-ai-retry">↻ Повторить проверку</button></div>`;
            if (note) note.replaceWith(box); else el.appendChild(box);
            $('.c-ai-retry', box).onclick = e => {
              e.target.disabled = true; e.target.textContent = 'Проверяю…';
              ask_(true);
            };
          } else if (meta && note) {
            if (!note.classList.contains('c-ai-hint')) { note.className = 'muted small c-ai-hint'; }
            note.innerHTML = `Проверил ${esc(meta.by)}${meta.model ? ' (' + esc(meta.model) + ')' : ''}${meta.fell_back ? ' — запасная модель' : ''} · ${(meta.ms / 1000).toFixed(1)} с · осталось сегодня: ${meta.left_today}`;
          } else if (note) note.remove();
          return true;
        };
        if (!ask.length || !aiReady()) return finish(null, null, null);
        const topicId = topicOf(items[0] || {}, st);
        const ask_ = again => {
          const req = api('ai/task', 'POST', {
            kind: 'translate', level: C.lesson && C.lesson.level, topic: (C.index && C.index.topics && C.index.topics[topicId]) || topicId,
            items: ask.map(r => ({ n: r.i, ru: r.it.ru, answers: r.it.answers.slice(0, 4), given: r.given })),
          });
          // не дольше 25 с: потом — по эталону
          const guard = new Promise(res => setTimeout(() => res({ timeout: true }), 25000));
          return Promise.race([req, guard]).then(ai => {
            if (ai.timeout) return finish(null, 'нет ответа за 25 с', null, again);
            if (S.ai) S.ai.left_today = ai.left_today;
            return finish(ai.items || {}, null, ai, again);
          }, e => finish(null, e.message, null, again));
        };
        return ask_(false);
      },
    };
  },

  order(st, el) {
    const items = st.items || [];
    const state = items.map(it => ({ pool: shuffle(it.answer.split(/\s+/)), built: [] }));
    // перемешиваем, пока порядок не станет отличаться от правильного
    state.forEach((s, i) => { for (let k = 0; k < 5 && s.pool.join(' ') === items[i].answer; k++) s.pool = shuffle(s.pool); });
    el.innerHTML = `<ol class="c-items">${items.map((it, i) => `
      <li class="c-item" data-i="${i}">${it.ru ? `<div class="c-q">🇷🇺 ${esc(it.ru)}</div>` : ''}
        <div class="c-built"></div><div class="c-pool"></div><div class="c-fb"></div></li>`).join('')}</ol>`;
    const draw = i => {
      const li = $(`.c-item[data-i="${i}"]`, el), s = state[i];
      $('.c-built', li).innerHTML = s.built.map((w, k) => `<button class="chip-w" data-b="${k}">${esc(w)}</button>`).join('') || '<span class="muted small">нажимайте на слова по порядку</span>';
      $('.c-pool', li).innerHTML = s.pool.map((w, k) => `<button class="chip-w pool" data-p="${k}">${esc(w)}</button>`).join('');
      $$('[data-p]', li).forEach(b => b.onclick = () => { if (C.stepDone) return; s.built.push(s.pool.splice(+b.dataset.p, 1)[0]); draw(i); });
      $$('[data-b]', li).forEach(b => b.onclick = () => { if (C.stepDone) return; s.pool.push(s.built.splice(+b.dataset.b, 1)[0]); draw(i); });
    };
    items.forEach((_, i) => draw(i));
    return {
      check() {
        items.forEach((it, i) => {
          const li = $(`.c-item[data-i="${i}"]`, el);
          const ok = canon(state[i].built.join(' ')) === canon(it.answer);
          mark(it, st, ok);
          li.classList.add(ok ? 'is-ok' : 'is-bad');
          $('.c-fb', li).innerHTML = `<div class="${ok ? 'ok' : 'no'}">${ok ? '✔' : '✘'} ${sayBtn(it.answer)} ${esc(it.answer)}</div>` + explainHtml(it);
        });
        return true;
      },
    };
  },

  vocab(st, el) {
    el.innerHTML = `<p class="muted small">Прочитайте и послушайте. Все эти слова после занятия попадут в карточки.</p>
      <div class="c-vocab">${(st.items || []).map(it => `
      <div class="c-vcard">
        <div class="c-vterm">${sayBtn(it.term)} <b>${esc(it.term)}</b> — ${esc(it.translation)}</div>
        ${it.definition ? `<div class="muted small">${IC('reading')} ${esc(it.definition)}</div>` : ''}
        ${(it.examples || []).map(e => `<div class="c-vex">${sayBtn(e.en)} ${esc(e.en)}${e.ru ? `<div class="muted small">${esc(e.ru)}</div>` : ''}</div>`).join('')}
        ${it.note ? `<div class="c-explain">${IC('hint')} ${esc(it.note)}</div>` : ''}
      </div>`).join('')}</div>`;
    return {};
  },

  text(st, el) {
    const paras = String(st.text || '').split(/\n\s*\n/).filter(Boolean);
    const qs = st.questions || [];
    const pick = {};
    el.innerHTML = `
      <div class="c-listen">
        <button class="btn" id="cPlayText">▶ Слушать текст</button>
        <button class="btn ghost" id="cStopText">■ Стоп</button>
        <button class="btn ghost" id="cShowText">👁 Показать текст</button>
        <span class="muted small">Сначала послушайте без текста, потом прочитайте.</span>
      </div>
      <div class="c-text hidden" id="cText">${paras.map(p => `<p>${sayBtn(p)} ${esc(p)}</p>`).join('')}</div>
      <h4>Вопросы</h4>
      <ol class="c-items">${qs.map((it, i) => `
        <li class="c-item" data-i="${i}"><div class="c-q">${esc(it.q)}</div>
          <div class="c-opts col">${it.options.map((o, k) => `<button class="c-opt" data-k="${k}">${esc(o)}</button>`).join('')}</div>
          <div class="c-fb"></div></li>`).join('')}</ol>`;
    $('#cPlayText').onclick = () => speak(paras.join('\n'));
    $('#cPlayText').title = 'Ctrl+Пробел';
    $('#cStopText').onclick = () => stopSpeech();
    $('#cShowText').onclick = () => $('#cText').classList.toggle('hidden');
    $$('.c-item', el).forEach(li => $$('.c-opt', li).forEach(b => b.onclick = () => {
      if (C.stepDone) return;
      pick[li.dataset.i] = +b.dataset.k;
      $$('.c-opt', li).forEach(x => x.classList.toggle('sel', x === b));
    }));
    return {
      check() {
        qs.forEach((it, i) => {
          const li = $(`.c-item[data-i="${i}"]`, el);
          const ok = pick[i] === it.answer;
          mark({ topic: it.topic || 'R:reading' }, {}, ok);
          $$('.c-opt', li).forEach((x, k) => { x.disabled = true; x.classList.toggle('right', k === it.answer); x.classList.toggle('wrong', k === pick[i] && !ok); });
          li.classList.add(ok ? 'is-ok' : 'is-bad');
          $('.c-fb', li).innerHTML = explainHtml(it);
        });
        $('#cText').classList.remove('hidden');
        return true;
      },
    };
  },

  dictation(st, el) {
    const items = st.items || [];
    el.innerHTML = `<p class="muted small">Нажмите ▶, послушайте (можно несколько раз) и запишите предложение.</p>
      <p class="c-keys muted small kb">Без мыши: <kbd>Ctrl</kbd>+<kbd>Пробел</kbd> — слушать ещё раз, <kbd>Ctrl</kbd>+<kbd>Shift</kbd>+<kbd>Пробел</kbd> — медленно,
        <kbd>Enter</kbd> — к следующему предложению (оно сразу прозвучит), на последнем — проверить. Первое звучит само.</p>
      <ol class="c-items">${items.map((it, i) => `
      <li class="c-item" data-i="${i}">
        <div class="c-dict-btns"><button class="btn small" data-play="${i}">▶ Слушать</button>
          <button class="btn small ghost" data-slow="${i}">${IC('slow')} Медленно</button></div>
        <textarea class="c-ta" rows="2" spellcheck="false"></textarea><div class="c-fb"></div></li>`).join('')}</ol>`;
    $$('[data-play]', el).forEach(b => b.onclick = () => speak(items[+b.dataset.play].en));
    $$('[data-slow]', el).forEach(b => b.onclick = () => speak(items[+b.dataset.slow].en, 0.65));
    // 1.12.1: без мыши — Ctrl+Пробел (медленно: +Shift) озвучивает предложение своего поля, Enter — следующее поле
    const tas = $$('textarea.c-ta', el);
    tas.forEach((ta, i) => ta.addEventListener('keydown', e => {
      if (e.ctrlKey && (e.code === 'Space' || e.key === ' ')) { e.preventDefault(); speak(items[i].en, e.shiftKey ? 0.65 : undefined); return; }
      if (e.key === 'Enter' && !e.shiftKey && !e.ctrlKey && !e.altKey) {
        e.preventDefault();
        if (C.stepDone) { $('#cNext').click(); return; }
        if (tas[i + 1]) { tas[i + 1].focus(); speak(items[i + 1].en); } else $('#cCheck').click();
      }
    }));
    const stepNo = C.step;
    if (tas[0] && !tas[0].value) setTimeout(() => {
      if (C.step !== stepNo || !tas[0].isConnected) return;
      tas[0].focus(); speak(items[0].en);
    }, 350);
    return {
      check() {
        items.forEach((it, i) => {
          const li = $(`.c-item[data-i="${i}"]`, el);
          const given = $('textarea', li).value;
          // 1.12.1: сокращения = полные формы (There's = There is) — и в счёте, и в подсветке
          const words = it.en.split(/\s+/).filter(Boolean);
          const aT = contractToks(words.flatMap((w, wi) => canon(w).split(' ').filter(Boolean).map(t => ({ t, w: wi }))));
          const g = contractStr(canon(given).split(' ').filter(Boolean)), a = aT.map(x => x.t);
          const res = matchAnswer(given, [it.en], { fuzzy: true });
          mark({ topic: it.topic || 'L:dictation' }, {}, res.ok);
          $('textarea', li).readOnly = true;
          li.classList.add(res.ok ? 'is-ok' : 'is-bad');
          // подсветка слов: что пропущено / лишнее (простое сравнение по позициям)
          const set = new Set(g), missW = new Set();
          aT.forEach(x => { if (!set.has(x.t)) x.ws.forEach(wi => missW.add(wi)); });
          const diff = words.map((w, wi) => (missW.has(wi) ? `<span class="c-miss">${esc(w)}</span>` : esc(w))).join(' ');
          $('.c-fb', li).innerHTML = `<div class="${res.ok ? 'ok' : 'no'}">${res.ok ? '✔ Верно' : '✘ Сравните'} (${a.filter(w => set.has(w)).length}/${a.length} слов)</div><div class="c-full">${diff}</div>`;
        });
        return true;
      },
    };
  },

  speak(st, el) {
    const secs = st.seconds || 90;
    el.innerHTML = `
      <div class="c-prompt">${esc(st.prompt || '')}</div>
      ${(st.plan || []).length ? `<h4>План</h4><ol>${st.plan.map(p => `<li>${esc(p)}</li>`).join('')}</ol>` : ''}
      ${(st.phrases || []).length ? `<h4>Полезные фразы</h4><div class="c-phrases">${st.phrases.map(p => `<span class="c-phrase">${sayBtn(p)} ${esc(p)}</span>`).join('')}</div>` : ''}
      <div class="c-rec">
        <button class="btn primary" id="cRecBtn">${IC('mic')} Записать себя</button>
        <span class="c-timer" id="cTimer">${fmtSec(secs)}</span>
        <audio id="cAudio" controls class="hidden"></audio>
      </div>
      <p class="muted small">Говорите ${secs} секунд по плану, потом прослушайте запись и отметьте, что получилось. Можно записать ещё раз.</p>
      <div class="c-check">${['Говорил(а) всё время, без долгих пауз', 'Прошёл(ла) все пункты плана', 'Использовал(а) 3+ полезные фразы', 'Использовал(а) грамматику недели']
      .map((c, i) => `<label><input type="checkbox" data-c="${i}"> ${c}</label>`).join('')}</div>`;
    $('#cRecBtn').onclick = () => toggleRecording(secs);
    return {};
  },

  write(st, el) {
    const key = `${C.lesson.id}:${C.step}`;
    el.innerHTML = `
      <div class="c-prompt">${esc(st.prompt || '')}</div>
      <textarea class="c-ta big" id="cWrite" rows="10" spellcheck="true" placeholder="Пишите здесь…">${esc(store.get('draft_' + key, ''))}</textarea>
      <div class="c-wc"><span id="cWc">0 слов</span>${st.min ? ` · нужно ${st.min}–${st.max || ''}` : ''}
        <button class="btn small ghost" id="cCopy">📋 Скопировать</button></div>
      <div class="c-aiw">
        ${aiReady() ? `<button class="btn primary" id="cAiWrite">${IC('search')} Проверить текст</button>
          <span class="muted small">проверит ${esc(S.ai.provider_name)}: исправит ошибки и сверит с пунктами ниже</span>`
        : S.ai && S.ai.configured ? `<span class="muted small">Автопроверка сейчас недоступна (выключена или исчерпан дневной лимит — Настройки → «Проверка предложений»).</span>`
        : `<span class="muted small">Чтобы текст проверял ИИ, добавьте бесплатный ключ Gemini: Настройки → «Проверка предложений».</span>`}
      </div>
      <div id="cAiOut"></div>
      ${(st.checklist || []).length ? `<h4>${aiReady() ? 'Что должно быть в тексте' : 'Проверьте себя'}</h4><div class="c-check">${st.checklist.map((c, i) => `<label><input type="checkbox" data-c="${i}"> <span>${esc(c)}</span><span class="c-crit"></span></label>`).join('')}</div>` : ''}
      ${st.model ? `<details class="c-model"><summary>Показать образец (лучше после того, как напишете своё)</summary>
        <div>${String(st.model).split(/\n+/).map(p => `<p>${esc(p)}</p>`).join('')}</div></details>` : ''}`;
    const ta = $('#cWrite');
    const upd = () => {
      const n = (ta.value.match(/[A-Za-z'’-]+/g) || []).length;
      const okLen = !st.min || (n >= st.min && (!st.max || n <= st.max));
      $('#cWc').textContent = `${n} ${plural(n, 'слово', 'слова', 'слов')}`;
      $('#cWc').className = okLen ? 'ok' : '';
      store.set('draft_' + key, ta.value);
      C.answers[key] = ta.value;
    };
    ta.oninput = upd; upd();
    $('#cCopy').onclick = () => { navigator.clipboard.writeText(ta.value).then(() => toast('Скопировано', 'ok')); };
    // 1.9.0: проверка текста ИИ (тот же ключ Gemini/Claude, что в «Составь предложение»)
    const btn = $('#cAiWrite');
    if (btn) btn.onclick = async () => {
      const text = ta.value.trim();
      if (!text) { toast('Сначала напишите текст'); ta.focus(); return; }
      btn.disabled = true;
      const t0 = Date.now();
      btn.innerHTML = 'Проверяю… <span class="ai-sec">0 с</span>';
      const tick = setInterval(() => { const x = $('.ai-sec', btn); if (x) x.textContent = Math.round((Date.now() - t0) / 1000) + ' с'; }, 500);
      const stepNo = C.step;
      let ai = null, err = null;
      try {
        ai = await Promise.race([
          api('ai/task', 'POST', { kind: 'write', level: C.lesson && C.lesson.level, prompt: st.prompt, checklist: st.checklist || [], min: st.min, max: st.max, model: st.model || '', text }),
          new Promise((_, rej) => setTimeout(() => rej(new Error('нет ответа за 30 с')), 30000)),
        ]);
      } catch (e) { err = e.message; }
      clearInterval(tick);
      if (C.step !== stepNo || !$('#cAiOut')) return;
      btn.disabled = false; btn.innerHTML = IC('search') + ' Проверить ещё раз';
      const out = $('#cAiOut');
      if (err) {
        out.innerHTML = `<div class="ai-check ai-err">Проверка не сработала: ${esc(err)}<div><button class="btn small" id="cAiRetry">↻ Повторить проверку</button></div></div>`;
        $('#cAiRetry').onclick = () => btn.click();
        return;
      }
      if (S.ai) S.ai.left_today = ai.left_today;
      const okAll = ai.task_done && ai.criteria.every(c => c.ok);
      const fixed = ai.corrected && canon(ai.corrected) !== canon(text);
      const cls = okAll && !ai.mistakes.length ? 'ok' : okAll ? 'mid' : 'no';
      out.innerHTML = `<div class="ai-check ai-${cls}">
        <div class="ai-verdict">${okAll ? (ai.mistakes.length ? '✔ Задание выполнено, есть что поправить' : '✔ Отлично, всё выполнено') : '✘ Задание выполнено не полностью'}</div>
        ${ai.feedback ? `<div class="ai-feedback">${esc(ai.feedback)}</div>` : ''}
        ${aiMistakesHtml(ai.mistakes)}
        ${fixed ? `<div class="ai-fixed"><small>Твой текст, исправленный</small>${String(ai.corrected).split(/\n+/).map(p => `<p>${esc(p)}</p>`).join('')}</div>` : ''}
        <div class="ai-note muted">Проверил ${esc(ai.by || 'ИИ')}${ai.model ? ' (' + esc(ai.model) + ')' : ''}${ai.fell_back ? ' — запасная модель' : ''} · ${(ai.ms / 1000).toFixed(1)} с · осталось сегодня: ${ai.left_today}</div>
      </div>`;
      // пункты чек-листа: отметка и комментарий
      $$('.c-check label', el).forEach((lab, i) => {
        const c = ai.criteria[i];
        if (!c) return;
        $('input', lab).checked = c.ok;
        lab.classList.toggle('crit-ok', c.ok); lab.classList.toggle('crit-no', !c.ok);
        $('.c-crit', lab).innerHTML = `<span class="${c.ok ? 'ok' : 'no'}">${c.ok ? '✔' : '✘'}</span> ${esc(c.comment)}`;
      });
      C.answers[key + ':ai'] = { criteria: ai.criteria, mistakes: ai.mistakes, corrected: ai.corrected, feedback: ai.feedback };
      playSfx(okAll ? 'ok' : 'bad');
    };
    return {};
  },
};

/**
 * 1.9.0: образец для трансформации (B2 First, часть 4). У шага может быть своё поле example:
 * { pre, key, q, answer, full, note } — иначе показываем общий пример.
 */
const TRANSFORM_EXAMPLE = {
  pre: 'I started teaching at this school five years ago.', key: 'FOR', q: 'I ___ five years.',
  answer: 'have been teaching here for', full: 'I have been teaching here for five years.',
  note: '5 слов: have · been · teaching · here · for. Ключевое FOR — без изменений, смысл тот же (начал 5 лет назад = преподаю уже 5 лет).',
};
function transformHowto(st) {
  const ex = st.example || TRANSFORM_EXAMPLE;
  return `<details class="c-howto" ${store.get('howto_transform_seen', 0) < 3 ? 'open' : ''}>
    <summary>${IC('hint')} Как делать — пример</summary>
    <div class="c-howto-ex">
      <div class="c-pre">${esc(ex.pre)}</div>
      <div class="c-key">${esc(ex.key)}</div>
      <div class="c-q">${esc(ex.q).replace('___', `<span class="c-howto-gap">${esc(ex.answer)}</span>`)}</div>
      <div class="c-full">${sayBtn(ex.full)} ${esc(ex.full)}</div>
      ${ex.note ? `<div class="c-explain">${esc(ex.note)}</div>` : ''}
    </div>
    <ol class="c-howto-steps">
      <li>Прочитайте первое предложение и поймите, <b>что именно</b> в нём сказано — во втором смысл должен остаться тем же.</li>
      <li>Ключевое слово (в рамке) используйте <b>как есть</b>, не меняя формы: FOR, а не since; THINK, а не thought.</li>
      <li>Впишите <b>только недостающий кусок</b> между данными словами. Часто нужен «хвост»: предлог (think <b>of</b>, belong <b>to</b>) или вспомогательный глагол (<b>do</b> you…, <b>have</b> been).</li>
      <li>Всего <b>2–5 слов</b>, считая ключевое. Сокращения считаются как два слова: don't = do not.</li>
      <li>Прочитайте второе предложение целиком: оно должно быть правильным и значить то же, что первое.</li>
    </ol>
  </details>`;
}

/** gap и transform: одно или несколько полей в предложении */
function gapLike(st, el, isTransform) {
  const items = st.items || [];
  el.innerHTML = (isTransform ? transformHowto(st) : '') + `<ol class="c-items">${items.map((it, i) => `
    <li class="c-item" data-i="${i}">
      ${isTransform ? `<div class="c-pre">${esc(it.pre || '')}</div><div class="c-key">${esc(it.key || '')}</div>` : ''}
      <div class="c-q">${gapHtml(it.q)}</div><div class="c-fb"></div></li>`).join('')}</ol>`;
  // Enter — к следующему полю
  const inputs = $$('input.c-in', el);
  inputs.forEach((inp, k) => inp.addEventListener('keydown', e => {
    if (e.key !== 'Enter') return;
    e.preventDefault();
    if (inputs[k + 1]) inputs[k + 1].focus(); else $('#cCheck').click();
  }));
  if (inputs[0]) setTimeout(() => inputs[0].focus(), 50);
  return {
    check() {
      items.forEach((it, i) => {
        const li = $(`.c-item[data-i="${i}"]`, el);
        const ins = $$('input', li);
        const n = ins.length;
        const lists = n === 1 ? [it.answers] : it.answers;
        const key = myAnswersKey(st, i);
        const hints = [...it.q.matchAll(/\(([A-Za-z' ]+)\)/g)].map(m => canon(m[1]));
        let ok = true;
        const right = [], typos = [], arts = [];
        ins.forEach((inp, g) => {
          const acc = lists[g] || [];
          const extra = n === 1 ? myAnswers(key) : [];
          // 1.9.0: опечатка в слове (am driveng) засчитывается, если форма выбрана верно
          let res = matchAnswer(inp.value, [...acc, ...extra], { typos: true });
          // 1.24.0: слово из скобок без изменений (common вместо uncommon) — не опечатка, а невыполненное задание
          if (res.ok && res.typos && res.typos.length && hints.includes(canon(inp.value))) res = { ok: false, best: acc[0] };
          inp.readOnly = true;
          inp.classList.add(res.ok ? 'ok' : 'bad');
          if (res.typos && res.typos.length) { inp.classList.add('typo'); typos.push(...res.typos); }
          if (res.art) { inp.classList.add('typo'); arts.push(res.art); }
          right.push(plainAns(res.ok && res.typos ? res.best : acc[0] || ''));
          if (!res.ok) ok = false;
        });
        mark(it, st, ok);
        li.classList.add(ok ? 'is-ok' : 'is-bad');
        let k = 0;
        const full = joinShort(it.q.replace(/___(\s*\([^)]*\))?/g, () => right[k++] || ''));
        $('.c-fb', li).innerHTML = (ok ? typoHtml(typos) : `<div class="no">Верно: <b>${right.map(esc).join(' … ')}</b></div>` + typoHtml(typos)) + arts.map(artHtml).join('') +
          `<div class="c-full">${sayBtn(spokenPart(full))} ${esc(full)}</div>` + explainHtml(it);
      });
      return true;
    },
  };
}

// ---------------------------------------------------------------------
// Запись голоса (для шага «Говорим»)
// ---------------------------------------------------------------------
const fmtSec = s => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

async function toggleRecording(secs) {
  if (C.rec) { stopRecording(); return; }
  let stream;
  try { stream = await navigator.mediaDevices.getUserMedia({ audio: true }); }
  catch (e) { toast('Нет доступа к микрофону: ' + esc(e.message), 'err', 6000); return; }
  const mr = new MediaRecorder(stream);
  const chunks = [];
  mr.ondataavailable = e => chunks.push(e.data);
  mr.onstop = () => {
    stream.getTracks().forEach(t => t.stop());
    const a = $('#cAudio');
    if (a) { a.src = URL.createObjectURL(new Blob(chunks, { type: mr.mimeType || 'audio/webm' })); a.classList.remove('hidden'); }
  };
  let left = secs;
  const tick = () => { const t = $('#cTimer'); if (t) t.textContent = fmtSec(Math.max(0, left)); };
  C.rec = { mr, timer: setInterval(() => { left--; tick(); if (left <= 0) stopRecording(); }, 1000) };
  mr.start();
  const b = $('#cRecBtn'); if (b) { b.textContent = '■ Остановить'; b.classList.add('danger'); }
  tick();
}

function stopRecording() {
  if (!C.rec) return;
  clearInterval(C.rec.timer);
  try { if (C.rec.mr.state !== 'inactive') C.rec.mr.stop(); } catch (_) { /* уже остановлена */ }
  C.rec = null;
  const b = $('#cRecBtn'); if (b) { b.innerHTML = IC('mic') + ' Записать ещё раз'; b.classList.remove('danger'); }
}

// app.js запускается раньше этого файла: если программа открылась сразу на курсе — загрузить его сейчас.
if (typeof S !== 'undefined' && S.tab === 'course') loadCourse().catch(e => toast(esc(e.message), 'err'));
