'use strict';
/* =====================================================================
   MathVocab — раздел «Английский»: тренажёр «Герундий, инфинитив и предлоги» (1.16.0).
   Ilya (21.12.2026): блок курса gp1–gp5 — проверка для того, кто уже выучил; ему нужно сначала запомнить,
   а это «только практикой с карточками». Поэтому — отдельная вкладка как «Глаголы»:
     200 конструкций (enjoy doing, want to do, make sb do, depend on, interested in, the reason for…)
     в 23 группах по смыслу; у каждой — значение, 2 примера с переводом, всё озвучено голосом Kokoro.
   Упражнения:
     intro  — знакомство: конструкция, значение, примеры (новые — по 6 за раз);
     rec    — «Что после?»: avoid + … → -ing / to + глагол / без to; depend … → on / from / of…;
     choose — «Выбери»: предложение с пропуском, 4 варианта (to meeting / to meet / meeting / for meeting);
     cloze  — «Впиши»: то же, ответ с клавиатуры (опечатка в длинном слове засчитывается с пометкой);
     mix    — всё вперемешку.
   В «Что после?» и «Выбери» есть «Мисклик — я знал» (M): ошибка не засчитывается.
   Повторение — как у слов и глаголов (интервалы, «на сегодня»), таблица en_patterns (/api/course/patterns*).
   Ошибка открыта до верного ответа — «Работа над ошибками». Неверный ответ повторяется в конце тренировки.
   Данные: static/patterns/items.json (собирает tools/patterns/build.py из tools/patterns/src.py).
   1.16.1 (Ilya: «весь первый блок — глагол + -ing, в чём упражнение?»; «can't help doing sth» сбивает):
     запись «can’t help + V-ing», «want + to + V», «make sb + V (без to)», «depend on + sth / V-ing»;
     новые идут по кругу из разных групп (data.order: enjoy, want, depend on, ask sb to, finish, wait for…);
     pair — «Два похожих случая»: рядом конструкция с другим ответом (stop doing / stop to do, enjoy / want,
       answer / reply to — data.sib, иначе из другой группы); «Тренировать группу» — только парами;
     если в тренировке у всех один и тот же ответ (меньше 3 разных), «Что после?», «Выбери» и «Впиши» заменяются парами.
   ===================================================================== */

const PT = { data: null, byId: {}, gById: {}, st: null, sess: null, tableOpen: false, filter: '' };
const PT_MODES = [
  { id: 'mix', name: 'Микс', ic: 'practice', about: 'все упражнения вперемешку' },
  { id: 'rec', name: 'Что после?', ic: 'choose', about: 'avoid + … → -ing / to; depend … → on' },
  { id: 'choose', name: 'Выбери', ic: 'mode_quiz', about: 'предложение с пропуском, 4 варианта' },
  { id: 'cloze', name: 'Впиши', ic: 'mode_cloze', about: 'I look forward ___ (hear) from you.' },
  { id: 'pair', name: 'Пары', ic: 'mode_match', about: 'два похожих случая рядом: stop doing / stop to do' },
];
const PT_HUE = ['#ec4899', '#8b5cf6', '#14b8a6', '#f59e0b', '#3b82f6', '#22c55e', '#ef4444', '#06b6d4', '#a855f7', '#eab308',
  '#f97316', '#10b981', '#6366f1', '#e11d48', '#0ea5e9', '#84cc16', '#d946ef', '#f43f5e', '#0891b2', '#ca8a04', '#7c3aed', '#059669', '#db2777'];
