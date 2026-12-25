'use strict';
/* =====================================================================
   MathVocab — раздел «Английский»: вкладка «📖 Чтение».
   Статьи B2 лежат в static/reading/index.json и static/reading/articles/<id>.json.
   Слова из глоссария подсвечены: нажмите — перевод, озвучка, «в карточки».
   Прочитанное и результаты вопросов хранятся в localStorage (mv_reading).
   Использует утилиты из app.js: $, $$, esc, api, toast, store, speak, stopSpeech.
   ===================================================================== */

const RD = { index: null, topic: '', article: null, picks: {}, checked: false };

async function loadReading() {
  if (DECK !== 'en') { showTab('home'); return; }
  if (RD.article) return;
  try {
    if (!RD.index) {
      const r = await fetch('/static/reading/index.json', { cache: 'no-store' });
      RD.index = r.ok ? await r.json() : [];
    }
  } catch (e) { RD.index = []; }
  if (!RD.synced && RD.index && RD.index.length) {
    RD.synced = true;
    const st = readState();
    syncReadDone(Object.keys(st).filter(id => st[id] && st[id].done), true);
  }
  renderReadingList();
}

const readState = () => store.get('reading', {});
// 1.9.5: свои картинки тем вместо эмодзи (static/icons/topic_*.jpg); новая тема без картинки — эмодзи
const RD_TOPIC_ICON = {
  'Learning': 'topic_learning', 'Puzzles': 'topic_puzzles', 'AI': 'topic_ai', 'Powerlifting': 'topic_powerlifting',
  'Fantasy': 'topic_fantasy', 'Maths': 'topic_maths', 'Video games': 'topic_games', 'Science': 'topic_science',
  'Space': 'topic_space', 'History of maths': 'topic_maths_history', 'Chess': 'topic_chess', 'Robotics': 'topic_robotics',
  'Psychology of learning': 'topic_learning_psy', 'Sports science': 'topic_sport_food', 'Travel': 'topic_travel',
  'History of science': 'topic_science_history', 'TV series': 'topic_tv', 'Manga': 'topic_manga',
};
function rdTopicIco(topic, emoji, cls = '') {
  const n = RD_TOPIC_ICON[topic];
  return n ? IC(n, cls) : esc(emoji || '');
}

function setReadState(id, v) { const s = readState(); s[id] = { ...(s[id] || {}), ...v }; store.set('reading', s); }
/** Прочитанные статьи сообщаем серверу — для достижений «Чтения». */
function syncReadDone(ids, silent = false) {
  const items = ids.map(id => ({ id, topic: ((RD.index || []).find(a => a.id === id) || {}).topic || '' }));
  if (!items.length) return;
  api('course/reading-done', 'POST', { items })
    .then(r => { if (!silent || (r.new_achievements || []).length) showAchievements(r.new_achievements); })
    .catch(() => {});
}

