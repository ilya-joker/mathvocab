'use strict';
/* =====================================================================
   MathVocab — раздел «Английский»: вкладка «Неправильные глаголы» (1.11.0).
   150 глаголов уровня B1–B2 в 14 группах по типу изменения (cut–cut–cut, buy–bought–bought,
   write–wrote–written…). Данные: static/irregular/verbs.json (собирает tools/irregular/build.py).
   Режимы упражнений:
     write  — «Напиши формы»: по первой форме написать вторую и третью;
     hear   — «Услышь форму»: звучит форма, написать глагол и отметить, какая это форма;
     cloze  — «Вставь в предложение»: нужная форма в пропуск (go);
     choose — «Выбери форму»: то же предложение, выбор из 4 вариантов;
     mix    — каждый глагол в случайном режиме (новые — сначала «Напиши формы»).
   Повторение — как у слов (интервалы, «на сегодня»), хранится в базе english.db (таблица en_irregular,
   /api/course/irregular*). Ошибка остаётся открытой до верного ответа — это «Работа над ошибками».
   Всё английское звучит записанным голосом Kokoro (ключи — тексты форм, тройки и предложений).
   Опечатка (одна буква в слове от 4 букв) засчитывается с пометкой, но если получилась другая форма
   (drove вместо driven, goed) — это ошибка.
   ===================================================================== */

const IR = { data: null, byId: {}, st: null, sess: null, tableOpen: false, filter: '' };
const IR_MODES = [
  { id: 'mix', name: 'Микс', ic: 'practice', about: 'все упражнения вперемешку' },
  { id: 'write', name: 'Напиши формы', ic: 'write', about: 'go → went, gone' },
  { id: 'hear', name: 'Услышь форму', ic: 'mode_listen', about: 'какой глагол и какая форма' },
  { id: 'cloze', name: 'Вставь в предложение', ic: 'mode_cloze', about: 'Yesterday I ___ (go)…' },
  { id: 'choose', name: 'Выбери форму', ic: 'choose', about: 'квиз: 4 варианта' },
];
const IR_GROUP_HUE = ['#8b5cf6', '#14b8a6', '#f59e0b', '#ec4899', '#3b82f6', '#22c55e', '#ef4444',
  '#06b6d4', '#a855f7', '#eab308', '#f97316', '#10b981', '#6366f1', '#e11d48'];
