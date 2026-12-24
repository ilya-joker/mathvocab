/* =====================================================================
   1.18.0: учёт времени занятий и вкладка «Статистика».
   1. Учёт времени: раз в секунду смотрим, идёт ли само занятие (карточки, урок, статья, запись, тренажёр).
      Меню, списки, словарь и настройки не считаются. Если долго нет ни клавиш, ни мыши — пауза.
      Секунды копятся в localStorage (mv_activity) и раз в минуту уходят в базу, поэтому
      при закрытии программы ничего не теряется.
   2. Вкладка «Статистика»: время — общее для математики и английского, слова — по открытому разделу.
   ===================================================================== */

// ---------------------------------------------------------------------
// 1. Учёт времени
// ---------------------------------------------------------------------
const TT = { last: 0, input: Date.now(), sent: Date.now(), busy: false };
const TT_IDLE = { sentence: 180, translate: 180 };   // карточки: сколько секунд без действий ещё считается работой (как actGap в server.js)

/** Чем человек занят прямо сейчас: { deck, section, detail, idle } или null (меню). */
function currentActivity() {
  if (S.tab === 'train' && T.active) return { deck: DECK, section: 'words', detail: T.mode || '', idle: TT_IDLE[T.mode] || 90 };
  if (DECK !== 'en') return null;
  if (S.tab === 'course' && C.lesson && C.step < C.lesson.steps.length) {
    return { deck: 'en', section: 'course', detail: C.lesson.kind === 'practice' ? 'practice' : 'lesson', idle: 180 };
  }
  if (S.tab === 'reading' && RD.article) return { deck: 'en', section: 'reading', detail: '', idle: 180 };
  if (S.tab === 'six' && SX.ep) return { deck: 'en', section: 'listening', detail: 'six', idle: 180, playing: !!SA.el && !SA.el.paused };   // 1.20.0
  if (S.tab === 'listening' && (LS.fix || (LS.test && $('#lsBar')))) {
    const playing = (LA.el && !LA.el.paused) || !!LS.count;   // запись звучит или идёт отсчёт — слушает, трогать мышь не нужно
    return { deck: 'en', section: 'listening', detail: '', idle: 180, playing };
  }
  if (S.tab === 'irregular' && IR.sess && !IR.sess.done) return { deck: 'en', section: 'irregular', detail: '', idle: 90 };
  if (S.tab === 'patterns' && PT.sess && !PT.sess.done) return { deck: 'en', section: 'patterns', detail: '', idle: 90 };
  return null;
}

function trackTick() {
  const t = Date.now();
  const sec = Math.min(2, (t - TT.last) / 1000);   // после сна компьютера большой промежуток не засчитываем
  TT.last = t;
  const a = currentActivity();
  if (a && sec > 0 && !document.hidden && (a.playing || (document.hasFocus() && t - TT.input < a.idle * 1000))) {
    const now = nowIso();
    const key = [a.deck, now.slice(0, 10), +now.slice(11, 13), a.section, a.detail].join('|');
    const all = store.get('activity', {});
    all[key] = (all[key] || 0) + sec;
    store.set('activity', all);
  }
  if (t - TT.sent > 60000) flushActivity();
}

/** Отправить накопленные секунды в базу. При ошибке они остаются и уйдут в следующий раз. */
async function flushActivity() {
  if (TT.busy) return;
  TT.busy = true;
  TT.sent = Date.now();
  try {
    for (const deck of ['math', 'en']) {
      const part = Object.entries(store.get('activity', {})).filter(([k]) => k.startsWith(deck + '|'));
      if (!part.length) continue;
      const items = part.map(([k, seconds]) => {
        const [, day, hour, section, detail] = k.split('|');
        return { day, hour: +hour, section, detail, seconds };
      });
      const r = await fetch('/api/activity', { method: 'POST', body: JSON.stringify({ items }),
        headers: { 'X-App': 'mathvocab', 'X-Deck': deck, 'Content-Type': 'application/json' } });
      if (!r.ok) continue;
      const all = store.get('activity', {});   // пока шёл запрос, могли добавиться новые секунды
      for (const [k, v] of part) { all[k] -= v; if (!(all[k] > 0.01)) delete all[k]; }
      store.set('activity', all);
    }
  } catch (_) { /* нет связи — попробуем позже */ } finally { TT.busy = false; }
}