function renderReadingList() {
  const box = $('#readingBox');
  const list = RD.index || [];
  if (!list.length) {
    box.innerHTML = '<div class="card"><h3>' + IC('reading') + ' Чтение</h3><p class="muted">Статьи скоро появятся.</p></div>';
    return;
  }
  const st = readState();
  const topics = [];
  list.forEach(a => { if (!topics.some(t => t.topic === a.topic)) topics.push({ topic: a.topic, ru: a.topicRu || a.topic, emoji: a.emoji || '' }); });
  const isDone = a => !!(st[a.id] && st[a.id].done);
  const readN = list.filter(isDone).length;
  const pct = Math.round(readN / list.length * 100);
  const byTopic = list.filter(a => !RD.topic || a.topic === RD.topic);
  const shown = byTopic.filter(a => !RD.show || (RD.show === 'done' ? isDone(a) : !isDone(a)));
  const tDone = t => { const all = list.filter(a => a.topic === t); return all.length && all.every(isDone); };
  const cheer = pct >= 100 ? '🏆 Все статьи прочитаны!' : pct >= 75 ? 'Финишная прямая!' : pct >= 50 ? 'Больше половины позади!'
    : pct >= 25 ? 'Хороший темп — продолжайте!' : readN ? 'Начало положено!' : 'Откройте первую статью — шкала начнёт заполняться.';
  box.innerHTML = `
    <div class="card">
      <h3>${IC('reading')} Чтение B2</h3>
      <div class="rd-progress ${pct >= 100 ? 'full' : ''}">
        <div class="rd-pnum"><b>${pct}%</b><span class="muted small">прочитано ${readN} из ${list.length}</span></div>
        <div class="bar big rd-pbar"><div style="width:${pct}%"></div>
          ${list.map((_, i) => i ? `<i style="left:${(i / list.length * 100).toFixed(2)}%"></i>` : '').join('')}</div>
        <div class="rd-cheer small">${cheer}</div>
      </div>
      <p class="muted small">Короткие статьи на интересные темы. Нажимайте на подсвеченные слова — перевод, озвучка и «в карточки». Любое другое слово или фразу можно выделить и тоже добавить в карточки. В конце — несколько вопросов.</p>
      <div class="rd-topics">
        <button class="rd-topic ${RD.topic ? '' : 'on'}" data-t="">Все</button>
        ${topics.map(t => `<button class="rd-topic ${RD.topic === t.topic ? 'on' : ''} ${tDone(t.topic) ? 'tdone' : ''}" data-t="${esc(t.topic)}">${rdTopicIco(t.topic, t.emoji)} ${esc(t.ru)}${tDone(t.topic) ? ' ✔' : ''}</button>`).join('')}
      </div>
      <div class="rd-show">
        ${[['', 'Все статьи'], ['new', `Непрочитанные · ${list.length - readN}`], ['done', `Прочитанные · ${readN}`]].map(([k, l]) =>
          `<button class="rd-sbtn ${(RD.show || '') === k ? 'on' : ''}" data-s="${k}">${l}</button>`).join('')}
      </div>
    </div>
    ${shown.length ? '' : `<p class="muted rd-empty">${RD.show === 'done' ? 'Здесь пока нет прочитанных статей.' : 'Все статьи здесь прочитаны 🎉'}</p>`}
    <div class="rd-grid">${shown.map(a => {
      const s = st[a.id] || {};
      const hue = [...String(a.topic || '')].reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) % 360, 7);
      const nMine = (s.mine || []).length;
      return `<button class="rd-card ${s.done ? 'done' : ''}" style="--tc: hsl(${hue} 70% 55%)" data-id="${esc(a.id)}">
        ${s.done ? `<span class="rd-badge">✔ Прочитано${s.score ? ` · ${esc(s.score)}` : ''}</span>` : '<span class="rd-badge new">Новая</span>'}
        <div class="rd-emoji">${RD_TOPIC_ICON[a.topic] ? rdTopicIco(a.topic, '', 'rd-ico') : esc(a.emoji || '📄')}</div>
        <div class="rd-title">${esc(a.title)}</div>
        ${a.intro ? `<div class="muted small">${esc(a.intro)}</div>` : ''}
        <div class="rd-meta muted small">${esc(a.topicRu || a.topic)} · ${a.minutes || Math.ceil((a.words || 300) / 150)} мин${nMine ? ` · ${IC('add_cards')} ${nMine} в карточках` : ''}</div>
      </button>`;
    }).join('')}</div>`;
  $$('.rd-sbtn', box).forEach(b => b.onclick = () => { RD.show = b.dataset.s; renderReadingList(); });
  $$('.rd-topic', box).forEach(b => b.onclick = () => { RD.topic = b.dataset.t; renderReadingList(); });
  $$('.rd-card', box).forEach(b => b.onclick = () => openArticle(b.dataset.id));
}

async function openArticle(id) {
  let a;
  try {
    const r = await fetch(`/static/reading/articles/${encodeURIComponent(id)}.json`, { cache: 'no-store' });
    if (!r.ok) throw new Error('Статья не найдена');
    a = await r.json();
  } catch (e) { toast(esc(e.message), 'err'); return; }
  Object.assign(RD, { article: a, picks: {}, checked: false });
  renderArticle();
  window.scrollTo(0, 0);
}

function closeArticle() {
  stopSpeech();
  RD.article = null;
  $('#rdPop') && $('#rdPop').remove();
  hideSelBtn();
  renderReadingList();
  window.scrollTo(0, 0);
}

