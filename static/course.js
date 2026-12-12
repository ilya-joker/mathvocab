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

async function loadCourse() {
  if (DECK !== 'en') { showTab('home'); return; }
  if (C.lesson) return;   // идёт урок — не сбрасываем
  if (!C.index) C.index = await fetchJson('/static/course/index.json');
  C.progress = await api('course/progress');
  renderCourseHome();
}

const allLessons = () => {
  const out = [];
  if (C.index.diag) out.push({ ...C.index.diag, week: 0, label: 'Диагностика' });
  for (const b of C.index.blocks) for (const w of b.weeks) for (const l of w.lessons) out.push({ ...l, week: w.n, block: b.n });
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
  const weak = (p.topics || []).filter(t => t.total >= 5 && t.correct / t.total < 0.7)
    .sort((a, b) => a.correct / a.total - b.correct / b.total);
  const strong = (p.topics || []).filter(t => t.total >= 5 && t.correct / t.total >= 0.85);
  const lessonsWithTopic = topic => ready.filter(l => (l.topics || []).includes(topic));

  const weekDots = [0, 1, 2].map(i => `<span class="c-dot ${i < p.lessons_last7 ? 'on' : ''}"></span>`).join('');

  box.innerHTML = `
    <div class="card c-hero">
      <div class="c-hero-main">
        <div class="c-kicker">Английский B2 · неделя ${Math.max(1, curWeek)} из 40</div>
        <h2>${next ? (next.title.startsWith(next.label) ? '' : esc(next.label) + ': ') + esc(next.title) : 'Все готовые занятия пройдены ' + IC('party')}</h2>
        <div class="muted small">${next ? (next.week ? `Неделя ${next.week}` : 'Начните с диагностики: около 25 минут, без штрафов') : 'Новые недели курса появятся в следующих обновлениях'}</div>
        <div class="c-hero-btns">
          ${next ? `<button class="btn primary big" data-open="${esc(next.id)}">▶ Начать занятие</button>` : ''}
          <button class="btn big" id="cTrainDeck">🃏 Повторить карточки</button>
        </div>
      </div>
      <div class="c-hero-side">
        <div class="c-big">${done.length}<span>/${lessons.length}</span></div>
        <div class="muted small">занятий пройдено</div>
        <div class="bar"><div style="width:${pct(done.length, lessons.length)}%"></div></div>
        <div class="c-week">За 7 дней: ${weekDots} <span class="muted small">${p.lessons_last7} из 3</span></div>
      </div>
    </div>

    ${weak.length || strong.length ? `<div class="card">
      <h3>Темы</h3>
      ${weak.length ? `<div class="c-topics">${weak.map(t => topicChip(t, names, 'weak', lessonsWithTopic(t.topic))).join('')}</div>
        <p class="muted small">Слабые темы (меньше 70 %): повторите занятия по ним — нажмите на тему.</p>` : ''}
      ${strong.length ? `<div class="c-topics">${strong.slice(0, 12).map(t => topicChip(t, names, 'good', [])).join('')}</div>` : ''}
    </div>` : ''}

    <div class="card">
      <h3>Программа</h3>
      <p class="muted small">3 занятия в неделю: А — грамматика B2, Б — слова и текст, В — повторение B1 и речь или письмо.
        Каждая 4-я неделя — повторение и тест блока. Слова и фразы из занятий сами попадают в карточки раздела «Английский».</p>
      ${(C._next = nextLessonId(), '')}
      ${C.index.diag ? lessonRow({ ...C.index.diag, label: 'Диагностика' }, 'c-diag') : ''}
      ${C.index.blocks.map(b => `
        <details class="c-block" ${b.weeks.some(w => w.n === curWeek) || (curWeek === 0 && b.n === 1) ? 'open' : ''}>
          <summary><b>Блок ${b.n}. ${esc(b.title)}</b>
            <span class="muted small">${blockDone(b)}</span></summary>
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
  $('#cTrainDeck').onclick = () => startSession({ scope: 'today' });
  fillVoices();
  $('#cVoice').onchange = e => store.set('tts_voice', e.target.value);
  $('#cEngine').onchange = e => store.set('tts_engine', e.target.value);
  $('#cRate').onchange = e => store.set('tts_rate', e.target.value);
  $('#cVoiceTest').onclick = () => speak('Today we are going to revise the present perfect. Have you done your homework?');
}