const IR_SLOT = { 1: '1-я форма', 2: '2-я форма', 3: '3-я форма' };
const IR_SLOT_SHORT = { 1: 'V1', 2: 'V2', 3: 'V3' };
const irMode = () => store.get('irr_mode', 'mix');
const irRand = a => a[Math.floor(Math.random() * a.length)];
const irShuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const irNorm = s => String(s || '').toLowerCase().replace(/[’`]/g, "'").replace(/[^a-z' /,|-]/g, ' ').replace(/\s+/g, ' ').trim();
/** Как произносится форма: ключ озвучки (read во 2-й и 3-й форме звучит [red]). */
const irSay = (v, slot) => (v.say && v.say[slot]) || v.f[slot][0];
const irFormsTxt = (v, slot) => v.f[slot].join(' / ');

async function loadIrregular() {
  if (DECK !== 'en') { showTab('home'); return; }
  if (IR.sess) return;   // идёт тренировка — не сбрасываем
  try {
    if (!IR.data) {
      const r = await fetch('/static/irregular/verbs.json', { cache: 'no-store' });
      IR.data = await r.json();
      IR.data.verbs.forEach((v, i) => { v.n = i; IR.byId[v.id] = v; });
    }
    IR.st = await api('course/irregular');
  } catch (e) { $('#irregularBox').innerHTML = `<div class="card"><p>Не удалось загрузить глаголы: ${esc(e.message)}</p></div>`; return; }
  if (IR.sess) return;
  renderIrHome();
}

// ---------------------------------------------------------------------
// Состояние глаголов
// ---------------------------------------------------------------------
const irRow = id => (IR.st && IR.st.verbs[id]) || null;
function irStatus(id) {
  const r = irRow(id);
  if (!r) return 'new';
  if (r.err_open) return 'err';
  return r.learned ? 'learned' : 'learning';
}
function irLists() {
  const today = IR.st.today;
  const all = IR.data.verbs;
  const errs = all.filter(v => (irRow(v.id) || {}).err_open);
  const due = all.filter(v => { const r = irRow(v.id); return r && !r.err_open && r.due_date && r.due_date <= today; });
  const fresh = all.filter(v => !irRow(v.id));
  const known = all.filter(v => irRow(v.id));
  const learned = all.filter(v => irStatus(v.id) === 'learned');
  store.set('irr_err_n', errs.length);   // для карточки на странице «Курс»
  return { errs, due, fresh, known, learned };
}

// ---------------------------------------------------------------------
// Главная страница вкладки
// ---------------------------------------------------------------------
function renderIrHome() {
  IR.sess = null;
  const box = $('#irregularBox');
  const L = irLists();
  const todayN = L.errs.length + L.due.length;
  const mode = irMode();
  const total = IR.data.verbs.length;
  box.innerHTML = `
    <div class="card ir-head">
      <h3>${IC('write')} Неправильные глаголы</h3>
      <p class="muted small">${total} глаголов уровня B1–B2, сгруппированы по тому, как меняются формы, — так их легче запомнить.
        Повторение — как у слов: что знаете, приходит всё реже, ошибки возвращаются завтра. Всё озвучено живым голосом.</p>
      <div class="ir-stats">
        <span class="ir-st learned"><b>${L.learned.length}</b> выучено</span>
        <span class="ir-st learning"><b>${L.known.length - L.learned.length}</b> в работе</span>
        <span class="ir-st new"><b>${L.fresh.length}</b> новых</span>
        ${L.errs.length ? `<span class="ir-st err"><b>${L.errs.length}</b> с ошибками</span>` : ''}
      </div>
      <div class="ir-bar"><i style="width:${(L.learned.length / total * 100).toFixed(1)}%"></i><i class="l2" style="width:${((L.known.length - L.learned.length) / total * 100).toFixed(1)}%"></i></div>
      <div class="ir-modes">${IR_MODES.map(m => `<button class="ir-mode ${m.id === mode ? 'on' : ''}" data-mode="${m.id}" title="${esc(m.about)}">${IC(m.ic)} ${esc(m.name)}</button>`).join('')}</div>
      <div class="c-hero-btns ir-btns">
        <button class="btn primary" id="irToday" ${todayN ? '' : 'disabled'}>${IC('review')} Повторить сегодня${todayN ? ` (${todayN})` : ' — всё повторено'}</button>
        <button class="btn" id="irNew" ${L.fresh.length ? '' : 'disabled'}>${IC('learn_new')} Учить новые (${Math.min(5, L.fresh.length)})</button>
        ${L.known.length ? `<button class="btn" id="irPractice">${IC('practice')} Свободная тренировка</button>` : ''}
      </div>
    </div>
    ${L.errs.length ? `<div class="card c-fixcard">
      <h3>${IC('mistakes')} Работа над ошибками</h3>
      <p>Глаголов с ошибками: <b>${L.errs.length}</b> — ${L.errs.slice(0, 12).map(v => `<b>${esc(v.id)}</b>`).join(', ')}${L.errs.length > 12 ? '…' : ''}.
        Ответили верно — глагол уходит из списка (и вернётся по расписанию).</p>
      <button class="btn primary" id="irFix">${IC('mistakes')} Начать</button>
    </div>` : ''}
    <div class="ir-groups">${IR.data.groups.map((g, gi) => {
      const vs = g.verbs.map(id => IR.byId[id]);
      const done = vs.filter(v => irStatus(v.id) === 'learned').length;
      return `<div class="ir-group" style="--tc:${IR_GROUP_HUE[gi % IR_GROUP_HUE.length]}">
        <div class="ir-g-head"><div><div class="ir-g-title">${esc(g.title)}</div><div class="muted small">${esc(g.note)}</div></div>
          <span class="ir-g-n" title="Выучено">${done}/${vs.length}</span></div>
        <div class="ir-chips">${vs.map(v => `<button class="ir-chip ${irStatus(v.id)}" data-say="${esc(v.triple)}" title="${esc(v.id + ' – ' + irFormsTxt(v, 2) + ' – ' + irFormsTxt(v, 3) + ' — ' + v.ru)}">${esc(v.id)}</button>`).join('')}</div>
        <button class="btn small ir-g-train" data-group="${esc(g.id)}">${IC('practice')} Тренировать группу</button>
      </div>`;
    }).join('')}</div>
    <div class="card ir-legend muted small">
      <span class="ir-chip new">новый</span> <span class="ir-chip learning">в работе</span> <span class="ir-chip learned">выучен</span> <span class="ir-chip err">ошибка</span>
      — нажмите на глагол, чтобы послушать все три формы.
    </div>
    <details class="card ir-table" ${IR.tableOpen ? 'open' : ''}>
      <summary><b>Таблица всех глаголов</b> <span class="muted small">— с поиском по-английски и по-русски</span></summary>
      <input id="irSearch" class="ir-search" placeholder="Поиск: go, went, купить…" value="${esc(IR.filter)}" autocomplete="off" spellcheck="false">
      <div id="irTableBody"></div>
    </details>`;
  irFillTable();
  $$('.ir-mode', box).forEach(b => b.onclick = () => { store.set('irr_mode', b.dataset.mode); $$('.ir-mode', box).forEach(x => x.classList.toggle('on', x === b)); });
  if ($('#irToday')) $('#irToday').onclick = () => irStart('today');
  if ($('#irNew')) $('#irNew').onclick = () => irStart('new');
  if ($('#irPractice')) $('#irPractice').onclick = () => irStart('practice');
  if ($('#irFix')) $('#irFix').onclick = () => irStart('errors');
  $$('.ir-g-train', box).forEach(b => b.onclick = () => irStart('group', b.dataset.group));
  const det = $('.ir-table', box);
  det.addEventListener('toggle', () => { IR.tableOpen = det.open; });
  $('#irSearch').oninput = e => { IR.filter = e.target.value; irFillTable(); };
}

function irFillTable() {
  const q = IR.filter.trim().toLowerCase();
  const vs = IR.data.verbs.filter(v => !q || [v.id, ...v.f[2], ...v.f[3], v.ru].some(x => x.toLowerCase().includes(q)));
  $('#irTableBody').innerHTML = vs.length ? `<table class="ir-tbl"><tr><th>1-я форма</th><th>2-я форма</th><th>3-я форма</th><th>Перевод</th><th></th></tr>
    ${vs.map(v => `<tr class="${irStatus(v.id)}"><td><b>${esc(v.id)}</b></td><td>${esc(irFormsTxt(v, 2))}</td><td>${esc(irFormsTxt(v, 3))}</td><td>${esc(v.ru)}</td>
      <td>${sayBtn(v.triple)}</td></tr>`).join('')}</table>` : '<p class="muted">Ничего не нашлось.</p>';
}

// ---------------------------------------------------------------------
// Сессия
// ---------------------------------------------------------------------
const IR_SIZE = 12;
function irStart(scope, groupId) {
  const L = irLists();
  let verbs = [];
  const lastAt = v => (irRow(v.id) || {}).last_at || '';
  if (scope === 'today') verbs = [...L.errs, ...irShuffle(L.due)].slice(0, 15);
  else if (scope === 'errors') verbs = L.errs.slice(0, 15);
  else if (scope === 'new') verbs = L.fresh.slice(0, 5);
  else if (scope === 'practice') verbs = L.known.slice().sort((a, b) => lastAt(a).localeCompare(lastAt(b))).slice(0, IR_SIZE);
  else if (scope === 'group') verbs = IR.data.groups.find(g => g.id === groupId).verbs.map(id => IR.byId[id]);
  if (!verbs.length) { toast('Здесь пока нет глаголов', 'info'); return; }
  const mode = irMode();
  const items = [];
  if (scope === 'new') {
    // новые: сначала знакомство с каждым, потом «Напиши формы», потом предложение
    verbs.forEach(v => items.push({ v, kind: 'intro' }));
    irShuffle(verbs).forEach(v => items.push({ v, kind: mode === 'mix' || mode === 'hear' ? 'write' : mode }));
    irShuffle(verbs).forEach(v => items.push({ v, kind: mode === 'mix' ? irRand(['cloze', 'choose']) : mode === 'write' ? 'cloze' : mode === 'cloze' ? 'choose' : 'cloze' }));
  } else {
    let prev = [];
    irShuffle(verbs).forEach(v => {
      let kind = mode;
      if (mode === 'mix') {
        const opts = (irRow(v.id) ? ['write', 'hear', 'cloze', 'choose'] : ['write']).filter(k => !prev.includes(k));
        kind = irRand(opts.length ? opts : ['write']);
        prev = [...prev, kind].slice(-2);
      }
      items.push({ v, kind });
    });
  }
  IR.sess = { scope, items, i: 0, score: 0, total: 0, recorded: new Set(), wrong: [], startedAt: new Date().toISOString(), answered: false };
  irRender();
}

function irQuit() {
  stopSpeech();
  const s = IR.sess;
  if (s && s.total) irFinish(); else { IR.sess = null; loadIrregular(); }
}

function irHeader() {
  const s = IR.sess;
  const n = s.items.filter(x => x.kind !== 'intro').length;
  const done = s.items.slice(0, s.i).filter(x => x.kind !== 'intro').length;
  return `<div class="ir-sess-head">
    <button class="btn small" id="irBack">✕ К списку</button>
    <div class="ir-prog"><i style="width:${n ? (done / n * 100).toFixed(0) : 0}%"></i></div>
    <span class="muted small">${done}/${n} · верно ${s.score}</span>
  </div>`;
}

function irRender() {
  const s = IR.sess;
  stopSpeech();
  if (s.i >= s.items.length) { irFinish(); return; }
  const it = s.items[s.i];
  s.answered = false;
  const box = $('#irregularBox');
  const v = it.v;
  const g = IR.data.groups.find(x => x.id === v.g);
  const hue = IR_GROUP_HUE[IR.data.groups.indexOf(g) % IR_GROUP_HUE.length];
  let body = '';
  if (it.kind === 'intro') {
    body = `<div class="ir-card ir-intro" style="--tc:${hue}">
      <div class="ir-kind">${IC('learn_new')} Новый глагол · группа «${esc(g.title)}»</div>
      <div class="ir-triple">${[1, 2, 3].map(sl => `<div><div class="ir-slot">${IR_SLOT[sl]}</div><div class="ir-form">${esc(irFormsTxt(v, sl))} ${sayBtn(irSay(v, sl))}</div></div>`).join('')}</div>
      <div class="ir-ru">${esc(v.ru)} ${sayBtn(v.triple, IC('speaker') + ' все три')}</div>
      <div class="muted small">${esc(g.note)}</div>
      <div class="ir-exs">${v.ex.map(e => `<div class="ir-ex"><span class="ir-tag">${IR_SLOT_SHORT[e.slot]}</span> ${irHl(e.full, e.ans)} ${sayBtn(e.full)}<div class="muted small">${esc(e.ru)}</div></div>`).join('')}</div>
      <div class="ir-next"><button class="btn primary" id="irGo">Запомнил →</button> <span class="muted small">Enter · Пробел — послушать</span></div>
    </div>`;
  } else if (it.kind === 'write') {
    body = `<div class="ir-card" style="--tc:${hue}">
      <div class="ir-kind">${IC('write')} Напишите 2-ю и 3-ю формы</div>
      <div class="ir-big">${esc(v.id)} ${sayBtn(v.id)}</div>
      <div class="ir-ru">${esc(v.ru)}</div>
      <div class="ir-inputs">
        <label><span>2-я форма</span><input id="irA2" autocomplete="off" spellcheck="false"></label>
        <label><span>3-я форма</span><input id="irA3" autocomplete="off" spellcheck="false"></label>
      </div>
      <div class="ir-act"><button class="btn primary" id="irCheck">Проверить</button> <button class="btn" id="irIdk">Не знаю</button>
        <span class="muted small">Enter — дальше · Esc — не знаю · если вариантов два, можно любой</span></div>
      <div id="irFb"></div>
    </div>`;
  } else if (it.kind === 'hear') {
    const slot = it.slot || (it.slot = irRand(v.f[2][0] === v.id && v.f[3][0] === v.id ? [1, 2, 3] : [2, 2, 3, 3, 1]));
    it.word = v.f[slot][0];
    it.sayKey = irSay(v, slot);
    body = `<div class="ir-card" style="--tc:${hue}">
      <div class="ir-kind">${IC('mode_listen')} Услышьте форму: какой это глагол и какая форма?</div>
      <div class="ir-hear"><button class="btn" id="irPlay">${IC('speaker')} Ещё раз</button> <button class="btn" id="irSlow">${IC('slow')} Медленно</button>
        <span class="muted small">Ctrl+Пробел — повторить</span></div>
      <div class="ir-inputs one"><label><span>Глагол (1-я форма)</span><input id="irVerb" autocomplete="off" spellcheck="false" placeholder="например, go"></label></div>
      <div class="ir-slots"><span class="muted small">Это форма:</span> ${[1, 2, 3].map(sl => `<button class="ir-slotbtn" data-slot="${sl}" type="button">${IR_SLOT[sl]}</button>`).join('')}
        <span class="muted small">(может быть несколько: cut — все три)</span></div>
      <div class="ir-act"><button class="btn primary" id="irCheck">Проверить</button> <button class="btn" id="irIdk">Не знаю</button>
        <span class="muted small">Enter — дальше · Esc — не знаю · клавиши 1, 2, 3 — форма (когда курсор не в поле)</span></div>
      <div id="irFb"></div>
    </div>`;
  } else {
    const e = it.ex || (it.ex = irRand(v.ex));
    const q = esc(e.q).replace('___', it.kind === 'cloze' ? '<input id="irGap" class="ir-gap" autocomplete="off" spellcheck="false">' : '<span class="ir-blank">_____</span>');
    let opts = '';
    if (it.kind === 'choose') {
      it.opts = it.opts || irOptions(v, e);
      opts = `<div class="ir-opts">${it.opts.map((o, k) => `<button class="ir-opt" data-o="${esc(o)}"><span class="ir-k">${k + 1}</span> ${esc(o)}</button>`).join('')}</div>`;
    }
    body = `<div class="ir-card" style="--tc:${hue}">
      <div class="ir-kind">${it.kind === 'cloze' ? IC('mode_cloze') + ' Вставьте нужную форму глагола' : IC('choose') + ' Выберите нужную форму'}</div>
      <div class="ir-sent">${q} <span class="ir-hint">(${esc(v.id)})</span></div>
      ${opts}
      <div class="ir-act">${it.kind === 'cloze' ? '<button class="btn primary" id="irCheck">Проверить</button> ' : ''}<button class="btn" id="irIdk">Не знаю</button>
        <span class="muted small">${it.kind === 'cloze' ? 'Enter — дальше' : 'клавиши 1–4'} · Esc — не знаю</span></div>
      <div id="irFb"></div>
    </div>`;
  }
  box.innerHTML = irHeader() + (it.repeat ? `<div class="repeat-badge">${IC('review')} Повтор ошибки</div>` : '') + body;
  $('#irBack').onclick = irQuit;
  if (it.kind === 'intro') {
    $('#irGo').onclick = () => { s.i++; irRender(); };
    setTimeout(() => { if (IR.sess === s && s.items[s.i] === it) speak(v.triple); }, 250);
    $('#irGo').focus();
    return;
  }
  $('#irIdk').onclick = () => irAnswer(null);
  if ($('#irCheck')) $('#irCheck').onclick = () => irAnswer(irCollect());
  if (it.kind === 'write') {
    $('#irA2').focus();
    $('#irA2').onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); $('#irA3').focus(); } };
    $('#irA3').onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); irAnswer(irCollect()); } };
  } else if (it.kind === 'hear') {
    $('#irPlay').onclick = () => speak(it.sayKey);
    $('#irSlow').onclick = () => speak(it.sayKey, 0.6);
    $$('.ir-slotbtn').forEach(b => b.onclick = () => b.classList.toggle('on'));
    $('#irVerb').onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); irAnswer(irCollect()); } };
    $('#irVerb').focus();
    setTimeout(() => { if (IR.sess === s && s.items[s.i] === it && !s.answered) speak(it.sayKey); }, 250);
  } else if (it.kind === 'cloze') {
    $('#irGap').focus();
    $('#irGap').onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); irAnswer(irCollect()); } };
  } else {
    $$('.ir-opt').forEach(b => b.onclick = () => irAnswer({ pick: b.dataset.o }));
  }
}

/** Варианты для квиза: нужная форма + другие формы этого глагола + «правильная» форма с -ed. */
function irOptions(v, e) {
  const right = e.ans[0];
  const set = new Set([right]);
  const pool = irShuffle([v.id, ...v.f[2], ...v.f[3]].filter(x => !e.ans.includes(x)));
  pool.forEach(x => set.size < 4 && set.add(x));
  const fake = [ed(v.id), ed(v.f[2][0]), v.f[2][0] === v.id ? v.id + 's' : null, ing(v.id)].filter(Boolean);
  fake.forEach(x => set.size < 4 && !e.ans.includes(x) && set.add(x));
  return irShuffle([...set]);
}

function irCollect() {
  const it = IR.sess.items[IR.sess.i];
  if (it.kind === 'write') return { a2: $('#irA2').value, a3: $('#irA3').value };
  if (it.kind === 'hear') return { verb: $('#irVerb').value, slots: $$('.ir-slotbtn.on').map(b => +b.dataset.slot) };
  if (it.kind === 'cloze') return { gap: $('#irGap').value };
  return null;
}

// --- проверка одной формы ---
let IR_ALL_FORMS = null;
function irAllForms() {
  if (IR_ALL_FORMS) return IR_ALL_FORMS;
  IR_ALL_FORMS = new Map();
  for (const v of IR.data.verbs) for (const sl of [1, 2, 3]) for (const w of v.f[sl]) {
    if (!IR_ALL_FORMS.has(w)) IR_ALL_FORMS.set(w, []);
    IR_ALL_FORMS.get(w).push({ v, sl });
  }
  return IR_ALL_FORMS;
}
/** given — что написано, ok — список верных. → { ok, typo, other } */
function irCheckWord(given, ok, v) {
  const g = irNorm(given);
  if (!g) return { ok: false, empty: true };
  // «learnt/learned», «learnt or learned» — достаточно, чтобы все написанные варианты были верными
  const parts = g.split(/\s*(?:\/|,|\||\bor\b)\s*|\s+/).filter(Boolean);
  if (parts.length > 1 && parts.every(p => ok.includes(p))) return { ok: true };
  if (ok.includes(g)) return { ok: true };
  const forms = irAllForms();
  const reg = [ed(v.id), ed(v.f[2][0]), ...ok.map(o => ed(o))];
  if (forms.has(g) || reg.includes(g)) return { ok: false, other: true };
  for (const r of ok) {
    if (r.length >= 4 && g.length >= 3 && osa(g, r) <= 1) return { ok: true, typo: { g, r } };
  }
  return { ok: false };
}
const irTypoNote = t => (t ? `<div class="c-typo">✔ Засчитано, но есть опечатка: <s>${esc(t.g)}</s> → <b>${esc(t.r)}</b></div>` : '');

function irAnswer(input) {
  const s = IR.sess;
  if (!s || s.answered) return;
  const it = s.items[s.i];
  const v = it.v;
  s.answered = true;
  let ok = false, info = '', fb = '';
  const notes = [];
  if (it.kind === 'write') {
    const r2 = input ? irCheckWord(input.a2, v.f[2], v) : { ok: false, empty: true };
    const r3 = input ? irCheckWord(input.a3, v.f[3], v) : { ok: false, empty: true };
    ok = r2.ok && r3.ok;
    const cell = (sl, r, val) => `<div class="ir-res ${r.ok ? 'good' : 'bad'}"><div class="ir-slot">${IR_SLOT[sl]}</div>
      ${r.ok ? '' : `<div class="ir-your">${r.empty ? '—' : `<s>${esc(val)}</s>`}</div>`}<div class="ir-form">${esc(irFormsTxt(v, sl))} ${sayBtn(irSay(v, sl))}</div>
      ${r.other ? '<div class="muted small">это другая форма</div>' : ''}</div>`;
    fb = `<div class="ir-resrow"><div class="ir-res"><div class="ir-slot">1-я форма</div><div class="ir-form">${esc(v.id)} ${sayBtn(v.id)}</div></div>
      ${cell(2, r2, input && input.a2)}${cell(3, r3, input && input.a3)}</div>${irTypoNote(r2.typo)}${irTypoNote(r3.typo)}`;
    if (!ok) info = `${input ? (input.a2 || '—') : '—'}, ${input ? (input.a3 || '—') : '—'}`;
  } else if (it.kind === 'hear') {
    const word = it.word, key = it.sayKey;
    // все глаголы, у которых есть форма, которая так пишется и так звучит (lay — это и lay, и 2-я форма lie;
    // read [ri:d] — только 1-я форма, read [red] — 2-я и 3-я)
    const cands = [];
    for (const u of IR.data.verbs) {
      const sl = [1, 2, 3].filter(x => irSay(u, x) === key);   // звучит главный вариант формы
      if (sl.length) cands.push({ u, sl });
    }
    const gv = input ? irNorm(input.verb).replace(/^to /, '') : '';
    const pick = (input ? input.slots : []).slice().sort();
    const c = cands.find(x => x.u.id === gv) || cands.find(x => x.u.id.length >= 4 && gv.length >= 3 && osa(gv, x.u.id) <= 1 && !irAllForms().has(gv));
    const verbOk = !!c;
    const slotsOk = verbOk && c.sl.join() === pick.join();
    ok = verbOk && slotsOk;
    fb = `<div class="ir-heard">Звучало: <b>${esc(word)}</b> ${sayBtn(key)}</div>
      ${cands.map(x => `<div class="ir-cand">${esc(x.u.id)} – ${esc(irFormsTxt(x.u, 2))} – ${esc(irFormsTxt(x.u, 3))} ${sayBtn(x.u.triple)}
        <span class="muted">(${esc(x.u.ru)})</span> → это ${x.sl.map(sl => `<b>${IR_SLOT[sl]}</b>`).join(' и ')}</div>`).join('')}
      ${input && !ok ? `<div class="ir-your">Ваш ответ: ${gv ? `<b>${esc(gv)}</b>` : '—'}${pick.length ? ', ' + pick.map(sl => IR_SLOT[sl]).join(' и ') : ', форма не отмечена'}
        ${verbOk ? ' — глагол верный, но форма не та' : ''}</div>` : ''}
      ${c && c.u.id !== gv ? irTypoNote({ g: gv, r: c.u.id }) : ''}`;
    if (!ok) info = `услышал ${word}: ${gv || '—'} ${pick.join('')}`;
  } else {
    const e = it.ex;
    let r;
    if (it.kind === 'cloze') r = input ? irCheckWord(input.gap, e.ans, v) : { ok: false, empty: true };
    else r = { ok: !!(input && e.ans.includes(input.pick)) };
    ok = r.ok;
    if (it.kind === 'choose') $$('.ir-opt').forEach(b => { b.disabled = true; if (e.ans.includes(b.dataset.o)) b.classList.add('good'); else if (input && b.dataset.o === input.pick) b.classList.add('bad'); });
    if (it.kind === 'cloze') { const gi = $('#irGap'); gi.readOnly = true; gi.classList.add(ok ? 'good' : 'bad'); }
    const given = input ? (input.gap !== undefined ? input.gap : input.pick) : '';
    fb = `<div class="ir-full">${irHl(e.full, e.ans)} ${sayBtn(e.full)}</div><div class="muted small">${esc(e.ru)}</div>
      ${!ok && given ? `<div class="ir-your">Ваш ответ: <s>${esc(given)}</s>${r.other ? ' — это другая форма глагола' : ''}</div>` : ''}${irTypoNote(r.typo)}
      <div class="ir-tri">${esc(v.id)} – ${esc(irFormsTxt(v, 2))} – ${esc(irFormsTxt(v, 3))} ${sayBtn(v.triple)} <span class="muted small">· здесь нужна ${IR_SLOT[e.slot]}</span></div>`;
    if (!ok) info = `${e.q.replace('___', '[' + (given || '—') + ']')}`;
  }
  const first = !it.repeat;
  if (first) { s.total++; if (ok) s.score++; }
  try { playSfx(ok ? 'ok' : 'bad'); } catch (_) { /* без звука */ }
  // в базу: первый ответ по глаголу в этой тренировке; ошибка — всегда
  const vid = it.v.id;
  if (!s.recorded.has(vid) || !ok) {
    s.recorded.add(vid);
    api('course/irregular/answer', 'POST', { id: vid, ok, info: info.slice(0, 120), force: s.scope === 'today' || s.scope === 'errors' })
      .then(r => { if (IR.st && r.verb) IR.st.verbs[vid] = Object.assign(IR.st.verbs[vid] || {}, r.verb); })
      .catch(e => toast(esc(e.message), 'err'));
  }
  if (!ok) {
    if (first) s.wrong.push(it.v);
    if (!it.repeat) { s.items.push({ v: it.v, kind: it.kind === 'hear' ? 'write' : it.kind, repeat: true, ex: it.kind === 'hear' ? null : it.ex }); }
  }
  const head = ok ? `<div class="ir-verdict good">${IC('thumbs_up')} Верно!</div>` : `<div class="ir-verdict bad">${input ? 'Не совсем.' : 'Правильный ответ:'}</div>`;
  $('#irFb').innerHTML = `${head}${fb}<div class="ir-next" id="irNextRow"><button class="btn primary" id="irNext">Дальше →</button>
    <span class="muted small">Enter · Пробел — послушать</span></div>`;
  $$('#irregularBox .ir-act').forEach(x => x.classList.add('hidden'));
  $$('#irregularBox input').forEach(x => { x.readOnly = true; });
  $('#irNext').onclick = () => { s.i++; irRender(); };
  $('#irNext').focus();
  // озвучить сразу: предложение (там глагол в контексте) или тройку форм
  const auto = it.ex ? it.ex.full : it.kind === 'hear' ? null : it.v.triple;
  if (auto) setTimeout(() => { if (IR.sess === s && s.items[s.i] === it) speak(auto); }, 350);
  $('#irFb').scrollIntoView({ block: 'nearest' });
}

/** Предложение с выделенной формой. */
function irHl(full, ans) {
  const re = new RegExp(`\\b(${ans.map(a => a.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})\\b`);
  return esc(full).replace(re, '<b class="ir-hl">$1</b>');
}

async function irFinish() {
  const s = IR.sess;
  stopSpeech();
  let r = null;
  if (s.total) {
    try { r = await api('course/irregular/done', 'POST', { total: s.total, score: s.score, started_at: s.startedAt, scope: s.scope }); } catch (e) { toast(esc(e.message), 'err'); }
  }
  try { IR.st = await api('course/irregular'); } catch (_) { /* старое состояние */ }
  const wrong = [...new Set(s.wrong)];
  IR.sess = { done: true };
  $('#irregularBox').innerHTML = `<div class="card ir-sum">
    <h3>${s.score === s.total && s.total ? IC('perfect') + ' Без ошибок!' : IC('party') + ' Готово'}</h3>
    <p>Верно с первой попытки: <b>${s.score}</b> из ${s.total}${r ? ` · +${r.xp} XP` : ''}</p>
    ${wrong.length ? `<p>Ошибки (они в «Работе над ошибками» и вернутся завтра):</p>
      <div class="ir-sumlist">${wrong.map(v => `<div>${sayBtn(v.triple)} <b>${esc(v.id)}</b> – ${esc(irFormsTxt(v, 2))} – ${esc(irFormsTxt(v, 3))} <span class="muted">${esc(v.ru)}</span></div>`).join('')}</div>` : ''}
    <div class="c-hero-btns">
      ${wrong.length ? `<button class="btn primary" id="irAgain">${IC('mistakes')} Ещё раз только ошибки</button>` : ''}
      <button class="btn ${wrong.length ? '' : 'primary'}" id="irHome">К списку глаголов</button>
    </div></div>`;
  if (r) { showAchievements(r.new_achievements); updateTopBadges(r.streak, r.xp_after); }
  $('#irHome').onclick = () => { IR.sess = null; loadIrregular(); };
  if ($('#irAgain')) $('#irAgain').onclick = () => {
    const mode = irMode();
    IR.sess = { scope: 'errors', items: wrong.map(v => ({ v, kind: mode === 'mix' ? irRand(['write', 'cloze', 'choose']) : mode })), i: 0, score: 0, total: 0,
      recorded: new Set(), wrong: [], startedAt: new Date().toISOString(), answered: false };
    irRender();
  };
  ($('#irAgain') || $('#irHome')).focus();
}

/** Из карточки на странице «Курс»: сразу «Работа над ошибками». */
async function irOpenFix() {
  IR.sess = null;
  showTab('irregular');
  await loadIrregular();
  if (!IR.sess && IR.data) irStart('errors');
}

// ---------------------------------------------------------------------
// Клавиатура: Enter — проверить/дальше, Esc — «Не знаю», Ctrl+Пробел — повторить звук,
// Пробел на экране ответа — озвучка по кругу, 1–4 — вариант / форма.
// ---------------------------------------------------------------------
const IR_SAY = { el: null, i: 0 };
document.addEventListener('keydown', e => {
  if (S.tab !== 'irregular' || !IR.sess || IR.sess.done) return;
  if (!$('#modal').classList.contains('hidden')) return;
  const s = IR.sess;
  const it = s.items[s.i];
  if (!it) return;
  const a = document.activeElement;
  const typing = a && /^(INPUT|TEXTAREA)$/.test(a.tagName) && !a.readOnly;
  if (e.ctrlKey && (e.code === 'Space' || e.key === ' ')) {
    if (it.kind === 'hear' && it.sayKey) { e.preventDefault(); speak(it.sayKey); }
    return;
  }
  if (e.key === 'Escape' && !s.answered && it.kind !== 'intro') { e.preventDefault(); irAnswer(null); return; }
  if (e.key === 'Enter' && !e.ctrlKey && !e.altKey) {
    if (it.kind === 'intro' || s.answered) {
      if (a && a.tagName === 'BUTTON' && a.id !== 'irNext' && a.id !== 'irGo') return;   // Enter на другой кнопке — её действие
      e.preventDefault(); s.i++; irRender(); return;
    }
    if (!typing && it.kind === 'hear') { e.preventDefault(); irAnswer(irCollect()); }
    return;
  }
  if ((e.code === 'Space' || e.key === ' ') && !typing && !e.ctrlKey && !e.altKey && (s.answered || it.kind === 'intro')) {
    const says = $$('#irregularBox .ir-card .say').filter(x => x.offsetParent !== null);
    if (!says.length) return;
    e.preventDefault();
    const card = $('#irregularBox .ir-card');
    if (IR_SAY.el !== card) { IR_SAY.el = card; IR_SAY.i = 0; }
    // сначала то, что важнее: предложение / тройка — они последние в карточке
    const order = says.slice().reverse();
    order[IR_SAY.i % order.length].click();
    IR_SAY.i++;
    return;
  }
  // в «Услышь форму» цифры работают и в поле глагола (в названии глагола цифр не бывает)
  if ((!typing || it.kind === 'hear') && !s.answered && /^[1-4]$/.test(e.key) && !e.ctrlKey && !e.altKey) {
    if (it.kind === 'choose') { const b = $$('.ir-opt')[+e.key - 1]; if (b) { e.preventDefault(); b.click(); } }
    else if (it.kind === 'hear' && e.key !== '4') { const b = $$('.ir-slotbtn')[+e.key - 1]; if (b) { e.preventDefault(); b.click(); } }
  }
});