['keydown', 'pointerdown', 'pointermove', 'wheel', 'input'].forEach(ev =>
  window.addEventListener(ev, () => { TT.input = Date.now(); }, { capture: true, passive: true }));
TT.last = Date.now();
setInterval(trackTick, 1000);

// ---------------------------------------------------------------------
// 2. Графики (простые SVG, без библиотек)
// ---------------------------------------------------------------------
// Порядок и цвета (--s1…--s7 в style.css) подобраны так, чтобы соседние различались и при дальтонизме
const ST_SECTIONS = [
  { id: 'math', name: 'Слова: математика', icon: 'deck_math' },
  { id: 'words', name: 'Слова: английский', icon: 'deck_en' },
  { id: 'course', name: 'Курс и грамматика', icon: 'course' },
  { id: 'reading', name: 'Чтение', icon: 'reading' },
  { id: 'listening', name: 'Аудирование', icon: 'mode_listen' },
  { id: 'irregular', name: 'Неправильные глаголы', icon: 'write' },
  { id: 'patterns', name: 'Герундий и предлоги', icon: 'mode_cloze' },
].map((x, i) => ({ ...x, color: `var(--s${i + 1})` }));
const ST_WORDS = [{ id: 'repeated', name: 'повторено', color: 'var(--s1)' }, { id: 'fresh', name: 'новых', color: 'var(--s2)' }];

/** 4210 → «1 ч 10 мин». */
function fmtDur(sec) {
  const m = Math.round(sec / 60);
  if (sec > 0 && m < 1) return 'меньше минуты';
  return m < 60 ? `${m} мин` : `${Math.floor(m / 60)} ч${m % 60 ? ` ${m % 60} мин` : ''}`;
}
const sumVals = o => Object.values(o).reduce((a, b) => a + b, 0);

/** Верх шкалы и шаг: круглые числа, 3–5 линий. */
function niceScale(max, steps = [1, 2, 5, 10, 20, 25, 50, 100, 200, 250, 500, 1000, 2000, 5000]) {
  const step = steps.find(s => max / s <= 4) || Math.ceil(max / 4);
  return { step, top: Math.max(step, Math.ceil(max / step) * step) };
}

/** Рамка графика: сетка, подписи снизу, невидимые столбцы для подсказки (мышь и Tab). */
function drawChart(el, data, { max, fmtY = v => v, steps, fixed, height = 210, body }) {
  const W = Math.max(320, el.clientWidth || 520), H = height, P = { l: 54, r: 10, t: 12, b: 24 };
  const { step, top } = fixed || niceScale(max, steps);
  const slot = (W - P.l - P.r) / data.length;
  const y = v => H - P.b - (v / top) * (H - P.t - P.b);
  const cx = i => P.l + (i + 0.5) * slot;
  let svg = `<svg viewBox="0 0 ${W} ${H}" role="group">`;
  for (let v = 0; v <= top; v += step) {
    svg += `<line class="${v ? 'grid' : 'base'}" x1="${P.l}" x2="${W - P.r}" y1="${y(v)}" y2="${y(v)}"/><text class="axis" x="${P.l - 6}" y="${y(v) + 4}" text-anchor="end">${fmtY(v)}</text>`;
  }
  const every = Math.ceil(data.length * 46 / (W - P.l - P.r));
  data.forEach((d, i) => { if ((data.length - 1 - i) % every === 0) svg += `<text class="axis" x="${cx(i)}" y="${H - 6}" text-anchor="middle">${d.label}</text>`; });
  svg += body({ W, H, P, slot, y, cx });
  data.forEach((d, i) => { svg += `<rect class="hit" data-i="${i}" x="${P.l + i * slot}" y="${P.t}" width="${slot}" height="${H - P.t - P.b}" tabindex="0" aria-label="${esc(d.tip.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim())}"/>`; });
  el.innerHTML = svg + '</svg>';
  $$('.hit', el).forEach(r => {
    const show = () => showTip(r, data[+r.dataset.i].tip);
    r.onmouseenter = r.onfocus = show;
    r.onmouseleave = r.onblur = hideTip;
  });
}