/** Абзац → HTML с подсвеченными словами глоссария (самые длинные совпадения первыми, без пересечений). */
function glossHtml(text, glossary, mine = []) {
  const ranges = mine.map(m => [m.s, m.e, -1, m]);   // 1.9.6: слова, которые вы сами добавили в карточки
  const lower = text.toLowerCase();
  const forms = [];
  glossary.forEach((g, gi) => [...new Set([g.term, g.lemma, ...(g.match || [])])].forEach(f => f && forms.push({ f: f.toLowerCase(), gi })));
  forms.sort((x, y) => y.f.length - x.f.length);
  const isWord = ch => /[a-z0-9'’-]/i.test(ch || '');
  for (const { f, gi } of forms) {
    let from = 0, at;
    while ((at = lower.indexOf(f, from)) >= 0) {
      const end = at + f.length;
      from = at + 1;
      if (isWord(lower[at - 1]) || isWord(lower[end])) continue;
      if (ranges.some(r => at < r[1] && end > r[0])) continue;
      ranges.push([at, end, gi]);
    }
  }
  ranges.sort((x, y) => x[0] - y[0]);
  let out = '', pos = 0;
  for (const [s, e, gi, m] of ranges) {
    out += esc(text.slice(pos, s)) + (gi < 0
      ? `<mark class="rd-mine" title="${esc(m.term + ' — ' + m.translation)}">${esc(text.slice(s, e))}</mark>`
      : `<span class="gl" data-g="${gi}">${esc(text.slice(s, e))}</span>`);
    pos = e;
  }
  return out + esc(text.slice(pos));
}

function renderArticle() {
  const a = RD.article;
  const gl = a.glossary || [];
  const paras = String(a.text || '').split(/\n\s*\n/).filter(p => p.trim());
  const box = $('#readingBox');
  box.innerHTML = `
    <div class="c-player">
      <div class="c-phead">
        <button class="btn small ghost" id="rdBack">← Все статьи</button>
        <div class="c-ptitle"><span class="muted small">${rdTopicIco(a.topic, a.emoji)} ${esc(a.topicRu || a.topic || '')} · ${a.words || ''} слов · ${a.minutes || ''} мин</span></div>
      </div>
      <div class="card rd-article">
        <h2>${esc(a.title)} <button class="say" type="button" data-say="${esc(a.title)}">${IC('speaker')}</button></h2>
        <div class="c-listen">
          <button class="btn" id="rdPlay">▶ Слушать всю статью</button>
          <button class="btn ghost" id="rdStop">■ Стоп</button>
          <span class="muted small">Подсвеченные слова — нажмите, чтобы увидеть перевод. Любое слово или фразу — выделите<span class="kb"> мышью (или дважды щёлкните по слову)</span>, чтобы добавить в карточки.</span>
        </div>
        <div class="rd-text">${paras.map((p, pi) => `<p data-p="${pi}">${glossHtml(p, gl, mineIn(a.id, pi))} <button class="say" type="button" data-say="${esc(p)}" title="Прочитать абзац">${IC('speaker')}</button></p>`).join('')}</div>
      </div>
      ${gl.length ? `<div class="card">
        <h3>Слова из статьи <span class="muted small">${gl.length}</span></h3>
        <div class="rd-gloss">${gl.map((g, i) => `<button class="rd-gitem" data-g="${i}"><b>${esc(g.lemma || g.term)}</b> — ${esc(g.translation)}</button>`).join('')}</div>
        <button class="btn" id="rdAddAll">${IC('add_cards')} Добавить все слова в карточки</button>
      </div>` : ''}
      ${(a.questions || []).length ? `<div class="card">
        <h3>Вопросы</h3>
        <ol class="c-items">${a.questions.map((q, i) => `
          <li class="c-item" data-i="${i}"><div class="c-q">${esc(q.q)}</div>
            <div class="c-opts col">${q.options.map((o, k) => `<button class="c-opt" data-k="${k}">${esc(o)}</button>`).join('')}</div>
            <div class="c-fb"></div></li>`).join('')}</ol>
        <div class="c-actions"><button class="btn primary big" id="rdCheck">Проверить</button></div>
      </div>` : ''}
    </div>`;
  $('#rdBack').onclick = closeArticle;
  $('#rdPlay').onclick = () => speak(paras.join('\n'));
  $('#rdStop').onclick = () => stopSpeech();
  bindGl(box);
  const addAll = $('#rdAddAll');
  if (addAll) addAll.onclick = () => addGlossCards(gl.map((_, i) => i));
  $$('.c-item', box).forEach(li => $$('.c-opt', li).forEach(b => b.onclick = () => {
    if (RD.checked) return;
    RD.picks[li.dataset.i] = +b.dataset.k;
    $$('.c-opt', li).forEach(x => x.classList.toggle('sel', x === b));
  }));
  const chk = $('#rdCheck');
  if (chk) chk.onclick = checkArticle;
  else setReadState(a.id, { done: true, at: new Date().toISOString() });
  syncReadDone([a.id]);
}

function checkArticle() {
  const a = RD.article;
  const qs = a.questions || [];
  if (Object.keys(RD.picks).length < qs.length && !RD._warned) { RD._warned = true; toast('Ответьте на все вопросы (или нажмите «Проверить» ещё раз)'); return; }
  RD._warned = false;
  RD.checked = true;
  let ok = 0;
  qs.forEach((q, i) => {
    const li = $(`#readingBox .c-item[data-i="${i}"]`);
    const good = RD.picks[i] === q.answer;
    if (good) ok++;
    $$('.c-opt', li).forEach((x, k) => { x.disabled = true; x.classList.toggle('right', k === q.answer); x.classList.toggle('wrong', k === RD.picks[i] && !good); });
    li.classList.add(good ? 'is-ok' : 'is-bad');
    $('.c-fb', li).innerHTML = q.explain ? `<div class="c-explain">${IC('hint')} ${esc(q.explain)}</div>` : '';
  });
  if (qs.length && typeof playSfx === 'function') playSfx(ok === qs.length ? 'ok' : 'bad');   // 1.9.19: звук как в тренировках
  setReadState(a.id, { done: true, score: `${ok}/${qs.length}`, at: new Date().toISOString() });
  syncReadDone([a.id]);
  $('#rdCheck').replaceWith(Object.assign(document.createElement('div'), {
    className: 'rd-result', innerHTML: `Верно <b>${ok} из ${qs.length}</b>. <button class="btn" id="rdBack2">← К статьям</button>`,
  }));
  $('#rdBack2').onclick = closeArticle;
}

/* 1.9.18: окошко с переводом открывается рядом со словом/фразой (под ним, а у нижнего края — над ним),
   прокручивается вместе с текстом и не вылезает за края окна. */
function anchorRect(el) {
  const rs = el && el.getClientRects ? [...el.getClientRects()] : [];
  return rs.length ? rs[0] : el.getBoundingClientRect();   // фраза на двух строках — по первой строке
}
function placePop(pop, rect) {
  if (!rect) return;
  pop.classList.add('rd-anchored');
  pop._up = null;
  pop._rect = { left: rect.left + scrollX, top: rect.top + scrollY, bottom: rect.bottom + scrollY, width: rect.width };
  const place = () => {
    if (!pop.isConnected || !pop._rect) return;
    const r = pop._rect, gap = 8, m = 10, vw = document.documentElement.clientWidth, vh = window.innerHeight;
    const top = r.top - scrollY, bottom = r.bottom - scrollY;
    pop.style.maxHeight = '';
    const h = pop.offsetHeight, w = pop.offsetWidth;
    const below = vh - bottom - gap - m, above = top - gap - m;
    const up = pop._up != null ? pop._up : (pop._up = h > below && above > below);   // сторону не меняем, пока окно открыто
    const room = up ? above : below;
    if (h > room) pop.style.maxHeight = Math.max(160, room) + 'px';
    const hh = Math.min(h, Math.max(160, room));
    let y = up ? top - gap - hh : bottom + gap;
    y = Math.max(m, Math.min(vh - m - hh, y));
    let x = r.left - scrollX;
    x = Math.max(m, Math.min(vw - m - w, x));
    pop.style.left = (x + scrollX) + 'px';
    pop.style.top = (y + scrollY) + 'px';
    pop.classList.toggle('rd-up', up);
  };
  place();
  if (pop._ro) pop._ro.disconnect();
  let last = pop.offsetHeight;
  pop._ro = new ResizeObserver(() => { if (pop.offsetHeight !== last) { last = pop.offsetHeight; place(); } });
  pop._ro.observe(pop);
  pop._place = place;
}
window.addEventListener('resize', () => { const p = $('#rdPop'); if (p && p._place) p._place(); });

function showGloss(i, anchor) {
  const g = RD.article.glossary[i];
  if (!g) return;
  let pop = $('#rdPop');
  if (!pop) { pop = document.createElement('div'); pop.id = 'rdPop'; pop.className = 'rd-pop'; document.body.appendChild(pop); }
  pop.innerHTML = `
    <div class="rd-pop-head"><b>${esc(g.lemma || g.term)}</b> <button class="say" type="button" data-say="${esc(g.term)}">${IC('speaker')}</button>
      <button class="rd-x" title="Закрыть">✕</button></div>
    <div class="rd-pop-tr">${esc(g.translation)}</div>
    ${g.definition ? `<div class="muted small">${IC('reading')} ${esc(g.definition)}</div>` : ''}
    ${g.example && g.example.en ? `<div class="rd-pop-ex">${esc(g.example.en)} <button class="say" type="button" data-say="${esc(g.example.en)}">${IC('speaker')}</button>
      ${g.example.ru ? `<div class="muted small">${esc(g.example.ru)}</div>` : ''}</div>` : ''}
    <button class="btn small" id="rdAddOne">${IC('add_cards')} В карточки</button>`;
  $('.rd-x', pop).onclick = () => pop.remove();
  $('#rdAddOne').onclick = () => addGlossCards([i]);
  placePop(pop, anchor && anchorRect(anchor));
  speak(g.term);
}
document.addEventListener('click', e => {
  const pop = $('#rdPop');
  if (pop && !pop.contains(e.target) && !e.target.closest('.gl, .rd-gitem, .rd-mine, #rdSelBtn') && !pop.classList.contains('rd-addform')) pop.remove();
});

async function addGlossCards(idx) {
  const a = RD.article;
  // 1.11.2: карточка — в словарной форме (learn by heart, а не learned them by heart), если она находится
  //   в примере (иначе «Вставь пропущенное» не сработает); форма из текста — в «Тоже верно».
  const dictForm = g => (g.lemma && g.example && g.example.en && typeof findTerm === 'function' && findTerm(g.example.en, g.lemma)) ? g.lemma : g.term;
  const words = idx.map(i => a.glossary[i]).filter(Boolean).map(g => ({
    term: dictForm(g), translation: g.translation, definition: g.definition || '',
    examples: g.example && g.example.en ? [{ en: g.example.en, ru: g.example.ru || '' }] : [],
    alternatives: dictForm(g) !== g.term ? [g.term] : [],
    tags: ['EN Reading', a.topicRu || a.topic || 'Reading'],
  }));
  try {
    const r = await api('import-json', 'POST', { text: JSON.stringify({ words }), dry_run: false });
    const added = (r.added || []).length;
    toast(added ? `${IC('add_cards')} Добавлено в карточки: ${added}` : 'Эти слова уже есть в карточках', 'ok');
  } catch (e) { toast(esc(e.message), 'err'); }
}

/* =====================================================================
   1.9.6: выделите мышью любое слово или фразу в статье → «🃏 В карточки».
   Карточка заполняется сама: предложение из статьи как пример, перевод слова
   в этом контексте, словарная форма, определение и перевод предложения
   (через Gemini/Claude из Настроек; без ключа перевод вписывается вручную).
   Добавленные слова подсвечиваются в тексте (localStorage mv_reading[id].mine).
   ===================================================================== */
const mineIn = (id, pi) => ((readState()[id] || {}).mine || []).filter(m => m.p === pi);
const rdParas = a => String(a.text || '').split(/\n\s*\n/).filter(p => p.trim());
const isWordCh = ch => /[A-Za-z0-9'’-]/.test(ch || '');

function bindGl(root) {
  $$('.gl, .rd-gitem', root).forEach(el => el.onclick = e => {
    e.stopPropagation();
    if (el.classList.contains('gl') && selInfo()) return;   // выделяли мышью — это не нажатие
    showGloss(+el.dataset.g, el);
  });
  $$('.rd-mine', root).forEach(el => el.onclick = e => { if (!selInfo()) { e.stopPropagation(); showMine(el); } });
}

/** Что выделено в тексте статьи: абзац, границы (до целых слов), предложение вокруг. */
function selInfo() {
  const a = RD.article;
  const sel = window.getSelection && window.getSelection();
  if (!a || !sel || sel.isCollapsed || !sel.rangeCount) return null;
  const r = sel.getRangeAt(0);
  const paraOf = n => { const el = n && (n.nodeType === 1 ? n : n.parentElement); return el && el.closest('.rd-text p[data-p]'); };
  const pEl = paraOf(r.startContainer);
  if (!pEl || pEl !== paraOf(r.endContainer)) return null;
  const pi = +pEl.dataset.p, text = rdParas(a)[pi];
  if (!text) return null;
  const pre = document.createRange();
  pre.setStart(pEl, 0); pre.setEnd(r.startContainer, r.startOffset);
  let s = pre.toString().length, e = Math.min(text.length, s + r.toString().length);
  while (s > 0 && isWordCh(text[s]) && isWordCh(text[s - 1])) s--;          // до начала слова
  while (e < text.length && isWordCh(text[e - 1]) && isWordCh(text[e])) e++;  // до конца слова
  while (s < e && !/[A-Za-z0-9]/.test(text[s])) s++;                         // без пробелов и знаков по краям
  while (e > s && !/[A-Za-z0-9]/.test(text[e - 1])) e--;
  if (e <= s) return null;
  const raw = text.slice(s, e);
  if (raw.length > 80 || raw.split(/\s+/).length > 8) return { tooLong: true };
  const sents = (a.sentences || []).filter(x => x[0] === pi && x[1] < e && x[2] > s);
  const ss = sents.length ? Math.min(...sents.map(x => x[1])) : 0;
  const se = sents.length ? Math.max(...sents.map(x => x[2])) : text.length;
  let term = raw;
  // первое слово предложения пишем с маленькой буквы, если это не имя (имя встречается с большой и внутри предложения)
  if (s === ss && /^[A-Z][a-z]/.test(term)) {
    const w = term.split(/[\s’'-]/)[0];
    if (!new RegExp(`[a-z,;:)]\\s+${w}\\b`).test(a.text)) term = term[0].toLowerCase() + term.slice(1);
  }
  return { pi, s, e, raw, term, sentence: text.slice(ss, se), ts: s - ss };
}

function hideSelBtn() { const b = $('#rdSelBtn'); if (b) b.remove(); }
function showSelBtn() {
  hideSelBtn();
  const info = selInfo();
  if (!info) return;
  const rect = window.getSelection().getRangeAt(0).getBoundingClientRect();
  const b = document.createElement('button');
  b.id = 'rdSelBtn'; b.type = 'button'; b.className = 'btn small primary rd-selbtn';
  b.innerHTML = info.tooLong ? 'Слишком длинно — до 8 слов' : `${IC('add_cards')} В карточки: <b>${esc(info.term.length > 30 ? info.term.slice(0, 28) + '…' : info.term)}</b>`;
  b.disabled = !!info.tooLong;
  b.style.left = Math.max(8, Math.min(window.innerWidth - 300, rect.left)) + 'px';
  b.style.top = (rect.bottom + 8 > window.innerHeight - 50 ? rect.top - 44 : rect.bottom + 8) + 'px';
  b.onmousedown = ev => ev.preventDefault();   // не сбрасывать выделение
  info.rect = rect;
  b.onclick = ev => { ev.stopPropagation(); hideSelBtn(); openAddForm(info); };
  document.body.appendChild(b);
}
document.addEventListener('mouseup', e => {
  if (e.target.closest && e.target.closest('#rdSelBtn, #rdPop')) return;
  if (!RD.article || !e.target.closest || !e.target.closest('.rd-text')) { hideSelBtn(); return; }
  setTimeout(showSelBtn, 0);
});
document.addEventListener('keyup', e => { if (RD.article && e.shiftKey && /Arrow/.test(e.key)) showSelBtn(); });
window.addEventListener('scroll', hideSelBtn, { passive: true });

async function rdAiStatus() {
  try { const st = await api('ai/status'); return st.configured && st.enabled ? st : null; } catch (_) { return null; }
}

/** Форма новой карточки: всё заполнено, но можно поправить перед добавлением. */
async function openAddForm(info) {
  const a = RD.article;
  const lc = info.term.toLowerCase();
  const g = (a.glossary || []).find(x => [x.term, x.lemma, ...(x.match || [])].some(f => f && f.toLowerCase() === lc));
  let pop = $('#rdPop');
  if (!pop) { pop = document.createElement('div'); pop.id = 'rdPop'; document.body.appendChild(pop); }
  pop.className = 'rd-pop rd-addform';
  const sentHtml = esc(info.sentence.slice(0, info.ts)) + '<b>' + esc(info.raw) + '</b>' + esc(info.sentence.slice(info.ts + info.raw.length));
  pop.innerHTML = `
    <div class="rd-pop-head"><b>${IC('add_cards')} Новая карточка</b><button class="rd-x" title="Закрыть (Esc)">✕</button></div>
    <label class="rd-f">Слово или фраза
      <span class="rd-frow"><input id="rdfTerm" value="${esc(info.term)}"><button class="say" type="button" data-say="${esc(info.term)}">${IC('speaker')}</button></span></label>
    <div id="rdfLemma" class="small"></div>
    <label class="rd-f">Перевод<input id="rdfTr" value="${esc(g ? g.translation : '')}" placeholder="перевод появится сам…"></label>
    <label class="rd-f">Определение (англ.)<input id="rdfDef" value="${esc(g ? g.definition || '' : '')}"></label>
    <div class="rd-f">Пример из статьи
      <div class="rd-pop-ex">${sentHtml} <button class="say" type="button" data-say="${esc(info.sentence)}">${IC('speaker')}</button></div></div>
    <label class="rd-f">Перевод примера<textarea id="rdfSru" rows="2"></textarea></label>
    <div id="rdfNote" class="muted small"></div>
    <div id="rdfStatus" class="muted small"></div>
    <div class="rd-frow"><button class="btn primary" id="rdfAdd">${IC('add_cards')} Добавить в карточки</button><button class="btn ghost" id="rdfCancel">Отмена</button></div>`;
  const close = () => { pop.remove(); document.removeEventListener('keydown', onKey); };
  const onKey = ev => { if (ev.key === 'Escape') { ev.preventDefault(); close(); } if (ev.key === 'Enter' && ev.ctrlKey) $('#rdfAdd').click(); };
  document.addEventListener('keydown', onKey);
  $('.rd-x', pop).onclick = close;
  $('#rdfCancel').onclick = close;
  const dirty = new Set();
  $$('input, textarea', pop).forEach(el => el.addEventListener('input', () => dirty.add(el.id)));
  const fill = (id, v) => { const el = $('#' + id); if (el && v && !dirty.has(id) && !el.value) el.value = v; };
  const status = $('#rdfStatus');
  let lemma = g && g.lemma && g.lemma.toLowerCase() !== lc ? g.lemma : '';
  const showLemma = () => {
    const t = $('#rdfTerm').value.trim().toLowerCase();
    const other = [lemma, info.term].find(f => f && f.toLowerCase() !== t);
    $('#rdfLemma').innerHTML = lemma && other
      ? `${other === lemma ? 'Словарная форма' : 'Как в тексте'}: <button class="rd-chip" id="rdfUseLemma" type="button">${esc(other)}</button> <span class="muted">— нажмите, чтобы учить в этой форме</span>` : '';
    const u = $('#rdfUseLemma');
    if (u) u.onclick = () => { $('#rdfTerm').value = other; dirty.add('rdfTerm'); showLemma(); };
  };
  showLemma();
  $('#rdfTerm').addEventListener('input', showLemma);
  $('#rdfAdd').onclick = () => addMine(info, { lemma, g, close });
  placePop(pop, info.rect);
  speak(info.term);
  setTimeout(() => $('#rdfTr') && !$('#rdfTr').value && $('#rdfTr').focus(), 50);

  const st = await rdAiStatus();
  if (!pop.isConnected) return;
  if (!st) {
    status.innerHTML = g ? '' : `Перевод впишите сами. Если в Настройках («Проверка предложений») указан ключ Gemini, перевод, словарная форма и перевод примера подставятся сами.`;
    return;
  }
  status.textContent = `⏳ ${st.provider_name} переводит…`;
  try {
    const r = await api('ai/lookup', 'POST', { text: info.raw, sentence: info.sentence, title: a.title });
    if (!pop.isConnected) return;
    fill('rdfTr', r.translation); fill('rdfDef', r.definition); fill('rdfSru', r.sentence_ru);
    if (r.lemma && r.lemma.toLowerCase() !== lc) {
      lemma = r.lemma;
      // словарную форму ставим сразу, если «Вставь пропущенное» найдёт её в примере (prove → proved)
      if (!dirty.has('rdfTerm') && typeof findTerm === 'function' && findTerm(info.sentence, lemma)) $('#rdfTerm').value = lemma;
      showLemma();
    }
    if (r.note) $('#rdfNote').textContent = '💡 ' + r.note;
    status.textContent = `Заполнено: ${r.by || st.provider_name}${r.model ? ' · ' + r.model : ''}. Можно поправить перед добавлением.`;
  } catch (e) {
    if (pop.isConnected) status.innerHTML = `Не удалось перевести: ${esc(e.message)} Впишите перевод сами.`;
  }
}

async function addMine(info, { lemma, g, close }) {
  const a = RD.article;
  const term = $('#rdfTerm').value.trim(), translation = $('#rdfTr').value.trim();
  if (!term) { toast('Пустое слово', 'err'); return; }
  if (!translation) { toast('Впишите перевод', 'err'); $('#rdfTr').focus(); return; }
  const examples = [{ en: info.sentence, ru: $('#rdfSru').value.trim() }];
  if (g && g.example && g.example.en && g.example.en !== info.sentence) examples.push({ en: g.example.en, ru: g.example.ru || '' });
  const alts = [lemma, info.term].filter(x => x && x.toLowerCase() !== term.toLowerCase());
  const word = {
    term, translation, definition: $('#rdfDef').value.trim(), examples,
    alternatives: [...new Set(alts)],
    notes: [$('#rdfNote').textContent.replace(/^💡\s*/, ''), `Из статьи «${a.title}»`].filter(Boolean).join(' '),
    tags: ['EN Reading', a.topicRu || a.topic || 'Reading'],
  };
  const btn = $('#rdfAdd');
  btn.disabled = true;
  try {
    const r = await api('import-json', 'POST', { text: JSON.stringify({ words: [word] }), dry_run: false });
    if ((r.errors || []).length) throw new Error(r.errors[0]);
    toast((r.added || []).length ? `🃏 «${esc(term)}» — в карточках` : `«${esc(term)}» уже было в карточках — пример добавлен`, 'ok');
    const st = readState()[a.id] || {};
    const mine = (st.mine || []).filter(m => !(m.p === info.pi && m.s < info.e && m.e > info.s));
    mine.push({ p: info.pi, s: info.s, e: info.e, term, translation });
    setReadState(a.id, { mine });
    window.getSelection().removeAllRanges();
    close();
    redrawPara(info.pi);
  } catch (e) { btn.disabled = false; toast(esc(e.message), 'err'); }
}

function redrawPara(pi) {
  const a = RD.article, pEl = $(`#readingBox .rd-text p[data-p="${pi}"]`), p = rdParas(a)[pi];
  if (!pEl || !p) return;
  pEl.innerHTML = `${glossHtml(p, a.glossary || [], mineIn(a.id, pi))} <button class="say" type="button" data-say="${esc(p)}" title="Прочитать абзац">${IC('speaker')}</button>`;
  bindGl(pEl);
}

function showMine(el) {
  const a = RD.article, pi = +el.closest('p[data-p]').dataset.p;
  const pre = document.createRange();
  pre.setStart(el.closest('p[data-p]'), 0); pre.setEndBefore(el);
  const s = pre.toString().length;
  const m = mineIn(a.id, pi).find(x => x.s === s);
  if (!m) return;
  let pop = $('#rdPop');
  if (!pop) { pop = document.createElement('div'); pop.id = 'rdPop'; document.body.appendChild(pop); }
  pop.className = 'rd-pop';
  pop.innerHTML = `
    <div class="rd-pop-head"><b>${esc(m.term)}</b> <button class="say" type="button" data-say="${esc(m.term)}">${IC('speaker')}</button>
      <button class="rd-x" title="Закрыть">✕</button></div>
    <div class="rd-pop-tr">${esc(m.translation)}</div>
    <div class="muted small">${IC('add_cards')} Уже в ваших карточках (Английский).</div>
    <button class="btn small ghost" id="rdUnmark">Убрать подсветку</button>`;
  $('.rd-x', pop).onclick = () => pop.remove();
  $('#rdUnmark').onclick = () => {
    const st = readState()[a.id] || {};
    setReadState(a.id, { mine: (st.mine || []).filter(x => !(x.p === pi && x.s === s)) });
    pop.remove(); redrawPara(pi);
  };
  placePop(pop, anchorRect(el));
  speak(m.term);
}
