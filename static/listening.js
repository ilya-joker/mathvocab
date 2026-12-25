'use strict';
/* =====================================================================
   MathVocab — раздел «Английский»: вкладка «🎧 Аудирование» (1.10.0).
   Задания в стиле IELTS Listening: запись 3–4 минуты, 10 вопросов
   (заполнить форму/конспект, выбрать ответ, сопоставить, подписать карту).
   Режимы: «Экзамен» — время на просмотр вопросов, запись звучит один раз;
           «Тренировка» — пауза, перемотка, повтор фразы, скорость.
   После проверки: баллы и примерный band IELTS, текст записи с подсветкой
   места каждого ответа (нажмите на фразу — прозвучит с этого места),
   слова в карточки, ошибки — в «Работу над ошибками».
   Записи: static/listening/<id>.json (+ index.json), звук — один .ogg на запись
   в общих pack*.bin (ключ в поле audio), все голоса — Kokoro, у каждого говорящего свой.
   localStorage: mv_listening (результаты), mv_listening_mistakes (ошибки).
   Использует утилиты из app.js и course.js: $, $$, esc, api, toast, store, IC, speak, stopSpeech, matchAnswer, playSfx.
   ===================================================================== */

const LS = { index: null, test: null, mode: 'exam', picks: {}, checked: false, res: null, fix: null };
const LA = { el: null, url: null, id: null, blobs: {}, stopAt: null, pausedFor: new Set(), timer: null, raf: null };

