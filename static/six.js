'use strict';
/* =====================================================================
   MathVocab — раздел «Английский»: «6 минут» (1.20.0).
   Короткие выпуски-разговоры: двое ведущих, одна тема, вопрос-загадка в начале и ответ в конце,
   шесть слов с объяснениями, вопросы на понимание, текст с подсветкой звучащей фразы.
   Выпуски: static/six/<id>.json (+ index.json), собирает tools/six/build.py; тексты написаны для MathVocab.
   Звук — один .ogg на выпуск в общих pack*.bin. localStorage: mv_six (результаты), mv_six_rate (скорость).
   ===================================================================== */
const SX = { index: null, ep: null, picks: {}, gaps: {}, guess: null, checked: false, text: false };
const SA = { el: null, url: null, key: '', raf: null, stopAt: null };

const sxState = () => store.get('six', {});
const SX_SPK = { M: '#db2777', O: '#2563eb', L: '#059669' };
const SX_HUE = ['#8b5cf6', '#0ea5e9', '#f59e0b', '#ec4899', '#14b8a6', '#6366f1'];
const sxHue = n => SX_HUE[(n - 1) % SX_HUE.length];
const sxTotal = ep => ep.questions.length + ep.vocab.length;

async function loadSix() {
  if (DECK !== 'en') { showTab('home'); return; }
  if (SX.ep) return;
  if (!SX.index) {
    const r = await fetch('/static/six/index.json', { cache: 'no-store' });
    SX.index = r.ok ? await r.json() : [];
  }
  if (!SX.ep) renderSixList();
}

function renderSixList() {
  const st = sxState(), list = SX.index || [];
  $('#sixBox').innerHTML = `
    <div class="card ls-headcard">
      <h3>${IC('mode_listen')} 6 минут</h3>
      <p class="muted small">Короткий разговор двух ведущих на одну тему. В начале — вопрос-загадка, ответ прозвучит в конце.
        По ходу ведущие объясняют шесть полезных слов. После выпуска — вопросы на понимание и упражнение на эти слова.</p>
      <div class="muted small">Пройдено выпусков: <b>${list.filter(e => st[e.id]).length}</b> из ${list.length}</div>
    </div>
    ${[...new Set(list.map(e => e.group))].map(g => `<h3 class="sx-group">${esc(g)}</h3>
    <div class="ls-grid">${list.filter(e => e.group === g).map(e => {
      const s = st[e.id];
      return `<button class="ls-card sx-card ${s ? 'done' : ''}" style="--tc:${sxHue(e.n)}" data-id="${esc(e.id)}">
        ${s ? `<span class="rd-badge">✔ ${s.best}/${s.total}</span>` : '<span class="rd-badge new">Новый</span>'}
        <span class="sx-top">${IC(e.icon, 'sx-ico')}<span class="ls-part">${esc(e.topicRu)}</span></span>
        <div class="rd-title">${e.n}. ${esc(e.title)}</div>
        <div class="muted small"><b>${esc(e.titleRu)}.</b> ${esc(e.about)}</div>
        <div class="rd-meta muted small">${fmtT(e.duration)} · 6 слов · 5 вопросов · говорят ${e.cast.map(esc).join(', ')}</div>
      </button>`;
    }).join('')}</div>`).join('')}`;
  $$('#sixBox .sx-card').forEach(b => b.onclick = () => openSix(b.dataset.id).catch(e => toast(esc(e.message), 'err')));
}

async function openSix(id) {
  const r = await fetch(`/static/six/${encodeURIComponent(id)}.json`, { cache: 'no-store' });
  if (!r.ok) throw new Error('Выпуск не найден');
  sxStop();
  Object.assign(SX, { ep: await r.json(), picks: {}, gaps: {}, guess: null, checked: false, text: false });
  renderSix();
  window.scrollTo(0, 0);
  await sxLoadAudio();
}

function closeSix() {
  sxStop();
  SX.ep = null;
  renderSixList();
  window.scrollTo(0, 0);
}