function topicChip(t, names, cls, lessons) {
  const l = lessons[lessons.length - 1];
  return `<span class="c-topic ${cls}" ${l ? `data-open="${esc(l.id)}" title="Открыть занятие: ${esc(l.title)}"` : ''}>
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
const lessonType = l => (l.id === 'diag' ? 't-diag' : /a$/.test(l.id) ? 't-a' : /b$/.test(l.id) ? 't-b' : /c$/.test(l.id) ? 't-c' : '');

function lessonRow(l, cls = '') {
  const d = doneOf(l.id);
  cls += ' ' + lessonType(l) + (l.id === C._next ? ' next' : '');
  const st = d ? `<span class="c-score ${d.best_score / Math.max(1, d.total) >= 0.8 ? 'good' : d.best_score / Math.max(1, d.total) >= 0.6 ? 'mid' : 'bad'}">${pct(d.best_score, d.total)}%</span>` : '';
  if (!l.ready) return `<div class="c-lesson off ${cls}"><span class="c-lab">${esc(l.label)}</span><span>${esc(l.title)}</span><span class="muted small">скоро</span></div>`;
  return `<button class="c-lesson ${d ? 'done' : ''} ${cls}" data-open="${esc(l.id)}">
    <span class="c-lab">${d ? '✔' : '▶'} ${esc(l.label)}</span><span class="c-title">${esc(l.title)}</span>${st}${l.id === C._next ? '<span class="c-next">следующее</span>' : ''}</button>`;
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
async function openLesson(id) {
  let L;
  try { L = await fetchJson(`/static/course/${encodeURIComponent(id)}.json`); }
  catch (e) { toast(esc(e.message), 'err'); return; }
  Object.assign(C, { lesson: L, step: 0, score: 0, total: 0, topics: {}, answers: {}, startedAt: nowIso(), stepDone: false, snaps: [] });
  document.body.classList.add('in-lesson');
  renderStep();
}

function nowIso() {
  const d = new Date(), p = n => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`;
}

async function closeLesson(ask = true) {
  if (ask && C.lesson && C.step < C.lesson.steps.length &&
    !await confirmBox('Выйти из занятия?', 'Результат этого занятия не сохранится.', 'Выйти', 'danger')) return;
  stopRecording(); stopSpeech();
  C.lesson = null;
  document.body.classList.remove('in-lesson');
  loadCourse().catch(e => toast(esc(e.message), 'err'));
}

const STEP_NAMES = {
  theory: IC('reading') + ' Правило', choose: '✅ Выберите вариант', gap: IC('edit') + ' Вставьте форму', transform: IC('review') + ' Перефразируйте',
  translate: '🌐 Переведите', order: '🧱 Соберите предложение', vocab: IC('new_words') + ' Новые слова', text: '🎧 Текст',
  dictation: '✍️ Диктант', speak: IC('mic') + ' Говорим', write: '📝 Пишем',
};