const lsState = () => store.get('listening', {});
const lsMistakes = () => store.get('listening_mistakes', {});
const fmtT = s => { s = Math.max(0, Math.round(s)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
const PART_RU = { 1: 'Часть 1 · бытовой диалог', 2: 'Часть 2 · монолог', 3: 'Часть 3 · обсуждение', 4: 'Часть 4 · лекция' };
const PART_HUE = { 1: '#14b8a6', 2: '#f59e0b', 3: '#8b5cf6', 4: '#ec4899' };
const SPK_COL = ['#2563eb', '#db2777', '#059669', '#d97706', '#7c3aed'];

/** Примерный band IELTS по доле верных ответов (официальная шкала на 40 вопросов). */
function lsBand(ok, total) {
  const r = Math.round(ok / total * 40);
  const T = [[39, 9], [37, 8.5], [35, 8], [32, 7.5], [30, 7], [26, 6.5], [23, 6], [18, 5.5], [16, 5], [13, 4.5], [10, 4], [8, 3.5], [6, 3], [4, 2.5]];
  for (const [min, b] of T) if (r >= min) return b;
  return r ? 2 : 0;
}

async function loadListening() {
  if (DECK !== 'en') { showTab('home'); return; }
  if (LS.test || LS.fix) return;
  try {
    if (!LS.index) {
      const r = await fetch('/static/listening/index.json', { cache: 'no-store' });
      LS.index = r.ok ? await r.json() : [];
    }
  } catch (e) { LS.index = []; }
  if (LS.test || LS.fix) return;   // пока грузился список, открыли запись или «Работу над ошибками»
  renderListeningList();
}

// ---------------------------------------------------------------------
// Список записей
// ---------------------------------------------------------------------
function renderListeningList() {
  lsStopAudio();
  const box = $('#listeningBox');
  const list = LS.index || [];
  const st = lsState();
  const mk = Object.values(lsMistakes());
  const doneN = list.filter(t => st[t.id]).length;
  box.innerHTML = `
    <div class="card ls-headcard">
      <h3>${IC('mode_listen')} Аудирование в стиле IELTS</h3>
      <p class="muted small">Запись на 3–4 минуты и 10 вопросов, как в IELTS Listening: заполнить форму или конспект (одно-два слова или число),
        выбрать ответ, сопоставить, подписать карту. Говорят разные люди — у каждого свой голос, британский или американский.</p>
      <div class="ls-modes muted small">
        <div><b>Экзамен</b> — сначала время просмотреть вопросы, потом запись звучит один раз, без пауз и перемотки.</div>
        <div><b>Тренировка</b> — можно ставить на паузу, перематывать, повторять фразу и замедлять.</div>
      </div>
      <div class="muted small">Пройдено записей: <b>${doneN}</b> из ${list.length}</div>
    </div>
    ${mk.length ? `<div class="card c-fixcard">
      <h3>${IC('mistakes')} Работа над ошибками</h3>
      <p>Вопросов с ошибками: <b>${mk.length}</b>. Каждый вопрос — со своим кусочком записи: слушайте сколько нужно и отвечайте снова. Верный ответ уходит из списка.</p>
      <button class="btn primary" id="lsFix">${IC('mistakes')} Начать</button>
    </div>` : ''}
    <div class="ls-grid">${list.map(t => {
      const s = st[t.id];
      return `<button class="ls-card ${s ? 'done' : ''}" style="--tc:${PART_HUE[t.part] || 'var(--primary)'}" data-id="${esc(t.id)}">
        ${s ? `<span class="rd-badge">✔ ${s.best}/10 · band ≈ ${lsBand(s.best, 10)}</span>` : '<span class="rd-badge new">Новая</span>'}
        <div class="ls-part">${esc(PART_RU[t.part] || '')}</div>
        <div class="rd-title">${t.n}. ${esc(t.title)}</div>
        <div class="muted small">${esc(t.titleRu)} — ${esc(t.about)}</div>
        <div class="rd-meta muted small">${esc(t.kindRu)} · ${fmtT(t.duration)} · ${t.speakers > 1 ? t.speakers + ' голоса' : '1 голос'} · неделя ${t.week}: ${esc(t.topicRu)}</div>
      </button>`;
    }).join('')}</div>`;
  $$('.ls-card', box).forEach(b => b.onclick = () => openListening(b.dataset.id));
  const fx = $('#lsFix');
  if (fx) fx.onclick = startLsFix;
}

async function lsFetchTest(id) {
  const r = await fetch(`/static/listening/${encodeURIComponent(id)}.json`, { cache: 'no-store' });
  if (!r.ok) throw new Error('Запись не найдена');
  return r.json();
}

async function openListening(id) {
  let t;
  try { t = await lsFetchTest(id); } catch (e) { toast(esc(e.message), 'err'); return; }
  Object.assign(LS, { test: t, picks: {}, checked: false, res: null, phase: 'intro' });
  renderLsIntro();
  window.scrollTo(0, 0);
}

function closeListening() {
  lsStopAudio();
  LS.test = null; LS.fix = null;
  $('#rdPop') && $('#rdPop').remove();
  lsHideSel();
  renderListeningList();
  window.scrollTo(0, 0);
}

function renderLsIntro() {
  const t = LS.test;
  const s = lsState()[t.id];
  const spk = Object.entries(t.speakers).filter(([k]) => k !== 'N');
  $('#listeningBox').innerHTML = `
    <div class="c-player">
      <div class="c-phead"><button class="btn small ghost" id="lsBack">← Все записи</button>
        <div class="c-ptitle"><span class="muted small">${esc(PART_RU[t.part] || '')} · ${esc(t.kindRu)} · ${fmtT(t.duration)}</span></div></div>
      <div class="card" style="--tc:${PART_HUE[t.part]}">
        <h2>${t.n}. ${esc(t.title)}</h2>
        <p>${esc(t.about)}</p>
        <p class="muted small">Говорят: ${spk.map(([, v]) => `<b>${esc(v.name)}</b> (${/^b/.test(v.voice) ? 'британский' : 'американский'} акцент)`).join(', ')}.
          Вопросов: 10. Неделя курса ${t.week}: ${esc(t.topicRu)}.${s ? ` Ваш лучший результат: <b>${s.best}/10</b>.` : ''}</p>
        <div class="ls-choose">
          <button class="ls-mode" data-m="exam"><b>${IC('perfect')} Экзамен</b><span>Как в IELTS: время просмотреть вопросы, запись звучит один раз. Отвечайте прямо во время прослушивания.</span></button>
          <button class="ls-mode" data-m="practice"><b>${IC('practice')} Тренировка</b><span>Пауза, перемотка, повтор фразы, скорость 0.75–1. Слушайте столько раз, сколько нужно.</span></button>
        </div>
      </div>
    </div>`;
  $('#lsBack').onclick = closeListening;
  $$('.ls-mode').forEach(b => b.onclick = () => startLsTest(b.dataset.m));
}

// ---------------------------------------------------------------------
// Звук: вся запись одним файлом (blob — чтобы работала перемотка)
// ---------------------------------------------------------------------
async function lsLoadAudio(t) {
  if (!LA.blobs[t.audio]) {
    const r = await fetch(`/static/audio/${t.audio}.ogg`);
    if (!r.ok) throw new Error('Не найдена запись (обновите программу)');
    LA.blobs[t.audio] = URL.createObjectURL(await r.blob());
  }
  if (LA.el && LA.id === t.audio) return LA.el;
  lsStopAudio();
  const a = new Audio(LA.blobs[t.audio]);
  a.preservesPitch = true;
  LA.el = a; LA.id = t.audio;
  return a;
}
function lsStopAudio() {
  if (LA.el) { try { LA.el.pause(); } catch (_) { /* */ } }
  clearInterval(LA.timer); LA.timer = null;
  cancelAnimationFrame(LA.raf);
  LA.stopAt = null;
}
const lsPauseAudio = () => { if (LA.el) LA.el.pause(); };

/** Все предложения записи по порядку: [{li, k, s, e, cs, ce}] */
const lsSegs = t => t.lines.flatMap((l, li) => l.segs.map((g, k) => ({ li, k, s: g[0], e: g[1], cs: g[2], ce: g[3] })));

// ---------------------------------------------------------------------
// Прохождение
// ---------------------------------------------------------------------
async function startLsTest(mode) {
  const t = LS.test;
  LS.mode = mode; LS.picks = {}; LS.checked = false; LS.res = null;
  LA.pausedFor = new Set();
  renderLsTest();
  try { await lsLoadAudio(t); } catch (e) { toast(esc(e.message), 'err'); return; }
  LA.el.currentTime = 0;
  LA.el.playbackRate = mode === 'practice' ? parseFloat(store.get('ls_rate', '1')) || 1 : 1;
  bindLsAudio();
  if (mode === 'exam') {
    lsPlay();   // вступление диктора, потом пауза на просмотр вопросов (как в записи IELTS)
  } else lsBar();
}

function bindLsAudio() {
  const a = LA.el, t = LS.test;
  const segs = lsSegs(t);
  a.onended = () => { lsBar(); if (!LS.checked && LS.mode === 'exam') lsCountdown(30, 'Проверьте ответы', () => lsBar()); };
  a.onplay = a.onpause = () => lsBar();
  const tick = () => {
    if (!LA.el || LA.el !== a) return;
    const now = a.currentTime;
    // экзамен: пауза после строки диктора с [N] — время просмотреть следующие вопросы
    if (LS.mode === 'exam' && !LS.checked && !a.paused) {
      t.lines.forEach((l, li) => {
        if (!l.pause || LA.pausedFor.has(li) || li === t.lines.length - 1) return;
        const end = l.segs[l.segs.length - 1][1];
        if (now >= end - 0.05) {
          LA.pausedFor.add(li);
          a.pause();
          const m = l.t.match(/questions (\d+) to (\d+)/);
          lsCountdown(l.pause, m ? `Просмотрите вопросы ${m[1]}–${m[2]}` : 'Просмотрите вопросы', () => lsPlay());
        }
      });
    }
    if (LA.stopAt !== null && now >= LA.stopAt) { a.pause(); LA.stopAt = null; }
    // текущая фраза — подсветка в тексте (после проверки)
    const cur = segs.find(g => now >= g.s - 0.02 && now < g.e + 0.25);
    const key = cur ? cur.li + ':' + cur.k : '';
    if (key !== LA.curKey) {
      LA.curKey = key;
      $$('#listeningBox .ls-p.cur').forEach(x => x.classList.remove('cur'));
      if (cur) $$(`#listeningBox .ls-p[data-sg="${key}"]`).forEach(x => x.classList.add('cur'));
    }
    lsBarTime();
    if (!a.paused) LA.raf = requestAnimationFrame(tick);
  };
  a.onplaying = () => { cancelAnimationFrame(LA.raf); LA.raf = requestAnimationFrame(tick); lsBar(); };
  a.onseeked = () => { lsBarTime(); tick(); };
}

function lsPlay(from) {
  const a = LA.el;
  if (!a) return;
  clearInterval(LA.timer); LA.timer = null; LS.count = null;
  if (from !== undefined) a.currentTime = from;
  a.play().catch(() => {});
  lsBar();
}

function lsCountdown(sec, label, then) {
  clearInterval(LA.timer);
  LS.count = { left: sec, label, then };
  lsBar();
  LA.timer = setInterval(() => {
    if (!LS.count) { clearInterval(LA.timer); return; }
    LS.count.left--;
    if (LS.count.left <= 0) { const f = LS.count.then; LS.count = null; clearInterval(LA.timer); LA.timer = null; f(); }
    else lsBar();
  }, 1000);
}

/** Панель плеера (сверху, прилипает). */
function lsBar() {
  const bar = $('#lsBar');
  if (!bar || !LS.test) return;
  const a = LA.el, t = LS.test;
  const dur = t.duration;
  const free = LS.mode === 'practice' || LS.checked;
  const playing = a && !a.paused;
  const marks = t.lines.map(l => l.pause && l.segs.length ? l.segs[l.segs.length - 1][1] : null).filter(x => x !== null);
  let status;
  if (LS.count) status = `<span class="ls-count">${esc(LS.count.label)}: <b>${LS.count.left} с</b></span> <button class="btn small primary" id="lsSkip">${LS.count.label.startsWith('Пров') ? 'Готово' : 'Я готов ▶'}</button>`;
  else if (!free) status = playing ? '<span class="ls-live">● Идёт запись — отвечайте по ходу</span>' : (a && a.ended ? '<span class="muted">Запись закончилась</span>' : '<span class="muted">Пауза</span>');
  else status = '';
  bar.innerHTML = `
    <div class="ls-ctrl">
      ${free ? `<button class="btn small" id="lsBackS" title="Назад 5 с (←)">⟲ 5</button>
        <button class="btn small primary ls-pp" id="lsPP" title="Пробел">${playing ? '⏸' : '▶'}</button>
        <button class="btn small" id="lsFwdS" title="Вперёд 5 с (→)">5 ⟳</button>
        <button class="btn small" id="lsRep" title="Повторить текущую фразу (R)">↺ фраза</button>
        <select id="lsRate" title="Скорость">${['0.75', '0.85', '1'].map(r => `<option value="${r}" ${String(a ? a.playbackRate : 1) === r ? 'selected' : ''}>×${r}</option>`).join('')}</select>`
      : (!a || (a.paused && !LS.count && !a.ended) ? `<button class="btn small primary" id="lsPP">${a && a.currentTime > 0 ? '▶ Продолжить' : '▶ Начать'}</button>` : '')}
      <div class="ls-track ${free ? 'free' : ''}" id="lsTrack"><div class="ls-fill" id="lsFill"></div>
        ${marks.map(m => `<i style="left:${(m / dur * 100).toFixed(2)}%"></i>`).join('')}</div>
      <span class="ls-time" id="lsTime"></span>
    </div>
    ${status ? `<div class="ls-status">${status}</div>` : ''}
    ${!free && !LS.checked ? '<div class="ls-note muted small">В экзамене запись звучит один раз. <button class="linkish" id="lsToPractice">Перейти в тренировку</button> (ответы сохранятся)</div>' : ''}`;
  lsBarTime();
  const on = (id, f) => { const b = $('#' + id); if (b) b.onclick = f; };
  on('lsPP', () => (a && !a.paused ? a.pause() : lsPlay()));
  on('lsBackS', () => { a.currentTime = Math.max(0, a.currentTime - 5); });
  on('lsFwdS', () => { a.currentTime = Math.min(dur, a.currentTime + 5); });
  on('lsRep', lsRepeatSentence);
  on('lsSkip', () => { const f = LS.count && LS.count.then; LS.count = null; clearInterval(LA.timer); if (f) f(); else lsBar(); });
  on('lsToPractice', () => { LS.mode = 'practice'; LS.count = null; clearInterval(LA.timer); LA.el.playbackRate = parseFloat(store.get('ls_rate', '1')) || 1; lsBar(); });
  const rate = $('#lsRate');
  if (rate) rate.onchange = () => { a.playbackRate = +rate.value; store.set('ls_rate', rate.value); };
  const tr = $('#lsTrack');
  if (tr && free) tr.onclick = e => { const r = tr.getBoundingClientRect(); a.currentTime = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)) * dur; };
}
function lsBarTime() {
  const a = LA.el, t = LS.test;
  if (!a || !t) return;
  const f = $('#lsFill'), tm = $('#lsTime');
  if (f) f.style.width = Math.min(100, a.currentTime / t.duration * 100) + '%';
  if (tm) tm.textContent = `${fmtT(a.currentTime)} / ${fmtT(t.duration)}`;
}
function lsRepeatSentence() {
  const a = LA.el, segs = lsSegs(LS.test);
  if (!a) return;
  const now = a.currentTime;
  let i = segs.findIndex(g => now < g.e + 0.2);
  if (i < 0) i = segs.length - 1;
  if (a.paused && i > 0 && now < segs[i].s + 0.1) i--;   // на паузе между фразами — предыдущая
  LA.stopAt = segs[i].e + 0.1;
  lsPlay(Math.max(0, segs[i].s - 0.05));
}