// ---------------------------------------------------------------------
// Звук
// ---------------------------------------------------------------------
function sxStop() {
  if (SA.el) { SA.el.pause(); SA.el.onplaying = SA.el.onpause = SA.el.onended = SA.el.onseeked = null; }
  cancelAnimationFrame(SA.raf);
  if (SA.url) URL.revokeObjectURL(SA.url);
  Object.assign(SA, { el: null, url: null, key: '', stopAt: null });
}
const sxPause = () => { if (SA.el) SA.el.pause(); };
const sxSegs = () => SX.ep.lines.flatMap((l, li) => l.segs.map((g, k) => ({ key: li + ':' + k, s: g[0], e: g[1] })));

async function sxLoadAudio() {
  const ep = SX.ep;
  const r = await fetch(`/static/audio/${ep.audio}.ogg`);   // blob — чтобы работала перемотка
  if (!r.ok) { toast('Не найдена запись выпуска (обновите программу)', 'err'); return; }
  const blob = await r.blob();
  if (SX.ep !== ep) return;   // пока грузилось, выпуск закрыли
  SA.url = URL.createObjectURL(blob);
  const a = SA.el = new Audio(SA.url);
  a.preservesPitch = true;
  a.playbackRate = +store.get('six_rate', '1') || 1;
  const segs = sxSegs();
  const tick = () => {
    if (SA.el !== a) return;
    const t = a.currentTime;
    if (SA.stopAt !== null && t >= SA.stopAt) { a.pause(); SA.stopAt = null; }
    const cur = segs.find(g => t >= g.s - 0.02 && t < g.e + 0.2);
    const key = cur ? cur.key : '';
    if (key !== SA.key) {
      SA.key = key;
      $$('#sixBox .ls-p.cur').forEach(x => x.classList.remove('cur'));
      if (key) $$(`#sixBox .ls-p[data-sg="${key}"]`).forEach(x => x.classList.add('cur'));
    }
    sxBarTime();
  };
  const loop = () => { tick(); if (SA.el === a && !a.paused) SA.raf = requestAnimationFrame(loop); };
  a.onplaying = () => { stopSpeech(); cancelAnimationFrame(SA.raf); loop(); sxBar(); };
  a.onpause = a.onended = () => sxBar();
  a.onseeked = tick;
  sxBar();
}

function sxPlay(from, to = null) {
  if (!SA.el) return;
  SA.stopAt = to;
  if (from !== undefined) SA.el.currentTime = Math.max(0, from);
  SA.el.play().catch(() => {});
}
function sxSeek(d) { if (SA.el) { SA.stopAt = null; SA.el.currentTime = Math.max(0, Math.min(SX.ep.duration, SA.el.currentTime + d)); } }
/** Повторить текущую фразу; на паузе сразу после фразы — её же. */
function sxRepeat() {
  if (!SA.el) return;
  const t = SA.el.currentTime, past = sxSegs().filter(g => g.s <= t + 0.05);
  const g = past[past.length - 1] || sxSegs()[0];
  sxPlay(g.s - 0.05, g.e + 0.1);
}