function showTip(rect, html) {
  let tip = $('#stTip');
  if (!tip) { tip = document.createElement('div'); tip.id = 'stTip'; $('#tab-stats').appendChild(tip); }
  tip.innerHTML = html;
  tip.classList.add('on');
  const box = $('#tab-stats').getBoundingClientRect(), r = rect.getBoundingClientRect();
  const k = box.width / $('#tab-stats').offsetWidth || 1;   // масштаб «Размер текста»
  const x = (r.left + r.width / 2 - box.left) / k, w = tip.offsetWidth;
  tip.style.left = Math.max(0, Math.min($('#tab-stats').offsetWidth - w, x - w / 2)) + 'px';
  tip.style.top = ((r.top - box.top) / k - tip.offsetHeight - 4) + 'px';
}
function hideTip() { const tip = $('#stTip'); if (tip) tip.classList.remove('on'); }
const stTip = (title, rows) => `<b>${title}</b>${rows.map(([c, name, v]) =>
  `<span class="st-tr">${c ? `<i style="background:${c}"></i>` : ''}<span>${name}</span><strong>${v}</strong></span>`).join('')}`;

/** Столбцы, в том числе составные: d.parts = [{ value, color }] снизу вверх. */
function stackChart(el, data, opt = {}) {
  const total = d => d.parts.reduce((a, p) => a + p.value, 0);
  const max = Math.max(...data.map(total));
  if (!max) { el.innerHTML = '<p class="muted">За этот период занятий не было.</p>'; return; }
  drawChart(el, data, { max, ...opt, body: ({ slot, y, cx }) => {
    const w = Math.max(2, Math.min(28, slot * 0.7));
    let out = '';
    data.forEach((d, i) => {
      const parts = d.parts.filter(p => p.value > 0);
      let acc = 0;
      parts.forEach((p, k) => {
        const y0 = y(acc), y1 = y(acc + p.value), last = k === parts.length - 1;
        acc += p.value;
        const top = last ? y1 : Math.min(y0 - 0.5, y1 + 2);   // просвет 2 px между частями
        const h = Math.max(1, y0 - top), x = cx(i) - w / 2, r = last ? Math.min(4, h, w / 2) : 0;
        out += `<path fill="${p.color}" style="fill:${p.color}" d="M${x},${y0}V${y0 - h + r}Q${x},${y0 - h} ${x + r},${y0 - h}H${x + w - r}Q${x + w},${y0 - h} ${x + w},${y0 - h + r}V${y0}Z"/>`;
      });
    });
    return out;
  } });
}

function lineChart(el, data, color, opt = {}) {
  const pts = data.map((d, i) => [i, d.value]).filter(p => p[1] !== null);
  if (!pts.length) { el.innerHTML = '<p class="muted">За этот период занятий не было.</p>'; return; }
  drawChart(el, data, { max: Math.max(1, ...pts.map(p => p[1])), ...opt, body: ({ y, cx }) =>
    `<polyline class="ln" style="stroke:${color}" points="${pts.map(p => cx(p[0]) + ',' + y(p[1])).join(' ')}"/>` +
    (data.length <= 45 ? pts : pts.slice(-1)).map(p => `<circle class="dot" cx="${cx(p[0])}" cy="${y(p[1])}" r="4" style="fill:${color}"/>`).join('') });
}

/** Длинный период — по неделям (больше 45 дней) или по месяцам (больше 200 дней), иначе столбцы не разглядеть. */
function bucketDaily(daily) {
  const unit = daily.length > 200 ? 'month' : daily.length > 45 ? 'week' : 'day';
  if (unit === 'day') return { unit, list: daily.map(d => ({ ...d, label: fmtDay(d.day), title: `${fmtDay(d.day)}, ${WD[new Date(d.day + 'T00:00').getDay()]}` })) };
  const map = new Map();
  for (const d of daily) {
    const x = new Date(d.day + 'T12:00');
    x.setDate(x.getDate() - (x.getDay() + 6) % 7);   // понедельник этой недели
    const key = unit === 'month' ? d.day.slice(0, 7) : `${x.getFullYear()}-${x.getMonth()}-${x.getDate()}`;
    if (!map.has(key)) map.set(key, { from: d.day, words: 0, fresh: 0, answers: 0, firsts: 0, ok: 0, became: 0, time: {} });
    const b = map.get(key);
    b.to = d.day; b.learned = d.learned;
    ['words', 'fresh', 'answers', 'firsts', 'ok', 'became'].forEach(k => { b[k] += d[k]; });
    for (const [k, v] of Object.entries(d.time)) b.time[k] = (b.time[k] || 0) + v;
  }
  return { unit, list: [...map.values()].map(b => ({ ...b, label: unit === 'month' ? b.from.slice(5, 7) + '.' + b.from.slice(2, 4) : fmtDay(b.from), title: `${fmtDay(b.from)} – ${fmtDay(b.to)}` })) };
}

