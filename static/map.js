'use strict';
/* =====================================================================
   MathVocab — «Статистика»: карта пройденного пути (1.20.0).
   Дорожка-змейка с остановками, как в Duolingo. Раздел «Английский»: курс (диагностика + 40 недель)
   или слова; «Математика» — слова. Остановки пути слов — уровни (те же пороги, что на Главной).
   Берёт готовые данные: course/index.json, api course/progress, api stats?days=0.
   ===================================================================== */
const PM = { sel: null, data: null, req: 0 };
const PM_LEVELS = [0, 5, 10, 20, 35, 50, 75, 100, 150, 200, 300, 400, 500, 700, 1000];   // = LEVELS в server.js
const PM_BLOCK = ['#8b5cf6', '#0ea5e9', '#14b8a6', '#f59e0b', '#ec4899'];
const pmView = () => (DECK === 'en' ? store.get('map_view', 'course') : 'words');

async function loadPathMap() {
  const req = ++PM.req, deck = DECK;
  const need = [api('stats?days=0')];
  if (deck === 'en') need.push(C.index || fetchJson('/static/course/index.json'), api('course/progress'),
    ...['reading', 'listening', 'six'].map(x => fetch(`/static/${x}/index.json`, { cache: 'no-store' }).then(r => (r.ok ? r.json() : [])).catch(() => [])));
  const [st, index, progress, reading, listening, six] = await Promise.all(need);
  if (req !== PM.req || deck !== DECK) return;
  PM.data = { st, index, progress, reading, listening, six };
  PM.sel = null;
  renderPathMap();
}

/** Остановки курса: диагностика и 40 недель. done/total — занятия. */
function courseNodes({ index, progress }) {
  const mk = (l, x) => ({ ...l, r: progress.lessons[l.id], ...x });
  const out = index.diag ? [{ label: '★', title: 'Диагностика', lessons: [mk(index.diag)], color: PM_BLOCK[0] }] : [];
  for (const b of index.blocks) for (const w of b.weeks) {
    out.push({ label: w.n, title: `Неделя ${w.n} · Блок ${b.n}. ${b.title}`, lessons: w.lessons.map(l => mk(l)), color: PM_BLOCK[(b.n - 1) % PM_BLOCK.length],
      block: w === b.weeks[0] ? `${b.n}. ${b.title}` : '', test: w.n % 4 === 0 });
  }
  return out.map(n => {
    const done = n.lessons.filter(l => l.r), full = done.length === n.lessons.length;
    return { ...n, part: done.length / n.lessons.length, full, day: full ? done.map(l => l.r.first_done.slice(0, 10)).sort().pop() : '' };
  });
}

/** Остановки пути слов: сколько выучено. Дата — первый день, когда порог был достигнут. */
function wordNodes({ st }) {
  const have = st.counts.learned, th = PM_LEVELS.slice(1);
  while (th[th.length - 1] < st.total_words) th.push(th[th.length - 1] + 250);
  const last = th.findIndex(v => v > have);
  const list = th.slice(0, Math.max(12, (last < 0 ? th.length : last) + 6));   // пройденное и немного впереди
  return list.map((v, i) => {
    const from = i ? list[i - 1] : 0, hit = st.daily.find(d => d.learned >= v), full = have >= v;
    return { label: v, title: `Уровень ${i + 2}: ${v} выученных слов`, part: Math.max(0, Math.min(1, (have - from) / (v - from))), full,
      day: full && hit ? hit.day : '', color: PM_BLOCK[Math.floor(i / 4) % PM_BLOCK.length], left: v - have, test: (i + 1) % 4 === 0 };
  });
}

