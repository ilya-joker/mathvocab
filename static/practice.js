/* =====================================================================
   1.15.0: вкладка «Практика» (раздел «Английский»). 1.16.0: + плитка «Герундий и предлоги» (static/patterns.js).
   Ilya: наверху остаются «Курс» и «Чтение», всё остальное — грамматика, глаголы, аудирование, карточки слов —
   собрано здесь плитками. На плитке — значок, сколько ждёт повторения или ошибок (как кнопки на Главной).
   Вкладки «Главная», «Тренировка», «Аудирование», «Глаголы» в английском разделе открываются отсюда,
   а в меню вместо них подсвечивается «Практика» (и сверху есть «← Практика»).
   ===================================================================== */
const PRACTICE_SUBTABS = ['home', 'train', 'listening', 'six', 'irregular', 'patterns'];

/** Курс без отрисовки: индекс, прогресс, пройденные темы — для счётчиков и запуска повторения грамматики. */
async function ensureCourseData() {
  if (!C.index) C.index = await fetchJson('/static/course/index.json');
  C.progress = await api('course/progress');
  await studiedTopics();
}

/** Перейти на вкладку курса и сразу запустить тренировку (повторение / работа над ошибками). */
async function practiceCourse(opts) {
  showTab('course', true);
  try { await ensureCourseData(); } catch (e) { toast(esc(e.message), 'err'); return loadCourse(); }
  if (C.lesson) return renderStep();
  await startPractice(opts);
  if (!C.lesson) loadCourse();   // заданий нет — показываем страницу курса
}