function sxBar() {
  const bar = $('#sxBar');
  if (!bar || !SX.ep) return;
  const on = SA.el && !SA.el.paused, rate = String(store.get('six_rate', '1'));
  bar.innerHTML = `<div class="ls-ctrl">
    <button class="btn small" id="sxB" title="Назад 5 с (←)">⟲ 5</button>
    <button class="btn small primary ls-pp" id="sxPP" title="Пробел">${on ? '⏸' : '▶'}</button>
    <button class="btn small" id="sxF" title="Вперёд 5 с (→)">5 ⟳</button>
    <button class="btn small" id="sxR" title="Повторить фразу (R)">↺ фраза</button>
    <select id="sxRate" title="Скорость">${['0.75', '0.85', '1', '1.15'].map(r => `<option value="${r}" ${r === rate ? 'selected' : ''}>×${r}</option>`).join('')}</select>
    <div class="ls-track free" id="sxTrack"><div class="ls-fill" id="sxFill"></div></div>
    <span class="ls-time" id="sxTime"></span></div>`;
  $('#sxB').onclick = () => sxSeek(-5);
  $('#sxF').onclick = () => sxSeek(5);
  $('#sxR').onclick = sxRepeat;
  $('#sxPP').onclick = () => (on ? sxPause() : sxPlay());
  $('#sxRate').onchange = e => { store.set('six_rate', e.target.value); if (SA.el) SA.el.playbackRate = +e.target.value; };
  $('#sxTrack').onclick = e => { const r = e.currentTarget.getBoundingClientRect(); if (SA.el) { SA.stopAt = null; SA.el.currentTime = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)) * SX.ep.duration; } };
  sxBarTime();
}
function sxBarTime() {
  const t = SA.el ? SA.el.currentTime : 0;
  if ($('#sxFill')) $('#sxFill').style.width = Math.min(100, t / SX.ep.duration * 100) + '%';
  if ($('#sxTime')) $('#sxTime').textContent = `${fmtT(t)} / ${fmtT(SX.ep.duration)}`;
}

// ---------------------------------------------------------------------
// Страница выпуска
// ---------------------------------------------------------------------
function renderSix() {
  const ep = SX.ep;
  // порядок слов в списке — по алфавиту, чтобы он не подсказывал ответы
  const bank = ep.vocab.map(v => v.answer).sort((a, b) => a.localeCompare(b));
  $('#sixBox').innerHTML = `
    <div class="c-player ls-player" style="--tc:${sxHue(ep.n)}">
      <div class="c-phead"><button class="btn small ghost" id="sxBack">← Все выпуски</button>
        <div class="c-ptitle"><b>${ep.n}. ${esc(ep.title)}</b> <span class="muted small">· ${esc(ep.titleRu)}</span></div></div>
      <div class="ls-bar card" id="sxBar"></div>
      <div id="sxResult"></div>
      <div class="card"><h3>${IC('hint')} Вопрос выпуска</h3>
        <p>${esc(ep.quiz.q)}</p>
        <div class="c-opts" id="sxQuiz">${ep.quiz.options.map((o, i) => `<button class="c-opt" data-i="${i}">${esc(o)}</button>`).join('')}</div>
        <p class="muted small" id="sxQuizFb">Угадайте до прослушивания: ответ прозвучит в конце. На оценку не влияет.</p></div>
      <div class="card"><h3>${IC('new_words')} Слова выпуска</h3>
        <div class="sx-words">${ep.vocab.map(v => `<div><b>${esc(v.term)}</b> <button class="say" type="button" data-say="${esc(v.term)}">${IC('speaker')}</button>
          <span class="muted">${esc(v.translation)}</span><div class="small">${esc(v.definition)}</div></div>`).join('')}</div>
        <button class="btn" id="sxAdd">${IC('add_cards')} Добавить все в карточки</button></div>
      <div class="card ls-script"><h3>${IC('reading')} Текст выпуска</h3>
        <button class="btn" id="sxToggle"></button>
        <div id="sxText" class="ls-text hidden">
          <p class="muted small">Нажмите на фразу — выпуск зазвучит с неё. Слово можно выделить мышью и добавить в карточки.</p>
          ${ep.lines.map((l, li) => `<div class="ls-line"><span class="ls-who" style="color:${SX_SPK[l.s]}">${esc(ep.speakers[l.s])}</span>
            <span class="ls-say">${l.segs.map((g, k) => `<span class="ls-p" data-sg="${li}:${k}" data-t="${g[0]}">${esc(l.t.slice(g[2], g[3]))}</span>`).join(' ')}</span></div>`).join('')}
        </div></div>
      <div class="card"><h3>${IC('choose')} Вопросы по выпуску</h3>
        ${ep.questions.map((q, n) => `<div class="ls-q" data-q="${n}"><div class="ls-qt"><b>${n + 1}</b> ${esc(q.q)}</div>
          <div class="ls-opts">${q.options.map((o, i) => `<button class="c-opt ls-opt" data-q="${n}" data-i="${i}">${esc(o)}</button>`).join('')}</div>
          <div class="ls-fb"></div></div>`).join('')}</div>
      <div class="card"><h3>${IC('mode_cloze')} Вставьте слова</h3>
        ${ep.vocab.map((v, n) => { const [a, b] = v.gap.split('___'); return `<div class="ls-q sx-gap" data-g="${n}">${esc(a)}<select data-g="${n}"><option value="">…</option>
          ${bank.map(w => `<option>${esc(w)}</option>`).join('')}</select>${esc(b)} <span class="ls-fb"></span></div>`; }).join('')}
        <div class="c-actions"><button class="btn primary big" id="sxCheck">Проверить</button></div></div>
    </div>`;
  $('#sxBack').onclick = async () => {
    if (!SX.checked && (Object.keys(SX.picks).length || Object.keys(SX.gaps).length) &&
      !await confirmBox('Выйти из выпуска?', 'Ответы не сохранятся.', 'Выйти', 'danger')) return;
    closeSix();
  };
  $$('#sxQuiz .c-opt').forEach(b => b.onclick = () => {
    if (SX.checked) return;
    SX.guess = +b.dataset.i;
    $$('#sxQuiz .c-opt').forEach(x => x.classList.toggle('sel', x === b));
  });
  $('#sxAdd').onclick = sxAddCards;
  $('#sxToggle').onclick = () => sxShowText(!SX.text);
  sxShowText(false);
  $$('#sxText .ls-p').forEach(p => p.onclick = () => { if (window.getSelection().isCollapsed) sxPlay(+p.dataset.t - 0.05); });
  $$('#sixBox .ls-opt').forEach(b => b.onclick = () => {
    if (SX.checked) return;
    SX.picks[b.dataset.q] = +b.dataset.i;
    $$(`.ls-opt[data-q="${b.dataset.q}"]`, $('#sixBox')).forEach(x => x.classList.toggle('sel', x === b));
  });
  $$('#sixBox .sx-gap select').forEach(s => s.onchange = () => { if (s.value) SX.gaps[s.dataset.g] = s.value; else delete SX.gaps[s.dataset.g]; });
  $('#sxCheck').onclick = checkSix;
  sxBar();
}