// клавиши: Пробел — пауза, ←/→ — 5 с, R — повтор фразы (в тренировке и после проверки)
document.addEventListener('keydown', e => {
  if (typeof S === 'undefined' || S.tab !== 'listening' || !LS.test || !LA.el || !$('#lsBar')) return;
  if (!$('#modal').classList.contains('hidden') || e.ctrlKey || e.altKey || e.metaKey) return;
  const a = document.activeElement;
  if (a && (a.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName))) return;
  if (!(LS.mode === 'practice' || LS.checked)) return;
  if (e.code === 'Space') { e.preventDefault(); LA.el.paused ? lsPlay() : LA.el.pause(); }
  else if (e.key === 'ArrowLeft') { e.preventDefault(); LA.el.currentTime = Math.max(0, LA.el.currentTime - 5); }
  else if (e.key === 'ArrowRight') { e.preventDefault(); LA.el.currentTime = Math.min(LS.test.duration, LA.el.currentTime + 5); }
  else if (e.code === 'KeyR') { e.preventDefault(); lsRepeatSentence(); }
});

// ---------------------------------------------------------------------
// Вопросы
// ---------------------------------------------------------------------
const lsLetters = n => Array.from({ length: n }, (_, i) => String.fromCharCode(65 + i));

function lsGroupHtml(g, only) {
  const has = n => !only || only.includes(n);
  const head = `<div class="ls-ghead"><b>Questions ${g.q[0]}${g.q[1] !== g.q[0] ? '–' + g.q[1] : ''}</b> <span class="muted small">${esc(g.instr || '')}</span></div>`;
  if (g.type === 'notes') {
    const lines = g.body.split('\n').filter(x => !only || (x.match(/\{(\d+)\}/g) || []).some(m => has(+m.slice(1, -1))));
    return `${head}<div class="ls-notes">${g.title ? `<div class="ls-ntitle">${esc(g.title)}</div>` : ''}${lines.map(x => {
      const cls = /^# /.test(x) ? 'ls-nh' : /^- /.test(x) ? 'ls-nb' : 'ls-nl';
      const txt = x.replace(/^(# |- )/, '');
      return `<div class="${cls}">${esc(txt).replace(/\{(\d+)\}/g, (_, n) =>
        `<span class="ls-gap" data-n="${n}"><b>${n}</b><input class="ls-in" data-n="${n}" autocomplete="off" spellcheck="false" value="${esc(LS.picks[n] || '')}"></span>`)}</div>`;
    }).join('')}</div>`;
  }
  if (g.type === 'mcq') {
    return head + g.items.filter(it => has(it[0])).map(([n, q, opts]) => `<div class="ls-q" data-n="${n}">
      <div class="ls-qt"><b>${n}</b> ${esc(q)}</div>
      <div class="ls-opts">${opts.map((o, i) => { const L = lsLetters(opts.length)[i]; return `<button class="c-opt ls-opt ${LS.picks[n] === L ? 'sel' : ''}" data-n="${n}" data-v="${L}"><b>${L}</b> ${esc(o)}</button>`; }).join('')}</div>
      <div class="ls-fb" data-n="${n}"></div></div>`).join('');
  }
  if (g.type === 'two') {
    const n = g.q[0], cur = LS.picks[n] || [];
    return head + `<div class="ls-q" data-n="${n}" data-two="1"><div class="ls-qt"><b>${g.q[0]}–${g.q[1]}</b> ${esc(g.question)}</div>
      <div class="ls-opts">${g.options.map((o, i) => { const L = lsLetters(g.options.length)[i]; return `<button class="c-opt ls-opt ${cur.includes(L) ? 'sel' : ''}" data-n="${n}" data-v="${L}" data-two="1"><b>${L}</b> ${esc(o)}</button>`; }).join('')}</div>
      <div class="ls-fb" data-n="${n}"></div></div>`;
  }
  if (g.type === 'match' || g.type === 'map') {
    const letters = g.type === 'map' ? g.options : g.options.map(o => o[0]);
    return head + (g.type === 'map' ? `<div class="ls-map">${g.title ? `<div class="ls-ntitle">${esc(g.title)}</div>` : ''}${g.svg}</div>`
      : `<div class="ls-box">${g.options.map(([L, txt]) => `<div><b>${L}</b> ${esc(txt)}</div>`).join('')}</div>`) +
      g.items.filter(it => has(it[0])).map(([n, q]) => `<div class="ls-q ls-mrow" data-n="${n}">
        <div class="ls-qt"><b>${n}</b> ${esc(q)}</div>
        <div class="ls-letters">${letters.map(L => `<button class="ls-let ${LS.picks[n] === L ? 'sel' : ''}" data-n="${n}" data-v="${L}">${L}</button>`).join('')}</div>
        <div class="ls-fb" data-n="${n}"></div></div>`).join('');
  }
  return '';
}