// ---------------------------------------------------------------------
// 3. Вкладка «Статистика»
// ---------------------------------------------------------------------
const ST = { data: null, req: 0, width: 0 };

async function loadStats() {
  const req = ++ST.req;
  await flushActivity();
  loadPathMap().catch(e => toast(esc(e.message), 'err'));   // 1.20.0: карта пути (static/map.js)
  const st = await api('stats?days=' + store.get('stats_days', 30));
  if (req !== ST.req) return;   // уже выбрали другой период
  ST.data = st;
  renderStats();
}

function renderStats() {
  const st = ST.data;
  hideTip();
  $$('#stPeriod button').forEach(b => {
    b.classList.toggle('on', +b.dataset.days === st.days);
    b.onclick = () => { store.set('stats_days', +b.dataset.days); loadStats().catch(e => toast(esc(e.message), 'err')); };
  });
  const { unit, list } = bucketDaily(st.daily);
  const by = { day: 'по дням', week: 'по неделям', month: 'по месяцам' }[unit];
  renderTimeStats(st, list, by);
  renderWordStats(st, list, by);

  $('#hardList').innerHTML = st.hardest.length ? st.hardest.map(w =>
    `<div class="hard-row"><span><b>${esc(w.term)}</b> — ${esc(w.translation)}</span><span class="muted">ошибок: ${w.lapses}</span></div>`).join('')
    : '<p class="muted">Пока нет слов с ошибками.</p>';
  renderAchievements(st.achievements);
  $('#sessTable').innerHTML = st.sessions.length ? `
    <thead><tr><th>Дата</th><th>Режим</th><th>Слов</th><th>Точность</th><th>Очки</th></tr></thead><tbody>` +
    st.sessions.map(s => {
      const acc = s.total ? Math.round(100 * s.correct_first / s.total) : 0;
      return `<tr><td>${fmtDay(s.day)} ${s.started_at.slice(11, 16)}</td><td>${modeName(s.mode)}</td><td>${s.total}</td>
        <td><span class="acc-bar"><i style="width:${acc}%"></i></span>${acc}% ${s.perfect ? IC('perfect') : ''}</td><td>+${s.xp}</td></tr>`;
    }).join('') + '</tbody>' : '<tr><td class="muted">Сессий пока не было.</td></tr>';
}

