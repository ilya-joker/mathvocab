/* =====================================================================
   1.12.0: выделите мышью (или двойным щелчком) любое английское слово или фразу
   в любом месте раздела «Английский» — урок курса, вопросы к статье, текст
   аудирования, «Глаголы», карточка в тренировке, словарь — появится кнопка
   «В карточки». Форма та же, что в «Чтении» (1.9.6): предложение вокруг
   выделения становится примером, перевод слова в этом контексте, словарная
   форма, определение и перевод примера подставляет ИИ из Настроек
   (Gemini/Groq/Claude; без ключа перевод вписывается вручную).
   Перед добавлением всё видно и можно поправить. Слово уже в карточках —
   форма скажет об этом, а новый пример добавится к старой карточке.
   Текст статьи в «Чтении» обрабатывает reading.js (там свои подсветки).
   ===================================================================== */
(() => {
  const TAB_NAMES = {
    course: 'Курс', reading: 'Чтение', listening: 'Аудирование', six: '6 минут', irregular: 'Глаголы',
    home: 'Главная', train: 'Тренировка', dict: 'Словарь', stats: 'Статистика', settings: 'Настройки',
  };
  const SKIP = 'input, textarea, select, [contenteditable="true"], #nav, #deckSwitch, #modal, #rdPop, #rdSelBtn, #saSelBtn, .toast, #toasts';
  const isW = ch => /[A-Za-z0-9'’-]/.test(ch || '');
  const BLOCK = 'p, li, td, th, dd, dt, h1, h2, h3, h4, h5, blockquote, label, .card, .tab, div';

  /** Блок, внутри которого выделение: ближайший предок с «нормальным» текстом. */
  function blockOf(node) {
    let el = node && (node.nodeType === 1 ? node : node.parentElement);
    while (el && el !== document.body) {
      if (el.matches(BLOCK)) {
        const cs = getComputedStyle(el);
        if (!/^inline/.test(cs.display)) return el;
      }
      el = el.parentElement;
    }
    return null;
  }

  /** Предложение вокруг [s, e) в тексте блока. */
  function sentenceAround(text, s, e) {
    // границы: . ! ? … (и закрывающие кавычки) + пробел; перенос строки; «•»; табы
    const isEnd = i => {
      const ch = text[i];
      if (ch === '\n' || ch === '•' || ch === '\t') return true;
      if (!/[.!?…]/.test(ch)) return false;
      // десятичные числа и сокращения вида «e.g.», «Mr.» — не конец
      if (ch === '.' && /\d/.test(text[i - 1] || '') && /\d/.test(text[i + 1] || '')) return false;
      if (ch === '.' && /\b(e\.g|i\.e|Mr|Mrs|Ms|Dr|etc|vs|St|No)$/i.test(text.slice(Math.max(0, i - 4), i))) return false;
      let j = i + 1;
      while (j < text.length && /["'”’»)\]]/.test(text[j])) j++;
      return j >= text.length || /\s/.test(text[j]);
    };
    let a = s;
    while (a > 0 && !isEnd(a - 1)) a--;
    if (a > 0) { while (a < s && /["'”’»)\]]/.test(text[a])) a++; }
    let b = e;
    while (b < text.length && !isEnd(b)) b++;
    if (b < text.length && text[b] !== '\n' && text[b] !== '•' && text[b] !== '\t') {
      b++;
      while (b < text.length && /["'”’»)\]]/.test(text[b])) b++;
    }
    let sent = text.slice(a, b);
    const lead = sent.length - sent.trimStart().length;
    sent = sent.trim();
    // номера заданий и маркеры в начале: «3.», «b)», «—»
    const m = sent.match(/^(\(?[0-9a-h]{1,2}[.)]\s+|[-–—•]\s+)/i);
    let off = s - a - lead;
    if (m && m[0].length <= off) { sent = sent.slice(m[0].length); off -= m[0].length; }
    if (sent.length > 400) {   // длинный кусок без точек — берём окрестность
      const from = Math.max(0, off - 180);
      const cut = sent.slice(from, from + 380);
      return { sentence: cut.trim(), ts: off - from - (cut.length - cut.trimStart().length) };
    }
    return { sentence: sent, ts: off };
  }

  /** Что выделено: слово/фраза (до целых слов), предложение вокруг, откуда. */
  function selInfo() {
    if (typeof DECK === 'undefined' || DECK !== 'en') return null;
    const sel = window.getSelection && window.getSelection();
    if (!sel || sel.isCollapsed || !sel.rangeCount) return null;
    const r = sel.getRangeAt(0);
    const anc = r.commonAncestorContainer.nodeType === 1 ? r.commonAncestorContainer : r.commonAncestorContainer.parentElement;
    if (!anc || anc.closest(SKIP) || !anc.closest('main, .tab, #app, body')) return null;
    if (anc.closest('.rd-text') && typeof RD !== 'undefined' && RD.article) return null;   // текст статьи — у reading.js
    const blk = blockOf(anc);
    if (!blk) return null;
    const text = blk.textContent || '';
    const pre = document.createRange();
    try { pre.setStart(blk, 0); pre.setEnd(r.startContainer, r.startOffset); } catch (_) { return null; }
    let s = pre.toString().length, e = Math.min(text.length, s + r.toString().length);
    while (s > 0 && isW(text[s]) && isW(text[s - 1])) s--;
    while (e < text.length && isW(text[e - 1]) && isW(text[e])) e++;
    while (s < e && !/[A-Za-z0-9]/.test(text[s])) s++;
    while (e > s && !/[A-Za-z0-9]/.test(text[e - 1])) e--;
    if (e <= s) return null;
    const raw = text.slice(s, e).replace(/\s+/g, ' ');
    if (!/[A-Za-z]{2}/.test(raw) || /[А-Яа-яЁё]/.test(raw)) return null;   // только английское
    if (raw.length > 80 || raw.split(' ').length > 8) return { tooLong: true };
    let { sentence, ts } = sentenceAround(text, s, e);
    // объяснение по-русски с английским примером внутри — берём только английский кусок вокруг выделения
    if (/[А-Яа-яЁё]/.test(sentence) && ts >= 0) {
      let a = ts, z = ts + raw.length;
      while (a > 0 && !/[А-Яа-яЁё«»—:]/.test(sentence[a - 1])) a--;
      while (z < sentence.length && !/[А-Яа-яЁё«»—(]/.test(sentence[z])) z++;
      const part = sentence.slice(a, z);
      const t = part.replace(/^[\s,;.)\]*"']+/, '').replace(/[\s,;(\["']+$/, '');
      const off = part.indexOf(t);
      ts = ts - a - off; sentence = t;
    }
    const at = sentence.slice(ts, ts + raw.length) === raw ? ts : sentence.indexOf(raw);
    let term = raw;
    // первое слово предложения — с маленькой буквы (кроме I и имён, которые встречаются с большой внутри текста)
    if (at === 0 && /^[A-Z][a-z]/.test(term)) {
      const w = term.split(/[\s’'-]/)[0];
      if (!new RegExp(`[a-z,;:)]\\s+${w}\\b`).test(text)) term = term[0].toLowerCase() + term.slice(1);
    }
    return { raw, term, sentence: sentence || raw, ts: at, source: sourceOf(blk), rect: r.getBoundingClientRect() };
  }

  /** «Курс — Урок 5 …», «Аудирование — Railway museum» */
  function sourceOf(blk) {
    const tab = typeof S !== 'undefined' ? S.tab : '';
    const name = TAB_NAMES[tab] || 'Английский';
    const root = blk.closest('.tab') || document;
    // ближайший заголовок выше выделения (урок, запись, статья)
    const before = sel => [...root.querySelectorAll(sel)].filter(x => x.offsetParent !== null && x.textContent.trim() &&
      (x.contains(blk) || (x.compareDocumentPosition(blk) & Node.DOCUMENT_POSITION_FOLLOWING)));
    const major = before('h1, h2, .c-ptitle b, .rd-title'), minor = before('h3');
    const h = major[major.length - 1] || minor[minor.length - 1];
    const title = h ? h.textContent.replace(/\s+/g, ' ').trim().slice(0, 80) : '';
    return { tab, name, title, label: title && !title.includes(name) ? `${name} — ${title}` : name };
  }

  const hideBtn = () => { const b = document.getElementById('saSelBtn'); if (b) b.remove(); };
  function showBtn() {
    hideBtn();
    const info = selInfo();
    if (!info) return;
    const rect = info.rect || window.getSelection().getRangeAt(0).getBoundingClientRect();
    const b = document.createElement('button');
    b.id = 'saSelBtn'; b.type = 'button'; b.className = 'btn small primary rd-selbtn';
    b.innerHTML = info.tooLong ? 'Слишком длинно — до 8 слов'
      : `${IC('add_cards')} В карточки: <b>${esc(info.term.length > 30 ? info.term.slice(0, 28) + '…' : info.term)}</b>`;
    b.disabled = !!info.tooLong;
    b.style.left = Math.max(8, Math.min(window.innerWidth - 300, rect.left)) + 'px';
    b.style.top = (rect.bottom + 8 > window.innerHeight - 50 ? rect.top - 44 : rect.bottom + 8) + 'px';
    b.onmousedown = ev => ev.preventDefault();   // не сбрасывать выделение
    b.onclick = ev => { ev.stopPropagation(); hideBtn(); openForm(info); };
    document.body.appendChild(b);
  }
  document.addEventListener('mouseup', e => {
    if (e.target.closest && e.target.closest('#saSelBtn, #rdPop')) return;
    hideBtn();
    if (e.button !== 0) return;
    setTimeout(showBtn, 0);
  });
  document.addEventListener('keyup', e => { if (e.shiftKey && /Arrow/.test(e.key)) showBtn(); });
  document.addEventListener('mousedown', e => { if (!(e.target.closest && e.target.closest('#saSelBtn'))) hideBtn(); });
  window.addEventListener('scroll', hideBtn, { passive: true, capture: true });

  let WORDS = null;   // кэш карточек английского — чтобы сказать «уже есть»
  async function existing(term) {
    try { if (!WORDS) WORDS = (await api('words')).words || []; } catch (_) { return null; }
    const lc = term.toLowerCase();
    return WORDS.find(w => [w.term, ...(w.alternatives || [])].some(f => f && String(f).toLowerCase() === lc)) || null;
  }

  async function aiReady() {
    try { const st = await api('ai/status'); return st.configured && st.enabled ? st : null; } catch (_) { return null; }
  }

  /* Пока форма открыта, клавиши не уходят в тренировку/урок (Пробел, Enter, Esc у них свои). */
  let FORM = null;
  window.addEventListener('keydown', e => {
    if (!FORM || !FORM.pop.isConnected) return;
    const inside = e.target && e.target.closest && e.target.closest('#rdPop');
    if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); FORM.close(); return; }
    if (e.key === 'Enter' && e.ctrlKey) { e.preventDefault(); e.stopImmediatePropagation(); FORM.add(); return; }
    if (inside) e.stopImmediatePropagation();
  }, true);

  async function openForm(info) {
    const lc = info.term.toLowerCase();
    const old = document.getElementById('rdPop');
    if (old) old.remove();
    const pop = document.createElement('div');
    pop.id = 'rdPop'; pop.className = 'rd-pop rd-addform sa-form';
    document.body.appendChild(pop);
    pop.innerHTML = `
      <div class="rd-pop-head"><b>${IC('add_cards')} Новая карточка</b><button class="rd-x" title="Закрыть (Esc)">✕</button></div>
      <div class="muted small">Откуда: ${esc(info.source.label)}</div>
      <label class="rd-f">Слово или фраза
        <span class="rd-frow"><input id="safTerm" value="${esc(info.term)}"><button class="say" type="button" data-say="${esc(info.term)}">${IC('speaker')}</button></span></label>
      <div id="safLemma" class="small"></div>
      <div id="safHave" class="small"></div>
      <label class="rd-f">Перевод<input id="safTr" placeholder="перевод появится сам…"></label>
      <label class="rd-f">Определение (англ.)<input id="safDef"></label>
      <label class="rd-f"><span>Пример — предложение, где выделено (можно поправить) <button class="say" type="button" data-say="${esc(info.sentence)}">${IC('speaker')}</button></span><textarea id="safSen" rows="2">${esc(info.sentence)}</textarea></label>
      ${/_{2,}/.test(info.sentence) ? '<div class="small sa-warn">В примере пропуск «___» — впишите слово или замените пример.</div>' : ''}
      <label class="rd-f">Перевод примера<textarea id="safSru" rows="2"></textarea></label>
      <div id="safNote" class="muted small"></div>
      <div id="safStatus" class="muted small"></div>
      <div class="rd-frow"><button class="btn primary" id="safAdd">${IC('add_cards')} Добавить в карточки</button><button class="btn ghost" id="safCancel">Отмена</button></div>
      <div class="muted small kb">Ctrl+Enter — добавить, Esc — закрыть</div>`;
    const close = () => { pop.remove(); if (FORM && FORM.pop === pop) FORM = null; };
    $('.rd-x', pop).onclick = close;
    $('#safCancel', pop).onclick = close;
    const dirty = new Set();
    $$('input, textarea', pop).forEach(el => el.addEventListener('input', () => dirty.add(el.id)));
    const fill = (id, v) => { const el = $('#' + id, pop); if (el && v && !dirty.has(id) && !el.value) el.value = v; };
    let lemma = '', note = '';
    const showLemma = () => {
      const t = $('#safTerm', pop).value.trim().toLowerCase();
      const other = [lemma, info.term].find(f => f && f.toLowerCase() !== t);
      $('#safLemma', pop).innerHTML = lemma && other
        ? `${other === lemma ? 'Словарная форма' : 'Как в тексте'}: <button class="rd-chip" id="safUseLemma" type="button">${esc(other)}</button> <span class="muted">— нажмите, чтобы учить в этой форме</span>` : '';
      const u = $('#safUseLemma', pop);
      if (u) u.onclick = () => { $('#safTerm', pop).value = other; dirty.add('safTerm'); showLemma(); checkHave(); };
    };
    const checkHave = async () => {
      const t = $('#safTerm', pop).value.trim();
      const w = t ? await existing(t) : null;
      if (!pop.isConnected) return;
      $('#safHave', pop).innerHTML = w
        ? `${IC('learned')} Уже в карточках: <b>${esc(w.term)}</b> — ${esc(w.translation || '')}. Пример добавится к ней.` : '';
      if (w && !dirty.has('safTr') && !$('#safTr', pop).value) $('#safTr', pop).value = w.translation || '';
    };
    showLemma();
    $('#safTerm', pop).addEventListener('input', () => { showLemma(); checkHave(); });

    const add = async () => {
      const btn = $('#safAdd', pop);
      if (btn.disabled) return;
      const term = $('#safTerm', pop).value.trim(), translation = $('#safTr', pop).value.trim();
      const sentence = $('#safSen', pop).value.trim().replace(/\s+/g, ' ');
      if (!term) { toast('Пустое слово', 'err'); return; }
      if (!translation) { toast('Впишите перевод', 'err'); $('#safTr', pop).focus(); return; }
      const examples = sentence && sentence.toLowerCase() !== term.toLowerCase() ? [{ en: sentence, ru: $('#safSru', pop).value.trim() }] : [];
      const alts = [lemma, info.term].filter(x => x && x.toLowerCase() !== term.toLowerCase());
      const word = {
        term, translation, definition: $('#safDef', pop).value.trim(), examples,
        alternatives: [...new Set(alts)],
        notes: [note, `Из раздела «${info.source.label}»`].filter(Boolean).join(' '),
        tags: ['EN Selected', info.source.name],
      };
      btn.disabled = true;
      try {
        const r = await api('import-json', 'POST', { text: JSON.stringify({ words: [word] }), dry_run: false });
        if ((r.errors || []).length) throw new Error(r.errors[0]);
        WORDS = null;
        toast((r.added || []).length ? `${IC('add_cards')} «${esc(term)}» — в карточках` : `«${esc(term)}» уже было в карточках — пример добавлен`, 'ok');
        if (typeof playSfx === 'function') { try { playSfx('ok'); } catch (_) {} }
        window.getSelection().removeAllRanges();
        close();
      } catch (e) { btn.disabled = false; toast(esc(e.message), 'err'); }
    };
    $('#safAdd', pop).onclick = add;
    FORM = { pop, close, add };
    if (typeof placePop === 'function') placePop(pop, info.rect);
    speak(info.term);
    setTimeout(() => { const t = $('#safTr', pop); if (t && !t.value) t.focus(); }, 50);
    checkHave();

    const st = await aiReady();
    if (!pop.isConnected) return;
    const status = $('#safStatus', pop);
    if (!st) {
      status.textContent = 'Перевод впишите сами. Если в Настройках («Проверка предложений») указан ключ ИИ, перевод, словарная форма и перевод примера подставятся сами.';
      return;
    }
    status.textContent = `⏳ ${st.provider_name} переводит…`;
    try {
      const r = await api('ai/lookup', 'POST', {
        text: info.raw, sentence: info.sentence, title: info.source.title, source: info.source.name,
      });
      if (!pop.isConnected) return;
      fill('safTr', r.translation); fill('safDef', r.definition); fill('safSru', r.sentence_ru);
      if (r.lemma && r.lemma.toLowerCase() !== lc) {
        lemma = r.lemma;
        // словарную форму ставим сразу, если «Вставь пропущенное» найдёт её в примере (went → go)
        if (!dirty.has('safTerm') && typeof findTerm === 'function' && findTerm(info.sentence, lemma)) $('#safTerm', pop).value = lemma;
        showLemma(); checkHave();
      }
      if (r.note) { note = r.note; $('#safNote', pop).textContent = '💡 ' + r.note; }
      status.textContent = `Заполнено: ${r.by || st.provider_name}${r.model ? ' · ' + r.model : ''}. Можно поправить перед добавлением.`;
    } catch (e) {
      if (pop.isConnected) status.textContent = `Не удалось перевести: ${e.message} Впишите перевод сами.`;
    }
  }
})();