async function loadPractice() {
  if (DECK !== 'en') { showTab('home'); return; }
  const box = $('#practiceBox');
  // счётчики собираем параллельно; если что-то не загрузилось — плитка просто без значка
  const [home, irr, lsIdx, pt, ptData, sxIdx] = await Promise.all([
    api('home').catch(() => null),
    api('course/irregular').catch(() => null),
    fetch('/static/listening/index.json', { cache: 'no-store' }).then(r => (r.ok ? r.json() : [])).catch(() => []),
    api('course/patterns').catch(() => null),
    ptLoadData().catch(() => null),
    fetch('/static/six/index.json', { cache: 'no-store' }).then(r => (r.ok ? r.json() : [])).catch(() => []),   // 1.20.0
    ensureCourseData().catch(() => null),
  ]);
  if (S.tab !== 'practice') return;
  const n = {};
  if (home) { n.words = home.to_review || 0; n.newWords = home.new_available || 0; n.wordErr = home.errors || 0; }
  if (irr) {
    const rows = Object.values(irr.verbs || {});
    n.irrErr = rows.filter(r => r.err_open).length;
    n.irrDue = rows.filter(r => !r.err_open && r.due_date && r.due_date <= irr.today).length;
    store.set('irr_err_n', n.irrErr);
  }
  if (pt) {   // 1.16.0: тренажёр «Герундий и предлоги»
    const known = ptData ? new Set(ptData.items.map(x => x.id)) : null;
    const rows = Object.entries(pt.items || {}).filter(([id]) => !known || known.has(id)).map(([, r]) => r);
    n.ptErr = rows.filter(r => r.err_open).length;
    n.ptDue = rows.filter(r => !r.err_open && r.due_date && r.due_date <= pt.today).length;
    n.ptNew = ptData ? ptData.items.length - rows.length : 0;
    store.set('pt_err_n', n.ptErr);
  }
  let gramMk = 0, weakN = 0, studiedN = 0;
  if (C.index && C.progress) {
    gramMk = studiedMistakes().length;
    weakN = (C.progress.topics || []).filter(t => isStudied(t.topic) && t.total >= 5 && t.correct / t.total < 0.7).length;
    studiedN = C.studied ? [...C.studied].filter(t => !/^V:|^L:|^R:/.test(t)).length : 0;
  }
  const lsDone = Object.keys(lsState()).length, lsMk = Object.keys(lsMistakes()).length;

  const badge = (num, cls = '') => (num ? `<span class="pr-badge ${cls}">${num}</span>` : '');
  const tile = (id, icon, title, sub, b, hue) => `
    <button class="pr-tile" data-pr="${id}" style="--tc:${hue}">
      ${b}<span class="pr-ico">${IC(icon, 'ico-big')}</span>
      <span class="pr-title">${title}</span><span class="pr-sub">${sub}</span></button>`;

  box.innerHTML = `
    <div class="card pr-head">
      <h2>${IC('practice')} Практика</h2>
      <p class="muted small">Всё, что тренирует пройденное: слова, грамматика, неправильные глаголы, аудирование.
        Число на плитке — сколько ждёт повторения или работы над ошибками.</p>
    </div>
    <h3 class="pr-group">Слова</h3>
    <div class="pr-grid">
      ${tile('words', 'review', 'Карточки слов', n.words ? `повторить сегодня: ${n.words}` : 'на сегодня всё повторено' + (n.newWords ? ` · новых: ${n.newWords}` : ''), badge(n.words), '#8b5cf6')}
      ${tile('wordErr', 'mistakes', 'Мои ошибки в словах', n.wordErr ? `слов с ошибками: ${n.wordErr}` : 'ошибок нет', badge(n.wordErr, 'err'), '#ef4444')}
      ${tile('train', 'practice', 'Тренировка по режимам', 'квиз, на слух, диктант, вставь слово…', '', '#6366f1')}
    </div>
    <h3 class="pr-group">Грамматика</h3>
    <div class="pr-grid">
      ${tile('patterns', 'mode_cloze', 'Герундий и предлоги', n.ptErr || n.ptDue ? `повторить: ${n.ptDue || 0}${n.ptErr ? ` · с ошибками: ${n.ptErr}` : ''}` : n.ptNew != null && pt && Object.keys(pt.items || {}).length ? `на сегодня всё · новых: ${n.ptNew}` : 'enjoy doing, depend on, interested in…', badge((n.ptDue || 0) + (n.ptErr || 0), n.ptErr ? 'err' : ''), '#ec4899')}
      ${tile('gramFix', 'mistakes', 'Работа над ошибками', gramMk || weakN ? `ошибок: ${gramMk}${weakN ? ` · слабых тем: ${weakN}` : ''}` : 'ошибок нет', badge(gramMk + weakN, 'err'), '#ef4444')}
      ${tile('gramReview', 'review', 'Повторить грамматику', studiedN ? `пройдено тем: ${studiedN}, по кругу` : 'после первого занятия', '', '#14b8a6')}
      ${tile('irregular', 'write', 'Неправильные глаголы', n.irrErr || n.irrDue ? `повторить: ${n.irrDue || 0}${n.irrErr ? ` · с ошибками: ${n.irrErr}` : ''}` : '150 глаголов, формы и примеры', badge((n.irrDue || 0) + (n.irrErr || 0), n.irrErr ? 'err' : ''), '#f59e0b')}
    </div>
    <h3 class="pr-group">На слух</h3>
    <div class="pr-grid">
      ${tile('listening', 'mode_listen', 'Аудирование', `записей пройдено: ${lsDone} из ${(lsIdx || []).length || 8}`, '', '#0ea5e9')}
      ${sxIdx.length ? tile('six', 'speaker', '6 минут', `разговор на одну тему · пройдено: ${sxIdx.filter(e => sxState()[e.id]).length} из ${sxIdx.length}`, '', '#ec4899') : ''}
      ${lsMk ? tile('lsFix', 'mistakes', 'Аудирование: ошибки', `вопросов с ошибками: ${lsMk}`, badge(lsMk, 'err'), '#ef4444') : ''}
    </div>`;

  const act = {
    words: () => showTab('home'),
    wordErr: () => (n.wordErr ? startSession({ scope: 'errors', mode: 'mix' }) : showTab('home')),
    train: () => showTab('train'),
    gramFix: () => practiceCourse({}),
    gramReview: () => practiceCourse({ review: true }),
    irregular: () => showTab('irregular'),
    patterns: () => showTab('patterns'),
    listening: () => showTab('listening'),
    six: () => showTab('six'),
    lsFix: async () => { showTab('listening'); if (typeof startLsFix === 'function') { LS.test = null; await startLsFix(); } },
  };
  $$('[data-pr]', box).forEach(b => b.onclick = () => act[b.dataset.pr] && act[b.dataset.pr]());
}

// кнопка «← Практика» над вкладками, которые в английском разделе открываются из «Практики»
document.addEventListener('click', e => {
  const b = e.target.closest('.pr-back-btn');
  if (b) showTab('practice');
});
