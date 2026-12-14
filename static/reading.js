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
  const shown = list.filter(a => !RD.topic || a.topic === RD.topic);
  const readN = list.filter(a => st[a.id] && st[a.id].done).length;
  box.innerHTML = `
    <div class="card">
      <h3>${IC('reading')} Чтение B2 <span class="muted small">прочитано ${readN} из ${list.length}</span></h3>
      <p class="muted small">Короткие статьи на интересные темы. Нажимайте на подсвеченные слова — перевод, озвучка и «в карточки». В конце — несколько вопросов.</p>
      <div class="rd-topics">
        <button class="rd-topic ${RD.topic ? '' : 'on'}" data-t="">Все</button>
        ${topics.map(t => `<button class="rd-topic ${RD.topic === t.topic ? 'on' : ''}" data-t="${esc(t.topic)}">${rdTopicIco(t.topic, t.emoji)} ${esc(t.ru)}</button>`).join('')}
      </div>
    </div>
    <div class="rd-grid">${shown.map(a => {
      const s = st[a.id] || {};
      const hue = [...String(a.topic || '')].reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) % 360, 7);
      return `<button class="rd-card ${s.done ? 'done' : ''}" style="--tc: hsl(${hue} 70% 55%)" data-id="${esc(a.id)}">
        <div class="rd-emoji">${RD_TOPIC_ICON[a.topic] ? rdTopicIco(a.topic, '', 'rd-ico') : esc(a.emoji || '📄')}</div>
        <div class="rd-title">${esc(a.title)}</div>
        ${a.intro ? `<div class="muted small">${esc(a.intro)}</div>` : ''}
        <div class="rd-meta muted small">${esc(a.topicRu || a.topic)} · ${a.minutes || Math.ceil((a.words || 300) / 150)} мин${s.done ? ` · ✔ ${s.score ?? ''}` : ''}</div>
      </button>`;
    }).join('')}</div>`;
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
  renderReadingList();
  window.scrollTo(0, 0);
}

/** Абзац → HTML с подсвеченными словами глоссария (самые длинные совпадения первыми, без пересечений). */
function glossHtml(text, glossary) {
  const ranges = [];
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
  for (const [s, e, gi] of ranges) {
    out += esc(text.slice(pos, s)) + `<span class="gl" data-g="${gi}">${esc(text.slice(s, e))}</span>`;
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
          <span class="muted small">Подсвеченные слова — нажмите, чтобы увидеть перевод.</span>
        </div>
        <div class="rd-text">${paras.map(p => `<p>${glossHtml(p, gl)} <button class="say" type="button" data-say="${esc(p)}" title="Прочитать абзац">${IC('speaker')}</button></p>`).join('')}</div>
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
  $$('.gl, .rd-gitem', box).forEach(el => el.onclick = e => { e.stopPropagation(); showGloss(+el.dataset.g, el); });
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
  setReadState(a.id, { done: true, score: `${ok}/${qs.length}`, at: new Date().toISOString() });
  syncReadDone([a.id]);
  $('#rdCheck').replaceWith(Object.assign(document.createElement('div'), {
    className: 'rd-result', innerHTML: `Верно <b>${ok} из ${qs.length}</b>. <button class="btn" id="rdBack2">← К статьям</button>`,
  }));
  $('#rdBack2').onclick = closeArticle;
}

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
  speak(g.term);
}
document.addEventListener('click', e => {
  const pop = $('#rdPop');
  if (pop && !pop.contains(e.target) && !e.target.closest('.gl, .rd-gitem')) pop.remove();
});

async function addGlossCards(idx) {
  const a = RD.article;
  const words = idx.map(i => a.glossary[i]).filter(Boolean).map(g => ({
    term: g.term, translation: g.translation, definition: g.definition || '',
    examples: g.example && g.example.en ? [{ en: g.example.en, ru: g.example.ru || '' }] : [],
    tags: ['EN Reading', a.topicRu || a.topic || 'Reading'],
  }));
  try {
    const r = await api('import-json', 'POST', { text: JSON.stringify({ words }), dry_run: false });
    const added = (r.added || []).length;
    toast(added ? `${IC('add_cards')} Добавлено в карточки: ${added}` : 'Эти слова уже есть в карточках', 'ok');
  } catch (e) { toast(esc(e.message), 'err'); }
}