function renderTimeStats(st, list, by) {
  const total = sumVals(st.time.sections);
  const today = st.daily[st.daily.length - 1];
  const active = st.daily.filter(d => sumVals(d.time) >= 30).length;
  let vs = '';
  if (st.time.prev_seconds) {
    const diff = Math.round(100 * (total - st.time.prev_seconds) / st.time.prev_seconds);
    vs = diff ? ` · ${diff > 0 ? '▲' : '▼'} ${Math.abs(diff)}% к прошлым ${st.days} дням` : ` · как в прошлые ${st.days} дней`;
  }
  $('#timeTiles').innerHTML = `
    <div class="tile"><b>${fmtDur(sumVals(today.time))}</b><span>сегодня</span></div>
    <div class="tile"><b>${fmtDur(total)}</b><span>за период${vs}</span></div>
    <div class="tile"><b>${active ? fmtDur(total / active) : '—'}</b><span>в среднем за день занятий (дней: ${active} из ${st.daily.length})</span></div>
    <div class="tile"><b>${fmtDur(st.time.all_seconds)}</b><span>за всё время</span></div>`;

  $('#hTime').textContent = 'Время ' + by;
  const used = ST_SECTIONS.filter(x => st.time.sections[x.id] > 0);
  $('#legTime').innerHTML = used.length > 1 ? used.map(x => `<span><i style="background:${x.color}"></i>${x.name}</span>`).join('') : '';
  const longBars = Math.max(...list.map(d => sumVals(d.time))) > 4 * 3600;
  stackChart($('#chartTime'), list.map(d => ({
    label: d.label, parts: used.map(x => ({ value: (d.time[x.id] || 0) / 60, color: x.color })),
    tip: stTip(d.title, sumVals(d.time) ? [...used.filter(x => d.time[x.id] > 0).map(x => [x.color, x.name, fmtDur(d.time[x.id])]).reverse(), ['', 'Всего', fmtDur(sumVals(d.time))]] : [['', 'занятий не было', '']]),
  })), { height: 240, steps: [5, 10, 15, 30, 60, 120, 180, 300, 600, 1200], fmtY: v => (longBars ? `${v / 60} ч` : `${v} мин`) });
  $('#timeEst').classList.toggle('hidden', !st.time.estimated);
  $('#timeEst').textContent = 'Время до версии 1.18.0 — примерное: оно восстановлено по журналу ответов. Чтения и аудирования в нём нет, раньше их время не записывалось.';

  const d = st.time.done, w = (n, a, b, c) => (n ? `${n} ${plural(n, a, b, c)}` : '');
  const done = {
    course: [w(d.lessons, 'занятие', 'занятия', 'занятий'), w(d.course_practice, 'повторение', 'повторения', 'повторений')].filter(Boolean).join(', '),
    reading: w(d.reading, 'статья', 'статьи', 'статей'),
    irregular: w(d.irregular, 'тренировка', 'тренировки', 'тренировок'),
    patterns: w(d.patterns, 'тренировка', 'тренировки', 'тренировок'),
  };
  const top = Math.max(1, ...Object.values(st.time.sections));
  $('#sectionList').innerHTML = ST_SECTIONS.map(x => {
    const sec = st.time.sections[x.id] || 0;
    return `<div class="st-sec ${sec ? '' : 'zero'}"><div class="st-sec-h"><span>${IC(x.icon)} ${x.name}${done[x.id] ? ` <span class="muted small">${done[x.id]}</span>` : ''}</span>
      <span><b>${sec ? fmtDur(sec) : '—'}</b> <span class="muted small">${sec ? Math.round(100 * sec / total) + '%' : ''}</span></span></div>
      <div class="st-sec-bar"><i style="width:${100 * sec / top}%;background:${x.color}"></i></div></div>`;
  }).join('');

  stackChart($('#chartHours'), st.time.hours.map((sec, h) => ({ label: `${h}:00`, parts: [{ value: sec / 60, color: 'var(--s1)' }],
    tip: stTip(`${h}:00 – ${h + 1}:00`, [['', 'за период', sec ? fmtDur(sec) : '—']]) })),
  { height: 300, steps: [5, 10, 15, 30, 60, 120, 180, 300, 600, 1200], fmtY: v => `${v} мин` });
}