const PT_NEW = 6;      // новых за раз
const PT_SIZE = 15;    // конструкций в тренировке
const ptMode = () => store.get('pt_mode', 'mix');
const ptRand = a => a[Math.floor(Math.random() * a.length)];
const ptShuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const ptNorm = s => String(s || '').toLowerCase().replace(/[’`]/g, "'").replace(/[—–]/g, '-').replace(/[.,!?;:"«»()]/g, ' ').replace(/\s+/g, ' ').trim();
const PT_NONE = ['-', '0', 'x', 'нет', 'no', 'none', 'ничего', 'без предлога'];
const ptHue = gid => PT_HUE[Math.max(0, PT.data.groups.findIndex(g => g.id === gid)) % PT_HUE.length];
/** Как назвать вариант «что после»: для «ask sb» — «sb + to + глагол». */
const PT_FORM = { ing: '-ing', to: 'to + глагол', bare: 'глагол без to' };
const ptFormLabel = (it, k) => (/\bsb\b/.test(it.head) ? 'sb + ' : '') + PT_FORM[k];
const ptPrepLabel = p => (p === '-' ? '— без предлога' : p);
/** Короткое имя для фишки: «enjoy + V-ing», «depend on», «ask sb + to + V», «be afraid of». */
const ptChip = it => it.chip || it.pat;
/** Конструкция крупно: sth / sb — серым, V-ing / V — цветом. */
const ptPatHtml = pat => esc(pat).replace(/\b(sth|sb)\b/g, '<span class="pt-ph">$1</span>').replace(/(V-ing|\bV\b)/g, '<span class="pt-v">$1</span>');
/** Что считается «тем же ответом»: форма (-ing / to / без to) или предлог. */
const ptKey = x => PT.gById[x.g].kind + ':' + x.k;

async function ptLoadData() {
  if (!PT.data) {
    const r = await fetch('/static/patterns/items.json', { cache: 'no-store' });
    const d = await r.json();
    d.items.forEach((it, i) => { it.n = i; PT.byId[it.id] = it; });
    d.groups.forEach(g => { PT.gById[g.id] = g; });
    PT.data = d;
  }
  return PT.data;
}

async function loadPatterns() {
  if (DECK !== 'en') { showTab('home'); return; }
  if (PT.sess && !PT.sess.done) return;   // идёт тренировка — не сбрасываем
  try {
    await ptLoadData();
    PT.st = await api('course/patterns');
  } catch (e) { $('#patternsBox').innerHTML = `<div class="card"><p>Не удалось загрузить тренажёр: ${esc(e.message)}</p></div>`; return; }
  if (PT.sess && !PT.sess.done) return;
  renderPtHome();
}

// ---------------------------------------------------------------------
// Состояние
// ---------------------------------------------------------------------
const ptRow = id => (PT.st && PT.st.items[id]) || null;
function ptStatus(id) {
  const r = ptRow(id);
  if (!r) return 'new';
  if (r.err_open) return 'err';
  return r.learned ? 'learned' : 'learning';
}
function ptLists() {
  const today = PT.st.today;
  const all = PT.data.items;
  const errs = all.filter(x => (ptRow(x.id) || {}).err_open);
  const due = all.filter(x => { const r = ptRow(x.id); return r && !r.err_open && r.due_date && r.due_date <= today; });
  const ord = PT.data.order || all.map(x => x.id);
  const fresh = ord.map(id => PT.byId[id]).filter(x => x && !ptRow(x.id));
  const known = all.filter(x => ptRow(x.id));
  const learned = all.filter(x => ptStatus(x.id) === 'learned');
  store.set('pt_err_n', errs.length);
  return { errs, due, fresh, known, learned };
}

// ---------------------------------------------------------------------
// Главная страница вкладки
// ---------------------------------------------------------------------
function renderPtHome() {
  PT.sess = null;
  const box = $('#patternsBox');
  const L = ptLists();
  const todayN = L.errs.length + L.due.length;
  const mode = ptMode();
  const total = PT.data.items.length;
  const nextNew = L.fresh.slice(0, PT_NEW);
  box.innerHTML = `
    <div class="card ir-head pt-head">
      <h3>${IC('mode_cloze')} Герундий, инфинитив и предлоги</h3>
      <p class="muted small">${total} конструкций, которые нужно просто знать: <b>enjoy doing</b>, <b>want to do</b>, <b>make sb do</b>,
        <b>depend on</b>, <b>interested in</b>, <b>the reason for</b>… Новые идут вперемешку из разных групп, а в упражнениях
        нужно выбирать: -ing, to, без to или какой предлог. Есть «Пары» — два похожих случая рядом (stop doing / stop to do).
        Дальше — повторение по расписанию, как у слов. Всё озвучено живым голосом.</p>
      <div class="ir-stats">
        <span class="ir-st learned"><b>${L.learned.length}</b> выучено</span>
        <span class="ir-st learning"><b>${L.known.length - L.learned.length}</b> в работе</span>
        <span class="ir-st new"><b>${L.fresh.length}</b> новых</span>
        ${L.errs.length ? `<span class="ir-st err"><b>${L.errs.length}</b> с ошибками</span>` : ''}
      </div>
      <div class="ir-bar"><i style="width:${(L.learned.length / total * 100).toFixed(1)}%"></i><i class="l2" style="width:${((L.known.length - L.learned.length) / total * 100).toFixed(1)}%"></i></div>
      <div class="ir-modes">${PT_MODES.map(m => `<button class="ir-mode ${m.id === mode ? 'on' : ''}" data-mode="${m.id}" title="${esc(m.about)}">${IC(m.ic)} ${esc(m.name)}</button>`).join('')}</div>
      <div class="c-hero-btns ir-btns">
        <button class="btn primary" id="ptToday" ${todayN ? '' : 'disabled'}>${IC('review')} Повторить сегодня${todayN ? ` (${todayN})` : ' — всё повторено'}</button>
        <button class="btn ${todayN ? '' : 'primary'}" id="ptNew" ${nextNew.length ? '' : 'disabled'} title="${esc(nextNew.map(ptChip).join(', '))}">${IC('learn_new')} Учить новые (${nextNew.length})</button>
        ${L.known.length ? `<button class="btn" id="ptPractice">${IC('practice')} Свободная тренировка</button>` : ''}
      </div>
      ${nextNew.length ? `<div class="muted small pt-next">Следующие новые: ${nextNew.map(x => `<b>${esc(ptChip(x))}</b>`).join(', ')}</div>` : ''}
    </div>
    ${L.errs.length ? `<div class="card c-fixcard">
      <h3>${IC('mistakes')} Работа над ошибками</h3>
      <p>Конструкций с ошибками: <b>${L.errs.length}</b> — ${L.errs.slice(0, 12).map(x => `<b>${esc(ptChip(x))}</b>`).join(', ')}${L.errs.length > 12 ? '…' : ''}.
        Ответили верно — конструкция уходит из списка (и вернётся по расписанию).</p>
      <button class="btn primary" id="ptFix">${IC('mistakes')} Начать</button>
    </div>` : ''}
    <div class="ir-groups">${PT.data.groups.map(g => {
      const its = g.items.map(id => PT.byId[id]);
      const done = its.filter(x => ptStatus(x.id) === 'learned').length;
      return `<div class="ir-group" style="--tc:${ptHue(g.id)}">
        <div class="ir-g-head"><div><div class="ir-g-title">${esc(g.title)}</div><div class="muted small">${esc(g.note)}</div></div>
          <span class="ir-g-n" title="Выучено">${done}/${its.length}</span></div>
        <div class="ir-chips">${its.map(x => `<button class="ir-chip ${ptStatus(x.id)}" data-say="${esc(x.say)}" title="${esc(x.pat + ' — ' + x.ru)}">${esc(ptChip(x))}</button>`).join('')}</div>
        <button class="btn small ir-g-train" data-group="${esc(g.id)}" title="Каждая конструкция группы — в паре с похожей из другой группы">${IC('practice')} Тренировать группу</button>
      </div>`;
    }).join('')}</div>
    <div class="card ir-legend muted small">
      <span class="ir-chip new">новая</span> <span class="ir-chip learning">в работе</span> <span class="ir-chip learned">выучена</span> <span class="ir-chip err">ошибка</span>
      — нажмите на конструкцию, чтобы послушать. «Тренировать группу» знакомит с новыми конструкциями группы и даёт каждую в паре
      с похожей конструкцией из другой группы — чтобы приходилось выбирать.
    </div>
    <details class="card ir-table" ${PT.tableOpen ? 'open' : ''}>
      <summary><b>Все конструкции</b> <span class="muted small">— с поиском по-английски и по-русски</span></summary>
      <input id="ptSearch" class="ir-search" placeholder="Поиск: depend, -ing, зависеть…" value="${esc(PT.filter)}" autocomplete="off" spellcheck="false">
      <div id="ptTableBody"></div>
    </details>`;
  ptFillTable();
  $$('.ir-mode', box).forEach(b => b.onclick = () => { store.set('pt_mode', b.dataset.mode); $$('.ir-mode', box).forEach(x => x.classList.toggle('on', x === b)); });
  if ($('#ptToday')) $('#ptToday').onclick = () => ptStart('today');
  if ($('#ptNew')) $('#ptNew').onclick = () => ptStart('new');
  if ($('#ptPractice')) $('#ptPractice').onclick = () => ptStart('practice');
  if ($('#ptFix')) $('#ptFix').onclick = () => ptStart('errors');
  $$('.ir-g-train', box).forEach(b => b.onclick = () => ptStart('group', b.dataset.group));
  const det = $('.ir-table', box);
  det.addEventListener('toggle', () => { PT.tableOpen = det.open; });
  $('#ptSearch').oninput = e => { PT.filter = e.target.value; ptFillTable(); };
}

function ptFillTable() {
  const q = PT.filter.trim().toLowerCase();
  const its = PT.data.items.filter(x => !q || [x.pat, x.ru, x.ex[0].full, x.ex[1].full, PT_FORM[x.k] || ''].some(s => s.toLowerCase().includes(q)));
  $('#ptTableBody').innerHTML = its.length ? `<table class="ir-tbl pt-tbl"><tr><th>Конструкция</th><th>Значение</th><th>Пример</th><th></th></tr>
    ${its.map(x => `<tr class="${ptStatus(x.id)}"><td><b>${ptPatHtml(x.pat)}</b> ${sayBtn(x.say)}</td><td>${esc(x.ru)}</td>
      <td>${ptHl(x.ex[0])}</td><td>${sayBtn(x.ex[0].full)}</td></tr>`).join('')}</table>` : '<p class="muted">Ничего не нашлось.</p>';
}

// ---------------------------------------------------------------------
// Сессия
// ---------------------------------------------------------------------
/** Партнёр для «Двух похожих случаев»: конструкция с другим ответом — сначала «родственная» (stop doing / stop to do),
 *  потом из этой же тренировки, потом из уже знакомых, иначе — из ближайших по порядку изучения. */
function ptPartner(x, pool) {
  const key = ptKey(x);
  const seen = y => !!ptRow(y.id) || pool.includes(y);
  const diff = y => y && y.id !== x.id && ptKey(y) !== key;
  const other = y => diff(y) && y.g !== x.g;
  const sameKind = list => { const k = PT.gById[x.g].kind; const p = list.filter(y => PT.gById[y.g].kind === k); return p.length && Math.random() < 0.6 ? p : list; };
  const sib = ((PT.data.sib || {})[x.id] || []).map(id => PT.byId[id]).filter(diff);
  const sibSeen = sib.filter(seen);
  if (sibSeen.length && Math.random() < 0.7) return ptRand(sibSeen);
  if (sib.length && Math.random() < 0.25) return ptRand(sib);
  const inSess = pool.filter(other);
  if (inSess.length && Math.random() < 0.6) return ptRand(sameKind(inSess));
  const known = PT.data.items.filter(y => other(y) && ptRow(y.id));
  if (known.length) return ptRand(sameKind(known));
  if (inSess.length) return ptRand(inSess);
  const ord = PT.data.order || PT.data.items.map(y => y.id);
  const pos = Math.max(0, ord.indexOf(x.id));
  const near = ord.slice(0, Math.max(pos + 12, 24)).map(id => PT.byId[id]).filter(other);
  return ptRand(near.length ? near : PT.data.items.filter(other));
}
function ptPairItem(x, pool, repeat) {
  const y = ptPartner(x, pool);
  return { x, y, kind: 'pair', ex: ptRand(x.ex), ey: ptRand(y.ex), ord: ptShuffle([0, 1]), ...(repeat ? { repeat: true } : {}) };
}
/** Упражнения для новых: знакомство → «Что после?» → пара с похожей конструкцией → предложение. */
function ptNewItems(list, mode) {
  const items = [];
  const pool = list.slice();
  list.forEach(x => items.push({ x, kind: 'intro' }));
  ptShuffle(list).forEach(x => items.push({ x, kind: 'rec' }));
  ptShuffle(list).forEach(x => items.push(ptPairItem(x, pool)));
  ptShuffle(list).forEach(x => items.push({ x, kind: mode === 'choose' || mode === 'rec' ? 'choose' : 'cloze', ex: x.ex[1] }));
  return items;
}
/** Повторение: если ответы у всех почти одинаковые (одна группа), выбирать не из чего — только пары. */
function ptReviewItems(list, mode) {
  const variety = new Set(list.map(ptKey)).size;
  const items = [];
  let prev = [];
  ptShuffle(list).forEach(x => {
    let kind = mode;
    if (variety < 3) kind = 'pair';
    else if (mode === 'mix') {
      const opts = ['rec', 'choose', 'cloze', 'pair', 'pair'].filter(k => !prev.includes(k));
      kind = ptRand(opts.length ? opts : ['pair']);
      prev = [...prev, kind].slice(-1);
    }
    items.push(kind === 'pair' ? ptPairItem(x, list) : { x, kind, ex: kind === 'rec' ? null : ptRand(x.ex) });
  });
  return items;
}
function ptStart(scope, groupId) {
  const L = ptLists();
  const mode = ptMode();
  const lastAt = x => (ptRow(x.id) || {}).last_at || '';
  let list = [], fresh = [];
  if (scope === 'today') list = [...L.errs, ...ptShuffle(L.due)].slice(0, PT_SIZE);
  else if (scope === 'errors') list = L.errs.slice(0, PT_SIZE);
  else if (scope === 'new') fresh = L.fresh.slice(0, PT_NEW);
  else if (scope === 'practice') list = L.known.slice().sort((a, b) => lastAt(a).localeCompare(lastAt(b))).slice(0, 12);
  else if (scope === 'group') {
    const its = PT.gById[groupId].items.map(id => PT.byId[id]);
    fresh = its.filter(x => !ptRow(x.id)).slice(0, PT_NEW);
    list = ptShuffle(its.filter(x => ptRow(x.id))).slice(0, PT_SIZE - fresh.length);
  }
  if (!list.length && !fresh.length) { toast('Здесь пока нечего повторять', 'info'); return; }
  let items;
  if (scope === 'group') {
    // группа — это одинаковые ответы, поэтому каждая конструкция идёт в паре с похожей из другой группы
    items = fresh.map(x => ({ x, kind: 'intro' }));
    const all = [...fresh, ...list];
    ptShuffle(all).forEach(x => items.push(ptPairItem(x, [])));
  } else if (fresh.length) items = ptNewItems(fresh, mode);
  else items = ptReviewItems(list, mode);
  PT.sess = { scope, items, i: 0, score: 0, total: 0, recorded: new Set(), wrong: [], startedAt: new Date().toISOString(), answered: false, pend: null };
  ptRender();
}

function ptQuit() {
  stopSpeech();
  const s = PT.sess;
  ptFlush();
  if (s && s.total) ptFinish(); else { PT.sess = null; loadPatterns(); }
}

function ptHeader() {
  const s = PT.sess;
  const n = s.items.filter(x => x.kind !== 'intro').length;
  const done = s.items.slice(0, s.i).filter(x => x.kind !== 'intro').length;
  return `<div class="ir-sess-head">
    <button class="btn small" id="ptBack">✕ К списку</button>
    <div class="ir-prog"><i style="width:${n ? (done / n * 100).toFixed(0) : 0}%"></i></div>
    <span class="muted small">${done}/${n} · верно ${s.score}</span>
  </div>`;
}

/** Варианты «Что после?»: для форм — -ing / to / без to (у «меняют смысл» — только -ing и to); для предлогов — верный + 3 ловушки. */
function ptRecOptions(x) {
  const g = PT.gById[x.g];
  if (g.kind === 'form') {
    const ks = g.id === 'change' ? ['ing', 'to'] : ['ing', 'to', 'bare'];
    return ks.map(k => ({ v: k, label: ptFormLabel(x, k) }));
  }
  return ptShuffle([x.k, ...ptPrepTraps(x)]).map(p => ({ v: p, label: ptPrepLabel(p) }));
}
function ptPrepTraps(x) {
  const rd = x.rd || [];
  if (rd.length <= 3) return rd.slice();
  const first = x.trap && rd.includes(x.trap) ? [x.trap] : [];
  return [...first, ...ptShuffle(rd.filter(p => !first.includes(p)))].slice(0, 3);
}

function ptRender() {
  const s = PT.sess;
  stopSpeech();
  if (s.i >= s.items.length) { ptFinish(); return; }
  const it = s.items[s.i];
  s.answered = false;
  const x = it.x, g = PT.gById[x.g];
  const hue = ptHue(x.g);
  const box = $('#patternsBox');
  const ruLine = e => `<div class="muted pt-ru">${esc(e.ru)}</div>`;
  let body = '';
  if (it.kind === 'pair') {
    const rows = ptPairRows(it);
    const anyPrep = rows.some(r => PT.gById[r.z.g].kind === 'prep');
    body = `<div class="ir-card" style="--tc:${hue}">
      <div class="ir-kind">${IC('mode_match')} Два похожих случая — впишите, что пропущено</div>
      ${rows.map((r, k) => `<div class="pt-prow"><span class="pt-n">${k + 1}</span><div>
        <div class="ir-sent">${esc(r.e.q).replace('___', `<input id="ptGap${k}" class="ir-gap pt-gap" autocomplete="off" spellcheck="false">${r.e.hint ? ` <span class="ir-hint">(${esc(r.e.hint)})</span>` : ''}`)}</div>
        ${ruLine(r.e)}</div></div>`).join('')}
      <div class="muted small">Глагол — в нужной форме (-ing, to + глагол или без to)${anyPrep ? '; предлог — какой нужен, а если не нужен — «-»' : ''}.</div>
      <div class="ir-act"><button class="btn primary" id="ptCheck">Проверить</button> <button class="btn" id="ptIdk">Не знаю</button>
        <span class="muted small">Enter — к следующему пропуску / проверить · Esc — не знаю</span></div>
      <div id="ptFb"></div>
    </div>`;
  } else if (it.kind === 'intro') {
    body = `<div class="ir-card ir-intro" style="--tc:${hue}">
      <div class="ir-kind">${IC('learn_new')} Новая конструкция · ${esc(g.title)}</div>
      <div class="pt-pat">${ptPatHtml(x.pat)} ${sayBtn(x.say)}</div>
      <div class="ir-ru">${esc(x.ru)}</div>
      ${x.note ? `<div class="c-explain">${IC('hint')} ${esc(x.note)}</div>` : ''}
      <div class="ir-exs">${x.ex.map(e => `<div class="ir-ex">${ptHl(e)} ${sayBtn(e.full)}<div class="muted small">${esc(e.ru)}</div></div>`).join('')}</div>
      ${ptSibHtml(x)}
      <div class="muted small pt-gnote">${esc(g.note)}</div>
      <div class="ir-next"><button class="btn primary" id="ptGo">Запомнил →</button> <span class="muted small">Enter · Пробел — послушать</span></div>
    </div>`;
  } else if (it.kind === 'rec') {
    it.opts = it.opts || ptRecOptions(x);
    const q = g.kind === 'form' ? `${esc(x.head)} <span class="pt-q">+ …?</span>` : `${esc(x.head)} <span class="pt-q">___</span>`;
    body = `<div class="ir-card" style="--tc:${hue}">
      <div class="ir-kind">${IC('choose')} Что идёт после? ${g.kind === 'form' ? '-ing, to или без to' : 'Какой предлог'}</div>
      <div class="pt-pat">${q}</div>
      <div class="ir-ru">${esc(x.ru)}</div>
      <div class="ir-opts ${it.opts.length === 2 ? 'two' : ''}">${it.opts.map((o, k) => `<button class="ir-opt" data-o="${esc(o.v)}"><span class="ir-k">${k + 1}</span> ${esc(o.label)}</button>`).join('')}</div>
      <div class="ir-act"><button class="btn" id="ptIdk">Не знаю</button> <span class="muted small">клавиши 1–${it.opts.length} · Esc — не знаю</span></div>
      <div id="ptFb"></div>
    </div>`;
  } else {
    const e = it.ex || (it.ex = ptRand(x.ex));
    const hint = e.hint ? ` <span class="ir-hint">(${esc(e.hint)})</span>` : '';
    const gap = it.kind === 'cloze' ? `<input id="ptGap" class="ir-gap pt-gap" autocomplete="off" spellcheck="false">${hint}` : `<span class="ir-blank">_____</span>${hint}`;
    const q = esc(e.q).replace('___', gap);
    let opts = '';
    if (it.kind === 'choose') {
      it.opts = it.opts || (e.opts ? ptShuffle(e.opts).map(o => ({ v: o, label: o })) : ptShuffle([x.k, ...ptPrepTraps(x)]).map(p => ({ v: p, label: ptPrepLabel(p) })));
      opts = `<div class="ir-opts">${it.opts.map((o, k) => `<button class="ir-opt" data-o="${esc(o.v)}"><span class="ir-k">${k + 1}</span> ${esc(o.label)}</button>`).join('')}</div>`;
    }
    const prepNote = it.kind === 'cloze' && g.kind === 'prep' ? `<div class="muted small">${e.hint ? 'Впишите предлог и глагол в нужной форме.' : 'Впишите предлог.'} Если предлог не нужен — поставьте «-».</div>` : '';
    body = `<div class="ir-card" style="--tc:${hue}">
      <div class="ir-kind">${it.kind === 'cloze' ? IC('mode_cloze') + ' Впишите, что пропущено' : IC('mode_quiz') + ' Выберите, что пропущено'}</div>
      <div class="ir-sent">${q}</div>
      ${ruLine(e)}${prepNote}
      ${opts}
      <div class="ir-act">${it.kind === 'cloze' ? '<button class="btn primary" id="ptCheck">Проверить</button> ' : ''}<button class="btn" id="ptIdk">Не знаю</button>
        <span class="muted small">${it.kind === 'cloze' ? 'Enter — проверить' : 'клавиши 1–4'} · Esc — не знаю</span></div>
      <div id="ptFb"></div>
    </div>`;
  }
  box.innerHTML = ptHeader() + (it.repeat ? `<div class="repeat-badge">${IC('review')} Повтор ошибки</div>` : '') + body;
  $('#ptBack').onclick = ptQuit;
  if (it.kind === 'intro') {
    $('#ptGo').onclick = () => ptNext();
    setTimeout(() => { if (PT.sess === s && s.items[s.i] === it) speak(x.say); }, 250);
    $('#ptGo').focus();
    return;
  }
  $('#ptIdk').onclick = () => ptAnswer(null);
  if (it.kind === 'pair') {
    const go = () => ptAnswer({ gaps: [$('#ptGap0').value, $('#ptGap1').value] });
    $('#ptCheck').onclick = go;
    $('#ptGap0').onkeydown = ev => { if (ev.key === 'Enter') { ev.preventDefault(); ev.stopPropagation(); $('#ptGap1').focus(); } };
    $('#ptGap1').onkeydown = ev => { if (ev.key === 'Enter') { ev.preventDefault(); ev.stopPropagation(); go(); } };
    $('#ptGap0').focus();
  } else if (it.kind === 'cloze') {
    $('#ptCheck').onclick = () => ptAnswer({ gap: $('#ptGap').value });
    $('#ptGap').onkeydown = ev => { if (ev.key === 'Enter') { ev.preventDefault(); ev.stopPropagation(); ptAnswer({ gap: $('#ptGap').value }); } };
    $('#ptGap').focus();
  } else {
    $$('#patternsBox .ir-opt').forEach(b => b.onclick = () => ptAnswer({ pick: b.dataset.o }));
  }
}

// --- проверка ввода ---
/** → { ok, typo:{g,r}, other:'ing'|'to'|'bare'|null } */
function ptCheckGap(given, x, e) {
  const g = ptNorm(given);
  if (!g) return { ok: false, empty: true };
  const none = e.ans.includes('-');
  if (none) return { ok: PT_NONE.includes(g) };
  const accept = new Set(e.ans.map(ptNorm));
  // тоже верные предлоги (care for, dream about, different to…)
  for (const a of [...accept]) {
    const [p, ...rest] = a.split(' ');
    if (p === x.k) for (const al of x.also || []) accept.add([al, ...rest].join(' '));
  }
  if (accept.has(g)) return { ok: true };
  // опечатка: слова совпадают по числу, предлоги / to / not — точно, длинное слово — с одной ошибкой
  const gw = g.split(' ');
  for (const a of accept) {
    const aw = a.split(' ');
    if (aw.length !== gw.length) continue;
    let typo = null, bad = false;
    for (let i = 0; i < aw.length; i++) {
      if (aw[i] === gw[i]) continue;
      const word = aw[i];
      const forms = e.hint ? [e.hint, e.hint + 's', ed(e.hint), ing(e.hint)] : [];
      if (word.length >= 5 && !forms.includes(gw[i]) && osa(gw[i], word) <= 1 && !typo) typo = { g: gw[i], r: word };
      else { bad = true; break; }
    }
    if (!bad && typo) return { ok: true, typo };
  }
  // какую форму написали вместо нужной (для подсказки)
  let other = null;
  if (e.hint) {
    const last = gw[gw.length - 1];
    if (last === ing(e.hint) || last === e.hint + 'ing') other = gw.length > 1 && gw[0] === 'to' ? 'to-ing' : gw.length === 1 ? 'ing' : null;
    else if (last === e.hint && gw.length > 1 && gw[gw.length - 2] === 'to') other = 'to';
    else if (last === e.hint && gw.length === 1) other = 'bare';
  }
  return { ok: false, other };
}

const ptPairRows = it => it.ord.map(k => (k === 0 ? { z: it.x, e: it.ex } : { z: it.y, e: it.ey }));
/** Записать ответ в базу: первый ответ по конструкции в тренировке; ошибка — всегда. */
function ptRecord(z, ok, info) {
  const s = PT.sess;
  const firstRec = !s.recorded.has(z.id);
  if (!firstRec && ok) return;
  s.recorded.add(z.id);
  ptPost({ id: z.id, ok, info: info.slice(0, 160), force: s.scope === 'today' || s.scope === 'errors' });
}
function ptAnswerPair(it, input) {
  const s = PT.sess;
  s.answered = true;
  const rows = ptPairRows(it);
  const inSess = new Set(s.items.map(t => t.x.id));
  const res = rows.map((r, k) => (input ? ptCheckGap(input.gaps[k], r.z, r.e) : { ok: false, empty: true }));
  rows.forEach((r, k) => { const gi = $('#ptGap' + k); gi.readOnly = true; gi.classList.add(res[k].ok ? 'good' : 'bad'); });
  const ok = res.every(r => r.ok);
  const first = !it.repeat;
  if (first) { s.total++; if (ok) s.score++; }
  try { playSfx(ok ? 'ok' : 'bad'); } catch (_) { /* без звука */ }
  rows.forEach((r, k) => {
    // вторая конструкция пары идёт в расписание, только если уже знакома или есть в этой тренировке
    if (r.z !== it.x && !ptRow(r.z.id) && !inSess.has(r.z.id)) return;
    const given = input ? input.gaps[k] : '';
    ptRecord(r.z, res[k].ok, res[k].ok ? '' : r.e.q.replace('___', '[' + (given || '—') + ']'));
    if (!res[k].ok && first && !s.wrong.includes(r.z)) s.wrong.push(r.z);
  });
  if (!ok && !it.repeat) s.items.push({ ...it, ex: ptRand(it.x.ex), ey: ptRand(it.y.ex), ord: ptShuffle([0, 1]), repeat: true });
  const fb = rows.map((r, k) => {
    const g = PT.gById[r.z.g];
    const given = input ? input.gaps[k] : '';
    const rr = res[k];
    let note = '';
    if (rr.typo) note = `<div class="c-typo">✔ Засчитано, но есть опечатка: <s>${esc(rr.typo.g)}</s> → <b>${esc(rr.typo.r)}</b></div>`;
    else if (!rr.ok && rr.other && g.kind === 'form') note = `<div class="ir-your">После <b>${esc(r.z.head)}</b> нужно ${esc(ptFormLabel(r.z, r.z.k))}, а не ${esc(rr.other === 'to-ing' ? 'to + -ing' : PT_FORM[rr.other])}.</div>`;
    return `<div class="pt-prow pt-res ${rr.ok ? 'good' : 'bad'}"><span class="pt-n">${rr.ok ? '✔' : '✘'}</span><div>
      <div class="ir-full">${ptHl(r.e)} ${sayBtn(r.e.full)}</div>
      ${!rr.ok && given ? `<div class="ir-your">Ваш ответ: <s>${esc(given)}</s></div>` : ''}${note}
      <div class="pt-patline">${ptPatHtml(r.z.pat)} ${sayBtn(r.z.say)} <span class="muted">— ${esc(r.z.ru)}</span></div></div></div>`;
  }).join('');
  const head = ok ? `<div class="ir-verdict good">${IC('thumbs_up')} Оба верно!</div>` : `<div class="ir-verdict bad">${input ? 'Не совсем.' : 'Правильные ответы:'}</div>`;
  $('#ptFb').innerHTML = `${head}${fb}<div class="ir-next" id="ptNextRow"><button class="btn primary" id="ptNext">Дальше →</button>
    <span class="muted small">Enter · Пробел — послушать</span></div>`;
  $$('#patternsBox .ir-act').forEach(el => el.classList.add('hidden'));
  $('#ptNext').onclick = () => ptNext();
  $('#ptNext').focus();
  setTimeout(() => { if (PT.sess === s && s.items[s.i] === it) speak(rows[0].e.full); }, 350);
  $('#ptFb').scrollIntoView({ block: 'nearest' });
}

function ptAnswer(input) {
  const s = PT.sess;
  if (!s || s.answered) return;
  const it = s.items[s.i];
  if (it.kind === 'pair') { ptAnswerPair(it, input); return; }
  const x = it.x, g = PT.gById[x.g];
  s.answered = true;
  let ok = false, info = '', note = '';
  let given = '';
  if (it.kind === 'rec') {
    ok = !!(input && input.pick === x.k);
    given = input ? input.pick : '';
    $$('#patternsBox .ir-opt').forEach(b => { b.disabled = true; if (b.dataset.o === x.k) b.classList.add('good'); else if (input && b.dataset.o === input.pick) b.classList.add('bad'); });
    if (!ok) info = `${x.head} + ${input ? (g.kind === 'form' ? PT_FORM[input.pick] : ptPrepLabel(input.pick)) : '—'}`;
  } else if (it.kind === 'choose') {
    const e = it.ex;
    const right = e.opts ? e.ans[0] : x.k;
    ok = !!(input && (input.pick === right || (!e.opts && (x.also || []).includes(input.pick))));
    given = input ? input.pick : '';
    $$('#patternsBox .ir-opt').forEach(b => { b.disabled = true; if (b.dataset.o === right) b.classList.add('good'); else if (input && b.dataset.o === input.pick) b.classList.add('bad'); });
    if (!ok) info = e.q.replace('___', '[' + (given ? ptPrepLabel(given) : '—') + ']');
  } else {
    const e = it.ex;
    const r = input ? ptCheckGap(input.gap, x, e) : { ok: false, empty: true };
    ok = r.ok;
    given = input ? input.gap : '';
    const gi = $('#ptGap'); gi.readOnly = true; gi.classList.add(ok ? 'good' : 'bad');
    if (r.typo) note = `<div class="c-typo">✔ Засчитано, но есть опечатка: <s>${esc(r.typo.g)}</s> → <b>${esc(r.typo.r)}</b></div>`;
    else if (!ok && r.other && g.kind === 'form') note = `<div class="ir-your">После <b>${esc(x.head)}</b> нужно ${esc(ptFormLabel(x, x.k))}, а не ${esc(r.other === 'to-ing' ? 'to + -ing' : PT_FORM[r.other])}.</div>`;
    else if (!ok && g.kind === 'prep' && e.hint && r.other === 'to') note = `<div class="ir-your">После предлога глагол — с -ing, а не to + глагол.</div>`;
    if (!ok) info = e.q.replace('___', '[' + (given || '—') + ']');
  }
  const first = !it.repeat;
  if (first) { s.total++; if (ok) s.score++; }
  try { playSfx(ok ? 'ok' : 'bad'); } catch (_) { /* без звука */ }
  // в базу: первый ответ по конструкции в этой тренировке; ошибка — всегда
  const firstRec = !s.recorded.has(x.id);
  const rec = firstRec || !ok;
  s.recorded.add(x.id);
  const force = s.scope === 'today' || s.scope === 'errors';
  const choice = it.kind === 'rec' || it.kind === 'choose';
  if (rec) {
    const p = { id: x.id, ok, info: info.slice(0, 160), force };
    if (!ok && choice) s.pend = { p, firstRec };   // «мисклик» ещё может отменить ошибку
    else ptPost(p);
  }
  let repeatItem = null;
  if (!ok) {
    if (first) s.wrong.push(x);
    if (!it.repeat) { repeatItem = { x, kind: it.kind, repeat: true, ex: it.kind === 'rec' ? null : ptRand(x.ex) }; s.items.push(repeatItem); }
  }
  // разбор
  const pat = `<div class="pt-patline">${ptPatHtml(x.pat)} ${sayBtn(x.say)} <span class="muted">— ${esc(x.ru)}</span></div>`;
  let fb = '';
  if (it.kind === 'rec') {
    fb = `${pat}${x.note ? `<div class="c-explain">${IC('hint')} ${esc(x.note)}</div>` : ''}
      <div class="ir-exs">${x.ex.map(e => `<div class="ir-ex">${ptHl(e)} ${sayBtn(e.full)}<div class="muted small">${esc(e.ru)}</div></div>`).join('')}</div>`;
  } else {
    const e = it.ex;
    fb = `<div class="ir-full">${ptHl(e)} ${sayBtn(e.full)}</div>
      ${!ok && given && it.kind === 'cloze' ? `<div class="ir-your">Ваш ответ: <s>${esc(given)}</s></div>` : ''}${note}
      ${pat}${x.note ? `<div class="c-explain">${IC('hint')} ${esc(x.note)}</div>` : ''}`;
  }
  const head = ok ? `<div class="ir-verdict good">${IC('thumbs_up')} Верно!</div>` : `<div class="ir-verdict bad">${input ? 'Не совсем.' : 'Правильный ответ:'}</div>`;
  const mc = !ok && input && choice ? `<button class="btn ghost" id="ptMisclick" title="Я знал ответ, но нажал не ту кнопку — не считать ошибкой">Мисклик — я знал <kbd>M</kbd></button>` : '';
  $('#ptFb').innerHTML = `${head}${fb}<div class="ir-next" id="ptNextRow"><button class="btn primary" id="ptNext">Дальше →</button> ${mc}
    <span class="muted small">Enter · Пробел — послушать</span></div>`;
  $$('#patternsBox .ir-act').forEach(el => el.classList.add('hidden'));
  $('#ptNext').onclick = () => ptNext();
  if ($('#ptMisclick')) $('#ptMisclick').onclick = () => ptMisclick(it, repeatItem, first);
  $('#ptNext').focus();
  const auto = it.kind === 'rec' ? x.say : it.ex.full;
  setTimeout(() => { if (PT.sess === s && s.items[s.i] === it) speak(auto); }, 350);
  $('#ptFb').scrollIntoView({ block: 'nearest' });
}

/** «Мисклик — я знал»: ответ считается верным, повтор в конце убирается. */
function ptMisclick(it, repeatItem, first) {
  const s = PT.sess;
  const b = $('#ptMisclick');
  if (!b || b.disabled) return;
  b.disabled = true;
  b.textContent = 'Засчитано как верный';
  if (first) { s.score++; s.wrong = s.wrong.filter(w => w !== it.x); }
  if (repeatItem) { const k = s.items.indexOf(repeatItem); if (k > s.i) s.items.splice(k, 1); }
  if (s.pend) {
    const { p, firstRec } = s.pend;
    s.pend = null;
    if (firstRec) ptPost({ ...p, ok: true, info: 'misclick' });
  }
  const bad = $('#patternsBox .ir-opt.bad'); if (bad) { bad.classList.remove('bad'); bad.classList.add('misclicked'); }
  const v = $('#patternsBox .ir-verdict'); if (v) { v.className = 'ir-verdict good'; v.innerHTML = `${IC('thumbs_up')} Засчитано — мисклик`; }
  $('#ptNext').focus();
}
function ptPost(p) {
  return api('course/patterns/answer', 'POST', p)
    .then(r => { if (PT.st && r.item) PT.st.items[p.id] = Object.assign(PT.st.items[p.id] || {}, r.item); })
    .catch(e => toast(esc(e.message), 'err'));
}
function ptFlush() {
  const s = PT.sess;
  if (s && s.pend) { const { p } = s.pend; s.pend = null; return ptPost(p); }
  return Promise.resolve();
}
function ptNext() {
  const s = PT.sess;
  ptFlush();
  s.i++;
  ptRender();
}

/** «Не путать»: похожие конструкции с другим ответом (stop + to + V, want + to + V…). */
function ptSibHtml(x) {
  const sib = ((PT.data.sib || {})[x.id] || []).map(id => PT.byId[id]).filter(y => y && ptKey(y) !== ptKey(x)).slice(0, 2);
  if (!sib.length) return '';
  return `<div class="pt-sib"><span class="muted small">Не путать:</span> ${sib.map(y => `<span class="pt-sibi"><b>${ptPatHtml(y.pat)}</b> <span class="muted">— ${esc(y.ru)}</span> ${sayBtn(y.ex[0].full)}</span>`).join('')}</div>`;
}

/** Предложение с выделенным ответом. «Без предлога» — подпись после глагола. */
function ptHl(e) {
  const a = e.ans[0];
  if (a === '-') {
    const parts = e.q.split('___');
    return `${esc(parts[0].replace(/\s+$/, ''))} <span class="pt-none" title="без предлога">∅</span> ${esc(parts[1].replace(/^\s+/, ''))}`;
  }
  const i = e.q.indexOf('___');
  if (i < 0) return esc(e.full);
  return esc(e.q.slice(0, i)) + `<b class="ir-hl">${esc(a)}</b>` + esc(e.q.slice(i + 3));
}

async function ptFinish() {
  const s = PT.sess;
  stopSpeech();
  await ptFlush();
  let r = null;
  if (s.total) {
    try { r = await api('course/patterns/done', 'POST', { total: s.total, score: s.score, started_at: s.startedAt, scope: s.scope }); } catch (e) { toast(esc(e.message), 'err'); }
  }
  try { PT.st = await api('course/patterns'); } catch (_) { /* старое состояние */ }
  const wrong = [...new Set(s.wrong)];
  PT.sess = { done: true };
  $('#patternsBox').innerHTML = `<div class="card ir-sum">
    <h3>${s.score === s.total && s.total ? IC('perfect') + ' Без ошибок!' : IC('party') + ' Готово'}</h3>
    <p>Верно с первой попытки: <b>${s.score}</b> из ${s.total}${r ? ` · +${r.xp} XP` : ''}</p>
    ${wrong.length ? `<p>Ошибки (они в «Работе над ошибками» и вернутся завтра):</p>
      <div class="ir-sumlist">${wrong.map(x => `<div>${sayBtn(x.say)} <b>${ptPatHtml(x.pat)}</b> <span class="muted">— ${esc(x.ru)}</span></div>`).join('')}</div>` : ''}
    <div class="c-hero-btns">
      ${wrong.length ? `<button class="btn primary" id="ptAgain">${IC('mistakes')} Ещё раз только ошибки</button>` : ''}
      <button class="btn ${wrong.length ? '' : 'primary'}" id="ptHome">К списку конструкций</button>
    </div></div>`;
  if (r) { showAchievements(r.new_achievements); updateTopBadges(r.streak, r.xp_after); }
  $('#ptHome').onclick = () => { PT.sess = null; loadPatterns(); };
  if ($('#ptAgain')) $('#ptAgain').onclick = () => {
    const mode = ptMode();
    const items = ptReviewItems(wrong, mode);
    PT.sess = { scope: 'errors', items, i: 0, score: 0, total: 0, recorded: new Set(), wrong: [], startedAt: new Date().toISOString(), answered: false, pend: null };
    ptRender();
  };
  $('#ptHome').focus();
}

// ---------------------------------------------------------------------
// Клавиатура: Enter — проверить / дальше, Esc — «Не знаю», 1–4 — вариант, M — мисклик,
// Пробел на экране ответа — озвучка по кругу (сначала предложение / конструкция).
// ---------------------------------------------------------------------
const PT_SAY = { el: null, i: 0 };
document.addEventListener('keydown', e => {
  if (S.tab !== 'patterns' || !PT.sess || PT.sess.done) return;
  if (!$('#modal').classList.contains('hidden')) return;
  const s = PT.sess;
  const it = s.items[s.i];
  if (!it) return;
  const a = document.activeElement;
  const typing = a && /^(INPUT|TEXTAREA)$/.test(a.tagName) && !a.readOnly;
  if (e.ctrlKey || e.altKey || e.metaKey) return;
  if (e.key === 'Escape' && !s.answered && it.kind !== 'intro') { e.preventDefault(); ptAnswer(null); return; }
  if (e.key === 'Enter') {
    if (it.kind === 'intro' || s.answered) {
      if (a && a.tagName === 'BUTTON' && !['ptNext', 'ptGo'].includes(a.id)) return;   // Enter на другой кнопке — её действие
      e.preventDefault(); ptNext();
    }
    return;
  }
  if (s.answered && !typing && misclickKey(e) && $('#ptMisclick') && !$('#ptMisclick').disabled) { e.preventDefault(); $('#ptMisclick').click(); return; }
  if ((e.code === 'Space' || e.key === ' ') && !typing && (s.answered || it.kind === 'intro')) {
    const says = $$('#patternsBox .ir-card .say').filter(el => el.offsetParent !== null);
    if (!says.length) return;
    e.preventDefault();
    const card = $('#patternsBox .ir-card');
    if (PT_SAY.el !== card) { PT_SAY.el = card; PT_SAY.i = 0; }
    says[PT_SAY.i % says.length].click();
    PT_SAY.i++;
    return;
  }
  if (!typing && !s.answered && /^[1-4]$/.test(e.key) && (it.kind === 'rec' || it.kind === 'choose')) {
    const b = $$('#patternsBox .ir-opt')[+e.key - 1];
    if (b) { e.preventDefault(); b.click(); }
  }
});