function renderPathMap() {
  const box = $('#pathMap'), d = PM.data;
  if (!box || !d) return;
  const view = pmView(), nodes = view === 'course' ? courseNodes(d) : wordNodes(d);
  let cur = nodes.findIndex(n => !n.full);
  if (cur < 0) cur = nodes.length - 1;
  const W = Math.max(320, box.clientWidth || 900), step = 92, PX = 50, rowH = view === 'course' ? 118 : 104, top = view === 'course' ? 46 : 34;
  const per = Math.max(3, Math.min(nodes.length, Math.floor((W - 2 * PX) / step) + 1)), gap = (W - 2 * PX) / (per - 1);
  const pos = i => { const r = Math.floor(i / per), k = i % per; return { x: PX + (r % 2 ? per - 1 - k : k) * gap, y: top + r * rowH }; };
  const H = top + Math.floor((nodes.length - 1) / per) * rowH + 50;
  // дорожка: прямые по строке и дуга на повороте
  const seg = i => {
    const a = pos(i), b = pos(i + 1);
    if (a.y === b.y) return `M${a.x},${a.y}L${b.x},${b.y}`;
    const s = a.x > W / 2 ? 1 : -1;
    return `M${a.x},${a.y}C${a.x + s * 46},${a.y} ${b.x + s * 46},${b.y} ${b.x},${b.y}`;
  };
  let svg = '';
  for (let i = 0; i < nodes.length - 1; i++) svg += `<path class="pm-road ${nodes[i].full ? 'on' : ''}" d="${seg(i)}"/>`;
  const R = 22, L = 2 * Math.PI * (R + 5);
  nodes.forEach((n, i) => {
    const { x, y } = pos(i), here = i === cur && !n.full;
    const state = n.full ? 'пройдено' : n.part > 0 ? `пройдено ${Math.round(n.part * 100)}%` : 'впереди';
    svg += `<g class="pm-node ${n.full ? 'full' : ''} ${here ? 'here' : ''} ${PM.sel === i ? 'sel' : ''}" data-i="${i}" tabindex="0" role="button"
      aria-label="${esc(n.title)}: ${state}" style="--tc:${n.color}" transform="translate(${x},${y})">
      ${here ? `<circle class="pm-pulse" r="${R + 5}"/>` : ''}
      <circle class="pm-ring" r="${R + 5}"/>${n.part > 0 ? `<circle class="pm-arc" r="${R + 5}" transform="rotate(-90)" stroke-dasharray="${L * n.part} ${L}"/>` : ''}
      <circle class="pm-dot" r="${R}"/><text class="pm-num" y="5">${n.label}</text>
      ${n.full ? `<g transform="translate(17,-17)"><circle class="pm-ok" r="9"/><path class="pm-tick" d="M-4,0L-1,3L4,-3"/></g>` : n.test ? '<text class="pm-star" x="17" y="-12">★</text>' : ''}
      <text class="pm-day ${here ? 'now' : ''}" y="${R + 23}">${here ? 'вы здесь' : n.day ? fmtDay(n.day) : ''}</text></g>`;
    if (n.block) svg += `<text class="pm-block" style="--tc:${n.color}" x="${Math.min(x - R, W - 170)}" y="${y - R - 13}">${esc(n.block.length > 24 ? n.block.slice(0, 23) + '…' : n.block)}</text>`;
  });
  const doneN = nodes.filter(n => n.full).length;
  const lessons = view === 'course' ? nodes.flatMap(n => n.lessons) : [];
  $('#pmSum').innerHTML = view === 'course'
    ? `Пройдено занятий: <b>${lessons.filter(l => l.r).length}</b> из ${lessons.length}, полностью закрыто остановок: <b>${doneN}</b> из ${nodes.length}. Кольцо вокруг кружка показывает, сколько занятий недели сделано.`
    : `Выучено слов: <b>${d.st.counts.learned}</b> из ${d.st.total_words}.${nodes[cur].left > 0 ? ` До следующей остановки: <b>${nodes[cur].left}</b>.` : ''}`;
  $('#pmViews').classList.toggle('hidden', DECK !== 'en');
  $$('#pmViews button').forEach(b => { b.classList.toggle('on', b.dataset.v === view); b.onclick = () => { store.set('map_view', b.dataset.v); PM.sel = null; renderPathMap(); }; });
  box.innerHTML = `<svg viewBox="0 0 ${W} ${H}" width="100%" role="group" aria-label="Карта пройденного пути">${svg}</svg>`;
  $$('.pm-node', box).forEach(g => {
    const pick = () => { PM.sel = +g.dataset.i; $$('.pm-node', box).forEach(x => x.classList.toggle('sel', x === g)); renderPathInfo(nodes[PM.sel]); };
    g.onclick = pick;
    g.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(); } };
  });
  renderPathInfo(PM.sel === null ? null : nodes[PM.sel]);
  renderPathSide(d);
}

/** Под картой: что внутри выбранной остановки. */
function renderPathInfo(n) {
  const el = $('#pmInfo');
  if (!n) { el.innerHTML = '<span class="muted small">Нажмите на остановку, чтобы увидеть подробности.</span>'; return; }
  if (!n.lessons) {
    el.innerHTML = `<b>${esc(n.title)}</b> <span class="muted">${n.full ? (n.day ? 'достигнут ' + fmtDay(n.day) : 'достигнут') : `осталось слов: ${n.left}`}</span>`;
    return;
  }
  el.innerHTML = `<b>${esc(n.title)}</b>${n.lessons.map(l => `<div class="pm-les"><span>${l.r ? '✔' : '○'} ${l.label ? esc(l.label) + ': ' : ''}${esc(l.title)}
    <span class="muted small">${l.r ? `${fmtDay(l.r.first_done)}${l.r.total ? ` · верно ${l.r.best_score} из ${l.r.total}` : ''}` : ''}</span></span>
    ${l.ready ? `<button class="btn small ${l.r ? '' : 'primary'}" data-les="${esc(l.id)}">${l.r ? 'Повторить' : 'Открыть'}</button>` : ''}</div>`).join('')}`;
  $$('[data-les]', el).forEach(b => b.onclick = async () => {
    showTab('course', true);
    try { await ensureCourseData(); if (C.lesson) renderStep(); else await openLesson(b.dataset.les); } catch (e) { toast(esc(e.message), 'err'); }
  });
}

/** Английский: короткие дорожки остальных частей. */
function renderPathSide(d) {
  const el = $('#pmSide');
  el.classList.toggle('hidden', DECK !== 'en');
  if (DECK !== 'en') return;
  const doneIn = (list, st) => list.filter(x => st[x.id]).length;
  const rows = [
    ['reading', 'reading', 'Статьи', Math.min(d.reading.length, d.st.time.done.reading || 0), d.reading.length, '#14b8a6'],
    ['listening', 'mode_listen', 'Аудирование', doneIn(d.listening, store.get('listening', {})), d.listening.length, '#f59e0b'],
    ['six', 'speaker', '6 минут', doneIn(d.six, store.get('six', {})), d.six.length, '#ec4899'],
  ].filter(r => r[4]);
  el.innerHTML = rows.map(([tab, icon, name, a, b, c]) => `<button class="pm-side" data-tab="${tab}" style="--tc:${c}">${IC(icon)} <span>${name}</span>
    <span class="pm-beads">${Array.from({ length: b }, (_, i) => `<i class="${i < a ? 'on' : ''}"></i>`).join('')}</span><b>${a}/${b}</b></button>`).join('');
  $$('.pm-side', el).forEach(b => b.onclick = () => showTab(b.dataset.tab));
}