function renderWordStats(st, list, by) {
  const sum = k => st.daily.reduce((a, d) => a + d[k], 0);
  const acc = d => (d.firsts ? Math.round(100 * d.ok / d.firsts) : null);
  const firsts = sum('firsts');
  $('#stWordsHead').innerHTML = `Слова: ${DECK === 'en' ? 'английский' : 'математика'} <span class="muted small">чтобы увидеть другой раздел, переключите его вверху</span>`;
  $('#statTiles').innerHTML = `
    <div class="tile"><b>${st.distinct_words}</b><span>разных слов за период, из них новых: ${sum('fresh')}</span></div>
    <div class="tile"><b>${sum('became')}</b><span>стали выученными за период</span></div>
    <div class="tile"><b>${firsts ? Math.round(100 * sum('ok') / firsts) + '%' : '—'}</b><span>точность за период${st.accuracy_total === null ? '' : ` (за всё время ${st.accuracy_total}%)`}</span></div>
    <div class="tile"><b>${sum('answers')}</b><span>ответов за период</span></div>
    <div class="tile"><b>${st.counts.learned}</b><span>выучено сейчас (в процессе ${st.counts.learning}, новых ${st.counts.new})</span></div>
    <div class="tile"><b>${IC('streak')} ${st.streak}</b><span>серия дней (рекорд ${st.best})</span></div>
    <div class="tile"><b>${st.sessions_total}</b><span>сессий за всё время</span></div>
    <div class="tile"><b>${IC('xp')} ${st.xp_total}</b><span>очков за всё время</span></div>`;

  $('#hWords').textContent = 'Повторено и новых слов ' + by;
  $('#legWords').innerHTML = ST_WORDS.map(x => `<span><i style="background:${x.color}"></i>${x.name}</span>`).join('');
  stackChart($('#chartWords'), list.map(d => ({ label: d.label,
    parts: [{ value: d.words - d.fresh, color: ST_WORDS[0].color }, { value: d.fresh, color: ST_WORDS[1].color }],
    tip: stTip(d.title, [[ST_WORDS[1].color, 'новых', d.fresh], [ST_WORDS[0].color, 'повторено', d.words - d.fresh], ['', 'ответов', d.answers]]) })));
  $('#hBecame').textContent = 'Стали выученными ' + by;
  if (sum('became')) stackChart($('#chartBecame'), list.map(d => ({ label: d.label, parts: [{ value: d.became, color: 'var(--s6)' }], tip: stTip(d.title, [['', 'стали выученными', d.became]]) })));
  else $('#chartBecame').innerHTML = '<p class="muted">За этот период новых выученных слов нет.</p>';
  lineChart($('#chartLearned'), list.map(d => ({ label: d.label, value: d.learned, tip: stTip(d.title, [['', 'выучено всего', d.learned]]) })), 'var(--s6)');
  $('#hAcc').textContent = `Точность ${by}, %`;
  lineChart($('#chartAcc'), list.map(d => ({ label: d.label, value: acc(d), tip: stTip(d.title, [['', 'верно с первого раза', acc(d) === null ? '—' : acc(d) + '%']]) })),
    'var(--s7)', { fixed: { step: 25, top: 100 } });
  if (st.forecast.some(f => f.count)) stackChart($('#chartForecast'), st.forecast.map((f, i) => ({ label: i ? `${WD[new Date(f.day + 'T00:00').getDay()]} ${fmtDay(f.day)}` : 'сегодня',
    parts: [{ value: f.count, color: 'var(--s1)' }], tip: stTip(i ? fmtDay(f.day) : 'Сегодня', [['', 'слов по расписанию', f.count]]) })));
  else $('#chartForecast').innerHTML = '<p class="muted">На ближайшую неделю повторений нет.</p>';

  $('#modeTable').innerHTML = st.modes.length ? '<thead><tr><th>Режим</th><th>Ответов</th><th>Точность</th><th>Время</th><th>На один ответ</th></tr></thead><tbody>' +
    st.modes.map(m => `<tr><td>${modeName(m.mode)}</td><td>${m.answers}</td><td>${m.firsts ? `<span class="acc-bar"><i style="width:${acc(m)}%"></i></span>${acc(m)}%` : '—'}</td>
      <td>${m.seconds ? fmtDur(m.seconds) : '—'}</td><td>${m.seconds ? Math.max(1, Math.round(m.seconds / m.answers)) + ' с' : '—'}</td></tr>`).join('') + '</tbody>'
    : '<tr><td class="muted">За этот период тренировок не было.</td></tr>';

  const rows = st.daily.filter(d => d.words || sumVals(d.time)).reverse();
  $('#dayTable').innerHTML = rows.length ? '<thead><tr><th>День</th><th>Время (всё вместе)</th><th>Повторено</th><th>Новых</th><th>Стали выученными</th><th>Точность</th></tr></thead><tbody>' +
    rows.map(d => `<tr><td>${fmtDay(d.day)}</td><td>${sumVals(d.time) ? fmtDur(sumVals(d.time)) : '—'}</td><td>${d.words - d.fresh}</td><td>${d.fresh}</td><td>${d.became}</td><td>${acc(d) === null ? '—' : acc(d) + '%'}</td></tr>`).join('') + '</tbody>'
    : '<tr><td class="muted">За этот период занятий не было.</td></tr>';
}

// ширина окна изменилась — перерисовать графики под неё
window.addEventListener('resize', () => {
  clearTimeout(ST.timer);
  ST.timer = setTimeout(() => { if (S.tab === 'stats' && ST.data && ST.width !== window.innerWidth) { ST.width = window.innerWidth; renderStats(); renderPathMap(); } }, 200);
});