function bindLsQuestions(root) {
  $$('.ls-in', root).forEach(inp => {
    inp.oninput = () => { LS.picks[inp.dataset.n] = inp.value; };
    inp.onkeydown = e => {
      if (e.key !== 'Enter') return;
      e.preventDefault();
      const all = $$('.ls-in', root), i = all.indexOf(inp);
      if (all[i + 1]) all[i + 1].focus(); else inp.blur();
    };
  });
  $$('.ls-opt, .ls-let', root).forEach(b => b.onclick = () => {
    if (LS.checked && !LS.fix) return;
    const n = b.dataset.n, v = b.dataset.v;
    if (b.dataset.two) {
      let cur = (LS.picks[n] || []).slice();
      cur = cur.includes(v) ? cur.filter(x => x !== v) : [...cur, v].slice(-2);
      LS.picks[n] = cur;
      $$(`.ls-opt[data-n="${n}"]`, root).forEach(x => x.classList.toggle('sel', cur.includes(x.dataset.v)));
    } else {
      LS.picks[n] = v;
      $$(`[data-n="${n}"].ls-opt, [data-n="${n}"].ls-let`, root).forEach(x => x.classList.toggle('sel', x === b));
      const mg = b.closest('.ls-q');
      if (mg) mg.closest('.c-player') && lsMapMark();
    }
  });
}
/** Карта: подписать выбранные буквы. */
function lsMapMark() {
  $$('#listeningBox .map-l').forEach(g => {
    const L = g.dataset.l;
    const ns = Object.entries(LS.picks).filter(([, v]) => v === L).map(([n]) => n);
    g.classList.toggle('on', ns.length > 0);
  });
}

function renderLsTest() {
  const t = LS.test;
  $('#listeningBox').innerHTML = `
    <div class="c-player ls-player">
      <div class="c-phead"><button class="btn small ghost" id="lsBack">← Все записи</button>
        <div class="c-ptitle"><b>${t.n}. ${esc(t.title)}</b> <span class="muted small">· ${LS.mode === 'exam' ? 'экзамен' : 'тренировка'}</span></div></div>
      <div class="ls-bar card" id="lsBar"></div>
      <div id="lsResult"></div>
      <div class="card ls-paper" style="--tc:${PART_HUE[t.part]}">
        ${t.groups.map(g => `<div class="ls-group">${lsGroupHtml(g)}</div>`).join('')}
        <div class="c-actions"><button class="btn primary big" id="lsCheck">Проверить ответы</button></div>
      </div>
      <div id="lsAfter"></div>
    </div>`;
  $('#lsBack').onclick = async () => {
    if (!LS.checked && Object.keys(LS.picks).length && !await confirmBox('Выйти из задания?', 'Ответы не сохранятся.', 'Выйти', 'danger')) return;
    closeListening();
  };
  bindLsQuestions($('#listeningBox'));
  $('#lsCheck').onclick = checkListening;
  lsBar();
}

/** Проверка одного вопроса. given — строка или буква/массив букв. */
function lsCheckOne(t, n, given) {
  const ans = t.answers[n];
  const g = t.groups.find(x => x.q[0] <= n && n <= x.q[1]);
  if (g.type === 'notes') {
    const clean = s => String(s || '').replace(/[£$€%]/g, ' ').replace(/\b(p\.?m\.?|a\.?m\.?)$/i, '').replace(/\s+/g, ' ').trim();
    const v = clean(given);
    if (!v) return { ok: false, empty: true };
    const acc = ans.a.map(clean);
    const m = matchAnswer(v, acc, { typos: !ans.exact });
    if (!m.ok && ans.exact && acc.some(x => x.replace(/\s/g, '').toLowerCase() === v.replace(/\s/g, '').toLowerCase())) return { ok: true };
    return { ok: m.ok, typos: m.typos && m.typos.length ? m.typos : null };
  }
  if (g.type === 'two') {
    // оба вопроса пары: сколько из двух правильных букв выбрано
    const pair = [String(g.q[0]), String(g.q[1])].map(k => t.answers[k].a);
    const picked = given || [];
    const hits = pair.filter(L => picked.includes(L)).length;
    return { ok: n === g.q[0] ? hits >= 1 : hits >= 2, empty: !picked.length };
  }
  return { ok: given === ans.a, empty: !given };
}