function sxShowText(show) {
  SX.text = show;
  $('#sxText').classList.toggle('hidden', !show);
  $('#sxToggle').textContent = show ? 'Скрыть текст' : 'Показать текст (лучше после первого прослушивания)';
}

function checkSix() {
  const ep = SX.ep, box = $('#sixBox');
  const left = sxTotal(ep) - Object.keys(SX.picks).length - Object.keys(SX.gaps).length;
  if (left && !SX.warned) { SX.warned = true; toast(`Без ответа: ${left}. Нажмите «Проверить» ещё раз, чтобы проверить так.`); return; }
  SX.warned = false; SX.checked = true;
  sxPause();
  let ok = 0;
  ep.questions.forEach((q, n) => {
    const good = SX.picks[n] === q.a, row = $(`.ls-q[data-q="${n}"]`, box);
    ok += good;
    row.classList.add(good ? 'is-ok' : 'is-bad');
    $$('.ls-opt', row).forEach(b => { b.disabled = true; b.classList.toggle('right', +b.dataset.i === q.a); b.classList.toggle('wrong', +b.dataset.i === SX.picks[n] && !good); });
    $('.ls-fb', row).innerHTML = '<button class="linkish">где в выпуске ↓</button>';
    $('button', $('.ls-fb', row)).onclick = () => sxGoto(q);
  });
  ep.vocab.forEach((v, n) => {
    const good = SX.gaps[n] === v.answer, row = $(`.sx-gap[data-g="${n}"]`, box);
    ok += good;
    $('select', row).disabled = true;
    row.classList.add(good ? 'is-ok' : 'is-bad');
    $('.ls-fb', row).innerHTML = `${good ? '✔' : `Верно: <b>${esc(v.answer)}</b>`} <button class="say" type="button" data-say="${esc(v.gap.replace('___', v.answer))}">${IC('speaker')}</button>`;
  });
  $$('#sxQuiz .c-opt').forEach((b, i) => { b.disabled = true; b.classList.toggle('right', i === ep.quiz.a); b.classList.toggle('wrong', i === SX.guess && i !== ep.quiz.a); });
  $('#sxQuizFb').textContent = (SX.guess === null ? '' : SX.guess === ep.quiz.a ? 'Угадали! ' : 'Не угадали. ') + ep.quiz.why;
  const total = sxTotal(ep), st = sxState(), prev = st[ep.id] || { best: 0, tries: 0, first: nowIso() };
  st[ep.id] = { ...prev, best: Math.max(prev.best, ok), total, last: ok, tries: prev.tries + 1, at: nowIso() };
  store.set('six', st);
  try { playSfx(ok / total >= 0.7 ? 'ok' : 'bad'); } catch (_) { /* без звука */ }
  $('#sxCheck').remove();
  $('#sxResult').innerHTML = `<div class="card ls-res ${ok / total >= 0.8 ? 'good' : ok / total >= 0.5 ? 'mid' : 'low'}">
    <div class="ls-score"><b>${ok}</b><span>/ ${total}</span></div>
    <div><div class="muted small">Вопросы и слова вместе. Лучший результат: ${st[ep.id].best}.</div>
      <div class="c-actions"><button class="btn" id="sxAgain">↺ Пройти ещё раз</button><button class="btn" id="sxTop">← Все выпуски</button></div></div></div>`;
  $('#sxAgain').onclick = () => { Object.assign(SX, { picks: {}, gaps: {}, guess: null, checked: false }); if (SA.el) SA.el.currentTime = 0; renderSix(); window.scrollTo(0, 0); };
  $('#sxTop').onclick = closeSix;
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

/** Показать в тексте и проиграть фразы, где звучит ответ. */
function sxGoto(q) {
  sxShowText(true);
  const segs = SX.ep.lines[q.line].segs;
  const hit = segs.map((g, k) => [g, k]).filter(([g]) => g[2] < q.at[1] && g[3] > q.at[0]);
  $$('#sxText .ls-ans').forEach(x => x.classList.remove('ls-ans', 'ok'));
  hit.forEach(([, k]) => $(`#sxText .ls-p[data-sg="${q.line}:${k}"]`).classList.add('ls-ans', 'ok'));
  $(`#sxText .ls-p[data-sg="${q.line}:${hit[0][1]}"]`).scrollIntoView({ behavior: 'smooth', block: 'center' });
  sxPlay(hit[0][0][0] - 0.05, hit[hit.length - 1][0][1] + 0.15);
}

async function sxAddCards() {
  const ep = SX.ep;
  const words = ep.vocab.map(v => ({ term: v.term, translation: v.translation, definition: v.definition,
    examples: [{ en: v.gap.replace('___', v.answer), ru: '' }, { en: v.example, ru: '' }],
    notes: `Из выпуска «${ep.title}» («6 минут»)`, tags: ['EN 6 minutes', ep.topicRu] }));
  try {
    const r = await api('import-json', 'POST', { text: JSON.stringify({ words }), dry_run: false });
    const n = (r.added || []).length;
    toast(n ? `${IC('add_cards')} Добавлено в карточки: ${n}` : 'Эти слова уже есть в карточках', 'ok');
  } catch (e) { toast(esc(e.message), 'err'); }
}

// клавиши: Пробел — пауза, ←/→ — 5 с, R — повтор фразы
document.addEventListener('keydown', e => {
  if (typeof S === 'undefined' || S.tab !== 'six' || !SX.ep || !SA.el) return;
  if (!$('#modal').classList.contains('hidden') || e.ctrlKey || e.altKey || e.metaKey) return;
  const a = document.activeElement;
  if (a && (a.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName))) return;
  const f = { Space: () => (SA.el.paused ? sxPlay() : sxPause()), ArrowLeft: () => sxSeek(-5), ArrowRight: () => sxSeek(5), KeyR: sxRepeat }[e.code];
  if (f) { e.preventDefault(); f(); }
});