function renderStep() {
  const L = C.lesson;
  if (C.step >= L.steps.length) return finishLesson();
  const st = L.steps[C.step];
  // состояние счёта ДО этого шага — чтобы «Назад» и повторное прохождение шага не считали очки дважды
  C.snaps[C.step] = { score: C.score, total: C.total, topics: JSON.parse(JSON.stringify(C.topics)) };
  C.stepDone = !SCORED.has(st.type);
  const box = $('#courseBox');
  box.innerHTML = `
    <div class="c-player">
      <div class="c-phead">
        <button class="btn small c-exit" id="cExit" title="Выйти к списку занятий">✕ К программе</button>
        ${C.step > 0 ? '<button class="btn small c-exit" id="cBackTop" title="Предыдущий шаг (Alt+←)">← Назад</button>' : ''}
        <div class="c-ptitle"><b>${esc(L.title)}</b><span class="muted small">шаг ${C.step + 1} из ${L.steps.length}</span></div>
        <div class="c-pscore">${C.total ? `✔ ${C.score}/${C.total}` : ''}</div>
      </div>
      <div class="bar"><div style="width:${pct(C.step, L.steps.length)}%"></div></div>
      <div class="card c-step">
        <div class="c-stype">${STEP_NAMES[st.type] || st.type}</div>
        ${st.title ? `<h3>${esc(st.title)}</h3>` : ''}
        ${st.instruction ? `<p class="c-instr">${esc(st.instruction)}</p>` : ''}
        <div id="cBody"></div>
        <div class="c-actions">
          ${C.step > 0 ? '<button class="btn big c-back" id="cBack" title="Предыдущий шаг (Alt+←)">← Назад</button>' : '<button class="btn big c-back" id="cBack2" title="Выйти к списку занятий">✕ К программе</button>'}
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
  if (api_.check) {
    check.onclick = () => {
      const res = api_.check();
      if (!res) return;
      check.classList.add('hidden'); next.classList.remove('hidden'); C.stepDone = true;
      updatePlayerScore();
      next.focus();
    };
  } else { check.classList.add('hidden'); next.classList.remove('hidden'); }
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
// Alt+← — предыдущий шаг урока
document.addEventListener('keydown', e => {
  if (e.altKey && e.key === 'ArrowLeft' && C.lesson && document.body.classList.contains('in-lesson')) { e.preventDefault(); prevStep(); }
});

function updatePlayerScore() { const el = $('.c-pscore'); if (el) el.textContent = C.total ? `✔ ${C.score}/${C.total}` : ''; }

const SCORED = new Set(['choose', 'gap', 'transform', 'translate', 'order', 'text', 'dictation']);

function topicOf(item, st) { return item.topic || st.topic || C.lesson.topic || ''; }
function mark(item, st, ok) {
  C.total++; if (ok) C.score++;
  const t = topicOf(item, st);
  if (t) { const v = C.topics[t] || (C.topics[t] = [0, 0]); v[1]++; if (ok) v[0]++; }
}

async function finishLesson() {
  const L = C.lesson;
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
  const p = pct(C.score, C.total);
  const weakHere = Object.entries(C.topics).filter(([, v]) => v[1] >= 3 && v[0] / v[1] < 0.7).map(([t]) => (C.index && C.index.topics[t]) || t);
  box.innerHTML = `
    <div class="card c-done">
      <div class="c-done-emoji">${!C.total ? '✅' : p >= 85 ? IC('trophy','ico-big') : p >= 65 ? '👍' : '💪'}</div>
      <h2>Занятие пройдено</h2>
      <p class="c-done-title">${esc(L.title)}</p>
      ${C.total ? `<div class="c-done-score">${C.score} из ${C.total} <span class="muted">(${p}%)</span></div>` : ''}
      ${r ? `<p>${IC('xp')} +${r.xp} очков${r.first_time ? ' (включая +10 за первое прохождение)' : ''} · ${IC('streak')} серия ${r.streak}</p>` : ''}
      ${cards.length ? `<p>🃏 В карточки «Английский» добавлено: <b>${added}</b>${added < cards.length ? ` (остальные уже были)` : ''}</p>` : ''}
      ${weakHere.length ? `<p class="c-warn">Стоит повторить: ${weakHere.map(esc).join(', ')}</p>` : ''}
      ${L.kind === 'diag' ? diagSummary() : ''}
      ${(L.extra || []).length ? `<div class="c-extra"><b>${IC('dictionary')} Доп. практика по книгам (по желанию):</b><ul>${L.extra.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>` : ''}
      <div class="c-hero-btns">
        <button class="btn primary big" id="cBack">← К программе</button>
        <button class="btn big" id="cAgain">${IC('review')} Пройти ещё раз</button>
      </div>
    </div>`;
  const id = L.id;
  C.lesson = null;
  document.body.classList.remove('in-lesson');
  $('#cBack').onclick = () => loadCourse();
  $('#cAgain').onclick = () => openLesson(id);
  if (r) updateTopBadges(r.streak, r.xp_after);
}

function diagSummary() {
  const names = (C.index && C.index.topics) || {};
  const rows = Object.entries(C.topics).sort((a, b) => a[1][0] / a[1][1] - b[1][0] / b[1][1]);
  return `<div class="c-extra"><b>Результат по темам</b> (красные — будем повторять чаще):
    <div class="c-topics">${rows.map(([t, v]) => `<span class="c-topic ${v[0] / v[1] < 0.7 ? 'weak' : 'good'}">${esc(names[t] || t)} <b>${v[0]}/${v[1]}</b></span>`).join('')}</div></div>`;
}

function lessonCards(L) {
  const tagW = L.week ? `EN W${String(L.week).padStart(2, '0')}` : 'EN';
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
  return String(s ?? '').toLowerCase()
    .replace(/[’‘`´]/g, "'").replace(/[“”«»"]/g, '')
    .replace(/\bcan not\b/g, 'cannot')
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

/** Совпадает ли ответ с одним из правильных. Возвращает { ok, near, best } */
function matchAnswer(given, answers, { fuzzy = false } = {}) {
  const g = variants(given);
  const all = answers.flatMap(expandOptional);
  for (const a of all) {
    for (const v of variants(a)) if (g.has(v)) return { ok: true, best: a };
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
const sayBtn = (text, label = IC('speaker')) => `<button class="say" type="button" data-say="${esc(text)}" title="Послушать">${label}</button>`;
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
          const full = it.q.includes('___') ? it.q.replace('___', it.options[it.answer]) : '';
          $('.c-fb', li).innerHTML = (ok ? '' : `<div class="no">Верно: <b>${esc(it.options[it.answer])}</b></div>`) +
            (full ? `<div class="c-full">${sayBtn(full)} ${esc(full)}</div>` : '') + explainHtml(it);
        });
        return true;
      },
    };
  },

  gap(st, el) { return gapLike(st, el, false); },
  transform(st, el) { return gapLike(st, el, true); },

  translate(st, el) {
    const items = st.items || [];
    el.innerHTML = `<ol class="c-items">${items.map((it, i) => `
      <li class="c-item" data-i="${i}"><div class="c-q">🇷🇺 ${esc(it.ru)}</div>
        <textarea class="c-ta" rows="2" spellcheck="false" placeholder="По-английски…"></textarea>
        <div class="c-fb"></div></li>`).join('')}</ol>`;
    return {
      check() {
        items.forEach((it, i) => {
          const li = $(`.c-item[data-i="${i}"]`, el);
          const ta = $('textarea', li);
          const key = myAnswersKey(st, i);
          const given = ta.value.trim();
          const res = given ? matchAnswer(given, [...it.answers, ...myAnswers(key)], { fuzzy: true }) : { ok: false, best: it.answers[0] };
          mark(it, st, res.ok);
          ta.readOnly = true;
          li.classList.add(res.ok ? 'is-ok' : 'is-bad');
          const others = it.answers.filter(a => a !== res.best).slice(0, 3);
          $('.c-fb', li).innerHTML =
            (res.ok ? `<div class="ok">✔ Верно${res.near ? ' (с опечаткой — сравните)' : ''}</div>` : '<div class="no">✘ Эталон:</div>') +
            `<div class="c-full">${sayBtn(res.best)} <b>${esc(res.best)}</b></div>` +
            (others.length ? `<div class="muted small">Тоже верно: ${others.map(esc).join(' · ')}</div>` : '') +
            explainHtml(it) +
            (!res.ok && given ? `<button class="btn small ghost c-mine">Мой вариант тоже верен</button>` : '');
          const mine = $('.c-mine', li);
          if (mine) mine.onclick = () => {
            addMyAnswer(key, given); C.score++;
            const t = topicOf(it, st); if (t && C.topics[t]) C.topics[t][0]++;
            li.classList.replace('is-bad', 'is-ok'); mine.replaceWith(Object.assign(document.createElement('div'), { className: 'ok small', textContent: '✔ Засчитано и запомнено' }));
            updatePlayerScore();
          };
        });
        return true;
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
      <ol class="c-items">${items.map((it, i) => `
      <li class="c-item" data-i="${i}">
        <div class="c-dict-btns"><button class="btn small" data-play="${i}">▶ Слушать</button>
          <button class="btn small ghost" data-slow="${i}">${IC('slow')} Медленно</button></div>
        <textarea class="c-ta" rows="2" spellcheck="false"></textarea><div class="c-fb"></div></li>`).join('')}</ol>`;
    $$('[data-play]', el).forEach(b => b.onclick = () => speak(items[+b.dataset.play].en));
    $$('[data-slow]', el).forEach(b => b.onclick = () => speak(items[+b.dataset.slow].en, 0.65));
    return {
      check() {
        items.forEach((it, i) => {
          const li = $(`.c-item[data-i="${i}"]`, el);
          const given = $('textarea', li).value;
          const g = canon(given).split(' ').filter(Boolean), a = canon(it.en).split(' ').filter(Boolean);
          const res = matchAnswer(given, [it.en], { fuzzy: true });
          mark({ topic: it.topic || 'L:dictation' }, {}, res.ok);
          $('textarea', li).readOnly = true;
          li.classList.add(res.ok ? 'is-ok' : 'is-bad');
          // подсветка слов: что пропущено / лишнее (простое сравнение по позициям)
          const set = new Set(g);
          const diff = it.en.split(/\s+/).map(w => (set.has(canon(w)) ? esc(w) : `<span class="c-miss">${esc(w)}</span>`)).join(' ');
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
      ${(st.checklist || []).length ? `<h4>Проверьте себя</h4><div class="c-check">${st.checklist.map((c, i) => `<label><input type="checkbox" data-c="${i}"> ${esc(c)}</label>`).join('')}</div>` : ''}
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
    return {};
  },
};

/** gap и transform: одно или несколько полей в предложении */
function gapLike(st, el, isTransform) {
  const items = st.items || [];
  el.innerHTML = `<ol class="c-items">${items.map((it, i) => `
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
        let ok = true;
        const right = [];
        ins.forEach((inp, g) => {
          const acc = lists[g] || [];
          const extra = n === 1 ? myAnswers(key) : [];
          const res = matchAnswer(inp.value, [...acc, ...extra]);
          inp.readOnly = true;
          inp.classList.add(res.ok ? 'ok' : 'bad');
          right.push(acc[0] || '');
          if (!res.ok) ok = false;
        });
        mark(it, st, ok);
        li.classList.add(ok ? 'is-ok' : 'is-bad');
        let k = 0;
        const full = it.q.replace(/___(\s*\([^)]*\))?/g, () => right[k++] || '');
        $('.c-fb', li).innerHTML = (ok ? '' : `<div class="no">Верно: <b>${right.map(esc).join(' … ')}</b></div>`) +
          `<div class="c-full">${sayBtn(full)} ${esc(full)}</div>` + explainHtml(it);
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