function checkListening() {
  const t = LS.test;
  const nums = Object.keys(t.answers).map(Number).sort((a, b) => a - b);
  const pickOf = n => { const g = t.groups.find(x => x.q[0] <= n && n <= x.q[1]); return g.type === 'two' ? LS.picks[g.q[0]] : LS.picks[n]; };
  const empty = nums.filter(n => { const v = pickOf(n); return !v || (Array.isArray(v) && !v.length) || !String(v).trim(); });
  if (empty.length && !LS._warned) { LS._warned = true; toast(`Без ответа: ${empty.join(', ')}. Нажмите «Проверить» ещё раз, чтобы проверить так.`); return; }
  LS._warned = false;
  lsStopAudio(); LS.count = null;
  LS.checked = true;
  const res = {};
  nums.forEach(n => { res[n] = lsCheckOne(t, n, pickOf(n)); });
  LS.res = res;
  const ok = nums.filter(n => res[n].ok).length;
  // результаты и ошибки
  const st = lsState();
  const prev = st[t.id] || { best: 0, tries: 0 };
  st[t.id] = { best: Math.max(prev.best || 0, ok), tries: (prev.tries || 0) + 1, last: ok, mode: LS.mode, at: new Date().toISOString() };
  store.set('listening', st);
  const mk = lsMistakes();
  nums.forEach(n => {
    const k = t.id + ':' + n;
    if (res[n].ok) delete mk[k];
    else mk[k] = { id: t.id, n, title: t.title, at: Date.now() };
  });
  store.set('listening_mistakes', mk);
  try { playSfx(ok >= 7 ? 'ok' : 'bad'); } catch (_) { /* без звука */ }
  // отметки у вопросов
  const box = $('#listeningBox');
  nums.forEach(n => {
    const r = res[n], ans = t.answers[n];
    const g = t.groups.find(x => x.q[0] <= n && n <= x.q[1]);
    const right = g.type === 'notes' ? ans.a[0] : ans.a;
    const goto = `<button class="linkish ls-goto" data-n="${n}">где в записи ↓</button>`;
    if (g.type === 'notes') {
      const gap = $(`.ls-gap[data-n="${n}"]`, box);
      const inp = $('input', gap);
      inp.readOnly = true;
      gap.classList.add(r.ok ? 'ok' : 'bad');
      gap.insertAdjacentHTML('beforeend', r.ok ? (r.typos ? `<span class="ls-tip" title="В настоящем IELTS ошибка в написании — неверный ответ">✔ опечатка: ${r.typos.map(x => `<s>${esc(x.g)}</s> → <b>${esc(x.r)}</b>`).join(', ')}</span>` : '')
        : `<span class="ls-right">${esc(right)}</span> ${goto}`);
    } else if (g.type === 'two') {
      if (n !== g.q[0]) return;
      const pair = [t.answers[g.q[0]].a, t.answers[g.q[1]].a], cur = LS.picks[n] || [];
      $$(`.ls-opt[data-n="${n}"]`, box).forEach(b => { b.disabled = true; b.classList.toggle('right', pair.includes(b.dataset.v)); b.classList.toggle('wrong', cur.includes(b.dataset.v) && !pair.includes(b.dataset.v)); });
      const hits = pair.filter(L => cur.includes(L)).length;
      $(`.ls-fb[data-n="${n}"]`, box).innerHTML = `Верно ${hits} из 2 · ${goto}`;
      $(`.ls-q[data-n="${n}"]`, box).classList.add(hits === 2 ? 'is-ok' : 'is-bad');
    } else {
      $$(`[data-n="${n}"].ls-opt, [data-n="${n}"].ls-let`, box).forEach(b => { b.disabled = true; b.classList.toggle('right', b.dataset.v === right); b.classList.toggle('wrong', b.dataset.v === LS.picks[n] && !r.ok); });
      $(`.ls-q[data-n="${n}"]`, box).classList.add(r.ok ? 'is-ok' : 'is-bad');
      if (!r.ok) $(`.ls-fb[data-n="${n}"]`, box).innerHTML = `${r.empty ? 'Нет ответа. ' : ''}Верно: <b>${esc(right)}</b> · ${goto}`;
    }
  });
  if (t.groups.some(g => g.type === 'map')) {
    $$('.map-l', box).forEach(g => g.classList.remove('on'));
    t.groups.filter(g => g.type === 'map').forEach(g => g.items.forEach(([n, name]) => {
      const el = $(`.map-l[data-l="${t.answers[n].a}"]`, box);
      if (el) { el.classList.add(res[n].ok ? 'ok' : 'bad'); el.insertAdjacentHTML('beforeend', `<title>${n}. ${esc(name)}</title>`); }
    }));
  }
  const band = lsBand(ok, nums.length);
  $('#lsCheck').remove();
  $('#lsResult').innerHTML = `<div class="card ls-res ${ok >= 8 ? 'good' : ok >= 5 ? 'mid' : 'low'}">
    <div class="ls-score"><b>${ok}</b><span>/ ${nums.length}</span></div>
    <div><div class="ls-band">IELTS band ≈ <b>${band}</b></div>
      <div class="muted small">Примерно: если бы так же прошли все 40 вопросов экзамена.${LS.mode === 'practice' ? ' В тренировке (с паузами и повтором) — настоящий band обычно ниже.' : ''}
        Опечатки засчитаны (в настоящем IELTS — нет), имена по буквам и индексы — только точно.</div>
      <div class="c-actions"><button class="btn" id="lsAgain">↺ Пройти ещё раз</button>
        <button class="btn" id="lsTop">← Все записи</button></div></div>
  </div>`;
  $('#lsAgain').onclick = () => { Object.assign(LS, { picks: {}, checked: false, res: null }); renderLsIntro(); };
  $('#lsTop').onclick = closeListening;
  renderLsAfter();
  lsBar();
  $$('.ls-goto', box).forEach(b => b.onclick = () => lsGoto(+b.dataset.n));
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

// ---------------------------------------------------------------------
// После проверки: текст записи с подсветкой ответов + слова
// ---------------------------------------------------------------------
function lsLineHtml(t, l, li) {
  const text = l.t;
  const marks = Object.entries(t.answers).filter(([, a]) => a.line === li).map(([n, a]) => ({ n: +n, s: a.at[0], e: a.at[1] })).sort((a, b) => a.s - b.s);
  const cuts = new Set([0, text.length]);
  l.segs.forEach(g => { cuts.add(g[2]); cuts.add(g[3]); });
  marks.forEach(m => { cuts.add(m.s); cuts.add(m.e); });
  const pts = [...cuts].filter(x => x >= 0 && x <= text.length).sort((a, b) => a - b);
  let html = '';
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i], b = pts[i + 1];
    const k = l.segs.findIndex(g => a >= g[2] && a < g[3]);
    const m = marks.find(x => a >= x.s && a < x.e);
    const start = marks.find(x => x.s === a);
    if (start) {
      const r = LS.res ? LS.res[start.n] : null;
      html += `<span class="ls-qn ${r ? (r.ok ? 'ok' : 'bad') : ''}" id="lsq${start.n}">${start.n}</span>`;
    }
    const piece = esc(text.slice(a, b));
    html += k >= 0 ? `<span class="ls-p ${m ? 'ls-ans ' + (LS.res && LS.res[m.n] ? (LS.res[m.n].ok ? 'ok' : 'bad') : '') : ''}" data-sg="${li}:${k}" data-t="${l.segs[k][0]}" data-c="${a}">${piece}</span>` : piece;
  }
  return html;
}

function renderLsAfter() {
  const t = LS.test;
  const spk = Object.keys(t.speakers);
  $('#lsAfter').innerHTML = `
    <div class="card ls-script">
      <h3>${IC('reading')} Текст записи</h3>
      <p class="muted small">Подсвечено место каждого ответа (номер — вопрос). Нажмите на любую фразу — запись зазвучит с неё. Слово или фразу можно выделить и добавить в карточки.
        <span class="kb">Клавиши: Пробел — пауза, ←/→ — 5 секунд, R — повторить фразу.</span></p>
      <div class="ls-text">${t.lines.map((l, li) => `<div class="ls-line ${l.s === 'N' ? 'narr' : ''}" data-li="${li}">
        <span class="ls-who" style="color:${l.s === 'N' ? 'var(--text-soft)' : SPK_COL[spk.indexOf(l.s) % SPK_COL.length]}">${esc(t.speakers[l.s].name)}</span>
        <span class="ls-say">${lsLineHtml(t, l, li)}</span></div>`).join('')}</div>
    </div>
    ${(t.glossary || []).length ? `<div class="card">
      <h3>Полезные слова из записи <span class="muted small">${t.glossary.length}</span></h3>
      <div class="rd-gloss">${t.glossary.map((g, i) => `<button class="rd-gitem ls-gl" data-g="${i}"><b>${esc(g.term)}</b> — ${esc(g.translation)}</button>`).join('')}</div>
      <button class="btn" id="lsAddAll">${IC('add_cards')} Добавить все в карточки</button>
    </div>` : ''}`;
  $$('#lsAfter .ls-p').forEach(p => p.onclick = () => { if (lsSelInfo()) return; LA.stopAt = null; lsPlay(Math.max(0, +p.dataset.t - 0.05)); });
  $$('#lsAfter .ls-gl').forEach(b => b.onclick = () => { speak(t.glossary[+b.dataset.g].term); lsAddCards([+b.dataset.g]); });
  const all = $('#lsAddAll');
  if (all) all.onclick = () => lsAddCards(t.glossary.map((_, i) => i));
}

function lsGoto(n) {
  const el = $('#lsq' + n);
  if (!el) return;
  el.scrollIntoView({ behavior: 'smooth', block: 'center' });
  const p = el.nextElementSibling;
  $$('#listeningBox .ls-ans.flash').forEach(x => x.classList.remove('flash'));
  if (p) { p.classList.add('flash'); }
  // прозвучит предложение с ответом и одно перед ним
  const t = LS.test, a = t.answers[n], segs = lsSegs(t);
  const i = segs.findIndex(g => g.li === a.line && a.at[0] >= g.cs && a.at[0] < g.ce);
  if (i >= 0 && LA.el) {
    const j = segs.findIndex(g => g.li === a.line && a.at[1] > g.cs && a.at[1] <= g.ce);
    LA.stopAt = segs[Math.max(i, j)].e + 0.15;
    lsPlay(Math.max(0, segs[Math.max(0, i - 1)].s - 0.05));
  }
}

async function lsAddCards(idx) {
  const t = LS.test;
  const words = idx.map(i => t.glossary[i]).filter(Boolean).map(g => ({
    term: g.term, translation: g.translation,
    examples: g.example && g.example.en ? [{ en: g.example.en, ru: g.example.ru || '' }] : [],
    tags: ['EN Listening', t.topicRu || 'Listening'],
  }));
  try {
    const r = await api('import-json', 'POST', { text: JSON.stringify({ words }), dry_run: false });
    const added = (r.added || []).length;
    toast(added ? `${IC('add_cards')} Добавлено в карточки: ${added}` : 'Эти слова уже есть в карточках', 'ok');
  } catch (e) { toast(esc(e.message), 'err'); }
}

// ---- выделить слово/фразу в тексте записи → в карточки (как в «Чтении») ----
function lsSelInfo() {
  const t = LS.test;
  const sel = window.getSelection && window.getSelection();
  if (!t || !sel || sel.isCollapsed || !sel.rangeCount) return null;
  const r = sel.getRangeAt(0);
  const lineOf = n => { const el = n && (n.nodeType === 1 ? n : n.parentElement); return el && el.closest('.ls-say'); };
  const sayEl = lineOf(r.startContainer);
  if (!sayEl || sayEl !== lineOf(r.endContainer)) return null;
  const li = +sayEl.closest('.ls-line').dataset.li, text = t.lines[li].t;
  // позиция в тексте строки: у каждого кусочка .ls-p есть data-c (с какого символа он начинается)
  const posOf = (node, off) => {
    const el = node.nodeType === 1 ? node : node.parentElement;
    const p = el.closest('.ls-p');
    if (p && node.nodeType === 3) return +p.dataset.c + off;
    if (p) return +p.dataset.c + (off ? p.textContent.length : 0);
    // граница попала на номер вопроса или между кусочками — ближайший кусочек
    const ps = [...sayEl.querySelectorAll('.ls-p')];
    const probe = document.createRange(); probe.setStart(node, off);
    const nxt = ps.find(x => probe.comparePoint(x, 0) >= 0);
    return nxt ? +nxt.dataset.c : text.length;
  };
  let s = posOf(r.startContainer, r.startOffset);
  let e = Math.min(text.length, posOf(r.endContainer, r.endOffset));
  const isW = ch => /[A-Za-z0-9'’-]/.test(ch || '');
  while (s > 0 && isW(text[s]) && isW(text[s - 1])) s--;
  while (e < text.length && isW(text[e - 1]) && isW(text[e])) e++;
  while (s < e && !/[A-Za-z0-9]/.test(text[s])) s++;
  while (e > s && !/[A-Za-z0-9]/.test(text[e - 1])) e--;
  if (e <= s) return null;
  const raw = text.slice(s, e);
  if (raw.length > 80 || raw.split(/\s+/).length > 8) return { tooLong: true };
  const g = t.lines[li].segs.filter(x => x[2] < e && x[3] > s);
  const ss = g.length ? Math.min(...g.map(x => x[2])) : 0, se = g.length ? Math.max(...g.map(x => x[3])) : text.length;
  let term = raw;
  if (s === ss && /^[A-Z][a-z]/.test(term) && !/^(I|I'm|I'd|I've|I'll)$/.test(term.split(' ')[0])) term = term[0].toLowerCase() + term.slice(1);
  return { li, s, e, raw, term, sentence: text.slice(ss, se).trim() };
}
function lsHideSel() { const b = $('#lsSelBtn'); if (b) b.remove(); }
function lsShowSel() {
  lsHideSel();
  const info = lsSelInfo();
  if (!info) return;
  const rect = window.getSelection().getRangeAt(0).getBoundingClientRect();
  const b = document.createElement('button');
  b.id = 'lsSelBtn'; b.type = 'button'; b.className = 'btn small primary rd-selbtn';
  b.innerHTML = info.tooLong ? 'Слишком длинно — до 8 слов' : `${IC('add_cards')} В карточки: <b>${esc(info.term.length > 30 ? info.term.slice(0, 28) + '…' : info.term)}</b>`;
  b.disabled = !!info.tooLong;
  b.style.left = Math.max(8, Math.min(window.innerWidth - 300, rect.left)) + 'px';
  b.style.top = (rect.bottom + 8 > window.innerHeight - 50 ? rect.top - 44 : rect.bottom + 8) + 'px';
  b.onmousedown = ev => ev.preventDefault();
  b.onclick = ev => { ev.stopPropagation(); lsHideSel(); lsAddForm(info); };
  document.body.appendChild(b);
}
document.addEventListener('mouseup', e => {
  if (e.target.closest && e.target.closest('#lsSelBtn, #rdPop')) return;
  if (!LS.test || !LS.checked || !e.target.closest || !e.target.closest('.ls-text')) { lsHideSel(); return; }
  setTimeout(lsShowSel, 0);
});
window.addEventListener('scroll', lsHideSel, { passive: true });

async function lsAddForm(info) {
  const t = LS.test;
  let pop = $('#rdPop');
  if (!pop) { pop = document.createElement('div'); pop.id = 'rdPop'; document.body.appendChild(pop); }
  pop.className = 'rd-pop rd-addform';
  const at = info.sentence.indexOf(info.raw);
  const sentHtml = at >= 0 ? esc(info.sentence.slice(0, at)) + '<b>' + esc(info.raw) + '</b>' + esc(info.sentence.slice(at + info.raw.length)) : esc(info.sentence);
  const gl = (t.glossary || []).find(g => g.term.toLowerCase() === info.term.toLowerCase());
  pop.innerHTML = `
    <div class="rd-pop-head"><b>${IC('add_cards')} Новая карточка</b><button class="rd-x" title="Закрыть (Esc)">✕</button></div>
    <label class="rd-f">Слово или фраза
      <span class="rd-frow"><input id="lsfTerm" value="${esc(info.term)}"><button class="say" type="button" data-say="${esc(info.term)}">${IC('speaker')}</button></span></label>
    <label class="rd-f">Перевод<input id="lsfTr" value="${esc(gl ? gl.translation : '')}" placeholder="перевод появится сам…"></label>
    <label class="rd-f">Определение (англ.)<input id="lsfDef"></label>
    <div class="rd-f">Пример из записи
      <div class="rd-pop-ex">${sentHtml} <button class="say" type="button" data-say="${esc(info.sentence)}">${IC('speaker')}</button></div></div>
    <label class="rd-f">Перевод примера<textarea id="lsfSru" rows="2"></textarea></label>
    <div id="lsfStatus" class="muted small"></div>
    <div class="rd-frow"><button class="btn primary" id="lsfAdd">${IC('add_cards')} Добавить в карточки</button><button class="btn ghost" id="lsfCancel">Отмена</button></div>`;
  const close = () => { pop.remove(); document.removeEventListener('keydown', onKey); };
  const onKey = ev => { if (ev.key === 'Escape') { ev.preventDefault(); close(); } if (ev.key === 'Enter' && ev.ctrlKey) $('#lsfAdd').click(); };
  document.addEventListener('keydown', onKey);
  $('.rd-x', pop).onclick = close;
  $('#lsfCancel').onclick = close;
  const dirty = new Set();
  $$('input, textarea', pop).forEach(el => el.addEventListener('input', () => dirty.add(el.id)));
  const fill = (id, v) => { const el = $('#' + id); if (el && v && !dirty.has(id) && !el.value) el.value = v; };
  let lemma = '';
  $('#lsfAdd').onclick = async () => {
    const term = $('#lsfTerm').value.trim(), translation = $('#lsfTr').value.trim();
    if (!term) { toast('Пустое слово', 'err'); return; }
    if (!translation) { toast('Впишите перевод', 'err'); $('#lsfTr').focus(); return; }
    const word = {
      term, translation, definition: $('#lsfDef').value.trim(),
      examples: [{ en: info.sentence, ru: $('#lsfSru').value.trim() }],
      alternatives: [...new Set([lemma, info.term].filter(x => x && x.toLowerCase() !== term.toLowerCase()))],
      notes: `Из аудирования «${t.title}»`, tags: ['EN Listening', t.topicRu || 'Listening'],
    };
    const btn = $('#lsfAdd'); btn.disabled = true;
    try {
      const r = await api('import-json', 'POST', { text: JSON.stringify({ words: [word] }), dry_run: false });
      if ((r.errors || []).length) throw new Error(r.errors[0]);
      toast((r.added || []).length ? `🃏 «${esc(term)}» — в карточках` : `«${esc(term)}» уже было в карточках — пример добавлен`, 'ok');
      window.getSelection().removeAllRanges();
      close();
    } catch (e) { btn.disabled = false; toast(esc(e.message), 'err'); }
  };
  speak(info.term);
  setTimeout(() => $('#lsfTr') && !$('#lsfTr').value && $('#lsfTr').focus(), 50);
  const status = $('#lsfStatus');
  let st = null;
  try { const s = await api('ai/status'); st = s.configured && s.enabled ? s : null; } catch (_) { st = null; }
  if (!pop.isConnected) return;
  if (!st) { status.textContent = gl ? '' : 'Перевод впишите сами (с ключом Gemini в Настройках он подставится сам).'; return; }
  status.textContent = `⏳ ${st.provider_name} переводит…`;
  try {
    const r = await api('ai/lookup', 'POST', { text: info.raw, sentence: info.sentence, title: t.title });
    if (!pop.isConnected) return;
    fill('lsfTr', r.translation); fill('lsfDef', r.definition); fill('lsfSru', r.sentence_ru);
    if (r.lemma && r.lemma.toLowerCase() !== info.term.toLowerCase()) {
      lemma = r.lemma;
      if (!dirty.has('lsfTerm') && typeof findTerm === 'function' && findTerm(info.sentence, lemma)) $('#lsfTerm').value = lemma;
    }
    status.textContent = `Заполнено: ${r.by || st.provider_name}. Можно поправить перед добавлением.`;
  } catch (e) { if (pop.isConnected) status.textContent = `Не удалось перевести: ${e.message}. Впишите перевод сами.`; }
}

// ---------------------------------------------------------------------
// Работа над ошибками: вопрос + свой кусочек записи
// ---------------------------------------------------------------------
async function startLsFix() {
  const mk = Object.values(lsMistakes()).sort((a, b) => a.at - b.at).slice(0, 8);
  if (!mk.length) { renderListeningList(); return; }
  const tests = {};
  try { for (const m of mk) if (!tests[m.id]) tests[m.id] = await lsFetchTest(m.id); } catch (e) { toast(esc(e.message), 'err'); return; }
  LS.fix = { items: mk.filter(m => tests[m.id] && tests[m.id].answers[m.n]), tests, i: 0, ok: 0, done: 0 };
  LS.checked = false;
  renderLsFix();
}

function lsFixClip(t, n) {
  const a = t.answers[n], segs = lsSegs(t);
  const i = segs.findIndex(g => g.li === a.line && a.at[0] >= g.cs && a.at[0] < g.ce);
  const j = segs.findIndex(g => g.li === a.line && a.at[1] > g.cs && a.at[1] <= g.ce);
  const from = Math.max(0, i - 2), to = Math.min(segs.length - 1, Math.max(i, j) + 1);
  return { s: Math.max(0, segs[from].s - 0.05), e: segs[to].e + 0.15, first: segs[from], last: segs[to], segs: segs.slice(from, to + 1) };
}

async function renderLsFix() {
  const F = LS.fix;
  const box = $('#listeningBox');
  if (F.i >= F.items.length) {
    lsStopAudio();
    const left = Object.keys(lsMistakes()).length;
    box.innerHTML = `<div class="c-player"><div class="card ls-res ${F.ok === F.done ? 'good' : 'mid'}">
      <div class="ls-score"><b>${F.ok}</b><span>/ ${F.done}</span></div>
      <div><h3>Работа над ошибками готова</h3><p>Исправлено: ${F.ok}. Осталось вопросов с ошибками: ${left}.</p>
      <div class="c-actions">${left ? `<button class="btn primary" id="lsFixMore">${IC('mistakes')} Ещё</button>` : ''}<button class="btn" id="lsFixTop">← Все записи</button></div></div></div></div>`;
    const more = $('#lsFixMore'); if (more) more.onclick = startLsFix;
    $('#lsFixTop').onclick = closeListening;
    return;
  }
  const m = F.items[F.i], t = F.tests[m.id];
  LS.test = t; LS.mode = 'practice'; LS.picks = {}; LS.checked = false; LS.res = null;
  const g = t.groups.find(x => x.q[0] <= m.n && m.n <= x.q[1]);
  const n = g.type === 'two' ? g.q[0] : m.n;
  const clip = lsFixClip(t, m.n);
  box.innerHTML = `
    <div class="c-player ls-player">
      <div class="c-phead"><button class="btn small ghost" id="lsBack">✕ Закончить</button>
        <div class="c-ptitle"><b>${IC('mistakes')} Работа над ошибками</b> <span class="muted small">· ${F.i + 1} из ${F.items.length} · ${esc(t.title)}</span></div></div>
      <div class="card ls-paper" style="--tc:${PART_HUE[t.part]}">
        <div class="ls-fixplay"><button class="btn primary" id="lsClip">▶ Прослушать кусочек</button>
          <button class="btn small" id="lsClipSlow">${IC('slow')} медленнее</button>
          <span class="muted small">${fmtT(clip.e - clip.s)} · можно слушать сколько угодно раз</span></div>
        <div class="ls-group">${lsGroupHtml(g, g.type === 'two' ? null : [m.n])}</div>
        <div class="c-actions"><button class="btn primary big" id="lsFixCheck">Проверить</button></div>
        <div id="lsFixFb"></div>
      </div>
    </div>`;
  $('#lsBack').onclick = closeListening;
  bindLsQuestions(box);
  try { await lsLoadAudio(t); } catch (e) { toast(esc(e.message), 'err'); return; }
  bindLsAudio();
  const play = rate => { LA.el.playbackRate = rate; LA.stopAt = clip.e; lsPlay(clip.s); };
  $('#lsClip').onclick = () => play(1);
  $('#lsClipSlow').onclick = () => play(0.8);
  play(1);
  const first = $('.ls-in', box); if (first) first.focus();
  $('#lsFixCheck').onclick = () => {
    const given = LS.picks[n];
    const r = lsCheckOne(t, m.n, given);
    if (r.empty) { toast('Сначала ответьте'); return; }
    F.done++;
    const mk = lsMistakes();
    if (r.ok) { F.ok++; delete mk[t.id + ':' + m.n]; if (g.type === 'two') delete mk[t.id + ':' + g.q[1]]; }
    store.set('listening_mistakes', mk);
    try { playSfx(r.ok ? 'ok' : 'bad'); } catch (_) { /* */ }
    LS.checked = true; LS.res = { [m.n]: r };
    const ans = t.answers[m.n];
    const right = g.type === 'notes' ? ans.a[0] : g.type === 'two' ? [t.answers[g.q[0]].a, t.answers[g.q[1]].a].join(' и ') : ans.a;
    const lines = [...new Set(clip.segs.map(x => x.li))];
    $('#lsFixFb').innerHTML = `<div class="ls-fixres ${r.ok ? 'ok' : 'no'}">${r.ok ? '✔ Верно' + (r.typos ? ' (с опечаткой)' : '') : '✘ Неверно'} · ответ: <b>${esc(right)}</b></div>
      <div class="ls-text ls-mini">${lines.map(li => { const l = t.lines[li]; return `<div class="ls-line ${l.s === 'N' ? 'narr' : ''}" data-li="${li}"><span class="ls-who">${esc(t.speakers[l.s].name)}</span> <span class="ls-say">${lsLineHtml(t, l, li)}</span></div>`; }).join('')}</div>
      <div class="c-actions"><button class="btn primary big" id="lsFixNext">Дальше →</button></div>`;
    $$('#lsFixFb .ls-p').forEach(p => p.onclick = () => { LA.stopAt = null; lsPlay(+p.dataset.t); });
    $('#lsFixCheck').remove();
    $('#lsFixNext').onclick = () => { lsStopAudio(); F.i++; renderLsFix(); };
    $('#lsFixNext').focus();
  };
}
