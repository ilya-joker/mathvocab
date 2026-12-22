'use strict';
/* =====================================================================
   MathVocab — логика интерфейса.
   Разделы файла:
     1. Утилиты (запросы к серверу, уведомления, диалог)
     2. Вкладки и главная
     3. Тренировка: общий движок сессии
     4. Режимы: флешкарты, квиз, обратный квиз, матчинг, «составь предложение»
     5. Итоги сессии
     6. Словарь: форма, таблица, импорт/экспорт
     7. Статистика и графики
     8. Настройки
   ===================================================================== */

// =====================================================================
// 1. УТИЛИТЫ
// =====================================================================
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

/** Экранирование текста перед вставкой в HTML. */
const esc = s => String(s ?? '').replace(/[&<>"']/g,
  c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/** Нормализация для сравнения строк (регистр и пробелы не важны). */
const norm = s => String(s ?? '').trim().toLowerCase().replace(/\s+/g, ' ');

function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Склонение: plural(5, 'день', 'дня', 'дней') → 'дней'. */
function plural(n, one, few, many) {
  const m10 = n % 10, m100 = n % 100;
  if (m10 === 1 && m100 !== 11) return one;
  if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return few;
  return many;
}

/** Раздел: 'math' — Математика, 'en' — Английский (у каждого своя база слов). */
let DECK = (() => { try { return JSON.parse(localStorage.getItem('mv_deck')) === 'en' ? 'en' : 'math'; } catch (e) { return 'math'; } })();

/** Запрос к локальному серверу (app.py). */
async function api(path, method = 'GET', body) {
  const opt = { method, headers: { 'X-App': 'mathvocab', 'X-Deck': DECK } };
  if (body !== undefined) {
    opt.headers['Content-Type'] = 'application/json';
    opt.body = JSON.stringify(body);
  }
  let r;
  try {
    r = await fetch('/api/' + path, opt);
  } catch (e) {
    throw new Error('Нет связи с программой. Перезапустите MathVocab.');
  }
  const data = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(data.error || ('Ошибка ' + r.status));
  return data;
}

/** Всплывающее уведомление внизу справа. kind: '' | 'ok' | 'err' | 'ach' */
function toast(msg, kind = '', ms = 3200) {
  const el = document.createElement('div');
  el.className = 'toast ' + kind;
  el.innerHTML = msg;
  $('#toasts').appendChild(el);
  setTimeout(() => el.remove(), ms);
}

// ---------- Достижения в стиле Steam: всплывающее окно справа внизу + звук ----------
const ACH_TIER = { common: 'Обычное', rare: 'Редкое', epic: 'Эпическое', legend: 'Легендарное', secret: 'Секретное' };
const achIcon = (a, cls = 'ach-img') => (a.img ? `<img class="${cls}" src="${a.img}" alt="">` : `<span class="${cls} ach-emoji">${a.icon}</span>`);
let ACH_QUEUE = Promise.resolve();
const ACH_SOUNDS = { classic: 'unlock.ogg', crystal: 'unlock_crystal.ogg', arcade: 'unlock_arcade.ogg', fanfare: 'unlock_fanfare.ogg', soft: 'unlock_soft.ogg' };
const achSoundKind = () => store.get('ach_sound_kind', store.get('ach_sound', true) === false ? 'off' : 'classic');
function playAchSound(kind = achSoundKind()) {
  if (!ACH_SOUNDS[kind]) return;
  try { const au = new Audio('/static/ach/' + ACH_SOUNDS[kind]); au.volume = 0.7; au.play().catch(() => {}); } catch (_) { /* без звука */ }
}
// 1.8.0: звуки верного / неверного ответа (выбор в Настройках; localStorage mv_sfx_ok / mv_sfx_bad)
const SFX_KINDS = ['chime', 'marimba', 'arcade', 'click'];
const sfxKind = which => store.get('sfx_' + which, 'chime');
function playSfx(which, kind = sfxKind(which)) {
  if (!SFX_KINDS.includes(kind)) return;
  try { const au = new Audio(`/static/sfx/${which}_${kind}.ogg`); au.volume = 0.6; au.play().catch(() => {}); } catch (_) { /* без звука */ }
}
/** Показать полученные достижения по одному (как в Steam). */
function showAchievements(list) {
  (list || []).forEach(a => {
    ACH_QUEUE = ACH_QUEUE.then(() => new Promise(done => {
      let box = $('#achToasts');
      if (!box) { box = document.createElement('div'); box.id = 'achToasts'; document.body.appendChild(box); }
      const el = document.createElement('div');
      el.className = 'ach-toast tier-' + (a.tier || 'common');
      el.innerHTML = `${achIcon(a, 'ach-toast-img')}<div class="ach-toast-txt"><span>Достижение получено!</span><b>${esc(a.title)}</b><i>${esc(a.desc || '')}</i></div>`;
      box.appendChild(el);
      requestAnimationFrame(() => el.classList.add('show'));
      playAchSound();
      setTimeout(() => { el.classList.remove('show'); el.classList.add('hide'); }, 5200);
      setTimeout(() => { el.remove(); }, 5800);
      setTimeout(done, 1400);   // следующее выезжает чуть позже, окна складываются стопкой
    }));
  });
}

/** Диалог с кнопками. Возвращает Promise со значением нажатой кнопки (Esc → null). */
function choose(title, html, buttons) {
  return new Promise(resolve => {
    $('#modalTitle').textContent = title;
    $('#modalText').innerHTML = html;
    const box = $('#modalBtns');
    box.innerHTML = '';
    const close = v => { $('#modal').classList.add('hidden'); document.removeEventListener('keydown', onKey, true); resolve(v); };
    const onKey = e => { if (e.key === 'Escape') { e.stopPropagation(); close(null); } };
    buttons.forEach(b => {
      const btn = document.createElement('button');
      btn.className = 'btn ' + (b.cls || '');
      btn.textContent = b.label;
      btn.onclick = () => close(b.value);
      box.appendChild(btn);
    });
    document.addEventListener('keydown', onKey, true);
    $('#modal').classList.remove('hidden');
    const primary = box.querySelector('.primary') || box.lastChild;
    primary && primary.focus();
  });
}
const confirmBox = (title, html, okLabel = 'Да', cls = 'primary') =>
  choose(title, html, [{ label: 'Отмена', value: false }, { label: okLabel, value: true, cls }]);

/** localStorage — только для мелочей (последний режим и т.п.). Всё важное — в базе. */
const store = {
  get(k, d) { try { const v = localStorage.getItem('mv_' + k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem('mv_' + k, JSON.stringify(v)); } catch (e) { /* не важно */ } },
};

const MODES = [
  { id: 'flash', icon: '🃏', name: 'Флешкарты', group: 'words' },
  { id: 'quiz', icon: '✅', name: 'Квиз EN→RU', group: 'words' },
  { id: 'reverse', icon: '🔄', name: 'Обратный квиз RU→EN', group: 'words' },
  { id: 'match', icon: '🔗', name: 'Матчинг', group: 'words' },
  { id: 'sentence', icon: '✍️', name: 'Составь предложение', group: 'words' },
  { id: 'picture', icon: '🖼', name: 'По картинке', group: 'words' },
  // упражнения на фразы в контексте — берут слова, у которых есть примеры
  { id: 'cloze', icon: '🧩', name: 'Вставь пропущенное', group: 'context' },
  { id: 'build', icon: '🧱', name: 'Собери предложение', group: 'context' },
  { id: 'translate', icon: '🌐', name: 'Переведи предложение', group: 'context' },
  // на слух: слово или фраза звучит, текста на экране нет
  { id: 'listen', icon: '🎧', name: 'Услышь — выбери перевод', group: 'audio' },
  { id: 'spell', icon: '👂', name: 'Услышь — напиши слово', group: 'audio' },
  { id: 'dictation', icon: '📝', name: 'Диктант: напиши фразу', group: 'audio' },
];
const MODE_GROUPS = [['words', 'Слова'], ['context', 'Фразы в контексте'], ['audio', 'На слух']];
// Красивые иконки (static/icons/<имя>.jpg) вместо эмодзи
const IC = (name, cls = '') => `<img class="ico ${cls}" src="/static/icons/${name}.jpg" alt="">`;
const modeIcon = m => IC('mode_' + m.id);
const modeName = id => { const m = MODES.find(x => x.id === id); return m ? `${modeIcon(m)} ${m.name}` : id === 'mix' ? IC('practice') + ' Микс' : id === 'course' ? IC('course') + ' Занятие курса' : id === 'course_practice' ? IC('mistakes') + ' Работа над ошибками' : id === 'irregular' ? IC('mode_spell') + ' Неправильные глаголы' : id === 'patterns' ? IC('mode_cloze') + ' Герундий и предлоги' : id; };
const STATUS_RU = { new: 'новое', learning: 'в процессе', learned: 'выучено' };

/** Общее состояние приложения */
const S = {
  tab: 'home',
  mode: store.get('mode', 'flash'),   // выбранный режим тренировки
  settings: {},
  words: [],                          // все слова (для словаря)
};

/** Список всех тем из слов: "A, B" → ['A','B'] */
function allCategories(words) {
  const set = new Map();
  words.forEach(w => splitCats(w.category).forEach(c => set.set(c.toLowerCase(), c)));
  return [...set.values()].sort((a, b) => a.localeCompare(b));
}
const splitCats = s => String(s || '').split(/[,;|]/).map(x => x.trim()).filter(Boolean);

/** Подсветка термина внутри примера. "to factor out" → ищем "factor out". */
function highlight(context, term) {
  // сначала — тот же поиск, что в «Вставь пропущенное»: учитывает окончания (steep → steeper, isolate → isolated)
  const hit = findTerm(String(context), term);
  if (hit) return markRange(String(context), hit.start, hit.end);
  let html = esc(context);
  const variants = String(term).split('/').map(v => v
    .replace(/\(.*?\)/g, '').replace(/^\s*to\s+/i, '').replace(/[.!?]+$/, '').trim()).filter(v => v.length > 1);
  for (const v of variants) {
    const re = new RegExp('(' + esc(v).replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')', 'i');
    if (re.test(html)) return html.replace(re, '<mark>$1</mark>');
  }
  return html;
}

// =====================================================================
// 2. ВКЛАДКИ И ГЛАВНАЯ
// =====================================================================
const loaders = {
  home: loadHome,
  train: loadTrainSetup,
  dict: loadDict,
  stats: loadStats,
  settings: loadSettings,
  course: () => (typeof loadCourse === 'function' ? loadCourse() : Promise.resolve()),
  reading: () => (typeof loadReading === 'function' ? loadReading() : Promise.resolve()),
  listening: () => (typeof loadListening === 'function' ? loadListening() : Promise.resolve()),
  irregular: () => (typeof loadIrregular === 'function' ? loadIrregular() : Promise.resolve()),   // 1.11.0
  practice: () => (typeof loadPractice === 'function' ? loadPractice() : Promise.resolve()),      // 1.15.0
  patterns: () => (typeof loadPatterns === 'function' ? loadPatterns() : Promise.resolve()),      // 1.16.0
};

function showTab(name, noLoad = false) {
  if (name !== 'listening' && typeof lsPauseAudio === 'function') lsPauseAudio();   // 1.10.0: запись аудирования не играет на других вкладках
  S.tab = name;
  // 1.15.0: в английском разделе Главная, Тренировка, Аудирование и Глаголы открываются из «Практики» — подсвечиваем её
  const navName = DECK === 'en' && typeof PRACTICE_SUBTABS !== 'undefined' && PRACTICE_SUBTABS.includes(name) ? 'practice' : name;
  $$('#nav button').forEach(b => b.classList.toggle('active', b.dataset.tab === navName));
  $$('.tab').forEach(t => t.classList.toggle('active', t.id === 'tab-' + name));
  if (noLoad) return;
  const fn = loaders[name];
  if (fn) fn().catch(e => toast(esc(e.message), 'err'));
}

// 1.10.1: на Главной режим не подсвечивается (клик сразу запускает тренировку) — noSel
function renderModeChips(container, onPick, noSel) {
  container.innerHTML = MODE_GROUPS.map(([g, label]) => `<div class="mode-group g-${g}"><span class="mode-group-label">${label}</span>` +
    MODES.filter(m => m.group === g).map(m =>
      `<button class="mode-chip ${!noSel && m.id === S.mode ? 'on' : ''}" data-mode="${m.id}">${modeIcon(m)} ${m.name}</button>`).join('') + '</div>').join('');
  if (noSel) container.dataset.nosel = '1';
  $$('.mode-chip', container).forEach(b => b.onclick = () => {
    S.mode = b.dataset.mode;
    store.set('mode', S.mode);
    $$('.mode-chip').forEach(x => x.classList.toggle('on', x.dataset.mode === S.mode && !x.closest('[data-nosel]')));
    if (onPick) onPick(S.mode);
  });
}

// 1.7.9: на Главной клик по режиму сразу запускает тренировку:
// сначала «Повторить сегодня», если пусто — «Учить новые», иначе — свободная тренировка.
// 1.8.1: ошибки и «Повторить сегодня» не запускаются в режимах без автопроверки.
// «Составь предложение» (и флешкарты — для ошибок) заменяются квизом EN→RU.
// 1.8.3: если включена автопроверка (Gemini или Claude), «Составь предложение» проверяется автоматически
// и снова доступна в «Повторить сегодня» и в ошибках.
function checkedMode(mode, errors) {
  const noCheck = (errors ? ['sentence', 'flash'] : ['sentence']).filter(m => !(m === 'sentence' && aiReady()));
  return noCheck.includes(mode) ? 'quiz' : mode;
}
function startFromHome(mode) {
  const h = S.home || {};
  // 1.8.5: «Составь предложение» — только со знакомыми словами: новые слова не берём
  const scope = h.to_review > 0 ? 'today' : (h.new_available > 0 && mode !== 'sentence') ? 'new' : 'practice';
  startSession({ scope, mode });
}

/* 1.13.2: календарь серии за 4 недели — общая серия, а в клетке видно, чем занимался:
   математика (фиолетовый), английский (бирюзовый), оба (пополам). */
const WD = ['вс', 'пн', 'вт', 'ср', 'чт', 'пт', 'сб'];
function renderStreakCal(cal) {
  const box = $('#streakCal');
  if (!box) return;
  if (!Array.isArray(cal) || !cal.length) { box.innerHTML = ''; return; }
  const what = c => c.math && c.en ? 'математика и английский' : c.math ? 'математика' : c.en ? 'английский' : c.frozen ? 'пропуск, сработала заморозка ❄' : 'не занимались';
  const last = cal.length - 1;
  box.innerHTML = '<div class="sc-grid">' + cal.map((c, i) => {
    const d = new Date(c.day + 'T12:00:00');
    const cls = c.math && c.en ? 'both' : c.math ? 'math' : c.en ? 'en' : c.frozen ? 'frozen' : 'none';
    return `<span class="sc-day ${cls}${i === last ? ' today' : ''}" title="${WD[d.getDay()]} ${fmtDay(c.day)}: ${what(c)}">${d.getDate()}</span>`;
  }).join('') + '</div>' +
    '<div class="sc-legend"><span><i class="sc-dot math"></i>математика</span><span><i class="sc-dot en"></i>английский</span><span><i class="sc-dot both"></i>оба</span>' +
    (cal.some(c => c.frozen) ? '<span><i class="sc-dot frozen"></i>заморозка</span>' : '') + '</div>' +
    '<div class="muted small">Серия общая: день засчитан, если занимались хоть в одном разделе.</div>';
}

/* 1.14.0: заморозки серии — под целью дня. Копятся за дни занятий, тратятся сами за пропущенный день. */
function renderFreezes(h) {
  const box = $('#freezeBox');
  if (!box || h.freezes === undefined) return;
  const max = h.freeze_max || 3;
  const slots = Array.from({ length: max }, (_, i) => `<span class="fz-slot${i < h.freezes ? ' on' : ''}">❄</span>`).join('');
  const next = h.freezes >= max ? 'копилка полна'
    : `ещё ${h.freeze_next} ${plural(h.freeze_next, 'день', 'дня', 'дней')} занятий — новая`;
  box.title = `Каждые ${h.freeze_every} дней занятий дают заморозку (не больше ${max}). ` +
    'Если пропустите день, заморозка потратится сама и серия не сгорит.' +
    (h.frozen_total ? ` Уже сработало: ${h.frozen_total}.` : '');
  box.innerHTML = `<div class="fz-head"><span class="fz-slots">${slots}</span> <b>Заморозки: ${h.freezes} из ${max}</b></div>
    <div class="muted small">${next}</div>`;
}

async function loadHome() {
  const h = await api('home');
  showAchievements(h.new_achievements);
  // --- серия дней
  $('#streakNum').textContent = h.streak;
  $('#streakLabel').textContent = plural(h.streak, 'день подряд', 'дня подряд', 'дней подряд');
  $('#streakFlame').classList.toggle('off', !h.today_done);
  const hint = $('#streakHint');
  if (h.today_done) {
    // 1.13.2: серия общая — говорим, в каком разделе сегодня уже занимались
    const where = h.today_math && h.today_en ? 'математика и английский' : h.today_math ? 'математика' : 'английский';
    hint.textContent = `✔ Сегодня уже занимались (${where}) — серия продлена`; hint.className = 'streak-hint ok';
  }
  else if (h.streak > 0 && h.frozen_yesterday) { hint.textContent = '❄ Вчера сработала заморозка — серия цела. Позанимайтесь сегодня!'; hint.className = 'streak-hint warn'; }
  else if (h.streak > 0) { hint.textContent = h.freezes > 0 ? 'Пройдите сессию сегодня — иначе потратится заморозка ❄' : 'Пройдите сессию сегодня, чтобы не потерять серию!'; hint.className = 'streak-hint warn'; }
  else { hint.textContent = 'Пройдите сессию — и серия начнётся'; hint.className = 'streak-hint'; }
  $('#streakBest').textContent = h.best > 0 ? `Рекорд: ${h.best} ${plural(h.best, 'день', 'дня', 'дней')}` : '';
  renderStreakCal(h.calendar);
  updateTopBadges(h.streak, h.xp_total);

  // --- кружок дневной цели
  const C = 2 * Math.PI * 50;
  const p = Math.min(1, h.today_words / Math.max(1, h.goal));
  const arc = $('#goalArc');
  arc.style.strokeDasharray = C;
  arc.style.strokeDashoffset = C * (1 - p);
  $('#goalNum').textContent = h.today_words;
  $('#goalOf').textContent = '/ ' + h.goal;
  $('#goalHint').innerHTML = p >= 1 ? IC('party') + ' Цель на сегодня выполнена!' : `ещё ${h.goal - h.today_words} ${plural(h.goal - h.today_words, 'слово', 'слова', 'слов')} до цели`;

  renderFreezes(h);

  // --- уровень (растёт с выученными словами)
  const L = h.level;
  $('#levelNum').textContent = L.level;
  $('#levelBar').style.width = Math.round(L.progress * 100) + '%';
  $('#levelText').innerHTML = `Выучено <b>${L.learned}</b> ${plural(L.learned, 'слово', 'слова', 'слов')} · до уровня ${L.level + 1}: ещё <b>${L.to - L.learned}</b>`;
  $('#xpTotal').textContent = h.xp_total;
  $('#xpToday').textContent = h.xp_today ? `(+${h.xp_today} сегодня)` : '';
  const R = h.rank;
  $('#rankName').textContent = R.name;
  $('#rankBar').style.width = Math.round(R.progress * 100) + '%';
  $('#rankNext').textContent = `· до звания «${R.next}»: ещё ${R.to - R.xp}`;

  // --- кнопки
  S.home = h;
  renderModeChips($('#homeModes'), startFromHome, true);
  $('#cntToday').textContent = h.to_review;
  $('#cntNew').textContent = h.new_available;
  $('#cntErrors').textContent = h.errors;
  // по расписанию пусто — подсвечиваем свободную тренировку
  const nothingDue = h.to_review === 0;
  $('#homeHint').classList.toggle('hidden', !nothingDue || h.total_words === 0);
  $('#btnToday').classList.toggle('primary', !nothingDue);
  $('#btnMix').classList.toggle('primary', nothingDue);
  $('#btnErrors').classList.toggle('hidden', h.errors === 0);

  $('#homeCounts').innerHTML = `
    <button type="button" class="tile" data-list="" title="Открыть словарь"><b>${h.total_words}</b><span>всего слов</span></button>
    <button type="button" class="tile new" data-list="new" title="Показать список"><b>${h.counts.new}</b><span>новых</span></button>
    <button type="button" class="tile learning" data-list="learning" title="Показать список"><b>${h.counts.learning}</b><span>в процессе</span></button>
    <button type="button" class="tile learned" data-list="learned" title="Показать список"><b>${h.counts.learned}</b><span>выучено</span></button>`;
  $$('#homeCounts .tile').forEach(b => b.onclick = () => (b.dataset.list ? showWordList(b.dataset.list) : openDict('')).catch(e => toast(esc(e.message), 'err')));
}

// 1.17.0: плашки внизу Главной открывают список своих слов, «всего слов» — Словарь
/** Открыть Словарь; status — показать только новые / в процессе / выученные. */
async function openDict(status) {
  ['#qSearch', '#qCat', '#qDiff'].forEach(s => { $(s).value = ''; });
  $('#qStatus').value = status;
  showTab('dict', true);
  await loadDict();
  if (status) $('#qSearch').closest('.card').scrollIntoView({ block: 'start' });
}

const WORD_LISTS = {
  new: { title: 'Новые слова', sort: (a, b) => (a.added_at || '').localeCompare(b.added_at || '') || a.id - b.id,   // порядок «Учить новые»
    note: () => 'Слово новое, пока вы ни разу не ответили на него. После первого ответа оно переходит в «В процессе». Сверху те, что придут в «Учить новые» первыми.' },
  learning: { title: 'Слова в процессе', sort: (a, b) => (a.due_date || '9999').localeCompare(b.due_date || '9999'), extra: dueText,
    note: () => 'Сверху слова, которые пора повторить раньше всего.' },
  learned: { title: 'Выученные слова', sort: (a, b) => (b.learned_at || '').localeCompare(a.learned_at || ''),
    extra: w => (w.learned_at ? 'выучено ' + fmtDay(w.learned_at) : ''),
    note: s => `Слово выучено, когда верных ответов подряд не меньше ${s.learned_streak}, а до следующего повторения не меньше ${s.learned_interval} ${plural(Number(s.learned_interval), 'дня', 'дней', 'дней')}.` },
};
async function showWordList(status) {
  const [r, st] = await Promise.all([api('words'), api('settings')]);
  S.words = r.words;
  const L = WORD_LISTS[status];
  const list = S.words.filter(w => w.status === status).sort(L.sort);
  const done = choose(`${L.title}: ${list.length}`, `
    <div class="wl">
      <p class="muted small">${L.note(st.settings)}</p>
      <input id="wlSearch" placeholder="🔍 Поиск по слову или переводу…" autocomplete="off">
      <div class="wl-list" id="wlList"></div>
    </div>`, [{ label: 'Открыть в Словаре', value: 'dict' }, { label: 'Закрыть', value: null, cls: 'primary' }]);
  const render = () => {
    const q = norm($('#wlSearch').value);
    $('#wlList').innerHTML = list.filter(w => !q || norm([w.term, w.translation, ...(w.alternatives || [])].join(' ')).includes(q)).map(w => `
      <div class="wl-row"><button class="say" type="button" data-say="${esc(w.term)}" title="Послушать">${IC('speaker')}</button>
        <b>${esc(w.term)}</b><span>${esc(w.translation)}</span><small>${esc(L.extra ? L.extra(w) : '')}</small></div>`).join('')
      || `<p class="muted wl-empty">${list.length ? 'Ничего не найдено' : 'Здесь пока пусто'}</p>`;
  };
  $('#wlSearch').oninput = render;
  render();
  const go = await done;
  stopSpeech();
  if (go === 'dict') await openDict(status);
}

function updateTopBadges(streak, xp) {
  if (streak !== undefined) $('#topStreak').innerHTML = IC('streak') + ' ' + streak;
  if (xp !== undefined) $('#topXp').innerHTML = IC('xp') + ' ' + xp;
}

// =====================================================================
// 3. ТРЕНИРОВКА: ОБЩИЙ ДВИЖОК
// =====================================================================
/*
  Как работает сессия:
    - сервер выдаёт список слов (T.queue) и «пул» всех слов (для неверных вариантов);
    - слова показываются по очереди; при ОШИБКЕ слово возвращается в очередь
      через 3–4 карточки (в матчинге — в следующую партию), пока не будет дан верный ответ;
    - каждый ответ сразу сохраняется в базе (/api/answer), так что ничего не теряется;
    - когда очередь пуста — сессия завершена, сервер считает очки и достижения.
*/
let T = { active: false };

async function loadTrainSetup() {
  if (T.active) return;   // идёт сессия — ничего не трогаем
  renderModeChips($('#trainModes'));
  if (!S.words.length) S.words = (await api('words')).words;
  const cats = allCategories(S.words);
  const sel = $('#tCat'), cur = sel.value;
  sel.innerHTML = '<option value="">Все темы</option>' + cats.map(c => `<option>${esc(c)}</option>`).join('');
  sel.value = cur;
  if (!S.settings.session_size) S.settings = (await api('settings')).settings;
  if (!$('#tSize').dataset.touched) $('#tSize').value = S.settings.session_size;
  showTrainPanel('setup');
}

function showTrainPanel(which) {
  $('#trainSetup').classList.toggle('hidden', which !== 'setup');
  $('#trainSession').classList.toggle('hidden', which !== 'session');
  $('#trainSummary').classList.toggle('hidden', which !== 'summary');
}

async function startSession(opts) {
  if (T.active) await finishSession(false, true);   // бросили предыдущую — закрываем без очков
  let mode = opts.mode || S.mode;
  // 1.8.3: кнопка «Учить новые» — не «Составь предложение» (слово ещё незнакомо), а флешкарты.
  // 1.8.5: только для этой кнопки; режим, выбранный явно, не подменяем.
  if (opts.newBtn && mode === 'sentence') {
    mode = 'flash';
    opts = { ...opts, mode };
    toast('Новые слова — во флешкартах: предложения составим, когда слово станет знакомым', '', 3500);
  }
  let r;
  try {
    r = await api('session/start', 'POST', { ...opts, mode });
  } catch (e) { toast(esc(e.message), 'err'); return; }

  if (r.error === 'new_limit') {
    const more = await confirmBox('Лимит новых слов',
      `Сегодня вы уже начали учить <b>${r.introduced}</b> новых слов (лимит — ${r.limit}).<br>Всё равно взять ещё?`, 'Да, ещё');
    if (more) return startSession({ ...opts, force: true });
    return;
  }
  if (!r.words.length) {
    // 1.9.3: «Повторить сегодня» пусто — сами переходим дальше: изученные слова, иначе новые
    // 1.9.9: «+ 5 слов» после повторения — разминка: по расписанию, иначе давно не виденные изученные (без лимита новых)
    if (opts.warmup && opts.scope === 'today') {
      return startSession({ ...opts, scope: 'practice', fallback: 'warmup' });
    }
    const next = opts.scope === 'today' && !opts.fallback ? 'practice' : opts.scope === 'practice' && opts.fallback === 'today' ? 'new' : null;
    if (next) {
      toast(next === 'practice' ? 'По расписанию на сегодня всё повторено 🎉 Запускаю свободную тренировку — уже изученные слова.'
        : 'Изученных слов, которые сегодня ещё не попадались, нет — запускаю новые слова.', 'ok', 4500);
      return startSession({ ...opts, scope: next, fallback: 'today', ...(next === 'new' ? { newBtn: true } : {}) });
    }
    toast(esc(r.message || 'Нет слов для тренировки'), '', 5000);
    return;
  }
  if (['quiz', 'reverse', 'match', 'listen'].includes(mode) && r.pool.length < 4) {
    toast('Для этого режима нужно хотя бы 4 слова в словаре', 'err');
    await api('session/finish', 'POST', { session_id: r.session_id, completed: false });
    return;
  }

  // 1.9.4: изученных слов мало — честно говорим, почему слова повторяются
  if (opts.scope === 'practice' && !opts.warmup && r.learned_total != null && r.learned_total <= 25) {
    toast(`Изученных слов пока ${r.learned_total} — поэтому они и повторяются. Новые добавятся после следующих уроков или через «Учить новые».`, '', 6000);
  }
  T = {
    active: true, sid: r.session_id, mode, opts: { ...opts, mode }, mix: mode === 'mix', mixPrev: null,
    queue: shuffle(r.words), pool: r.pool, unique: r.words.length,
    first: {},            // id слова → результат первого ответа
    cleared: new Set(),   // слова, на которые в итоге ответили верно
    wrongs: 0, token: 0, keys: null,
    pending: [],          // ответы, которые ещё отправляются на сервер
    xp: 0,                // копилка сессии
    xpMax: 10 + 4 * r.words.length + (r.words.length >= 5 ? 20 : 0),   // максимум без бонусов за «выучено»
  };
  showTab('train');
  showTrainPanel('session');
  $('#sessMode').innerHTML = modeName(mode);
  updateSessHead();
  nextCard();
}

function updateSessHead() {
  const ok = Object.values(T.first).filter(v => v !== 'wrong').length;
  const left = T.unique - T.cleared.size;
  $('#sessInfo').innerHTML = `Осталось: <b>${left}</b> · верно с первого раза: <b style="color:var(--good)">${ok}</b> · ошибок: <b style="color:var(--bad)">${T.wrongs}</b>`;
  $('#sessBar').style.width = Math.round(100 * T.cleared.size / Math.max(1, T.unique)) + '%';
  $('#sessXp').textContent = T.xp;
  $('#sessXpMax').textContent = ' / ' + T.xpMax;
  $('#sessXpBar').style.width = Math.min(100, Math.round(100 * T.xp / T.xpMax)) + '%';
}

/** Сохранить ответ. result: 'known' | 'unsure' | 'wrong' */
async function answer(word, result, note = '', extra = null) {
  if (!(word.id in T.first)) {
    T.first[word.id] = result;
    if (result === 'wrong') addXp(1, '+1'); else addXp(4, '+4');   // +1 за слово, +3 за «верно с первого раза»
  }
  if (!T.muteSfx) playSfx(result === 'wrong' ? 'bad' : 'ok');
  // 1.8.0: во флешкартах «Не знал» возвращает карточку один раз, в конец сессии;
  // второй раз она уже не повторяется (слово и так попадёт в «Повторить сегодня» / «Мои ошибки»).
  if (result === 'wrong' && !(T.mode === 'flash' && word._repeat)) {
    T.wrongs++;
    requeue(word);
  } else {
    if (result === 'wrong') T.wrongs++;
    T.cleared.add(word.id);
  }
  updateSessHead();
  const req = api('answer', 'POST', { session_id: T.sid, word_id: word.id, mode: T.mode, result, note, ...(extra || {}) })
    .then(r => { if (r.became_learned) { toast(`${IC('learned')} «${esc(word.term)}» — выучено!`, 'ok'); if (T.active) addXp(15, '+15 🎓'); } })
    .catch(e => toast(esc(e.message), 'err'));
  T.pending.push(req);
  return req;
}

/** Ошибочное слово возвращается в очередь — ошибки не пропадают. */
function requeue(word) {
  const copy = { ...word, _repeat: true };
  if (T.mode === 'match' || T.mode === 'flash') { T.queue.push(copy); return; }
  const pos = Math.min(T.queue.length, 3 + Math.floor(Math.random() * 2));
  T.queue.splice(pos, 0, copy);
}

/** 1.9.13: режим карточки в «Миксе» (выбирается для каждой карточки). */
function mixModeFor(w) {
  // 1.10.2: Илья хочет все режимы вперемешку (раньше по ходу сессии было только 2–3 режима).
  //   Берём любой режим, который подходит слову (нужны примеры / картинка / 4+ слов для выбора),
  //   кроме «Матчинга» (он на пачку слов). Последние 3 режима не повторяем, если есть из чего выбрать.
  //   Новое слово (ещё ни разу не повторяли) — сначала флешкарта; повтор ошибки — лёгкий выбор.
  const exs = (w.examples || []).filter(e => e.en);
  const hasCloze = exs.some(e => findTerm(e.en, w.term));
  const quizOk = (T.pool || []).length >= 4;
  const errorsScope = T.opts && T.opts.scope === 'errors';
  const ok = m => {
    if (['quiz', 'reverse', 'listen'].includes(m)) return quizOk;
    if (m === 'picture') return quizOk && !!w.image;
    if (m === 'cloze') return hasCloze;
    if (m === 'build') return exs.length > 0;
    if (m === 'dictation') return Dictation.candidates(exs).length > 0;   // 1.17.0
    if (m === 'translate') return exs.some(e => e.ru);
    if (m === 'sentence') return aiReady() && !!w.last_review;   // без автопроверки — не берём
    if (m === 'flash') return !errorsScope;                        // 1.10.1: в ошибках без флешкарт
    return true;   // spell
  };
  let cand;
  if (!w.last_review && !w._repeat && !errorsScope) cand = ['flash'];
  else if (w._repeat) cand = ['quiz', 'reverse', 'listen', 'picture'].filter(ok);
  else cand = MODES.map(m => m.id).filter(m => m !== 'match' && ok(m));
  if (!cand.length) cand = quizOk ? ['quiz'] : ['flash'];
  // 1.11.2: Илья: «в миксе очень много Составь предложение, мало остальных». Случайный выбор давал
  //   перекос, а письменные задания с проверкой ИИ (sentence, translate) ещё и самые долгие.
  //   Теперь: (1) берём режим, который в этой сессии был реже всех (равномерная ротация);
  //   (2) задание с проверкой ИИ — не чаще одного на 4 карточки, а оба вместе — не больше ~1/6 сессии.
  const recent = T.mixRecent || (T.mixRecent = []);
  const counts = T.mixCount || (T.mixCount = {});
  const AI_MODES = ['sentence', 'translate'];
  let list = cand.filter(m => !recent.includes(m));
  if (!list.length) list = cand.filter(m => m !== T.mixPrev);
  if (!list.length) list = cand;
  const total = Object.values(counts).reduce((a, b) => a + b, 0);
  const aiTotal = AI_MODES.reduce((a, m) => a + (counts[m] || 0), 0);
  const aiBlocked = (T.mixAiGap ?? 99) < 3 || aiTotal + 1 > Math.max(1, Math.ceil((total + 1) / 6));
  if (aiBlocked) { const noAi = list.filter(m => !AI_MODES.includes(m)); if (noAi.length) list = noAi; }
  const least = Math.min(...list.map(m => counts[m] || 0));
  const best = list.filter(m => (counts[m] || 0) === least);
  const pick = best[Math.floor(Math.random() * best.length)];
  counts[pick] = (counts[pick] || 0) + 1;
  T.mixAiGap = AI_MODES.includes(pick) ? 0 : (T.mixAiGap ?? 99) + 1;
  recent.push(pick); if (recent.length > 3) recent.shift();
  return pick;
}

function nextCard() {
  stopSpeech();         // 1.8.2: звук прошлого слова не продолжается на следующем
  if (T.flush) { const f = T.flush; T.flush = null; f(); }   // несохранённый ответ предыдущей карточки
  T.token++;            // отменяет «отложенные» переходы от предыдущей карточки
  T.keys = null;
  if (T.mode === 'match') return nextMatchBatch();
  if (!T.queue.length) return finishSession(true);
  const w = T.queue.shift();
  T.cur = w;
  if (T.mix) {   // 1.9.13: «Микс» — режим выбирается для каждой карточки
    T.mode = mixModeFor(w);
    T.mixPrev = T.mode;
    $('#sessMode').innerHTML = modeName('mix') + ' <span class="muted small">· ' + modeName(T.mode) + '</span>';
  }
  ({
    flash: renderFlash, quiz: w => renderQuiz(w, false), reverse: w => renderQuiz(w, true), sentence: renderSentence,
    cloze: renderCloze, build: renderBuild, translate: renderTranslate, picture: renderPicture,
    listen: w => renderQuiz(w, false, true), spell: renderSpell, dictation: renderDictation,
  })[T.mode](w);
}

const repeatBadge = w => w._repeat ? '<div class="repeat-badge">' + IC('review') + ' Повтор ошибки</div>' : '';
const metaLine = w => `<div class="word-meta">${esc(w.category || 'без темы')} · ${esc(w.difficulty)}</div>`;

const SAY_CYCLE = { card: null, n: 0, i: 0 };
// Клавиатура: передаём нажатия текущему режиму
document.addEventListener('keydown', e => {
  if (!$('#modal').classList.contains('hidden')) return;
  if (S.tab === 'train' && T.active) {
    // общие клавиши (1.7.4): Esc — «Не знаю», Ctrl+Пробел — подсказка (работают и во время ввода в поле)
    const vis = sel => $$(sel).find(b => b.offsetParent !== null && !b.disabled);
    if (e.key === 'Escape' && !e.ctrlKey && !e.altKey && !e.shiftKey) {
      const b = vis('#clozeIdk, #idk, #btnSelfGrade');
      if (b) { e.preventDefault(); b.click(); return; }
      // 1.8.5: где «Не знаю» нет (матчинг, флешкарты, экран ответа…) — Esc предлагает завершить сессию
      const q = vis('#btnQuit');
      if (q) { e.preventDefault(); q.click(); return; }
    }
    // Пробел на экране ответа (1.7.5) — озвучить ответ/пример (кнопка 🔊), если курсор не в поле ввода
    if ((e.code === 'Space' || e.key === ' ') && !e.ctrlKey && !e.altKey && !e.shiftKey && !e.metaKey) {
      const a = document.activeElement;
      const typing = a && (a.isContentEditable || (/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) && !a.readOnly && !a.disabled));
      const nr = $('#nextRow');
      const answerScreen = nr && !nr.classList.contains('hidden') && nr.offsetParent !== null;
      // 1.8.2: и до ответа (квиз EN→RU и др.) — озвучить слово на карточке, если на ней есть 🔊
      // (не во флешкартах — там Пробел переворачивает, и не «На слух» — там свой Пробел)
      const stageBtn = a && a.tagName === 'BUTTON' && !a.classList.contains('say') && a.closest('#stage');
      const beforeAnswer = !answerScreen && !stageBtn && !['flash', 'listen', 'match'].includes(T.mode);
      if (!typing && (answerScreen || beforeAnswer) && $$('#stage .say, #fb .say').some(x => x.offsetParent !== null)) {
        // 1.8.0: каждое нажатие Пробела — следующая кнопка 🔊 по кругу: сначала слово, потом пример
        e.preventDefault();
        const says = $$('#stage .say, #fb .say').filter(x => x.offsetParent !== null);
        if (!says.length) return;
        const card = $('#stage').firstElementChild;
        if (SAY_CYCLE.card !== card || SAY_CYCLE.n !== says.length) { SAY_CYCLE.card = card; SAY_CYCLE.n = says.length; SAY_CYCLE.i = 0; }
        says[SAY_CYCLE.i % says.length].click();
        SAY_CYCLE.i++;
        return;
      }
    }
    if (e.ctrlKey && (e.code === 'Space' || e.key === ' ')) {
      const b = vis('#clozeHint');   // 1.9.14: в «Услышь — напиши слово» Ctrl+Пробел = повтор, подсказка — Ctrl+H
      if (b) { e.preventDefault(); b.click(); return; }
    }
  }
  if (S.tab === 'train' && T.active && T.keys) T.keys(e);
});

// =====================================================================
// 4. РЕЖИМЫ ТРЕНИРОВКИ
// =====================================================================

// ---------- 4.1 Флешкарты ----------
function renderFlash(w) {
  const dirSetting = S.settings.card_direction || 'en';
  const dir = dirSetting === 'mix' ? (Math.random() < 0.5 ? 'en' : 'ru') : dirSetting;
  const front = dir === 'en' ? w.term : w.translation;
  const back = dir === 'en' ? w.translation : w.term;
  $('#stage').innerHTML = `
    <div class="flip-wrap"><div class="flip" id="flipCard">
      <div class="face front">${repeatBadge(w)}
        <div class="big-term">${esc(front)}</div>
        <div class="hint">Нажмите на карточку или <kbd>Пробел</kbd>, чтобы перевернуть · <kbd>Ctrl</kbd>+<kbd>Пробел</kbd> — озвучить</div>
      </div>
      <div class="face back">
        <div class="mid-term">${esc(front)}</div>
        <div class="big-trans">${esc(back)}</div>
        ${wordImageHtml(w, 'card-img')}
        ${w.context ? `<div class="context">${highlight(w.context, w.term)}</div>` : ''}
        ${w.definition ? `<div class="def">${IC('reading')} ${esc(w.definition)}</div>` : ''}
        ${w.notes ? `<div class="note">${IC('hint')} ${esc(w.notes)}</div>` : ''}
        ${metaLine(w)}
      </div>
    </div></div>
    <div class="answer-row hidden" id="flashBtns">
      <button class="btn bad" data-r="wrong">Не знал <kbd>1</kbd></button>
      <button class="btn mid" data-r="unsure">Не уверен <kbd>2</kbd></button>
      <button class="btn good" data-r="known">Знал <kbd>3</kbd></button>
    </div>`;
  // flipped — какая сторона видна сейчас; revealed — открывали ли перевод хоть раз.
  // Оценку можно поставить, если перевод уже видели, даже если карточку перевернули обратно.
  let flipped = false, revealed = false, done = false;
  const flip = () => {
    flipped = !flipped;
    $('#flipCard').classList.toggle('flipped', flipped);
    if (flipped) { revealed = true; $('#flashBtns').classList.remove('hidden'); }
  };
  const rate = r => { if (done || !revealed) return; done = true; answer(w, r); nextCard(); };
  $('#flipCard').onclick = flip;
  $$('#flashBtns button').forEach(b => b.onclick = () => rate(b.dataset.r));
  // 1.10.3: Ctrl+Пробел — озвучить видимую сторону (каждое нажатие — следующая 🔊: слово, потом пример)
  let sayI = 0, sayFace = null;
  const sayVisible = () => {
    const face = flipped ? 'back' : 'front';
    const says = $$('#flipCard .face.' + face + ' .say');
    if (!says.length) return;
    if (sayFace !== face) { sayFace = face; sayI = 0; }
    speak(says[sayI % says.length].dataset.say);
    sayI++;
  };
  T.keys = e => {
    if (e.ctrlKey && (e.code === 'Space' || e.key === ' ')) { e.preventDefault(); sayVisible(); }
    else if (e.code === 'Space' || e.key === 'Enter') { e.preventDefault(); flip(); }
    else if (revealed && ['1', '2', '3'].includes(e.key)) { e.preventDefault(); rate({ 1: 'wrong', 2: 'unsure', 3: 'known' }[e.key]); }
  };
}

// ---------- 4.2 Квиз (EN→RU) и 4.3 Обратный квиз (RU→EN) ----------
/** Три случайных неверных варианта из всего словаря (без повторов и без правильного). */
function distractors(w, key, n) {
  const correct = norm(w[key]);
  const seen = new Set([correct]);
  const out = [];
  for (const p of shuffle(T.pool)) {
    const v = norm(p[key]);
    if (p.id === w.id || seen.has(v)) continue;
    seen.add(v);
    out.push(p[key]);
    if (out.length === n) break;
  }
  return out;
}

function renderQuiz(w, reverse, byEar = false) {
  const key = reverse ? 'term' : 'translation';
  const prompt = reverse ? w.translation : w.term;
  const correct = w[key];
  const options = shuffle([correct, ...distractors(w, key, 3)]);
  $('#stage').innerHTML = `
    <div class="quiz">
      <div class="prompt-card">${repeatBadge(w)}
        ${byEar ? listenBtnHtml() : `<div class="big-term">${esc(prompt)}</div>`}
        <div class="prompt-label">${reverse ? 'Выберите английский термин' : byEar ? 'Послушайте и выберите перевод (Пробел — ещё раз)' : 'Выберите перевод'}</div>
      </div>
      <div class="options">${options.map((o, i) =>
        `<button class="opt" data-i="${i}"><span class="num">${i + 1}</span><span>${esc(o)}</span></button>`).join('')}</div>
      <div style="text-align:center"><button class="btn ghost small idk" id="idk">Не знаю <kbd>0</kbd> / <kbd>Esc</kbd></button></div>
      <div class="feedback" id="fb"></div>
      <div class="next-row hidden" id="nextRow"><button class="btn primary" id="btnNext">Дальше <kbd>Enter</kbd></button></div>
    </div>`;
  let answered = false;
  const pick = i => {
    if (answered) return;
    answered = true;
    const ok = i >= 0 && options[i] === correct;
    $$('.opt').forEach((b, j) => {
      b.disabled = true;
      if (options[j] === correct) b.classList.add('correct');
      else if (j === i) b.classList.add('wrong');
    });
    $('#idk').disabled = true;
    $('#fb').innerHTML = (ok ? '<span class="ok">✔ Верно!</span>' : `<span class="no">✖ Правильно: ${esc(correct)}</span>`) +
      (byEar ? `<div class="mid-term" style="margin-top:8px">${esc(w.term)}</div>` : '') +
      (w.context ? `<div class="context" style="margin:10px auto 0">${highlight(w.context, w.term)}</div>` : '') +
      wordImageHtml(w, 'feedback-img');
    quizAnswer(w, ok, i);
    $('#nextRow').classList.remove('hidden');   // дальше — только по кнопке (верный ответ остаётся на экране)
    $('#btnNext').focus();
  };
  $$('.opt').forEach(b => b.onclick = () => pick(+b.dataset.i));
  $('#idk').onclick = () => pick(-1);
  $('#btnNext').onclick = () => nextCard();
  if (byEar) setupListen(w.term);
  T.keys = e => {
    if (byEar && !answered && e.code === 'Space') { e.preventDefault(); speak(w.term); return; }
    if (!answered && ['1', '2', '3', '4'].includes(e.key) && +e.key <= options.length) { e.preventDefault(); pick(+e.key - 1); }
    else if (!answered && e.key === '0') { e.preventDefault(); pick(-1); }
    else if (answered && misclickKey(e)) { e.preventDefault(); misclick(); }
    else if (answered && e.key === 'Enter') { e.preventDefault(); nextCard(); }
  };
}

/* 1.14.0: «Мисклик» в квизах (выбор из 4 вариантов, на слух, по картинке).
   Неверный клик сохраняется не сразу, а при «Дальше» (T.flush). Пока экран открыт, кнопка
   «Мисклик — я знал» (клавиша M) отменяет ошибку: ответ засчитывается как верный, с пометкой misclick. */
const misclickKey = e => e.code === 'KeyM' || e.key === 'Backspace';
let misclick = () => {};
function quizAnswer(w, ok, picked) {
  misclick = () => {};
  if (ok || picked < 0) { answer(w, ok ? 'known' : 'wrong'); return; }   // «Не знаю» — ошибка, мисклика нет
  playSfx('bad');
  T.flush = () => { T.muteSfx = true; try { answer(w, 'wrong'); } finally { T.muteSfx = false; } };
  const nr = $('#nextRow');
  nr.insertAdjacentHTML('afterbegin', '<button class="btn ghost" id="btnMisclick" title="Я знал ответ, но нажал не ту кнопку — не считать ошибкой">Мисклик — я знал <kbd>M</kbd></button>');
  misclick = () => {
    if (!T.flush) return;
    T.flush = null;
    misclick = () => {};
    answer(w, 'known', 'misclick');
    const wb = $('.opt.wrong'); if (wb) { wb.classList.remove('wrong'); wb.classList.add('misclicked'); }
    const no = $('#fb .no'); if (no) { no.className = 'ok'; no.textContent = '✔ Засчитано как верно (мисклик)'; }
    $('#btnMisclick')?.remove();
    $('#btnNext').focus();
  };
  $('#btnMisclick').onclick = () => misclick();
}

// ---------- 4.4 Матчинг ----------
/*
  Партия: 5 терминов слева и 7 переводов справа — 5 правильных + 2 «лишних» из словаря.
  Лишние переводы нужны, чтобы последнюю пару нельзя было угадать методом исключения.
  Соединять: клик слева → клик справа (или наоборот), либо перетащить термин на перевод.
*/
const MATCH_PAIRS = 5;
const MATCH_DECOYS = 2;

function nextMatchBatch() {
  if (!T.queue.length) return finishSession(true);
  const batch = [], ids = new Set(), rest = [];
  while (T.queue.length && batch.length < MATCH_PAIRS) {
    const w = T.queue.shift();
    if (ids.has(w.id)) { rest.push(w); continue; }
    ids.add(w.id); batch.push(w);
  }
  T.queue.unshift(...rest);

  const texts = new Set(batch.map(w => norm(w.translation)));
  const decoys = [];
  for (const p of shuffle(T.pool)) {
    if (decoys.length >= (batch.length === 1 ? 3 : MATCH_DECOYS)) break;
    const v = norm(p.translation);
    if (!texts.has(v)) { texts.add(v); decoys.push(p.translation); }
  }
  const M = {
    left: shuffle(batch),
    right: shuffle([...batch.map(w => ({ text: w.translation })), ...decoys.map(t => ({ text: t, decoy: true }))]),
    selL: null, selR: null, done: 0, erred: new Set(),
  };
  T.M = M;
  const hasRepeat = batch.some(w => w._repeat);
  $('#stage').innerHTML = `
    <div class="match-grid">
      <div class="match-col"><h4>English</h4>${M.left.map((w, i) =>
        `<div class="m-item" draggable="true" data-l="${i}">${esc(w.term)}</div>`).join('')}</div>
      <div class="match-col"><h4>Русский</h4>${M.right.map((r, i) =>
        `<div class="m-item" data-r="${i}">${esc(r.text)}</div>`).join('')}</div>
    </div>
    <div class="match-note">Соедините пары: клик слева → клик справа, или перетащите термин на перевод.
      Справа есть ${decoys.length} ${plural(decoys.length, 'лишний вариант', 'лишних варианта', 'лишних вариантов')}.
      ${hasRepeat ? '<br>' + IC('review') + ' В этой партии есть повтор ошибок.' : ''}</div>
    <div class="next-row hidden" id="nextRow"><button class="btn primary" id="btnNext">Дальше <kbd>Enter</kbd></button></div>`;
  $('#btnNext').onclick = () => nextCard();

  const L = i => $(`.m-item[data-l="${i}"]`), R = i => $(`.m-item[data-r="${i}"]`);
  const clearSel = () => { $$('.m-item.sel').forEach(x => x.classList.remove('sel')); M.selL = M.selR = null; };

  const tryPair = (li, ri) => {
    const w = M.left[li], r = M.right[ri];
    if (L(li).classList.contains('done') || R(ri).classList.contains('done')) return;
    clearSel();
    if (norm(r.text) === norm(w.translation)) {
      L(li).classList.add('done'); R(ri).classList.add('done');
      L(li).draggable = false;
      M.done++;
      // засчитываем, только если на этой доске по слову не было ошибки (иначе слово вернётся позже)
      if (!M.erred.has(w.id)) answer(w, 'known');
      if (M.done === M.left.length) {   // партия собрана — ждём «Дальше»
        $('#nextRow').classList.remove('hidden');
        $('#btnNext').focus();
        T.keys = e => { if (e.key === 'Enter') { e.preventDefault(); nextCard(); } };
      }
    } else {
      [L(li), R(ri)].forEach(el => { el.classList.add('err'); setTimeout(() => el.classList.remove('err'), 500); });
      if (!M.erred.has(w.id)) { M.erred.add(w.id); answer(w, 'wrong'); }
    }
  };

  $$('.m-item[data-l]').forEach(el => {
    const i = +el.dataset.l;
    el.onclick = () => {
      if (el.classList.contains('done')) return;
      if (M.selR !== null) return tryPair(i, M.selR);
      const was = M.selL === i;
      clearSel();
      if (!was) { M.selL = i; el.classList.add('sel'); }
    };
    el.ondragstart = e => { e.dataTransfer.setData('text/plain', String(i)); clearSel(); };
  });
  $$('.m-item[data-r]').forEach(el => {
    const i = +el.dataset.r;
    el.onclick = () => {
      if (el.classList.contains('done')) return;
      if (M.selL !== null) return tryPair(M.selL, i);
      const was = M.selR === i;
      clearSel();
      if (!was) { M.selR = i; el.classList.add('sel'); }
    };
    el.ondragover = e => { if (!el.classList.contains('done')) { e.preventDefault(); el.classList.add('over'); } };
    el.ondragleave = () => el.classList.remove('over');
    el.ondrop = e => {
      e.preventDefault(); el.classList.remove('over');
      const li = e.dataTransfer.getData('text/plain');
      if (li !== '') tryPair(+li, i);
    };
  });
}

// ---------- 4.5 Составь предложение ----------
function renderSentence(w) {
  renderAiWrite(w, {
    prompt: `<div class="big-term">${esc(w.term)}</div>
        <div class="prompt-label">${esc(w.translation)}</div>`,
    placeholder: 'Составьте своё предложение на английском с этим выражением…',
    plainBtn: 'Показать образец',
    yoursLabel: 'Ваше предложение',
    sample: `<div class="sample"><small>Образец</small>${w.context ? highlight(w.context, w.term) : '<i class="muted">Примера нет — оцените себя сами (пример можно добавить в Словаре).</i>'}</div>`,
    request: mine => ({ term: w.term, translation: w.translation, sentence: mine, context: w.context || '' }),
    labels: { wrong: 'Не справился', unsure: 'Не уверен', known: 'Справился' },
  });
}

/**
 * 1.11.1: общий ход для заданий «напиши текст → проверка ИИ → оценка» («Составь предложение»,
 * «Переведи предложение»). Нет ключа / выключено / сбой / «Оценю сам» — образец и самооценка, как раньше.
 */
function renderAiWrite(w, cfg) {
  $('#stage').innerHTML = `
    <div class="sentence">
      <div class="prompt-card">${repeatBadge(w)}
        ${cfg.prompt}
      </div>
      <textarea id="sentInput" placeholder="${esc(cfg.placeholder)}"></textarea>
      <div class="next-row" id="revealRow"><button class="btn primary" id="btnReveal">${aiReady() ? IC('perfect') + ' Проверить' : esc(cfg.plainBtn)} <kbd>Ctrl</kbd>+<kbd>Enter</kbd></button></div>
      <div id="compare" class="hidden"></div>
    </div>`;
  const input = $('#sentInput');
  setTimeout(() => input.focus(), 0);
  let revealed = false, done = false, busy = false, suggested = null, cancelCheck = null;
  const tok = T.token;
  const L = cfg.labels;
  const VERDICT = Object.assign({
    correct: ['ok', '✔ Верно', 'known'], minor: ['mid', '≈ Почти: слово использовано верно, есть мелкие ошибки', 'unsure'],
    wrong: ['no', '✖ Не получилось', 'wrong'],
  }, cfg.verdicts || {});
  const show = (mine, ai, aiErr) => {
    revealed = true;
    $('#revealRow').classList.add('hidden');
    $('#compare').classList.remove('hidden');
    let aiHtml = '';
    if (ai) {
      const [cls, label] = VERDICT[ai.verdict];
      const fixed = ai.corrected && ai.corrected.trim() !== mine.trim();
      aiHtml = `<div class="ai-check ai-${cls}"><div class="ai-verdict">${label}</div>
        ${ai.feedback ? `<div class="ai-feedback">${esc(ai.feedback)}</div>` : ''}
        ${(ai.mistakes || []).length ? `<ul class="ai-mistakes">${ai.mistakes.map(m =>
          `<li${m.not_found ? ' class="nf" title="Этого фрагмента нет в отправленном тексте — возможно, ИИ ошибся"' : ''}><s>${esc(m.wrong)}</s> → <b>${esc(m.right)}</b>${m.note ? ` <span class="muted">— ${esc(m.note)}</span>` : ''}${m.not_found ? ' <span class="muted">(в тексте не найдено?)</span>' : ''}</li>`).join('')}</ul>` : ''}
        ${fixed ? `<div class="ai-fixed"><small>Твой текст, исправленный</small>${highlight(ai.corrected, w.term)}</div>` : ''}
        <div class="ai-note muted">Проверил ${esc(ai.by || 'ИИ')}${ai.model ? ' (' + esc(ai.model) + ')' : ''}${ai.fell_back ? ' — основная модель не ответила, проверила запасная' : ''}${ai.ms ? ' · ' + (ai.ms / 1000).toFixed(1) + ' с' : ''} · осталось сегодня: ${ai.left_today}</div></div>`;
      suggested = VERDICT[ai.verdict][2];
    } else if (aiErr) {
      aiHtml = `<div class="ai-check ai-err">Автопроверка не сработала: ${esc(aiErr)}<br><span class="muted">Оцените себя сами — или попробуйте ещё раз.</span>
        ${mine ? '<div><button class="btn small" id="aiRetry">↻ Повторить проверку</button></div>' : ''}</div>`;
    }
    // 1.8.10: кнопки оценки — сразу под вердиктом, без прокрутки; свой текст при проверке ИИ
    // не дублируем (он и так в поле выше), картинка — меньше и в конце
    const buttons = `<div class="answer-row">
        <button class="btn bad" data-r="wrong">${L.wrong} <kbd>1</kbd></button>
        <button class="btn mid" data-r="unsure">${L.unsure} <kbd>2</kbd></button>
        <button class="btn good" data-r="known">${L.known} <kbd>3</kbd></button>
      </div>
      ${suggested ? '<div class="ai-note muted" style="text-align:center"><kbd>Enter</kbd> — принять эту оценку (выделена), или выберите другую</div>' : ''}`;
    $('#compare').innerHTML = ai
      ? `${aiHtml}${buttons}<div class="compare">${cfg.sample}</div>${wordImageHtml(w, 'feedback-img small-img')}`
      : `${aiHtml}<div class="compare">
        <div class="yours"><small>${esc(cfg.yoursLabel)}</small>${mine ? esc(mine) : '<i class="muted">(пусто)</i>'}</div>${cfg.sample}
      </div>${buttons}${wordImageHtml(w, 'feedback-img small-img')}`;
    input.classList.add('done');
    const row = $('#compare .answer-row');
    if (row && row.scrollIntoView) row.scrollIntoView({ block: 'nearest' });
    $$('#compare .answer-row button').forEach(b => {
      if (b.dataset.r === suggested) b.classList.add('ai-pick');
      b.onclick = () => rate(b.dataset.r);
    });
    // 1.9.10: ИИ не ответил (перегружен) — можно отправить проверку ещё раз
    const rb = $('#aiRetry');
    if (rb) rb.onclick = () => {
      revealed = false; suggested = null;
      $('#compare').classList.add('hidden'); $('#compare').innerHTML = '';
      $('#revealRow').classList.remove('hidden');
      const sg = $('#btnSelfGrade'); if (sg) sg.remove();
      reveal();
    };
  };
  const reveal = async () => {
    if (revealed || busy) return;
    const mine = input.value.trim();
    if (aiReady() && mine) {
      busy = true;
      input.disabled = true;
      const btn = $('#btnReveal');
      btn.disabled = true; btn.innerHTML = 'Проверяю… <span class="ai-sec">0 с</span>';
      // 1.8.8: можно не ждать — «Оценю сам» (или Esc)
      $('#revealRow').insertAdjacentHTML('beforeend', '<button class="btn ghost small" id="btnSelfGrade">Оценю сам <kbd>Esc</kbd></button>');
      const t0 = Date.now();
      const tick = setInterval(() => { const x = $('.ai-sec'); if (x) x.textContent = Math.round((Date.now() - t0) / 1000) + ' с'; }, 500);
      let settled = false;
      const finish = (ai, err) => {
        if (settled) return;
        settled = true; busy = false; clearInterval(tick); clearTimeout(guard);
        if (T.token !== tok) return;   // уже ушли к другой карточке
        if (ai) S.ai.left_today = ai.left_today;
        show(mine, ai, err);
      };
      cancelCheck = () => finish(null, null);
      $('#btnSelfGrade').onclick = cancelCheck;
      const guard = setTimeout(() => finish(null, 'нет ответа за 20 с'), 20000);
      api('ai/check', 'POST', cfg.request(mine))
        .then(ai => finish(ai, null), e => finish(null, e.message));
      return;
    }
    input.disabled = true;
    show(mine, null, null);
  };
  const rate = r => { if (done) return; done = true; answer(w, r, input.value.trim()); nextCard(); };
  $('#btnReveal').onclick = reveal;
  T.keys = e => {
    if (busy && e.key === 'Escape' && cancelCheck) { e.preventDefault(); e.stopPropagation(); cancelCheck(); }
    else if (!revealed && e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); reveal(); }
    else if (revealed && ['1', '2', '3'].includes(e.key)) { e.preventDefault(); rate({ 1: 'wrong', 2: 'unsure', 3: 'known' }[e.key]); }
    else if (revealed && suggested && e.key === 'Enter' && !e.ctrlKey) { e.preventDefault(); rate(suggested); }
  };
}

// ---------- Автопроверка предложений (1.8.3 Claude, 1.8.4 Gemini) ----------
const aiReady = () => !!(S.ai && S.ai.configured && S.ai.enabled && S.ai.left_today > 0);
async function loadAi() {
  try { S.ai = await api('ai/status'); } catch (_) { S.ai = null; }
  renderAiCard();
}
function renderAiCard() {
  const box = $('#aiStatus');
  if (!box) return;
  const a = S.ai;
  if (!a) { box.innerHTML = '<span class="muted">Не удалось узнать состояние.</span>'; return; }
  box.innerHTML = a.configured
    ? `<b class="ok">✔ Ключ ${esc(a.provider_name)} сохранён</b>${a.encrypted ? ' (зашифрован Windows)' : ''}<br>
       Сегодня проверок: <b>${a.used_today}</b> из ${a.daily_limit} · в этом месяце: ${a.month_checks}` +
      (a.free ? ` (бесплатный тариф ${esc(a.provider_name)})` : ` (≈ $${a.month_cost_usd.toFixed(4)})`) +
      (a.provider !== 'claude' ? (a.backups && a.backups.length ? `<br>Запасной проверяющий: <b>${a.backups.map(esc).join(', ')}</b> — если ${esc(a.provider_name)} не ответит`
        : `<br><span class="muted">Запасного нет: сохраните ключ ${a.provider === 'gemini' ? 'Groq' : 'Gemini'} (выберите его выше, сохраните ключ и верните ${esc(a.provider_name)}) — он подхватит при сбое.</span>`) : '')
    : `<span class="muted">Ключ ${esc(a.provider_name)} не указан — в «Составь предложение» и «Переведи предложение» вы оцениваете себя сами.</span>`;
  $('#aiProvider').value = a.provider;
  $('#aiModel').innerHTML = a.models.map(m => `<option value="${esc(m)}">${esc(m)}</option>`).join('');
  $('#aiModel').value = a.model;
  $('#aiKey').placeholder = a.provider === 'gemini' ? 'AIza…  (вставьте ключ из Google AI Studio)'
    : a.provider === 'groq' ? 'gsk_…  (вставьте ключ с console.groq.com → API Keys)' : 'sk-ant-…  (вставьте ключ из Claude Console)';
  $('#aiLimit').value = a.daily_limit;
  $('#aiEnabled').checked = a.enabled;
  $('#aiForget').classList.toggle('hidden', !a.configured);
}
function setupAiSettings() {
  $('#aiSaveKey').onclick = async () => {
    const key = $('#aiKey').value.trim();
    if (!key) { toast('Вставьте ключ в поле', 'err'); return; }
    const b = $('#aiSaveKey'); b.disabled = true; b.textContent = 'Проверяю ключ…';
    try { S.ai = await api('ai/key', 'POST', { key }); $('#aiKey').value = ''; toast('Ключ работает и сохранён', 'ok'); renderAiCard(); }
    catch (e) { toast(esc(e.message), 'err', 6000); }
    finally { b.disabled = false; b.textContent = 'Сохранить ключ'; }
  };
  $('#aiForget').onclick = async () => {
    if (!(await confirmBox('Удалить ключ?', 'Ключ будет удалён с этого компьютера. На сайте, где вы его создали, он останется — его можно удалить и там.', 'Удалить', 'danger'))) return;
    try { S.ai = await api('ai/key', 'POST', { key: '' }); renderAiCard(); toast('Ключ удалён', 'ok'); } catch (e) { toast(esc(e.message), 'err'); }
  };
  const saveOpts = async () => {
    try { S.ai = await api('ai/options', 'POST', { daily_limit: $('#aiLimit').value, enabled: $('#aiEnabled').checked }); renderAiCard(); toast('Сохранено', 'ok', 1200); }
    catch (e) { toast(esc(e.message), 'err'); }
  };
  $('#aiLimit').onchange = saveOpts;
  $('#aiProvider').onchange = async () => {
    try { S.ai = await api('ai/options', 'POST', { provider: $('#aiProvider').value }); renderAiCard(); } catch (e) { toast(esc(e.message), 'err'); }
  };
  $('#aiModel').onchange = async () => {
    try { S.ai = await api('ai/options', 'POST', { model: $('#aiModel').value }); renderAiCard(); toast('Модель: ' + esc(S.ai.model), 'ok', 1500); } catch (e) { toast(esc(e.message), 'err'); }
  };
  $('#aiEnabled').onchange = saveOpts;
}

// ---------- 4.6–4.8 Фразы в контексте ----------
/** Случайный пример слова (needRu — только с русским переводом). */
function pickExample(w, needRu = false) {
  const list = (w.examples || []).filter(e => !needRu || e.ru);
  return list.length ? list[Math.floor(Math.random() * list.length)] : null;
}
const escRe = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Варианты термина: «to plug in / plug back in» → ['plug back in', 'plug in'] (длинные первыми). */
function termVariantsJs(term) {
  return String(term).replace(/\(.*?\)/g, ' ').split('/')
    .map(v => v.replace(/^\s*to\s+/i, '').replace(/[.!?]+\s*$/, '').replace(/\s+/g, ' ').trim())
    .filter(Boolean).sort((a, b) => b.length - a.length);
}

/** Найти термин в предложении с учётом окончаний: isolate → isolates / isolated / isolating. */
// 1.11.2: словарная форма с «be» и «someone/something» находится в примере:
//   be worth → is worth, set somebody back → set you back, learn by heart → learned them by heart
const FT_BE = '(?:be|is|are|am|was|were|been|being)';
const FT_SLOT = "[A-Za-z'-]+(?:\\s+[A-Za-z'-]+){0,2}";   // кто-то / что-то: 1–3 слова
const FT_SLOTS = new Set(['someone', 'somebody', 'something', 'sb', 'sth', "someone's", "somebody's", "one's"]);
function findTerm(sentence, term) {
  const text = sentence.replace(/[’‘]/g, "'");
  const wordPat = wd => {
    const lw = wd.toLowerCase();
    if (lw === 'be') return FT_BE;
    if (FT_SLOTS.has(lw)) return FT_SLOT;
    if (wd.length === 3 && /^[a-z]+$/i.test(wd)) return escRe(wd) + '(?:s|es|ed|d|ing)?';   // end → ends, gap → gaps, lie → lies
    if (wd.length <= 3 || !/^[a-z]+$/i.test(wd)) return escRe(wd);
    const stem = /[ey]$/i.test(wd) ? wd.slice(0, -1) : wd;   // simplify → simplif(ies), isolate → isolat(ed)
    return escRe(stem) + '[a-z]{0,4}';
  };
  const hitOf = (m, v) => {
    const start = m.index + m[1].length;
    return { start, end: start + m[2].length, text: sentence.slice(start, start + m[2].length), variant: v };
  };
  const variants = termVariantsJs(term);
  for (const v of variants) {
    const pat = v.replace(/[’‘]/g, "'").split(' ').map(wordPat).join('\\s+');
    const m = new RegExp('(^|[^A-Za-z])(' + pat + ')(?![A-Za-z])', 'i').exec(text);
    if (m) return hitOf(m, v);
  }
  // 1.11.2: дополнение между глаголом и остальной фразой: learn by heart → learned THEM by heart,
  //   carry out → carried the tests out. Только если точного совпадения нет.
  for (const v of variants) {
    const ws = v.replace(/[’‘]/g, "'").split(' ');
    if (ws.length < 2 || !/^[a-z]+$/i.test(ws[0]) || ws[0].toLowerCase() === 'be') continue;
    const pat = wordPat(ws[0]) + "(?:\\s+[A-Za-z'-]+){1,3}?\\s+" + ws.slice(1).map(wordPat).join('\\s+');
    const m = new RegExp('(^|[^A-Za-z])(' + pat + ')(?![A-Za-z])', 'i').exec(text);
    if (m) return hitOf(m, v);
  }
  return null;
}

/** Предложение с подсвеченным фрагментом [start, end). */
const markRange = (s, a, b) => esc(s.slice(0, a)) + '<mark>' + esc(s.slice(a, b)) + '</mark>' + esc(s.slice(b));

/** Расстояние Левенштейна — чтобы опечатку в одну букву считать «почти верно». */
function lev(a, b) {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++)
    d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return d[a.length][b.length];
}
// 1.9.15: скобки тоже не считаются («least common multiple LCM» = «least common multiple (LCM)»)
const cleanAns = s => String(s).toLowerCase().replace(/[’‘]/g, "'").replace(/[.,!?;:"«»()[\]{}]/g, ' ').replace(/\s+/g, ' ').trim();

/**
 * 1.12.1: сокращения и полные формы — одно и то же (Ilya: «There's» вместо «There is» засчитали ошибкой).
 * Слова (уже в нижнем регистре) сводим к сокращённой форме: there is / there has → there's, do not → don't,
 * cannot / can not → can't, I am → i'm, they will → they'll… Применяем к обеим сторонам сравнения.
 * Вход: [{ t, w }] (w — номер слова в исходной фразе) → [{ t, ws: [номера слов] }].
 */
const CONTR_SUBJ = new Set(['i', 'you', 'we', 'they', 'he', 'she', 'it', 'there', 'here', 'that', 'what', 'who', 'where', 'how', 'when', 'why']);
const CONTR_AUX = { am: "'m", are: "'re", is: "'s", has: "'s", have: "'ve", will: "'ll", would: "'d", had: "'d" };
const CONTR_NOT = new Set(['do', 'does', 'did', 'is', 'are', 'was', 'were', 'have', 'has', 'had', 'could', 'would', 'should', 'must', 'need', 'might', 'ought']);
function contractToks(list) {
  const src = list.map(x => ({ t: String(x.t).replace(/[’‘`´]/g, "'"), ws: [x.w] }));
  const out = [];
  for (let i = 0; i < src.length; i++) {
    const a = src[i], b = src[i + 1];
    if (a.t === 'cannot') { out.push({ t: "can't", ws: a.ws }); continue; }
    if (b && b.t === 'not') {
      const t = a.t === 'can' ? "can't" : a.t === 'will' ? "won't" : a.t === 'shall' ? "shan't" : CONTR_NOT.has(a.t) ? a.t + "n't" : '';
      if (t) { out.push({ t, ws: [...a.ws, ...b.ws] }); i++; continue; }
    }
    if (b && CONTR_SUBJ.has(a.t) && CONTR_AUX[b.t] && (b.t !== 'am' || a.t === 'i')) {
      out.push({ t: a.t + CONTR_AUX[b.t], ws: [...a.ws, ...b.ws] }); i++; continue;
    }
    if (/^(\w+)n't$/.test(a.t) && !/^(can|won|shan)'?t$/.test(a.t)) a.t = a.t.replace(/^(\w+)n't$/, "$1n't");
    out.push(a);
  }
  return out;
}
/** Строки-токены → сокращённые токены (без привязки к словам). */
const contractStr = arr => contractToks(arr.map((t, w) => ({ t, w }))).map(x => x.t);

// ---------- 4.6 Вставь пропущенное ----------
/*
  Берём пример, где встречается термин, и вместо него ставим поле ввода.
  Ответ проверяется ПО СЛОВАМ, одно правило для всех:
    • слово верное — совпало полностью (регистр и знаки препинания не важны);
    • опечатка — отличается на одну букву (лишняя, пропущенная, другая или две соседние переставлены);
      только для слов от 3 букв: «in» вместо «on» — это другое слово, а не опечатка;
    • иначе слово неверное.
  Какие ответы засчитываются:
    • форма из предложения, варианты через «/» и «Тоже верно» в нужной форме → «Знал»;
    • тот же вариант без нужного окончания (combine вместо combining) → «почти» («Не уверен»);
    • уточнение из скобок, которое уже стоит в предложении (solve for x) → «почти»;
    • лишнее «to» в начале → «почти»;
    • опечатки (без неверных слов) → «Не уверен»; подсказка «первые буквы» → максимум «Не уверен».
  После проверки каждое слово ответа подсвечено: зелёное — верно, жёлтое — опечатка, красное — неверно.
  Результат сохраняется только по кнопке «Дальше»: до этого можно нажать «Мой ответ тоже верный».
*/

/**
 * 1.12.2: числа и знаки так, как их читает голос: 12 − 5 = 7 ↔ twelve minus five equals seven.
 * Ilya: в диктанте «twelve minus five equals seven» засчитали ошибкой. Применяется к обеим сторонам сравнения.
 */
const NUM_W = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen',
  'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
const TENS_W = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
function numWords(n) {
  if (n < 20) return NUM_W[n];
  if (n < 100) return TENS_W[Math.floor(n / 10)] + (n % 10 ? ' ' + NUM_W[n % 10] : '');
  if (n < 1000) return NUM_W[Math.floor(n / 100)] + ' hundred' + (n % 100 ? ' ' + numWords(n % 100) : '');
  if (n < 1e6) return numWords(Math.floor(n / 1000)) + ' thousand' + (n % 1000 ? ' ' + numWords(n % 1000) : '');
  if (n < 1e9) return numWords(Math.floor(n / 1e6)) + ' million' + (n % 1e6 ? ' ' + numWords(n % 1e6) : '');
  return String(n);
}
function spokenNorm(str) {
  let t = String(str ?? '').replace(/[’‘]/g, "'");
  t = t.replace(/(\d),(?=\d{3}\b)/g, '$1');                                   // 1,000 → 1000
  t = t.replace(/(\d)\s*[−–-]\s*(?=[\d(a-zA-Z])/g, (m, d) => d + ' minus ')    // 12 − 5, 3 - x
    .replace(/(^|[\s(=])[−–-]\s*(?=[\d(a-zA-Z])/g, '$1minus ')                   // −3, = −x
    .replace(/\s[−–]\s/g, ' minus ')
    .replace(/\+/g, ' plus ').replace(/=/g, ' equals ').replace(/[×·]/g, ' times ').replace(/÷/g, ' divided by ')
    .replace(/%/g, ' percent ').replace(/≈/g, ' is approximately ').replace(/≠/g, ' is not equal to ')
    .replace(/²/g, ' squared ').replace(/³/g, ' cubed ');
  t = t.replace(/(\d)(?!(?:st|nd|rd|th)\b)([a-zA-Z])/g, '$1 $2');                       // 3x → 3 x (но 5th)
  t = t.replace(/(\d+)\.(\d+)/g, (m, a, b) => `${a} point ${b.split('').join(' ')}`);    // 2.5 → 2 point 5
  t = t.replace(/\d+/g, m => (m.length > 1 && m[0] === '0' ? m.split('').map(d => NUM_W[+d]).join(' ') : numWords(+m)));
  // слова: twenty-one → twenty one; one hundred and five → one hundred five; is equal to / equal to → equals
  t = t.replace(/\b(twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety)-(one|two|three|four|five|six|seven|eight|nine)\b/gi, '$1 $2')
    .replace(/\b(hundred|thousand|million) and\b/gi, '$1')
    .replace(/\b(is )?equal to\b/gi, 'equals').replace(/\bequal\b/gi, 'equals');
  return t;
}
/** Слова ответа: без регистра, знаков препинания и лишних пробелов; числа и знаки — словами (1.12.2). */
const toks = s => cleanAns(spokenNorm(s)).split(' ').filter(Boolean);

/** Расстояние Дамерау—Левенштейна: перестановка двух соседних букв считается одним отличием. */
function dlev(a, b) {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
    }
  }
  return d[a.length][b.length];
}

/** Одно слово: 'ok' | 'typo' | 'bad'. */
function wordCmp(given, need) {
  if (given === need) return 'ok';
  if (given.length >= 3 && need.length >= 3 && dlev(given, need) === 1) return 'typo';
  return 'bad';
}

/** Сравнение ответа с вариантом по позициям слов. */
function cmpTokens(g, c) {
  g = contractStr(g); c = contractStr(c);   // 1.12.1: it is = it's
  const marks = [];
  for (let i = 0; i < Math.max(g.length, c.length); i++) {
    if (i >= g.length) marks.push({ text: '___', need: c[i], st: 'bad' });
    else if (i >= c.length) marks.push({ text: g[i], need: '', st: 'bad' });
    else marks.push({ text: g[i], need: c[i], st: wordCmp(g[i], c[i]) });
  }
  const level = marks.some(m => m.st === 'bad') ? 'bad' : marks.some(m => m.st === 'typo') ? 'typo' : 'ok';
  // 1.10.2: пробел не там («plot th epoints») или одна опечатка во всей фразе — опечатка, не ошибка
  if (level === 'bad' && g.length && c.length) {
    const gj = g.join(''), cj = c.join('');
    if (gj === cj || (cj.length >= 6 && dlev(gj, cj) <= 1)) {
      return { marks: g.map(t => ({ text: t, need: c.join(' '), st: 'typo' })), level: 'typo', spaced: true };
    }
  }
  return { marks, level };
}

/** Тип окончания слова в предложении: '' | 's' | 'ed' | 'ing'. */
function suffixClass(base, form) {
  if (base === form) return '';
  if (/ing$/.test(form) && !/ing$/.test(base)) return 'ing';
  if (/ed$/.test(form) || (/d$/.test(form) && /e$/.test(base))) return 'ed';
  if (/s$/.test(form) && !/s$/.test(base)) return 's';
  return '';
}

/** Формы слова с нужным окончанием: cross + 's' → crosses; plug + 'ed' → plugged / pluged (берём обе). */
function inflections(w, cls) {
  const out = new Set();
  const last = w.slice(-1);
  if (!cls) out.add(w);
  else if (cls === 's') out.add(/(s|x|z|ch|sh)$/.test(w) ? w + 'es' : /[^aeiou]y$/.test(w) ? w.slice(0, -1) + 'ies' : w + 's');
  else if (cls === 'ed') {
    if (/e$/.test(w)) out.add(w + 'd');
    else if (/[^aeiou]y$/.test(w)) out.add(w.slice(0, -1) + 'ied');
    else { out.add(w + 'ed'); out.add(w + last + 'ed'); }
  } else if (cls === 'ing') {
    if (/ie$/.test(w)) out.add(w.slice(0, -2) + 'ying');
    else if (/[^e]e$/.test(w)) out.add(w.slice(0, -1) + 'ing');
    else { out.add(w + 'ing'); out.add(w + last + 'ing'); }
  }
  return [...out];
}
/** Слово из «Тоже верно» уже записано с окончанием (например, сохранено кнопкой «Мой ответ тоже верный»: crosses).
 *  -ss / -us / -is окончанием не считаем: cross, focus, axis — это основа слова. */
const looksInflected = (w, cls) => (cls === 's' && /s$/.test(w) && !/(ss|us|is)$/.test(w)) ||
  (cls === 'ed' && /ed$/.test(w)) || (cls === 'ing' && /ing$/.test(w));

/** Все засчитываемые ответы для карточки «Вставь пропущенное». */
function clozeCandidates(w, sentence, hit) {
  const cands = [];
  const add = (tokens, kind, msg = '') => { if (tokens.length) cands.push({ tokens, kind, msg }); };
  const variants = termVariantsJs(w.term);
  const alts = (w.alternatives || []).map(a => a.replace(/^\s*to\s+/i, ''));
  const sources = [...variants, ...alts];
  if (!hit) {   // в примере нет термина дословно — просим написать сам термин
    for (const s of sources) add(toks(s), 'full');
    for (const p of String(w.term).split('/')) add(toks(p.replace(/[()]/g, ' ').replace(/^\s*to\s+/i, '')), 'full');
    return cands;
  }
  const exact = toks(hit.text);
  add(exact, 'full');
  // какое слово в предложении изменено и каким окончанием (intersect → intersects: слово 0, окончание 's')
  const base = toks(hit.variant);
  let k = 0, cls = '';
  for (let i = 0; i < Math.min(base.length, exact.length); i++) {
    if (base[i] !== exact[i]) { k = i; cls = suffixClass(base[i], exact[i]); break; }
  }
  for (const s of sources) {
    const b = toks(s);
    if (!b.length) continue;
    const kk = Math.min(k, b.length - 1);
    for (const f of inflections(b[kk], cls)) {
      const t = [...b]; t[kk] = f;
      add(t, 'full', cleanAns(t.join(' ')) === cleanAns(hit.text) ? '' : `в примере использовано: «${hit.text}»`);
    }
    if (cls) {
      if (alts.includes(s) && looksInflected(b[kk], cls)) add(b, 'full', `в примере использовано: «${hit.text}»`);
      else add(b, 'almost', `в этом предложении нужна форма «${hit.text}»`);
    }
  }
  // уточнение в скобках, которое уже стоит в предложении: «solve for (x)» → ответ «solve for x»
  const after = cleanAns(sentence.slice(hit.end));
  for (const p of String(w.term).split('/')) {
    const m = /\(([^)]+)\)/.exec(p);
    if (!m) continue;
    const extra = cleanAns(m[1]);
    if (after.startsWith(extra)) add(toks(p.replace(/[()]/g, ' ').replace(/^\s*to\s+/i, '')), 'almost', `«${m[1]}» уже есть в предложении`);
  }
  return cands;
}

/** Оценить ответ: { res: 'known'|'unsure'|'wrong', msg, marks } */
function judgeCloze(given, w, sentence, hit, usedHint) {
  const g = toks(given);
  const cands = clozeCandidates(w, sentence, hit);
  // приоритет: точный ответ > «почти» без опечаток (не та форма) > ответ с опечаткой > неверно
  const score = c => (c.kind === 'full' ? 2 : 0) + (c.level === 'ok' ? 4 : c.level === 'typo' ? 1 : -99);
  let best = null;
  for (const c of cands) {
    Object.assign(c, cmpTokens(g, c.tokens));
    if (!best || score(c) > score(best)) best = c;
  }
  // лишнее «to» в начале ответа
  if ((!best || best.level === 'bad') && g[0] === 'to' && g.length > 1) {
    const again = judgeCloze(g.slice(1).join(' '), w, sentence, hit, usedHint);
    if (again.res !== 'wrong') return { ...again, res: 'unsure', msg: 'без «to»: в этом месте предложения оно не нужно', marks: [{ text: 'to', st: 'bad' }, ...again.marks] };
  }
  const expected = hit ? hit.text : (termVariantsJs(w.term)[0] || w.term);
  if (!best || best.level === 'bad') {
    const marks = cmpTokens(g, toks(expected)).marks;
    return { res: 'wrong', msg: `Правильно: «${expected}»`, marks };
  }
  const typos = best.marks.filter(m => m.st === 'typo');
  if (best.level === 'typo') {
    const list = best.spaced ? `«${g.join(' ')}» → ${best.tokens.join(' ')}` : typos.map(m => `«${m.text}» → ${m.need}`).join(', ');
    return { res: 'unsure', msg: `Опечатка: ${list}` + (best.msg ? ` · ${best.msg}` : ''), marks: best.marks };
  }
  if (best.kind === 'almost') return { res: 'unsure', msg: 'Почти: ' + best.msg, marks: best.marks };
  return { res: usedHint ? 'unsure' : 'known', msg: (best.msg ? 'Верно! ' + best.msg : 'Верно!') + (usedHint ? ' (с подсказкой — засчитано как «не уверен»)' : ''), marks: best.marks };
}

// ---------- 4.6а Куски длинной фразы (1.7.8) ----------
/*
  Если пропуск длиннее CLOZE_MAX слов, угадать его целиком невозможно. Тогда фраза делится на
  смысловые куски по 2–6 слов, и в каждом показе пропускается ровно один кусок (остальное видно).
    • ручная разметка — поле «Куски для пропуска» (cloze_parts): «for every change | you apply | …»;
      берётся, если без «|» она совпадает с фразой (регистр и знаки не важны);
    • иначе автоматически: сначала по знакам препинания, затем по границам групп слов
      (перед предлогом, союзом, местоимением-подлежащим, артиклем); кусок не кончается служебным
      словом и не состоит только из служебных слов;
    • какой кусок пропустить: ни разу не показанный → с ошибкой в прошлый раз → давно не показанный
      (статистика по кускам — w.cloze_stats, сохраняется сервером при ответе).
  Для интервального повторения это одна карточка: ответ по куску — ответ по карточке.
*/
const CLOZE_MAX = 6;
const CL_PREP = new Set('to of in on at for with by from into onto over under between across through about without within as than per via along among upon towards toward after before during'.split(' '));
const CL_CONJ = new Set('and or but so that which who whom whose where when while if because until unless then nor whereas since'.split(' '));
const CL_PRON = new Set('i you we they he she it one'.split(' '));
const CL_DET = new Set('the a an this these those every each its their your our his her all both some any no another'.split(' '));
const CL_AUX = new Set('is are was were be been being am must can could should would will shall may might do does did has have had not'.split(' '));
// кусок не может кончаться на эти слова
const CL_END_BAD = new Set([...CL_PREP, ...CL_CONJ, ...CL_DET]);
const CL_FUNC = new Set([...CL_PREP, ...CL_CONJ, ...CL_PRON, ...CL_DET, ...CL_AUX]);
const clWord = t => t.toLowerCase().replace(/[’‘]/g, "'").replace(/^[^a-z0-9']+|[^a-z0-9']+$/g, '');

/** Слова фразы с позициями: [{ s, e, w }] — e без конечных знаков препинания. */
function clTokens(text) {
  const out = [], re = /\S+/g;
  let m;
  while ((m = re.exec(text))) {
    const raw = m[0];
    const lead = raw.match(/^[(\["'«“]*/)[0].length;
    const trail = raw.slice(lead).match(/[)\]"'»”.,;:!?…—–-]*$/)[0].length;
    if (raw.length - lead - trail <= 0) continue;     // отдельное тире и т.п.
    out.push({ s: m.index + lead, e: m.index + raw.length - trail, w: clWord(raw), punct: /[,;:.!?…—–)]/.test(raw.slice(raw.length - trail)) });
  }
  return out;
}

const clChunkOk = (toks, a, b) => {
  const n = b - a;
  if (n < 2 || n > CLOZE_MAX) return false;
  if (CL_END_BAD.has(toks[b - 1].w)) return false;
  for (let i = a; i < b; i++) if (!CL_FUNC.has(toks[i].w)) return true;
  return false;
};
/** Сила границы перед словом i (чем больше, тем естественнее здесь разрезать). */
function clBoundary(toks, i) {
  const w = toks[i].w, prev = toks[i - 1].w;
  if (CL_PREP.has(w) || CL_CONJ.has(w)) return 4;
  if (CL_PRON.has(w) && !CL_PREP.has(prev)) return 3;
  if (CL_DET.has(w) && !CL_PREP.has(prev) && !CL_DET.has(prev)) return 2;
  if (CL_AUX.has(w) && !CL_AUX.has(prev)) return 1;
  return 0;
}
const CL_LEN_COST = { 2: 1.5, 3: 0, 4: 0, 5: 1, 6: 2 };
/** Разрезать слова [a, b) на куски: динамическое программирование по стоимости. */
function clSplitSeg(toks, a, b, strict = true) {
  const n = b - a;
  const best = Array(n + 1).fill(Infinity), from = Array(n + 1).fill(-1);
  best[0] = 0;
  for (let j = 1; j <= n; j++) {
    for (let k = Math.max(0, j - CLOZE_MAX); k <= j - 2; k++) {
      if (best[k] === Infinity) continue;
      if (strict && !clChunkOk(toks, a + k, a + j)) continue;
      const cut = k === 0 ? 0 : (clBoundary(toks, a + k) ? -clBoundary(toks, a + k) : 3);
      const c = best[k] + CL_LEN_COST[j - k] + cut;
      if (c < best[j]) { best[j] = c; from[j] = k; }
    }
  }
  if (best[n] === Infinity) return strict ? clSplitSeg(toks, a, b, false) : [[a, b]];
  const res = [];
  for (let j = n; j > 0; j = from[j]) res.unshift([a + from[j], a + j]);
  return res;
}

/** Автоматическое деление: массив пар [первое слово, после последнего]. */
function clAutoChunks(toks) {
  // 1) куски по знакам препинания; совсем короткие (1 слово) и «плохие» приклеиваем к соседу
  let segs = [], st = 0;
  toks.forEach((t, i) => { if (t.punct || i === toks.length - 1) { segs.push([st, i + 1]); st = i + 1; } });
  for (let i = 0; i < segs.length; i++) {
    const [a, b] = segs[i];
    const ok = b - a >= 2 && !CL_END_BAD.has(toks[b - 1].w);
    if (!ok && segs.length > 1) {
      if (i + 1 < segs.length) { segs[i + 1][0] = a; segs.splice(i, 1); i--; }
      else { segs[i - 1][1] = b; segs.splice(i, 1); i--; }
    }
  }
  // 2) длинные куски — по границам словосочетаний
  const out = [];
  for (const [a, b] of segs) {
    if (b - a <= CLOZE_MAX && clChunkOk(toks, a, b)) out.push([a, b]);
    else out.push(...clSplitSeg(toks, a, b));
  }
  return out;
}

/** Ручная разметка «a | b | c» → пары слов, если она совпадает с фразой; иначе null. */
function clManualChunks(toks, parts) {
  if (!parts || !parts.includes('|')) return null;
  const pieces = parts.split('|').map(p => clTokens(p).map(t => t.w).filter(Boolean)).filter(p => p.length);
  const flat = pieces.flat();
  if (flat.length !== toks.length || flat.some((x, i) => x !== toks[i].w)) return null;
  const out = [];
  let i = 0;
  for (const p of pieces) { out.push([i, i + p.length]); i += p.length; }
  return out;
}

/** Куски фразы text (позиции — относительно text): [{ s, e, text, key, n }] или null, если фраза короткая. */
function clozeChunks(text, parts) {
  const toks = clTokens(text);
  if (toks.length <= CLOZE_MAX) return null;
  const pairs = clManualChunks(toks, parts) || clAutoChunks(toks);
  const seen = {};
  return pairs.map(([a, b]) => {
    const s = toks[a].s, e = toks[b - 1].e, t = cleanAns(text.slice(s, e));
    seen[t] = (seen[t] || 0) + 1;   // одинаковые куски («of the equation» дважды) считаются отдельно
    return { s, e, text: text.slice(s, e), key: seen[t] > 1 ? `${t} #${seen[t]}` : t, n: b - a };
  });
}

/** Какой кусок пропустить: ни разу не показанный → с ошибкой в прошлый раз → давно не показанный. */
function pickChunk(chunks, stats) {
  stats = stats || {};
  const fresh = chunks.filter(c => !stats[c.key]);
  if (fresh.length) return fresh[Math.floor(Math.random() * fresh.length)];
  const t = c => stats[c.key].t || '';
  const wrong = chunks.filter(c => stats[c.key].last === 'wrong');
  const pool = wrong.length ? wrong : chunks;
  return pool.slice().sort((x, y) => t(x).localeCompare(t(y)) || (stats[y.key].w || 0) - (stats[x.key].w || 0))[0];
}

/** Проверка ответа по куску: только точные слова куска (опечатка в букву — «почти»). */
function judgeChunk(given, chunkText, usedHint) {
  const r = cmpTokens(toks(given), toks(chunkText));
  if (r.level === 'bad') return { res: 'wrong', msg: `Правильно: «${chunkText}»`, marks: cmpTokens(toks(given), toks(chunkText)).marks };
  if (r.level === 'typo') {
    const list = r.spaced ? `«${toks(given).join(' ')}» → ${chunkText}` : r.marks.filter(m => m.st === 'typo').map(m => `«${m.text}» → ${m.need}`).join(', ');
    return { res: 'unsure', msg: `Опечатка: ${list}`, marks: r.marks };
  }
  return { res: usedHint ? 'unsure' : 'known', msg: 'Верно!' + (usedHint ? ' (с подсказкой — засчитано как «не уверен»)' : ''), marks: r.marks };
}

function renderCloze(w) {
  let ex = null, hit = null;
  for (const e of shuffle(w.examples || [])) { const h = findTerm(e.en, w.term); if (h) { ex = e; hit = h; break; } }
  if (!ex) ex = pickExample(w);
  // длинная фраза (больше 6 слов) — пропускаем только один кусок, остальное видно (1.7.8)
  let chunk = null, base = '';   // base — текст, в котором делаем пропуск
  if (hit) base = hit.text;
  else { const v = termVariantsJs(w.term); if (v.length === 1) base = v[0]; }
  const chunks = base ? clozeChunks(base, w.cloze_parts) : null;
  if (chunks) {
    const c = pickChunk(chunks, w.cloze_stats);
    chunk = { ...c, total: chunks.length, idx: chunks.indexOf(c) };
    if (hit) chunk.range = [hit.start + c.s, hit.start + c.e];
  }
  const expected = chunk ? chunk.text : hit ? hit.text : termVariantsJs(w.term)[0] || w.term;
  T.expected = expected;   // для отладки (F12): ожидаемый ответ
  const field = (cls = '', ph = '') => `<span id="clozeSlot"><textarea id="clozeIn" class="cloze-in${cls}" rows="1" ` +
    `style="width:${Math.max(6, expected.length + 2)}ch" autocomplete="off" spellcheck="false"${ph ? ` placeholder="${ph}"` : ''}></textarea></span>`;
  let sentenceHtml;
  if (chunk && hit) sentenceHtml = esc(ex.en.slice(0, chunk.range[0])) + field() + esc(ex.en.slice(chunk.range[1]));
  else if (chunk) sentenceHtml = esc(base.slice(0, chunk.s)) + field() + esc(base.slice(chunk.e));
  else if (hit) sentenceHtml = esc(ex.en.slice(0, hit.start)) + field() + esc(ex.en.slice(hit.end));
  else sentenceHtml = field(' wide', 'английский термин');
  // где пропуск в предложении (для подсветки в ответе)
  const markA = chunk && hit ? chunk.range[0] : hit ? hit.start : 0;
  const markB = chunk && hit ? chunk.range[1] : hit ? hit.end : 0;
  $('#stage').innerHTML = `
    <div class="quiz">
      <div class="prompt-card">${repeatBadge(w)}
        <div class="prompt-label">${chunk ? `Впишите пропущенную часть фразы <span class="muted">(кусок ${chunk.idx + 1} из ${chunk.total})</span>` : hit ? 'Впишите пропущенное выражение' : 'Напишите английский термин'}</div>
        <div class="cloze-sentence">${sentenceHtml}</div>
        <div class="cloze-bubbles" id="clozeBubbles"></div>
        <div class="cloze-letters hidden" id="clozeLetters"></div>
        <div class="cloze-hint">Смысл: <b>${esc(w.translation)}</b>${hit && ex.ru ? `<br><span class="muted">${esc(ex.ru)}</span>` : ''}</div>
      </div>
      <div class="row-center" id="clozeBtns">
        <button class="btn small ghost" id="clozeHint">${IC('hint')} Первые буквы <kbd>Ctrl</kbd>+<kbd>Пробел</kbd></button>
        <button class="btn small ghost" id="clozeIdk">Не знаю <kbd>Esc</kbd></button>
        <button class="btn primary" id="clozeCheck">Проверить <kbd>Enter</kbd></button>
      </div>
      <div class="feedback" id="fb"></div>
      <div class="next-row hidden" id="nextRow">
        <button class="btn small ghost hidden" id="btnMine">✋ Мой ответ тоже верный</button>
        <button class="btn primary" id="btnNext">Дальше <kbd>Enter</kbd></button>
      </div>
    </div>`;
  const input = $('#clozeIn');
  // поле растёт вниз (перенос строк), а не вправо за край карточки
  const fit = () => { input.style.height = 'auto'; input.style.height = input.scrollHeight + 'px'; };
  input.addEventListener('input', fit);
  setTimeout(() => { fit(); input.focus(); }, 0);
  let checked = false, usedHint = false, finalized = false, verdict = null, typed = '';
  // «пузыри»: сколько слов пропущено; по мере ввода заполняются набранными словами
  const needWords = String(expected).split(/\s+/).filter(Boolean);
  const drawBubbles = () => {
    const got = input.value.trim().split(/\s+/).filter(Boolean);
    const n = Math.max(needWords.length, got.length);
    let html = `<span class="muted small">${needWords.length} ${plural(needWords.length, 'слово', 'слова', 'слов')}:</span> `;
    for (let i = 0; i < n; i++) {
      const cls = i >= needWords.length ? 'bubble extra' : got[i] ? 'bubble filled' : 'bubble';
      html += `<span class="${cls}"${i >= needWords.length ? ' title="лишнее слово"' : ''}>${got[i] ? esc(got[i]) : ''}</span>`;
    }
    $('#clozeBubbles').innerHTML = html;
  };
  drawBubbles();
  input.addEventListener('input', drawBubbles);

  const showVerdict = () => {
    const cls = { known: 'ok', unsure: 'mid-t', wrong: 'no' }[verdict.res];
    const icon = { known: '✔', unsure: '≈', wrong: '✖' }[verdict.res];
    $('#fb').innerHTML = `<span class="${cls}">${icon} ${esc(verdict.msg)}</span>` +
      (ex ? `<div class="context" style="margin:10px auto 0">${hit ? markRange(ex.en, markA, markB) : highlight(ex.en, w.term)}${ex.ru ? `<div class="muted small">${esc(ex.ru)}</div>` : ''}</div>` : '') +
      (w.notes ? `<div class="note">${IC('hint')} ${esc(w.notes)}</div>` : '') + wordImageHtml(w, 'feedback-img');
    $('#btnMine').classList.toggle('hidden', verdict.res === 'known' || !typed);
  };
  const check = (idk = false) => {
    if (checked) return;
    typed = idk ? '' : input.value.trim();
    if (!typed && !idk) { input.focus(); return; }
    checked = true;
    verdict = idk ? { res: 'wrong', msg: `Правильно: «${expected}»`, marks: [] }
      : chunk ? judgeChunk(typed, chunk.text, usedHint)
      : judgeCloze(typed, w, ex ? ex.en : '', hit, usedHint);
    if (chunk && !hit) verdict.msg += ` · вся фраза: «${base}»`;
    // вместо поля — слова ответа с подсветкой
    $('#clozeSlot').innerHTML = verdict.marks.length
      ? verdict.marks.map(m => `<span class="cw ${m.st}"${m.need && m.st !== 'ok' ? ` title="нужно: ${esc(m.need)}"` : ''}>${esc(m.text)}</span>`).join(' ')
      : '<span class="cw bad">—</span>';
    $('#clozeBtns').classList.add('hidden');
    $('#clozeBubbles').classList.add('hidden');
    showVerdict();
    $('#nextRow').classList.remove('hidden');
    $('#btnNext').focus();
  };
  // результат уходит в базу только здесь — по «Дальше» (или при выходе из сессии)
  const finalize = () => {
    if (!checked || finalized) return;
    finalized = true;
    T.flush = null;
    if (chunk) {   // статистика куска — сразу и у себя (повтор ошибки в этой же сессии покажет этот кусок)
      const st = w.cloze_stats || (w.cloze_stats = {});
      const c = st[chunk.key] || (st[chunk.key] = { n: 0, w: 0 });
      c.n++; if (verdict.res === 'wrong') c.w++;
      c.last = verdict.res;
      const d = new Date(), z = n => String(n).padStart(2, '0');   // местное время, как на сервере
      c.t = `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}T${z(d.getHours())}:${z(d.getMinutes())}:${z(d.getSeconds())}`;
    }
    answer(w, verdict.res, typed, chunk ? { cloze_part: chunk.key } : null);
  };
  T.flush = finalize;
  $('#clozeCheck').onclick = () => check();
  $('#clozeIdk').onclick = () => check(true);
  // подсказка «Первые буквы»: отдельной строкой под предложением (подсказка только в поле
  // была почти не видна в тёмной теме и пропадала, если в поле уже что-то введено)
  $('#clozeHint').onclick = () => {
    usedHint = true;
    const words = String(expected).split(/\s+/).filter(Boolean);
    const n = words.reduce((s, x) => s + x.length, 0);
    // каждое слово — отдельный блок: длинная фраза переносится между словами, а не вылезает за карточку
    const mask = words.map(x => `<span class="mw">${esc(x[0] + '_'.repeat(Math.max(0, x.length - 1)))}</span>`).join(' ');
    input.placeholder = words.map(x => x[0] + '·'.repeat(Math.max(0, x.length - 1))).join(' ');
    const box = $('#clozeLetters');
    box.innerHTML = `${IC('hint')} <span class="mask">${mask}</span> <span class="muted small">(${n} ${plural(n, 'буква', 'буквы', 'букв')})</span>`;
    box.classList.remove('hidden');
    $('#clozeHint').disabled = true;
    input.focus();
  };
  $('#btnMine').onclick = async () => {
    verdict = { ...verdict, res: 'known', msg: 'Засчитано как верный ответ', marks: verdict.marks };
    $$('#clozeSlot .cw').forEach(el => { el.className = 'cw ok'; el.removeAttribute('title'); });
    showVerdict();
    const add = typed.replace(/[.!?,;:]+$/, '');
    const yes = await choose('Тоже верно', `Добавить «<b>${esc(add)}</b>» в варианты «Тоже верно» для «${esc(w.term)}»?<br>
      <span class="muted">Тогда в следующий раз такой ответ засчитается сам.</span>`,
      [{ label: 'Нет', value: false }, { label: 'Да, добавить', value: true, cls: 'primary' }]);
    if (yes) {
      try {
        const r = await api(`words/${w.id}/alternatives`, 'POST', { add });
        w.alternatives = r.alternatives;
        toast(`Добавлено в «Тоже верно»: <b>${esc(add)}</b>`, 'ok');
      } catch (e) { toast(esc(e.message), 'err'); }
    }
    $('#btnNext').focus();
  };
  $('#btnNext').onclick = () => { finalize(); nextCard(); };
  T.keys = e => {
    if (e.key !== 'Enter') return;
    e.preventDefault();
    if (!checked) check(); else { finalize(); nextCard(); }
  };
}

// ---------- 4.7 Собери предложение ----------
/*
  Слова примера перемешаны — собираем предложение по порядку.
    • клик по слову снизу — добавить в конец строки; клик по слову в строке — вернуть вниз;
    • слова можно перетаскивать мышью: отпустили на слове — встанет ПЕРЕД ним (остальные сдвинутся),
      отпустили на пустом месте строки — встанет в конец; перетащили вниз — слово вернётся обратно;
    • после «Проверить» каждое слово подсвечено: зелёное — на своём месте, красное — нет.
  Длинные предложения режутся на кусочки по 2–3 слова, чтобы было не больше ~12 фишек.
*/
function renderBuild(w) {
  const ex = pickExample(w);
  let tokens = ex.en.split(/\s+/).filter(Boolean);
  const g = Math.ceil(tokens.length / 12);
  if (g > 1) { const ch = []; for (let i = 0; i < tokens.length; i += g) ch.push(tokens.slice(i, i + g).join(' ')); tokens = ch; }
  T.expected = tokens;     // для отладки (F12): правильный порядок
  let pool = tokens.map((t, i) => ({ t, i }));
  for (let k = 0; k < 8 && pool.length > 1; k++) { pool = shuffle(pool); if (!pool.every((p, j) => p.i === j)) break; }
  const placed = [];
  let checked = false;
  $('#stage').innerHTML = `
    <div class="quiz build">
      <div class="prompt-card">${repeatBadge(w)}
        <div class="prompt-label">Соберите предложение с выражением</div>
        <div class="mid-term"><b>${esc(w.term)}</b> — ${esc(w.translation)}</div>
        ${ex.ru ? `<div class="cloze-hint muted">${esc(ex.ru)}</div>` : ''}
      </div>
      <div class="build-answer" id="bAns"></div>
      <div class="build-pool" id="bPool"></div>
      <div class="row-center" id="bBtns">
        <button class="btn small ghost" id="bReset">↺ Сбросить</button>
        <button class="btn primary" id="bCheck">Проверить <kbd>Enter</kbd></button>
      </div>
      <div class="feedback" id="fb"></div>
      <div class="next-row hidden" id="nextRow"><button class="btn primary" id="btnNext">Дальше <kbd>Enter</kbd></button></div>
    </div>`;
  const draw = () => {
    $('#bAns').innerHTML = placed.length
      ? placed.map((p, j) => `<button class="chip-w placed" draggable="${!checked}" data-j="${j}">${esc(p.t)}</button>`).join('')
      : '<span class="muted">Нажимайте на слова ниже по порядку или перетаскивайте их сюда…</span>';
    $('#bPool').innerHTML = pool.filter(p => !placed.includes(p))
      .map(p => `<button class="chip-w" draggable="true" data-i="${p.i}">${esc(p.t)}</button>`).join('');
    $('#bCheck').disabled = placed.length !== pool.length;
  };
  const check = () => {
    if (checked || placed.length !== pool.length) return;
    checked = true;
    const ok = placed.map((p, j) => cleanAns(p.t) === cleanAns(tokens[j]));
    const all = ok.every(Boolean);
    draw();
    $$('#bAns .chip-w').forEach((b, j) => { b.classList.add(ok[j] ? 'ok' : 'bad'); b.disabled = true; });
    $('#bBtns').classList.add('hidden');
    $('#fb').innerHTML = (all ? '<span class="ok">✔ Верно!</span>'
      : `<span class="no">✖ На своём месте ${ok.filter(Boolean).length} из ${ok.length}. Правильный порядок:</span>`) +
      `<div class="context" style="margin:10px auto 0">${highlight(ex.en, w.term)}</div>` + wordImageHtml(w, 'feedback-img');
    answer(w, all ? 'known' : 'wrong');
    $('#nextRow').classList.remove('hidden');
    $('#btnNext').focus();
  };
  // --- клики
  $('#bPool').onclick = e => {
    const b = e.target.closest('[data-i]');
    if (!b || checked) return;
    placed.push(pool.find(p => p.i === +b.dataset.i));
    draw();
  };
  $('#bAns').onclick = e => {
    const b = e.target.closest('[data-j]');
    if (!b || checked) return;
    placed.splice(+b.dataset.j, 1);
    draw();
  };
  // --- перетаскивание: источник 'a:<позиция в строке>' или 'p:<номер слова>'
  let dragSrc = null;
  const clearMarks = () => $$('.drop-before, .drop-end').forEach(x => x.classList.remove('drop-before', 'drop-end'));
  const dropAt = target => {   // target — позиция в строке (вставить перед ней) или null = в конец
    if (!dragSrc || checked) return;
    let item, t = target === null ? placed.length : target;
    if (dragSrc[0] === 'a') {
      const j = dragSrc[1];
      item = placed.splice(j, 1)[0];
      if (j < t) t--;
    } else {
      item = pool.find(p => p.i === dragSrc[1]);
      if (placed.includes(item)) return;
    }
    placed.splice(Math.min(t, placed.length), 0, item);
    draw();
  };
  const root = $('#stage .build');   // создаётся заново для каждой карточки — обработчики не копятся
  root.addEventListener('dragstart', e => {
    const b = e.target.closest('.chip-w');
    if (!b || checked) return;
    dragSrc = b.dataset.j !== undefined ? ['a', +b.dataset.j] : ['p', +b.dataset.i];
    e.dataTransfer.setData('text/plain', b.textContent);
    e.dataTransfer.effectAllowed = 'move';
    setTimeout(() => b.classList.add('dragging'), 0);
  });
  root.addEventListener('dragend', () => { dragSrc = null; clearMarks(); $$('.dragging').forEach(x => x.classList.remove('dragging')); });
  $('#bAns').addEventListener('dragover', e => {
    if (!dragSrc || checked) return;
    e.preventDefault();
    clearMarks();
    const b = e.target.closest('.chip-w');
    if (b) b.classList.add('drop-before'); else $('#bAns').classList.add('drop-end');
  });
  $('#bAns').addEventListener('dragleave', e => { if (!$('#bAns').contains(e.relatedTarget)) clearMarks(); });
  $('#bAns').addEventListener('drop', e => {
    e.preventDefault();
    const b = e.target.closest('.chip-w');
    clearMarks();
    dropAt(b ? +b.dataset.j : null);
  });
  $('#bPool').addEventListener('dragover', e => { if (dragSrc && dragSrc[0] === 'a' && !checked) e.preventDefault(); });
  $('#bPool').addEventListener('drop', e => {
    e.preventDefault();
    if (dragSrc && dragSrc[0] === 'a' && !checked) { placed.splice(dragSrc[1], 1); draw(); }
  });
  $('#bReset').onclick = () => { placed.length = 0; draw(); };
  $('#bCheck').onclick = check;
  $('#btnNext').onclick = () => nextCard();
  T.keys = e => {
    if (e.key === 'Backspace' && !checked) { e.preventDefault(); placed.pop(); draw(); }
    else if (e.key === 'Enter') { e.preventDefault(); if (!checked) check(); else nextCard(); }
  };
  draw();
}

// ---------- 4.9 По картинке ----------
/* Показывается картинка — выбираем термин из 4 вариантов (как в обратном квизе). */
function renderPicture(w) {
  const options = shuffle([w.term, ...distractors(w, 'term', 3)]);
  $('#stage').innerHTML = `
    <div class="quiz">
      <div class="prompt-card">${repeatBadge(w)}
        ${wordImageHtml(w, 'prompt-img')}
        <div class="prompt-label">Что изображено? Выберите термин</div>
      </div>
      <div class="options">${options.map((o, i) =>
        `<button class="opt" data-i="${i}"><span class="num">${i + 1}</span><span>${esc(o)}</span></button>`).join('')}</div>
      <div style="text-align:center"><button class="btn ghost small idk" id="idk">Не знаю <kbd>0</kbd> / <kbd>Esc</kbd></button></div>
      <div class="feedback" id="fb"></div>
      <div class="next-row hidden" id="nextRow"><button class="btn primary" id="btnNext">Дальше <kbd>Enter</kbd></button></div>
    </div>`;
  let answered = false;
  const pick = i => {
    if (answered) return;
    answered = true;
    const ok = i >= 0 && options[i] === w.term;
    $$('.opt').forEach((b, j) => {
      b.disabled = true;
      if (options[j] === w.term) b.classList.add('correct');
      else if (j === i) b.classList.add('wrong');
    });
    $('#idk').disabled = true;
    $('#fb').innerHTML = (ok ? '<span class="ok">✔ Верно!</span>' : `<span class="no">✖ Правильно: ${esc(w.term)}</span>`) +
      `<div class="muted" style="margin-top:6px">${esc(w.translation)}</div>` +
      (w.context ? `<div class="context" style="margin:10px auto 0">${highlight(w.context, w.term)}</div>` : '');
    quizAnswer(w, ok, i);
    $('#nextRow').classList.remove('hidden');
    $('#btnNext').focus();
  };
  $$('.opt').forEach(b => b.onclick = () => pick(+b.dataset.i));
  $('#idk').onclick = () => pick(-1);
  $('#btnNext').onclick = () => nextCard();
  T.keys = e => {
    if (!answered && ['1', '2', '3', '4'].includes(e.key) && +e.key <= options.length) { e.preventDefault(); pick(+e.key - 1); }
    else if (!answered && e.key === '0') { e.preventDefault(); pick(-1); }
    else if (answered && misclickKey(e)) { e.preventDefault(); misclick(); }
    else if (answered && e.key === 'Enter') { e.preventDefault(); nextCard(); }
  };
}

// ---------- Картинки слов ----------
/*
  SVG вставляются прямо в страницу (так линии цвета currentColor перекрашиваются под тему).
  Сервер уже очистил их при сохранении; здесь — вторая проверка: оставляем только простые фигуры и текст.
  Растровые картинки (PNG/JPG) показываются обычным <img>, в тёмной теме — на светлой подложке.
*/
const SVG_CACHE = new Map();
const SVG_OK = new Set(['svg', 'g', 'defs', 'marker', 'line', 'path', 'polygon', 'polyline', 'circle', 'ellipse', 'rect',
  'text', 'tspan', 'title', 'desc', 'lineargradient', 'radialgradient', 'stop', 'clippath', 'use', 'pattern', 'symbol', 'mask']);

function cleanSvgClient(text) {
  const doc = new DOMParser().parseFromString(text, 'image/svg+xml');
  const root = doc.documentElement;
  if (!root || root.nodeName.toLowerCase() !== 'svg') return '';
  const walk = el => {
    for (const ch of [...el.children]) {
      if (!SVG_OK.has(ch.nodeName.toLowerCase())) { ch.remove(); continue; }
      walk(ch);
    }
    for (const a of [...el.attributes]) {
      const n = a.name.toLowerCase();
      if (n.startsWith('on') || ((n === 'href' || n === 'xlink:href') && !a.value.startsWith('#')) ||
        /javascript:|url\s*\(\s*['"]?\s*(?!#)/i.test(a.value)) el.removeAttribute(a.name);
    }
  };
  walk(root);
  root.removeAttribute('width'); root.removeAttribute('height');
  return new XMLSerializer().serializeToString(root);
}

/** HTML-заготовка картинки слова (SVG подгрузится сам — см. hydrateImages). */
function wordImageHtml(w, cls = '') {
  if (!w || !w.image_url) return '';
  const alt = esc((w.image_meta && w.image_meta.alt) || w.term);
  if (/\.svg$/i.test(w.image || w.image_url)) return `<div class="wimg svg ${cls}" data-svg="${esc(w.image_url)}" role="img" aria-label="${alt}" title="${alt}"></div>`;
  return `<div class="wimg raster ${cls}"><img src="${esc(w.image_url)}" alt="${alt}" title="${alt}"></div>`;
}

/** Подставить SVG во все заготовки на странице. Каждая заготовка забирается сразу (без пауз в цикле),
 *  поэтому несколько одновременных вызовов не мешают друг другу. */
function hydrateImages(root = document) {
  for (const el of $$('.wimg[data-svg]', root)) {
    const url = el.dataset.svg;
    el.removeAttribute('data-svg');
    if (!url) continue;
    if (!SVG_CACHE.has(url)) {
      SVG_CACHE.set(url, fetch(url).then(r => (r.ok ? r.text() : '')).then(cleanSvgClient).catch(() => ''));
    }
    SVG_CACHE.get(url).then(svg => { if (svg) el.innerHTML = svg; });
  }
}

/** Крупный просмотр картинки с описанием и источником. */
function showImage(w) {
  const m = w.image_meta || {};
  const src = m.source_url ? `<a href="${esc(m.source_url)}" target="_blank" rel="noopener">${esc(m.source_url)}</a>` : (m.license === 'own' || !m.license ? 'нарисовано для словаря' : '');
  choose(w.term, `${wordImageHtml(w, 'big-img')}
    ${m.alt ? `<p>${esc(m.alt)}</p>` : ''}
    <p class="muted small">${src ? 'Источник: ' + src : ''}${m.author ? ' · автор: ' + esc(m.author) : ''}${m.license && m.license !== 'own' ? ' · лицензия: ' + esc(m.license) : ''}</p>`,
    [{ label: 'Закрыть', value: true, cls: 'primary' }]);
}

/** Уменьшить картинку до 800 px по большей стороне (SVG — как есть). Возвращает data:URL. */
function readImageFile(file) {
  return new Promise((resolve, reject) => {
    const isSvg = file.type === 'image/svg+xml' || /\.svg$/i.test(file.name);
    const fr = new FileReader();
    fr.onerror = () => reject(new Error('Не удалось прочитать файл'));
    if (isSvg) {
      fr.onload = () => resolve('data:image/svg+xml;base64,' + btoa(unescape(encodeURIComponent(fr.result))));
      fr.readAsText(file);
      return;
    }
    if (!/^image\//.test(file.type)) { reject(new Error('Это не картинка')); return; }
    fr.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Картинка не открывается'));
      img.onload = () => {
        const k = Math.min(1, 800 / Math.max(img.width, img.height));
        if (k === 1 && file.size < 1.5 * 1024 * 1024) { resolve(fr.result); return; }
        const c = document.createElement('canvas');
        c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        resolve(file.type === 'image/jpeg' ? c.toDataURL('image/jpeg', 0.9) : c.toDataURL('image/png'));
      };
      img.src = fr.result;
    };
    fr.readAsDataURL(file);
  });
}

// ---------- 4.8 Переведи предложение (RU → EN) ----------
// 1.11.1: перевод проверяет тот же ИИ, что и «Составь предложение» (если ключ есть и проверка включена);
// иначе — оригинал и самооценка, как раньше.
function renderTranslate(w) {
  const ex = pickExample(w, true) || pickExample(w);
  renderAiWrite(w, {
    prompt: `<div class="prompt-label">Переведите на английский</div>
        <div class="big-trans" style="font-size:22px">${esc(ex.ru || ex.en)}</div>
        <div class="prompt-label">Используйте: <b>${esc(w.term)}</b> — ${esc(w.translation)}</div>`,
    placeholder: 'Ваш перевод на английском…',
    plainBtn: 'Показать оригинал',
    yoursLabel: 'Ваш перевод',
    sample: `<div class="sample"><small>Оригинал</small>${highlight(ex.en, w.term)}</div>`,
    request: mine => ({ term: w.term, translation: w.translation, sentence: mine, ru: ex.ru || '', reference: ex.en || '' }),
    labels: { wrong: 'Не справился', unsure: 'Близко', known: 'Справился' },
    verdicts: { minor: ['mid', '≈ Почти: смысл передан, есть мелкие ошибки', 'unsure'] },
  });
}

// ---------- 4.9 На слух: «Услышь — выбери перевод», «Услышь — напиши слово», «Диктант» ----------
const listenBtnHtml = () => `<div class="listen-box">
    <button class="btn listen-big" id="btnListen" title="Послушать ещё раз">${IC('speaker')}</button>
    <button class="btn ghost small" id="btnListenSlow">${IC('slow')} медленнее</button></div>`;

/** Проиграть сразу и повесить кнопки «ещё раз» / «медленнее». */
function setupListen(text) {
  const b = $('#btnListen'), s = $('#btnListenSlow');
  if (b) b.onclick = () => speak(text);
  if (s) s.onclick = () => speak(text, 0.65);
  setTimeout(() => { if ($('#btnListen')) speak(text); }, 150);
}

/** Слово без уточнения в скобках и без «to» в начале: «greatest common factor (GCF)» → «greatest common factor». */
const bareTerm = t => cleanAns(String(t).replace(/\([^)]*\)/g, ' ').replace(/^\s*to\s+/i, ''));
/** 1.9.15: все засчитываемые написания: скобки можно писать или нет, «to» в начале — по желанию,
 *  «a/b» — любой вариант, дефис = пробел. */
function spellVariants(t) {
  const out = new Set();
  const add = x => { const c = cleanAns(String(x).replace(/[-‐–—]/g, ' ')); if (c) { out.add(c); out.add(c.replace(/^to /, '')); } };
  const whole = String(t);
  // 1.9.17: оба варианта подряд без «/» («to intersect to cross», «to intersect, cross») — тоже верно
  const parts = whole.split('/');
  const both = parts.length > 1 ? [parts.join(' '), parts.map(x => x.trim().replace(/^to\s+/i, '')).join(' ')] : [];
  for (const v of [whole, ...parts, ...both]) { add(v); add(v.replace(/\([^)]*\)|\[[^\]]*\]/g, ' ')); }
  return [...out].filter(Boolean);
}

function renderSpell(w) {
  $('#stage').innerHTML = `
    <div class="sentence">
      <div class="prompt-card">${repeatBadge(w)}
        ${listenBtnHtml()}
        <div class="prompt-label">Послушайте и напишите слово по-английски (Ctrl+Пробел — ещё раз)</div>
        <div class="prompt-label"><button class="link-btn" id="btnHintTr">${IC('hint')} Подсказка: перевод <kbd>Ctrl</kbd>+<kbd>H</kbd></button> <span id="hintTr"></span></div>
      </div>
      <input id="spellInput" class="spell-input" placeholder="Что вы услышали?" autocomplete="off" spellcheck="false">
      <div class="next-row" id="checkRow"><button class="btn primary" id="btnCheck">Проверить <kbd>Enter</kbd></button></div>
      <div class="feedback" id="fb"></div>
      <div class="next-row hidden" id="nextRow"><button class="btn primary" id="btnNext">Дальше <kbd>Enter</kbd></button></div>
    </div>`;
  const input = $('#spellInput');
  setTimeout(() => input.focus(), 0);
  setupListen(w.term);
  $('#btnHintTr').onclick = () => { $('#hintTr').textContent = w.translation; };
  let done = false;
  const check = () => {
    if (done) return;
    const g = cleanAns(input.value);
    if (!g) { input.focus(); return; }
    const mine = spellVariants(input.value);
    done = true;
    const goods = [w.term, ...(w.alternatives || [])];
    let res = 'wrong';
    const ok = goods.flatMap(spellVariants);
    if (ok.some(a => mine.includes(a))) res = 'known';
    else if (ok.some(a => a.length >= 6 && mine.some(m => lev(a, m) === 1))) res = 'unsure';
    // 1.10.2: пробел не там / лишний / пропущен — тоже опечатка
    else if (ok.some(a => mine.some(m => { const x = a.replace(/ /g, ''), y = m.replace(/ /g, ''); return x === y || (x.length >= 6 && dlev(x, y) <= 1); }))) res = 'unsure';
    input.disabled = true;
    input.classList.add(res === 'known' ? 'ok' : res === 'unsure' ? 'mid' : 'bad');
    $('#checkRow').classList.add('hidden');
    $('#fb').innerHTML = (res === 'known' ? '<span class="ok">✔ Верно!</span>'
      : res === 'unsure' ? '<span class="mid">≈ Почти: опечатка</span>' : '<span class="no">✖ Правильно:</span>') +
      `<div class="mid-term" style="margin-top:8px"><b>${esc(w.term)}</b> — ${esc(w.translation)}</div>` +
      (w.context ? `<div class="context" style="margin:10px auto 0">${highlight(w.context, w.term)}</div>` : '') + wordImageHtml(w, 'feedback-img');
    answer(w, res);
    $('#nextRow').classList.remove('hidden');
    $('#btnNext').focus();
  };
  $('#btnCheck').onclick = check;
  $('#btnNext').onclick = () => nextCard();
  T.keys = e => {
    if (e.key === 'Enter') { e.preventDefault(); if (!done) check(); else nextCard(); }
    else if ((e.code === 'Space' || e.key === ' ') && e.ctrlKey) { e.preventDefault(); speak(w.term); }
    else if (e.code === 'KeyH' && e.ctrlKey && !e.altKey && !done) { e.preventDefault(); $('#btnHintTr').click(); }
  };
}

/** 1.17.0: фраза диктанта с готовыми формулами: подряд идущие слова — одно поле ввода. */
function dictGapsHtml(tokens) {
  let html = '', run = [];
  const flush = () => {
    if (!run.length) return;
    const text = run.join(' '), tail = (text.match(/[.,;:!?]+$/) || [''])[0];
    html += `<span class="dict-gap-wrap"><input class="dict-gap" style="width:${Math.max(6, text.length + 3)}ch" autocomplete="off" spellcheck="false">${esc(tail)}</span> `;
    run = [];
  };
  for (const x of tokens) {
    if (!x.shown) { run.push(x.raw); continue; }
    flush();
    html += esc(x.raw) + ' ';
  }
  flush();
  return html;
}

function renderDictation(w) {
  // 1.17.0: сначала примеры без формул; если таких нет — формула уже на экране, вписываются только слова
  const cands = Dictation.candidates(w.examples);
  if (!cands.length) { nextCard(); return; }
  const { ex, plan } = cands[Math.floor(Math.random() * cands.length)];
  const phrase = plan.full ? '' : dictGapsHtml(plan.tokens);
  $('#stage').innerHTML = `
    <div class="sentence">
      <div class="prompt-card">${repeatBadge(w)}
        ${listenBtnHtml()}
        <div class="prompt-label">${plan.full
          ? 'Послушайте и запишите фразу целиком (Ctrl+Пробел — ещё раз). Числа можно цифрами или словами, знаки препинания не считаются.'
          : 'Послушайте фразу и впишите пропущенные слова (Ctrl+Пробел — ещё раз). Формулы уже написаны.'}<br>В ней есть слово: <b>${esc(w.translation)}</b></div>
      </div>
      ${plan.full ? '<textarea id="sentInput" placeholder="Что вы услышали?" spellcheck="false"></textarea>' : `<div class="dict-gaps">${phrase}</div>`}
      <div class="next-row" id="checkRow"><button class="btn primary" id="btnCheck">Проверить <kbd>Ctrl</kbd>+<kbd>Enter</kbd></button></div>
      <div class="feedback" id="fb"></div>
      <div class="next-row hidden" id="nextRow"><button class="btn primary" id="btnNext">Дальше <kbd>Enter</kbd></button></div>
    </div>`;
  const inputs = $$('#sentInput, .dict-gap');
  const answerText = () => inputs.map(i => i.value.replace(/—/g, ' ').trim()).filter(Boolean).join(' ');   // тире — не слово
  setTimeout(() => inputs[0].focus(), 0);
  setupListen(ex.en);
  let done = false;
  const check = () => {
    if (done) return;
    done = true;
    const given = answerText();
    // 1.12.1: сокращения = полные формы (There's = There is); слова оригинала помним, чтобы подсветить
    const words = plan.tokens.map(x => x.raw);
    // 1.17.0: «(is) equal to» в ответе сводится к «equals» (spokenNorm) — то же делаем со словами фразы
    const bare = i => (plan.tokens[i] && !plan.tokens[i].shown ? cleanAns(plan.tokens[i].raw) : '');
    const inEqualTo = i => (bare(i) === 'to' && bare(i - 1) === 'equal') || (bare(i) === 'is' && bare(i + 1) === 'equal' && bare(i + 2) === 'to');
    const needT = contractToks(plan.tokens.flatMap((x, wi) => (x.shown || inEqualTo(wi) ? [] : toks(x.raw).map(t => ({ t, w: wi })))));
    // 1.13.1: опечатка в числе (123 вместо 12) — опечатка, а не ошибка: число, отличающееся от числа из фразы
    // на одну цифру, заменяем на него до сравнения (иначе «one hundred twenty three» ≠ «twelve» — три лишних слова)
    const typos = [];
    const expNums = plan.tokens.filter(x => !x.shown).map(x => x.raw).join(' ').match(/\d+(?:\.\d+)?/g) || [];
    const givenNums = given.match(/\d+(?:\.\d+)?/g) || [];
    const freeNums = expNums.filter(n => !givenNums.includes(n));
    const typed = given.replace(/\d+(?:\.\d+)?/g, m => {
      if (expNums.includes(m)) return m;
      // только лишняя/пропущенная цифра в числе из 2+ цифр (123 ↔ 12); 4 вместо 5 — это другое число, ошибка
      const k = freeNums.findIndex(n => Math.abs(n.length - m.length) === 1 && Math.min(n.length, m.length) >= 2 && dlev(m, n) === 1);
      if (k < 0) return m;
      const r = freeNums.splice(k, 1)[0];
      typos.push([m, r]);
      return r;
    });
    const need = needT.map(x => x.t), got = contractStr(toks(typed));
    // какие слова оригинала есть в ответе (с учётом повторов)
    const pool = new Map();
    got.forEach(t => pool.set(t, (pool.get(t) || 0) + 1));
    const hit = need.map(t => { const n = pool.get(t) || 0; if (n) pool.set(t, n - 1); return n > 0; });
    // 1.13.1: слово с одной опечаткой (от 4 букв) — тоже опечатка: ищем среди лишних слов ответа
    need.forEach((t, k) => {
      if (hit[k] || t.length < 4) return;
      for (const [g, n] of pool) {
        if (n > 0 && g.length >= 3 && dlev(g, t) === 1) { pool.set(g, n - 1); hit[k] = true; typos.push([g, t]); break; }
      }
    });
    const share = need.length ? hit.filter(Boolean).length / need.length : 0;
    const extra = [...pool.values()].reduce((a, b) => a + b, 0);
    let res = share === 1 && extra === 0 ? 'known' : share >= 0.8 ? 'unsure' : 'wrong';
    const onlyTypos = res === 'known' && typos.length;
    if (onlyTypos) res = 'unsure';   // как в «Вставь пропущенное»: опечатки → «Не уверен», не ошибка
    inputs.forEach(i => { i.disabled = true; });
    $('#checkRow').classList.add('hidden');
    // подсвечиваем слова оригинала, которых нет в ответе (знаки препинания не считаются словами)
    const missW = new Set();
    needT.forEach((x, k) => { if (!hit[k]) x.ws.forEach(wi => missW.add(wi)); });
    const marked = words.map((wd, wi) => (missW.has(wi) ? `<span class="miss">${esc(wd)}</span>` : esc(wd))).join(' ');
    const typoTxt = typos.map(([g, r]) => `«${esc(g)}» → <b>${esc(r)}</b>`).join(', ');
    $('#fb').innerHTML = (res === 'known' ? '<span class="ok">✔ Всё верно!</span>'
      : onlyTypos ? `<span class="mid">✔ Почти верно, только опечатка: ${typoTxt}</span>`
      : `<span class="${res === 'unsure' ? 'mid' : 'no'}">Верно ${Math.round(share * 100)}% слов${extra ? `, лишних слов: ${extra}` : ''}. Красным — что пропущено или написано иначе:</span>` +
        (typos.length ? `<div class="muted small">Опечатки (не считаются ошибкой): ${typoTxt}</div>` : '')) +
      `<div class="context dict-orig" style="margin:10px auto 0">${marked}</div>` +
      (ex.ru ? `<div class="muted small" style="margin-top:6px">${esc(ex.ru)}</div>` : '');
    answer(w, res, given);
    $('#nextRow').classList.remove('hidden');
    $('#btnNext').focus();
  };
  $('#btnCheck').onclick = check;
  $('#btnNext').onclick = () => nextCard();
  T.keys = e => {
    if (!done && e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); check(); }
    else if (!done && !plan.full && e.key === 'Enter' && e.target.classList.contains('dict-gap')) {   // Enter — к следующему пропуску, в последнем — проверить
      e.preventDefault();
      const next = inputs[inputs.indexOf(e.target) + 1];
      if (next) next.focus(); else check();
    }
    else if (done && e.key === 'Enter') { e.preventDefault(); nextCard(); }
    else if ((e.code === 'Space' || e.key === ' ') && e.ctrlKey) { e.preventDefault(); speak(ex.en); }
  };
}

// ---------- Копилка очков сессии ----------
/*
  Во время сессии очки копятся в «копилке» 💰 (шапка сессии):
    +1 за каждое слово, +3 если верно с первого раза, +15 если слово стало выученным.
  Когда сессия пройдена до конца — копилка зачисляется, плюс +10 за сессию и +20 за «без ошибок».
  Бросили сессию — копилка сгорает (прогресс слов при этом сохраняется).
*/
function addXp(n, label) {
  T.xp += n;
  updateSessHead();
  const piggy = $('#piggy');
  const f = document.createElement('span');
  f.className = 'xp-float';
  f.textContent = label;
  piggy.appendChild(f);
  setTimeout(() => f.remove(), 1100);
  piggy.classList.remove('bump'); void piggy.offsetWidth; piggy.classList.add('bump');
}

function showXpHelp() {
  choose('Как начисляются очки ⭐', `
    <p>Во время сессии очки копятся в <b>копилке ${IC('piggy')}</b> — она видна вверху и заполняется после каждого ответа.
    Когда сессия пройдена <b>до конца</b>, копилка зачисляется и добавляются бонусы.
    Если бросить сессию — копилка сгорает (но прогресс слов сохраняется).</p>
    <table class="xp-table">
      <tr><td>Каждое слово в сессии</td><td>+1</td></tr>
      <tr><td>Верно с первого раза («Знал», верный вариант)</td><td>+3</td></tr>
      <tr><td>Слово стало «выученным» ${IC('learned')}</td><td>+15</td></tr>
      <tr><td>Сессия пройдена до конца</td><td>+10</td></tr>
      <tr><td>Сессия без единой ошибки (от 5 слов) ${IC('perfect')}</td><td>+20</td></tr>
    </table>
    <p class="muted">«Не уверен» тоже считается верным ответом. Ошибка даёт только +1 за слово.</p>
    <p><b>🎖 Звание</b> растёт от очков: Новичок → Ученик (100) → Знаток (250) → Практик (500) → Эксперт (1000) → Мастер (2000) → …<br>
    <b>🟪 Уровень</b> — отдельно, растёт только от выученных слов.</p>`,
    [{ label: 'Понятно', value: true, cls: 'primary' }]);
}

// =====================================================================
// 5. ЗАВЕРШЕНИЕ СЕССИИ И ИТОГИ
/** Экран «Достижения» в стиле Steam: общий прогресс, полученные сверху, у остальных — полоса прогресса. */
function renderAchievements(list) {
  const got = list.filter(a => a.unlocked_at).length;
  const pctAll = list.length ? Math.round(100 * got / list.length) : 0;
  const sorted = [...list.filter(a => a.unlocked_at).sort((x, y) => (y.unlocked_at > x.unlocked_at ? 1 : -1)),
    ...list.filter(a => !a.unlocked_at && !a.hidden).sort((x, y) => (y.cur / (y.goal || 1)) - (x.cur / (x.goal || 1))),
    ...list.filter(a => !a.unlocked_at && a.hidden)];
  const hiddenLeft = list.filter(a => !a.unlocked_at && a.hidden).length;
  const fmtDate = d => { const [y, m, dd] = d.slice(0, 10).split('-'); return `${dd}.${m}.${y} в ${d.slice(11, 16)}`; };
  const row = a => {
    if (!a.unlocked_at && a.hidden) {
      return `<div class="ach-row locked hidden-ach"><span class="ach-img ach-emoji">？</span><div class="ach-body">
        <b>Скрытое достижение</b><span>Подробности откроются, когда вы его получите</span></div></div>`;
    }
    const prog = !a.unlocked_at && a.goal > 1
      ? `<div class="ach-prog"><div class="bar"><div style="width:${Math.round(100 * a.cur / a.goal)}%"></div></div><small>${a.cur} / ${a.goal}</small></div>` : '';
    return `<div class="ach-row tier-${a.tier} ${a.unlocked_at ? 'got' : 'locked'}">${achIcon(a)}
      <div class="ach-body"><b>${esc(a.title)}</b><span>${esc(a.desc)}</span>${prog}</div>
      <div class="ach-side"><em class="ach-tier">${ACH_TIER[a.tier] || ''}</em>${a.unlocked_at ? `<small>Получено ${fmtDate(a.unlocked_at)}</small>` : ''}</div></div>`;
  };
  $('#achGrid').innerHTML = `
    <div class="ach-summary"><div><b>${got}</b> из ${list.length} достижений (${pctAll}%)${hiddenLeft ? ` · скрытых осталось: ${hiddenLeft}` : ''}</div>
      <div class="bar"><div style="width:${pctAll}%"></div></div>
      <span class="ach-sound">${achSoundKind() === 'off' ? '🔇' : '🔔'} звук — в «Настройках»</span></div>
    <div class="ach-list">${sorted.map(row).join('')}</div>`;
}

// =====================================================================
async function finishSession(completed, silent = false) {
  if (!T.active) return;
  stopSpeech();
  if (T.flush) { const f = T.flush; T.flush = null; f(); }   // ответ, который ещё ждал «Дальше»
  T.active = false;
  T.keys = null;
  T.token++;
  await Promise.all(T.pending || []);   // дождаться, пока все ответы сохранятся
  let r;
  try {
    r = await api('session/finish', 'POST', { session_id: T.sid, completed });
  } catch (e) { toast(esc(e.message), 'err'); showTrainPanel('setup'); return; }
  showAchievements(r.new_achievements);
  if (silent) return;

  api('home').then(h => updateTopBadges(h.streak, h.xp_total)).catch(() => {});
  const emoji = !completed ? '⏸️' : r.perfect ? IC('perfect','ico-big') : r.accuracy >= 80 ? IC('party','ico-big') : r.accuracy >= 50 ? '💪' : IC('dictionary','ico-big');
  const title = !completed ? 'Сессия прервана' : r.perfect ? 'Идеально, без ошибок!' :
    r.accuracy >= 80 ? 'Отличная сессия!' : r.accuracy >= 50 ? 'Хорошая работа!' : 'Ошибки — это нормально, они вернутся на повтор';
  const wrongIds = r.wrong_words.map(w => w.id);
  $('#trainSummary').innerHTML = `
    <div class="card summary">
      <div class="big-emoji">${emoji}</div>
      <h2>${title}</h2>
      <div class="sum-tiles">
        <div class="tile"><b>${r.total}</b><span>${plural(r.total, 'слово', 'слова', 'слов')}</span></div>
        <div class="tile"><b>${r.accuracy}%</b><span>верно с первого раза</span></div>
        <div class="tile"><b class="xp-gain">+${r.xp}</b><span>очков${completed ? '' : ' (копилка сгорела)'}</span></div>
        <div class="tile learned"><b>${r.became_learned}</b><span>стало выученными</span></div>
      </div>
      <p class="muted">Серия: ${IC('streak')} ${r.streak} ${plural(r.streak, 'день', 'дня', 'дней')} · всего выучено: ${r.learned_total}</p>
      <div class="xp-box">
        ${completed ? '<div class="xp-lines" id="xpLines"></div><div class="xp-total">Итого: <b id="xpCount">+0</b> ' + IC('xp') + '</div>'
          : '<p class="muted">Сессия не пройдена до конца — копилка ' + IC('piggy') + ' сгорела. Прогресс слов сохранён.</p>'}
        <div class="rank-anim" id="rankAnim">
          <div class="rank-head"><span>${IC('rank')} Звание: <b id="sumRankName">${esc(r.rank_before.name)}</b></span><span class="muted small" id="sumRankText"></span></div>
          <div class="bar gold big"><div id="sumRankBar"></div></div>
        </div>
        <button class="link-btn" id="sumXpHelp">❔ За что очки?</button>
      </div>
      ${r.new_achievements.length ? `<div class="ach-new">${r.new_achievements.map(a =>
        `<div class="ach tier-${a.tier}">${achIcon(a)}<div><b>${esc(a.title)}</b><span>${esc(a.desc)}</span></div></div>`).join('')}</div>` : ''}
      ${r.wrong_words.length ? `<h3>Ошибки этой сессии (вернутся в «Повторить сегодня»)</h3>
        <div class="err-list">${r.wrong_words.map(w => `<div><b>${esc(w.term)}</b> — ${esc(w.translation)}</div>`).join('')}</div>` : ''}
      <div class="sum-btns">
        ${wrongIds.length ? '<button class="btn primary" id="sumErr">' + IC('review') + ' Ещё раз только ошибки</button>' : ''}
        <button class="btn ${wrongIds.length ? '' : 'primary'}" id="sumAgain">▶ Ещё сессия</button>
        <button class="btn" id="sumSetup">Другой режим</button>
        <button class="btn ghost" id="sumHome">На главную</button>
      </div>
    </div>`;
  showTrainPanel('summary');
  $('#sumXpHelp').onclick = showXpHelp;
  animateSummaryXp(r);
  const opts = T.opts;
  if (wrongIds.length) $('#sumErr').onclick = () => startSession({ mode: checkedMode(opts.mode, true), scope: 'ids', ids: wrongIds });
  $('#sumAgain').onclick = () => startSession(opts.scope === 'ids' ? { ...opts, scope: 'today' } : opts);
  $('#sumSetup').onclick = () => { showTrainPanel('setup'); loadTrainSetup(); };
  $('#sumHome').onclick = () => showTab('home');
}

/** Итоги: строки начисления появляются по очереди, затем полоса звания заполняется. */
function animateSummaryXp(r) {
  const bar = $('#sumRankBar');
  const setText = (xp, rk) => { $('#sumRankText').textContent = `${xp} / ${rk.to} · до «${rk.next}»: ещё ${rk.to - xp}`; };
  bar.style.transition = 'none';
  bar.style.width = (r.rank_before.progress * 100) + '%';
  setText(r.xp_before, r.rank_before);
  let sum = 0;
  r.breakdown.forEach((b, i) => setTimeout(() => {
    if (!$('#xpLines')) return;
    $('#xpLines').insertAdjacentHTML('beforeend', `<div class="xp-item"><span>${esc(b.label)}</span><b>+${b.xp}</b></div>`);
    sum += b.xp;
    $('#xpCount').textContent = '+' + sum;
  }, 400 * (i + 1)));
  if (!r.xp) return;
  setTimeout(() => {
    void bar.offsetWidth;
    bar.style.transition = 'width 1.2s ease';
    if (r.rank_after.index > r.rank_before.index) {
      bar.style.width = '100%';
      setTimeout(() => {
        bar.style.transition = 'none';
        bar.style.width = '0%';
        void bar.offsetWidth;
        bar.style.transition = 'width 1s ease';
        bar.style.width = (r.rank_after.progress * 100) + '%';
        $('#sumRankName').textContent = r.rank_after.name;
        $('#rankAnim').classList.add('rankup');
        toast(`${IC('rank')} Новое звание: <b>${esc(r.rank_after.name)}</b>!`, 'ach', 5000);
      }, 1300);
    } else {
      bar.style.width = (r.rank_after.progress * 100) + '%';
    }
    setText(r.xp_after, r.rank_after);
  }, 400 * (r.breakdown.length + 1));
}

// =====================================================================
// 6. СЛОВАРЬ
// =====================================================================
const F = { editing: null, diff: store.get('lastDiff', 'Medium'), img: { data: null, remove: false, url: '' } };

async function loadDict() {
  S.words = (await api('words')).words;
  const cats = allCategories(S.words);
  const sel = $('#qCat'), cur = sel.value;
  sel.innerHTML = '<option value="">Все темы</option>' + cats.map(c => `<option>${esc(c)}</option>`).join('');
  sel.value = cats.includes(cur) ? cur : '';
  renderCatChips();
  renderTable();
  if (!F.editing && !$('#fCat').value) $('#fCat').value = store.get('lastCat', '');
  setDiff(F.diff);
  renderCatChips();
  $('#fTerm').focus();
}

function setDiff(v) {
  F.diff = v;
  $$('#fDiff button').forEach(b => b.classList.toggle('on', b.dataset.v === v));
}

function renderCatChips() {
  const chosen = splitCats($('#fCat').value).map(c => c.toLowerCase());
  $('#catChips').innerHTML = allCategories(S.words).map(c =>
    `<button class="chip ${chosen.includes(c.toLowerCase()) ? 'on' : ''}" data-c="${esc(c)}">${esc(c)}</button>`).join('');
  $$('#catChips .chip').forEach(b => b.onclick = () => {
    const list = splitCats($('#fCat').value);
    const idx = list.findIndex(x => x.toLowerCase() === b.dataset.c.toLowerCase());
    if (idx >= 0) list.splice(idx, 1); else list.push(b.dataset.c);
    $('#fCat').value = list.join(', ');
    renderCatChips();
  });
}

function checkDuplicate() {
  const t = norm($('#fTerm').value);
  const dups = t ? S.words.filter(w => norm(w.term) === t && w.id !== F.editing) : [];
  const el = $('#dupWarn');
  el.classList.toggle('hidden', !dups.length);
  if (dups.length) el.innerHTML = '⚠ Уже есть в словаре: ' + dups.map(d =>
    `<b>${esc(d.term)}</b> — ${esc(d.translation)} <span class="tag">${esc(d.category || 'без темы')}</span>`).join('; ');
  return dups;
}

// --- Редактор примеров: строки «английское предложение + перевод»
function renderExampleRows(list) {
  const rows = list && list.length ? list : [{ en: '', ru: '' }];
  $('#fExamples').innerHTML = rows.map((e, i) => `
    <div class="ex-row">
      <span class="ex-num">${i + 1}</span>
      <input class="ex-en" autocomplete="off" placeholder="${i === 0 ? "Let's factor out the common factor." : 'Ещё пример на английском'}" value="${esc(e.en)}">
      <input class="ex-ru" autocomplete="off" placeholder="перевод (необязательно)" value="${esc(e.ru)}">
      <button type="button" class="ex-del" title="Убрать пример">✕</button>
    </div>`).join('');
}
function readExamples() {
  return $$('#fExamples .ex-row').map(r => ({ en: $('.ex-en', r).value.trim(), ru: $('.ex-ru', r).value.trim() })).filter(e => e.en);
}
function addExampleRow() {
  const list = $$('#fExamples .ex-row').map(r => ({ en: $('.ex-en', r).value, ru: $('.ex-ru', r).value }));
  list.push({ en: '', ru: '' });
  renderExampleRows(list);
  $$('#fExamples .ex-en').pop().focus();
}

function readForm() {
  return {
    term: $('#fTerm').value.trim(),
    translation: $('#fTrans').value.trim(),
    examples: readExamples(),
    category: $('#fCat').value.trim(),
    difficulty: F.diff,
    definition: $('#fDef').value.trim(),
    notes: $('#fNotes').value.trim(),
    source_url: $('#fUrl').value.trim(),
    alternatives: $('#fAlt').value.split(';').map(x => x.trim()).filter(Boolean),
    cloze_parts: $('#fParts').value.trim(),
    ...(F.img.data ? { image_data: F.img.data } : {}),
    ...(F.img.remove ? { image_remove: true } : {}),
  };
}

// --- Картинка в форме: выбрать файл, перетащить или вставить из буфера (Ctrl+V)
function setFormImage(state) {
  F.img = { data: null, remove: false, url: '', isSvg: false, ...state };
  const box = $('#imgPreview');
  if (F.img.data) {
    box.innerHTML = /^data:image\/svg/.test(F.img.data)
      ? `<div class="wimg svg form-img">${cleanSvgClient(decodeURIComponent(escape(atob(F.img.data.split(',')[1]))))}</div>`
      : `<div class="wimg raster form-img"><img src="${F.img.data}" alt=""></div>`;
  } else if (F.img.url && !F.img.remove) {
    box.innerHTML = wordImageHtml({ image_url: F.img.url, image: F.img.url, term: '' }, 'form-img');
  } else {
    box.innerHTML = '<span class="muted">Нет картинки — выберите файл, перетащите сюда или вставьте скриншот (Ctrl+V)</span>';
  }
  $('#btnImgRemove').classList.toggle('hidden', !(F.img.data || (F.img.url && !F.img.remove)));
}
async function pickFormImage(file) {
  try { setFormImage({ url: F.img.url, data: await readImageFile(file) }); }
  catch (e) { toast(esc(e.message), 'err'); }
}

async function saveWord() {
  const data = readForm();
  if (!data.term || !data.translation) {
    toast('Заполните Term и Translation', 'err');
    (data.term ? $('#fTrans') : $('#fTerm')).focus();
    return;
  }
  try {
    if (F.editing) {
      await api('words/' + F.editing, 'PUT', data);
      toast('Сохранено', 'ok');
      cancelEdit();
    } else {
      const dups = checkDuplicate();
      if (dups.length) {
        const d = dups[0];
        const c = await choose('Такой термин уже есть',
          `<p><b>${esc(d.term)}</b> — ${esc(d.translation)}<br>Тема: ${esc(d.category || 'без темы')}</p>
           <p class="muted">Можно дополнить существующую запись (тема «${esc(data.category || '—')}», новые примеры, пустые поля) или создать отдельную (например, если это другое значение).</p>`,
          [{ label: 'Отмена', value: null }, { label: 'Создать отдельную', value: 'new' },
           { label: 'Дополнить существующее', value: 'merge', cls: 'primary' }]);
        if (!c) return;
        if (c === 'merge') {
          const ex = [...(d.examples || [])];
          for (const e of data.examples) if (!ex.some(x => norm(x.en) === norm(e.en))) ex.push(e);
          await api('words/' + d.id, 'PUT', {
            term: d.term, translation: d.translation, difficulty: d.difficulty, examples: ex,
            category: [...splitCats(d.category), ...splitCats(data.category)].join(', '),
            definition: d.definition || data.definition, notes: d.notes || data.notes, source_url: d.source_url || data.source_url,
            alternatives: [...(d.alternatives || []), ...data.alternatives],
            ...(!d.image && data.image_data ? { image_data: data.image_data } : {}),
          });
          toast('Существующее слово дополнено', 'ok');
          clearFormKeepTopic();
          return reloadWords();
        }
      }
      await api('words', 'POST', data);
      toast('Добавлено: <b>' + esc(data.term) + '</b>', 'ok', 1800);
      store.set('lastCat', data.category);
      store.set('lastDiff', data.difficulty);
      clearFormKeepTopic();
    }
    await reloadWords();
  } catch (e) { toast(esc(e.message), 'err'); }
}

function clearFormKeepTopic() {
  ['#fTerm', '#fTrans', '#fDef', '#fNotes', '#fUrl', '#fAlt', '#fParts'].forEach(s => $(s).value = '');
  renderExampleRows([]);
  setFormImage({});
  $('#dupWarn').classList.add('hidden');
  $('#fTerm').focus();
}

async function reloadWords() {
  S.words = (await api('words')).words;
  renderCatChips();
  const cats = allCategories(S.words), sel = $('#qCat'), cur = sel.value;
  sel.innerHTML = '<option value="">Все темы</option>' + cats.map(c => `<option>${esc(c)}</option>`).join('');
  sel.value = cats.includes(cur) ? cur : '';
  renderTable();
}

function startEdit(id) {
  const w = S.words.find(x => x.id === id);
  if (!w) return;
  F.editing = id;
  $('#fTerm').value = w.term;
  $('#fTrans').value = w.translation;
  renderExampleRows(w.examples && w.examples.length ? w.examples : (w.context ? [{ en: w.context, ru: '' }] : []));
  $('#fDef').value = w.definition || '';
  $('#fNotes').value = w.notes || '';
  $('#fUrl').value = w.source_url || '';
  $('#fAlt').value = (w.alternatives || []).join('; ');
  $('#fParts').value = w.cloze_parts || '';
  setFormImage({ url: w.image_url });
  $('#moreFields').open = !!(w.definition || w.notes || w.source_url || w.cloze_parts || (w.alternatives || []).length);
  $('#fCat').value = w.category;
  setDiff(w.difficulty);
  renderCatChips();
  $('#formTitle').textContent = 'Редактирование: ' + w.term;
  $('#wordForm').classList.add('editing');
  $('#btnSave').innerHTML = IC('backup') + ' Сохранить';
  ['#btnCancelEdit', '#btnResetWord', '#btnDeleteWord'].forEach(s => $(s).classList.remove('hidden'));
  $('#dupWarn').classList.add('hidden');
  window.scrollTo({ top: 0, behavior: 'smooth' });
  $('#fTerm').focus();
}

function cancelEdit() {
  F.editing = null;
  $('#formTitle').textContent = 'Быстрое добавление';
  $('#wordForm').classList.remove('editing');
  $('#btnSave').innerHTML = '＋ Добавить';
  ['#btnCancelEdit', '#btnResetWord', '#btnDeleteWord'].forEach(s => $(s).classList.add('hidden'));
  ['#fTerm', '#fTrans', '#fDef', '#fNotes', '#fUrl', '#fAlt', '#fParts'].forEach(s => $(s).value = '');
  renderExampleRows([]);
  setFormImage({});
  $('#fCat').value = store.get('lastCat', '');
  setDiff(store.get('lastDiff', 'Medium'));
  renderCatChips();
}

async function deleteWord(id) {
  const w = S.words.find(x => x.id === id);
  if (!w) return;
  if (!await confirmBox('Удалить слово?', `<b>${esc(w.term)}</b> — ${esc(w.translation)}<br><span class="muted">Прогресс по этому слову тоже удалится.</span>`, 'Удалить', 'danger')) return;
  await api('words/' + id, 'DELETE');
  if (F.editing === id) cancelEdit();
  toast('Удалено');
  reloadWords();
}

function dueText(w) {
  if (w.status === 'new') return '';
  if (!w.due_date) return '';
  const days = Math.round((new Date(w.due_date) - new Date(new Date().toISOString().slice(0, 10))) / 864e5);
  if (days <= 0) return 'повторить сегодня';
  if (days === 1) return 'завтра';
  return `через ${days} ${plural(days, 'день', 'дня', 'дней')}`;
}

function renderTable() {
  const q = norm($('#qSearch').value), cat = $('#qCat').value.toLowerCase(),
    diff = $('#qDiff').value, st = $('#qStatus').value, sort = $('#qSort').value;
  let list = S.words.filter(w =>
    (!q || norm([w.term, w.translation, w.category, w.definition, w.notes, ...(w.alternatives || []), ...(w.examples || []).map(e => e.en + ' ' + e.ru)].join(' ')).includes(q)) &&
    (!cat || splitCats(w.category).some(c => c.toLowerCase() === cat)) &&
    (!diff || w.difficulty === diff) &&
    (!st || w.status === st));
  const sorters = {
    added: (a, b) => b.id - a.id,
    alpha: (a, b) => a.term.localeCompare(b.term),
    due: (a, b) => (a.due_date || '9999').localeCompare(b.due_date || '9999'),
    hard: (a, b) => (b.lapses - a.lapses) || (a.ease - b.ease),
  };
  list.sort(sorters[sort]);
  $('#qCount').textContent = `Показано ${list.length} из ${S.words.length}`;
  const shown = list.slice(0, 1500);  // на случай очень большой базы
  $('#wordsBody').innerHTML = shown.map(w => `
    <tr data-id="${w.id}">
      <td class="term"><div class="term-cell">${w.image_url ? `<button class="thumb-btn" data-img="${w.id}" title="Открыть картинку">${wordImageHtml(w, 'thumb')}</button>` : ''}<span>${esc(w.term)}${(w.alternatives || []).length ? `<small class="alt-line">= ${esc(w.alternatives.join(', '))}</small>` : ''}</span></div></td>
      <td>${esc(w.translation)}</td>
      <td class="ctx">${esc(w.context)}${(w.examples || []).length > 1 ? ` <span class="tag" title="ещё примеров">+${w.examples.length - 1}</span>` : ''}${w.definition ? ' <span class="tag" title="' + esc(w.definition) + '">📖</span>' : ''}${w.notes ? ' <span class="tag" title="' + esc(w.notes) + '">💡</span>' : ''}</td>
      <td>${splitCats(w.category).map(c => `<span class="tag">${esc(c)}</span>`).join('')}</td>
      <td class="d-${esc(w.difficulty)}">${esc(w.difficulty)}</td>
      <td><span class="st ${w.status}">${STATUS_RU[w.status]}<small>${dueText(w)}</small></span></td>
      <td class="act"><button data-edit="${w.id}" title="Редактировать">${IC('edit')}</button><button data-del="${w.id}" title="Удалить">${IC('delete')}</button></td>
    </tr>`).join('') || '<tr><td colspan="7" class="muted" style="text-align:center;padding:30px">Ничего не найдено</td></tr>';
}

// --- Импорт / экспорт
async function importFile(file) {
  const buf = await file.arrayBuffer();
  const bytes = new Uint8Array(buf);
  let bin = '';
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
  const how = await choose('Импорт CSV', `
    <p>Файл: <b>${esc(file.name)}</b></p>
    <p class="muted">Если термин уже есть в словаре, его темы объединятся (слово окажется в нескольких темах).
    Можно также обновить перевод, пример и сложность из файла.</p>`,
    [{ label: 'Отмена', value: null }, { label: 'Добавить и обновить существующие', value: 'update' },
     { label: 'Только добавить новые', value: 'add', cls: 'primary' }]);
  if (!how) return;
  try {
    const r = await api('import', 'POST', { data: btoa(bin), update_existing: how === 'update' });
    toast(`Импорт: добавлено <b>${r.added}</b>, обновлено <b>${r.updated}</b>, пропущено ${r.skipped}`, 'ok', 5000);
    reloadWords();
  } catch (e) { toast(esc(e.message), 'err'); }
}

/** Импорт JSON (формат MathVocab): сначала предпросмотр, потом запись.
 *  В окне выбора можно отметить сразу JSON и картинки (для записей с "image": {"type": "file"}). */
async function importJsonFiles(fileList) {
  const all = [...fileList];
  const jsonFile = all.find(f => /\.json$/i.test(f.name));
  if (!jsonFile) { toast('Выберите JSON-файл (картинки можно отметить вместе с ним)', 'err'); return; }
  const files = {};
  for (const f of all.filter(f => f !== jsonFile)) {
    try { files[f.name] = await readImageFile(f); } catch (e) { toast(`${esc(f.name)}: ${esc(e.message)}`, 'err'); }
  }
  const text = await jsonFile.text();
  let r;
  try { r = await api('import-json', 'POST', { text, files, dry_run: true }); }
  catch (e) { toast(esc(e.message), 'err', 6000); return; }
  const changesInFile = r.merged.some(m => m.notes.some(n => n.startsWith('перевод в базе оставлен')));
  const nothing = !r.added.length && !r.merged.length && !changesInFile;
  const go = await choose('Импорт JSON — предпросмотр', jsonReportHtml(r, true) + (changesInFile
    ? '<p class="muted small">«Импортировать и обновить» дополнительно заменит перевод, сложность, определение и заметку у существующих слов значениями из файла. Прогресс слов не меняется.</p>' : ''),
    nothing ? [{ label: 'Закрыть', value: false, cls: 'primary' }]
      : [{ label: 'Отмена', value: false },
        ...(changesInFile ? [{ label: 'Импортировать и обновить переводы', value: 'update' }] : []),
        { label: `Импортировать (${r.added.length} новых)`, value: 'add', cls: 'primary' }]);
  if (!go) return;
  try { r = await api('import-json', 'POST', { text, files, dry_run: false, update_existing: go === 'update' }); }
  catch (e) { toast(esc(e.message), 'err', 6000); return; }
  await reloadWords();
  await choose('Импорт завершён ✔', jsonReportHtml(r, false), [{ label: 'Готово', value: true, cls: 'primary' }]);
}

/** «🔄 Обновить из JSON»: заменить поля у существующих слов значениями из файла.
 *  Новые слова не создаются. Сначала предпросмотр «было → стало», потом резервная копия и запись. */
async function updateJsonFiles(fileList) {
  const all = [...fileList];
  const jsonFile = all.find(f => /\.json$/i.test(f.name));
  if (!jsonFile) { toast('Выберите JSON-файл (картинки можно отметить вместе с ним)', 'err'); return; }
  const files = {};
  for (const f of all.filter(f => f !== jsonFile)) {
    try { files[f.name] = await readImageFile(f); } catch (e) { toast(`${esc(f.name)}: ${esc(e.message)}`, 'err'); }
  }
  const text = await jsonFile.text();
  let r;
  try { r = await api('update-json', 'POST', { text, files, dry_run: true }); }
  catch (e) { toast(esc(e.message), 'err', 6000); return; }
  const n = r.changed.length;
  const go = await choose('Обновить из JSON — предпросмотр', updateReportHtml(r, true),
    n ? [{ label: 'Отмена', value: false }, { label: `Обновить ${n} ${plural(n, 'слово', 'слова', 'слов')}`, value: true, cls: 'primary' }]
      : [{ label: 'Закрыть', value: false, cls: 'primary' }]);
  if (!go) return;
  try { r = await api('update-json', 'POST', { text, files, dry_run: false }); }
  catch (e) { toast(esc(e.message), 'err', 6000); return; }
  SVG_CACHE.clear();
  await reloadWords();
  await choose('Обновление завершено ✔', updateReportHtml(r, false), [{ label: 'Готово', value: true, cls: 'primary' }]);
}

/** Значение поля для таблицы «было → стало». */
function updValueHtml(field, v, dry = true) {
  const empty = '<i class="muted">(пусто)</i>';
  // после записи старая картинка уже лежит в папке резервной копии — показываем надпись, а не файл
  if (field === 'image' && !dry && typeof v === 'string') return '<i class="muted">старая картинка — перенесена в резервную копию</i>';
  if (field === 'examples') {
    if (!v || !v.length) return empty;
    return '<ol class="upd-ex">' + v.map(e => `<li>${esc(e.en)}${e.ru ? `<br><span class="muted">${esc(e.ru)}</span>` : ''}</li>`).join('') + '</ol>';
  }
  if (field === 'alternatives') return v && v.length ? v.map(a => `<span class="tag">${esc(a)}</span>`).join(' ') : empty;
  if (field === 'tags') return v ? splitCats(v).map(a => `<span class="tag">${esc(a)}</span>`).join(' ') : empty;
  if (field === 'image') {
    if (!v) return '<i class="muted">(нет картинки)</i>';
    if (typeof v === 'string') return wordImageHtml({ image_url: v, image: v, term: '' }, 'upd-img');
    if (v.same) return `<span class="muted">та же картинка, новое описание:</span> ${esc(v.alt)}`;
    if (v.url) return `<span class="muted">будет скачана:</span><br><span class="small">${esc(v.url)}</span>`;
    const pic = v.svg ? `<div class="wimg svg upd-img">${cleanSvgClient(v.svg)}</div>` : `<div class="wimg raster upd-img"><img src="${v.data}" alt=""></div>`;
    return pic + (v.alt ? `<div class="muted small">${esc(v.alt)}</div>` : '');
  }
  return v ? esc(v) : empty;
}

function updateReportHtml(r, dry) {
  const word = (c, open) => `
    <details class="upd-word" ${open ? 'open' : ''}>
      <summary><b>${esc(c.db_term)}</b> <span class="muted small">— ${c.changes.map(x => x.label).join(', ')}</span></summary>
      <table class="upd-table"><thead><tr><th></th><th>Было</th><th>Стало</th></tr></thead><tbody>
      ${c.changes.map(x => `<tr><td class="upd-f">${esc(x.label)}</td><td class="upd-before">${updValueHtml(x.field, x.before, dry)}</td>
        <td class="upd-after">${updValueHtml(x.field, x.after)}</td></tr>`).join('')}
      </tbody></table>
    </details>`;
  return `<div class="upd-preview">
    <p class="muted">${dry ? 'Это предпросмотр — в базу пока ничего не записано. Перед записью будет сделана резервная копия. Прогресс повторений и дата добавления не меняются; новые слова не создаются.'
      : 'Резервная копия базы: <code>' + esc(r.backup || '—') + '</code>' + (r.moved_images ? '<br>Заменённые картинки перенесены в: <code>' + esc(r.moved_images) + '</code>' : '')}</p>
    <div class="imp-sum">
      <div><b>${r.total}</b><span>записей в файле</span></div>
      <div class="ok"><b>${r.changed.length}</b><span>${dry ? 'будет обновлено' : 'обновлено'}</span></div>
      <div><b>${r.unchanged.length}</b><span>без изменений</span></div>
      <div class="${r.not_found.length ? 'bad' : ''}"><b>${r.not_found.length}</b><span>не найдено в словаре</span></div>
    </div>
    ${r.errors.length ? `<h4>Ошибки</h4><ul class="imp-list">${r.errors.map(e => `<li>${esc(e)}</li>`).join('')}</ul>` : ''}
    ${r.warnings.length ? `<h4>Предупреждения</h4><ul class="imp-list">${r.warnings.map(e => `<li>${esc(e)}</li>`).join('')}</ul>` : ''}
    ${r.not_found.length ? `<h4>Не найдены в словаре (не созданы)</h4><p class="small">${r.not_found.map(t => `<span class="tag">${esc(t)}</span>`).join(' ')}</p>
      <p class="muted small">Чтобы добавить их как новые слова, используйте «⬆ Импорт JSON».</p>` : ''}
    ${r.changed.length ? `<h4>Изменения по словам${r.changed.length > 8 ? ' <span class="muted small">(нажмите на слово, чтобы раскрыть)</span>' : ''}</h4>
      ${r.changed.map(c => word(c, r.changed.length <= 8)).join('')}` : ''}
    ${r.unchanged.length ? `<details><summary>Без изменений (${r.unchanged.length})</summary><p class="small">${r.unchanged.map(t => `<span class="tag">${esc(t)}</span>`).join(' ')}</p></details>` : ''}
  </div>`;
}

function jsonReportHtml(r, dry) {
  const dups = [...r.merged, ...r.unchanged];
  const li = d => `<li><b>${esc(d.term)}</b>${d.kind === 'near' ? ` ≈ <b>${esc(d.db_term)}</b> <span class="tag">почти дубликат</span>` : ''}
    <br><span class="muted small">${d.changes.length ? (dry ? 'дополнится: ' : 'дополнено: ') + esc(d.changes.join('; ')) : 'ничего нового'}${d.notes.length ? ' · ' + esc(d.notes.join('; ')) : ''}</span></li>`;
  return `
    <p class="muted">${dry ? 'Это предпросмотр — в базу пока ничего не записано. Перед записью будет сделана резервная копия.'
      : 'Резервная копия базы перед импортом: <code>' + esc(r.backup || '—') + '</code>'}</p>
    <div class="imp-sum">
      <div><b>${r.total}</b><span>записей в файле</span></div>
      <div class="ok"><b>${r.added.length}</b><span>${dry ? 'будет добавлено' : 'добавлено'}</span></div>
      <div><b>${dups.length}</b><span>дубликатов — не добавлены${r.merged.length ? `, ${r.merged.length} дополн${dry ? 'ят' : 'или'} существующие` : ''}</span></div>
      <div><b>${r.images_added || 0}</b><span>картин${(r.images_added || 0) === 1 ? 'ка' : 'ок'} ${dry ? 'будет добавлено' : 'добавлено'}</span></div>
      <div class="${r.errors.length ? 'bad' : ''}"><b>${r.errors.length}</b><span>ошибок</span></div>
    </div>
    ${r.errors.length ? `<h4>Ошибки</h4><ul class="imp-list">${r.errors.map(e => `<li>${esc(e)}</li>`).join('')}</ul>` : ''}
    ${r.warnings.length ? `<h4>Предупреждения</h4><ul class="imp-list">${r.warnings.map(e => `<li>${esc(e)}</li>`).join('')}</ul>` : ''}
    ${dups.length ? `<h4>Дубликаты</h4><ul class="imp-list">${dups.map(li).join('')}</ul>` : ''}
    ${r.added.length ? `<details><summary>Новые слова (${r.added.length})</summary><ul class="imp-list">${r.added.map(a =>
      `<li><b>${esc(a.term)}</b> — ${esc(a.translation)} <span class="tag">${esc(a.category || 'без темы')}</span>${a.examples ? ` <span class="tag">примеров: ${a.examples}</span>` : ''}${a.has_image ? ' <span class="tag">🖼</span>' : ''}</li>`).join('')}</ul></details>` : ''}`;
}

function download(url) {
  const a = document.createElement('a');
  a.href = url + (url.includes('?') ? '&' : '?') + 'deck=' + DECK; a.download = '';
  document.body.appendChild(a); a.click(); a.remove();
}

// =====================================================================
// 7. СТАТИСТИКА И ГРАФИКИ (простые SVG, без библиотек)
// =====================================================================
const fmtDay = d => d.slice(8, 10) + '.' + d.slice(5, 7);

function barChart(el, data, color = '#6366f1') {
  const W = 520, H = 190, P = { l: 30, r: 8, t: 10, b: 22 };
  const max = Math.max(5, ...data.map(d => d.value));
  const bw = (W - P.l - P.r) / data.length;
  const y = v => H - P.b - (v / max) * (H - P.t - P.b);
  let svg = `<svg viewBox="0 0 ${W} ${H}">`;
  [0, 0.5, 1].forEach(f => {
    const v = Math.round(max * f);
    svg += `<line class="grid" x1="${P.l}" x2="${W - P.r}" y1="${y(v)}" y2="${y(v)}"/><text class="axis" x="${P.l - 5}" y="${y(v) + 3}" text-anchor="end">${v}</text>`;
  });
  data.forEach((d, i) => {
    const x = P.l + i * bw;
    if (d.value > 0) svg += `<rect x="${x + 2}" y="${y(d.value)}" width="${bw - 4}" height="${H - P.b - y(d.value)}" rx="3" fill="${color}"><title>${d.title}</title></rect>`;
    if (i % 5 === 4 || i === data.length - 1) svg += `<text class="axis" x="${x + bw / 2}" y="${H - 6}" text-anchor="${i === data.length - 1 ? 'end' : 'middle'}">${d.label}</text>`;
  });
  el.innerHTML = svg + '</svg>';
}

function lineChart(el, data, color = '#16a34a', fixedMax) {
  const W = 520, H = 190, P = { l: 30, r: 8, t: 10, b: 22 };
  const vals = data.map(d => d.value).filter(v => v !== null);
  if (!vals.length) { el.innerHTML = '<p class="muted">Пока нет данных — позанимайтесь, и здесь появится график.</p>'; return; }
  const max = fixedMax || Math.max(5, ...vals);
  const step = (W - P.l - P.r) / (data.length - 1);
  const x = i => P.l + i * step, y = v => H - P.b - (v / max) * (H - P.t - P.b);
  let svg = `<svg viewBox="0 0 ${W} ${H}">`;
  [0, 0.5, 1].forEach(f => {
    const v = Math.round(max * f);
    svg += `<line class="grid" x1="${P.l}" x2="${W - P.r}" y1="${y(v)}" y2="${y(v)}"/><text class="axis" x="${P.l - 5}" y="${y(v) + 3}" text-anchor="end">${v}</text>`;
  });
  const pts = data.map((d, i) => d.value === null ? null : [x(i), y(d.value), d]).filter(Boolean);
  svg += `<polyline fill="none" stroke="${color}" stroke-width="2.5" stroke-linejoin="round" points="${pts.map(p => p[0] + ',' + p[1]).join(' ')}"/>`;
  pts.forEach(p => svg += `<circle cx="${p[0]}" cy="${p[1]}" r="3" fill="${color}"><title>${p[2].title}</title></circle>`);
  data.forEach((d, i) => { if (i % 5 === 4 || i === data.length - 1) svg += `<text class="axis" x="${x(i)}" y="${H - 6}" text-anchor="${i === data.length - 1 ? 'end' : 'middle'}">${d.label}</text>`; });
  el.innerHTML = svg + '</svg>';
}

async function loadStats() {
  const st = await api('stats');
  $('#statTiles').innerHTML = `
    <div class="tile"><b>${st.total_words}</b><span>всего слов</span></div>
    <div class="tile new"><b>${st.counts.new}</b><span>новых</span></div>
    <div class="tile learning"><b>${st.counts.learning}</b><span>в процессе</span></div>
    <div class="tile learned"><b>${st.counts.learned}</b><span>выучено</span></div>
    <div class="tile"><b>${st.accuracy_total === null ? '—' : st.accuracy_total + '%'}</b><span>точность за всё время</span></div>
    <div class="tile"><b>${IC('streak')} ${st.streak}</b><span>серия (рекорд ${st.best})</span></div>
    <div class="tile"><b>${st.sessions_total}</b><span>сессий пройдено</span></div>
    <div class="tile"><b style="color:var(--mid)">${IC('xp')} ${st.xp_total}</b><span>очков</span></div>`;
  barChart($('#chartWords'), st.daily.map(d => ({ value: d.words, label: fmtDay(d.day), title: `${fmtDay(d.day)}: ${d.words} слов, ${d.answers} ответов` })));
  lineChart($('#chartLearned'), st.daily.map(d => ({ value: d.learned, label: fmtDay(d.day), title: `${fmtDay(d.day)}: выучено ${d.learned}` })), '#16a34a');
  lineChart($('#chartAcc'), st.daily.map(d => ({ value: d.accuracy, label: fmtDay(d.day), title: `${fmtDay(d.day)}: ${d.accuracy}%` })), '#d97706', 100);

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

// =====================================================================
// 8. НАСТРОЙКИ
// =====================================================================
const SETTINGS_FIELDS = {
  daily_goal: '#sGoal', session_size: '#sSize', new_per_day: '#sNew', recent_error_days: '#sErrDays',
  learned_streak: '#sLStreak', learned_interval: '#sLInt', card_direction: '#sDir', theme: '#sTheme',
  font_scale: '#sFont',
};
const TEXT_SETTINGS = ['card_direction', 'theme', 'font_scale'];   // остальные настройки — числа

async function loadSettings() {
  const r = await api('settings');
  S.settings = r.settings;
  for (const [k, sel] of Object.entries(SETTINGS_FIELDS)) $(sel).value = r.settings[k];
  $('#dbPath').textContent = r.db_path;
  $('#backupPath').textContent = r.backup_dir;
  loadAi();
}

async function saveSettings() {
  const body = {};
  for (const [k, sel] of Object.entries(SETTINGS_FIELDS)) {
    const v = $(sel).value;
    body[k] = TEXT_SETTINGS.includes(k) ? v : Math.max(1, parseInt(v, 10) || 1);
  }
  try {
    const r = await api('settings', 'POST', body);
    S.settings = r.settings;
    $('#tSize').value = S.settings.session_size;
    applyTheme(S.settings.theme);
    applyFontScale(S.settings.font_scale);
    toast('Настройки сохранены', 'ok');
  } catch (e) { toast(esc(e.message), 'err'); }
}

// =====================================================================
// ТЕМА ОФОРМЛЕНИЯ
// =====================================================================
/** theme: 'light' | 'dark' | 'auto'. Хранится в базе (настройка theme) и дублируется в памяти окна. */
function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;
  store.set('theme', theme);
  const dark = isDarkNow();
  document.documentElement.dataset.mode = dark ? 'dark' : 'light';
  $('#btnTheme').innerHTML = IC(dark ? 'sun' : 'moon');
  $('#btnTheme').title = dark ? 'Включить светлую тему' : 'Включить тёмную тему';
  // заголовок окна Windows тоже перекрашиваем (есть только в программе, не в браузере)
  if (window.mathvocabApp) window.mathvocabApp.setTheme(theme);
}
const isDarkNow = () => {
  const t = document.documentElement.dataset.theme;
  return t === 'dark' || (t === 'auto' && window.matchMedia('(prefers-color-scheme: dark)').matches);
};
async function toggleTheme() {
  const next = isDarkNow() ? 'light' : 'dark';
  applyTheme(next);
  S.settings.theme = next;
  if ($('#sTheme')) $('#sTheme').value = next;
  try { await api('settings', 'POST', { theme: next }); } catch (e) { toast(esc(e.message), 'err'); }
}
// =====================================================================
// РАЗМЕР ТЕКСТА
// =====================================================================
/** font_scale: '90' … '175' (%). Масштабирует весь интерфейс. Хранится в базе и дублируется в памяти окна,
    чтобы применяться сразу при запуске (см. index.html). Ctrl + / Ctrl − / Ctrl 0 — быстро поменять. */
const FONT_SCALES = ['90', '100', '115', '130', '150', '175'];
function applyFontScale(v) {
  v = FONT_SCALES.includes(String(v)) ? String(v) : '100';
  document.documentElement.style.zoom = (+v / 100).toString();
  store.set('font_scale', v);
  if ($('#sFont')) $('#sFont').value = v;
}
async function stepFontScale(dir) {
  const cur = FONT_SCALES.indexOf(String(S.settings.font_scale || store.get('font_scale', '100')));
  const next = dir === 0 ? '100' : FONT_SCALES[Math.max(0, Math.min(FONT_SCALES.length - 1, (cur < 0 ? 1 : cur) + dir))];
  applyFontScale(next);
  S.settings.font_scale = next;
  toast(`Размер текста: ${next}%`, 'ok', 1200);
  try { await api('settings', 'POST', { font_scale: next }); } catch (e) { toast(esc(e.message), 'err'); }
}
document.addEventListener('keydown', e => {
  if (!e.ctrlKey || e.altKey) return;
  if (e.key === '=' || e.key === '+') { e.preventDefault(); stepFontScale(1); }
  else if (e.key === '-' || e.key === '_') { e.preventDefault(); stepFontScale(-1); }
  else if (e.key === '0') { e.preventDefault(); stepFontScale(0); }
}, true);

// если выбрано «как в Windows» и тема Windows сменилась — обновляем значок кнопки
window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => applyTheme(document.documentElement.dataset.theme));

// =====================================================================
// ЗАПУСК: навешиваем обработчики
// =====================================================================
// =====================================================================
// 9. ОЗВУЧКА (голоса Windows через speechSynthesis) И РАЗДЕЛЫ
// =====================================================================
function enVoices() {
  if (!window.speechSynthesis) return [];
  const vs = speechSynthesis.getVoices().filter(v => /^en[-_]/i.test(v.lang));
  const rank = v => (/en[-_]GB/i.test(v.lang) ? 0 : /en[-_]US/i.test(v.lang) ? 1 : 2) + (/natural|online/i.test(v.name) ? -0.5 : 0);
  return vs.sort((a, b) => rank(a) - rank(b));
}

// ---- Записанный заранее «живой» голос (нейросеть Kokoro, файлы static/audio/<ключ>.ogg).
// Ключ = первые 16 символов SHA-1 от текста (пробелы схлопнуты). Если файла нет — читает голос Windows.
const AUDIO = { index: null, loading: null, cur: null, queue: [] };
function audioIndex() {
  if (AUDIO.index) return Promise.resolve(AUDIO.index);
  if (!AUDIO.loading) {
    AUDIO.loading = fetch('/static/audio/index.json', { cache: 'no-store' }).then(r => (r.ok ? r.json() : []))
      .catch(() => []).then(list => (AUDIO.index = new Set(list)));
  }
  return AUDIO.loading;
}
const audioNorm = t => String(t).replace(/\s+/g, ' ').replace(/\s+([.,!?])/g, '$1').trim();
async function audioKey(t) {
  if (!(window.crypto && crypto.subtle)) return null;
  const buf = await crypto.subtle.digest('SHA-1', new TextEncoder().encode(audioNorm(t)));
  return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('').slice(0, 16);
}
/** 1.9.6: нет записи целиком — собрать из записанных кусков: со строчной буквы, по предложениям,
 *  а короткую фразу (до 8 слов) — по словам. Всё тем же живым голосом. */
async function audioPieces(text, idx) {
  const has = async t => { const k = await audioKey(t); return k && idx.has(k) ? k : null; };
  const t = audioNorm(text);
  if (!t) return null;
  const low = t[0].toLowerCase() + t.slice(1);
  let k = (low !== t && await has(low)) || (/[A-Z]/.test(t[0]) ? null : await has(t[0].toUpperCase() + t.slice(1)));
  if (k) return [k];
  const sents = t.match(/[^.!?]+[.!?]+["”’)]*|[^.!?]+$/g) || [];
  if (sents.length > 1) {
    const ks = await Promise.all(sents.map(x => has(x.trim())));
    if (ks.every(Boolean)) return ks;
  }
  const words = t.match(/[A-Za-z0-9][A-Za-z0-9'’-]*/g) || [];
  if (words.length > 1 && words.length <= 8) {
    const ks = await Promise.all(words.map(async w => (await has(w)) || (await has(w.toLowerCase())) || (await has(w[0].toUpperCase() + w.slice(1)))));
    if (ks.every(Boolean)) return ks;
  }
  return null;
}
function stopSpeech() {
  AUDIO.gen = (AUDIO.gen || 0) + 1;   // 1.8.2: отменяет озвучку, которая ещё «загружается»
  AUDIO.queue = [];
  if (AUDIO.cur) { try { AUDIO.cur.pause(); } catch (_) { /* уже */ } AUDIO.cur = null; }
  if (window.speechSynthesis) speechSynthesis.cancel();
}
const useNeural = () => store.get('tts_engine', 'neural') !== 'windows';

/** 1.9.16: варианты через «/» («to simplify / reduce the fraction», «to intersect/to cross»)
 *  читаем с паузой вместо слова «slash». Единицы вроде km/h, m/s не трогаем. */
function sayText(text) {
  return /[A-Za-z)] \/ [A-Za-z(]/.test(String(text)) ? String(text).replace(/ \/ /g, ', ') : String(text);
}

/** Прочитать английский текст вслух: сначала записанный голос, иначе голос Windows. */
async function speak(text, rate) {
  stopSpeech();
  const gen = AUDIO.gen;
  const r = rate || parseFloat(store.get('tts_rate', '0.9')) || 0.9;
  if (useNeural()) {
    try {
      const idx = await audioIndex();
      // 1.9.17: вариант без «slash» берём, только если он записан живым голосом; иначе — как раньше
      const said = sayText(text);
      if (said !== String(text)) { const ks = await audioKey(said); if (ks && idx.has(ks)) text = said; }
      // целиком или по абзацам (длинные тексты записаны по абзацам)
      const parts = [String(text)].concat(String(text).split(/\n+/).filter(x => x.trim()));
      let keys = null;
      const k0 = await audioKey(parts[0]);
      if (k0 && idx.has(k0)) keys = [k0];
      else if (parts.length > 2) {
        const ks = await Promise.all(parts.slice(1).map(audioKey));
        if (ks.every(k => k && idx.has(k))) keys = ks;
      }
      if (!keys) keys = await audioPieces(String(text), idx);   // 1.9.6
      if (gen !== AUDIO.gen) return;   // за это время перешли к другому слову
      if (keys) {
        AUDIO.queue = keys.slice();
        const playNext = () => {
          if (gen !== AUDIO.gen) return;
          const k = AUDIO.queue.shift();
          if (!k) { AUDIO.cur = null; return; }
          const a = new Audio(`/static/audio/${k}.ogg`);
          a.playbackRate = r; a.preservesPitch = true;
          a.onended = playNext;
          AUDIO.cur = a;
          a.play().catch(() => {});
        };
        playNext();
        return;
      }
    } catch (_) { /* читаем голосом Windows */ }
  }
  speakTts(text, r);
}

/** Голос Windows (speechSynthesis). Длинный текст читается по предложениям. */
function speakTts(text, rate) {
  if (!window.speechSynthesis) { toast('Озвучка недоступна', 'err'); return; }
  speechSynthesis.cancel();
  const vs = enVoices();
  const want = store.get('tts_voice', '');
  const voice = vs.find(v => v.name === want) || vs[0] || null;
  const r = rate || parseFloat(store.get('tts_rate', '0.9')) || 0.9;
  const parts = String(text).replace(/_{2,}/g, ' blank ').match(/[^.!?\n]+[.!?]*["')]*\s*|\n+/g) || [String(text)];
  for (const part of parts) {
    const t = part.trim();
    if (!t) continue;
    const u = new SpeechSynthesisUtterance(t);
    if (voice) u.voice = voice;
    u.lang = voice ? voice.lang : 'en-GB';
    u.rate = r;
    speechSynthesis.speak(u);
  }
}

// любая кнопка 🔊 с data-say читает свой текст
document.addEventListener('click', e => {
  const b = e.target.closest('.say');
  if (!b) return;
  e.preventDefault(); e.stopPropagation();
  speak(b.dataset.say);
}, true);

/** В тренировке: добавить 🔊 к английским словам и примерам. */
function addSayButtons(root) {
  $$('.big-term, .mid-term, .context', root).forEach(el => {
    if (el.querySelector(':scope > .say') || el.closest('.say')) return;
    let text;
    if (el.classList.contains('context')) {
      const c = el.cloneNode(true);
      $$('.muted, .say', c).forEach(x => x.remove());
      text = c.textContent;
    } else {
      const b = el.querySelector('b');
      text = b ? b.textContent : el.textContent;
    }
    text = text.trim();
    if (!text || /[а-яё]/i.test(text)) return;
    el.insertAdjacentHTML('beforeend', ` <button class="say" type="button" data-say="${esc(text)}" title="Послушать">${IC('speaker')}</button>`);
  });
}

/** Переключить раздел: Математика / Английский. */
async function setDeck(deck, silent = false) {
  if (deck === DECK && !silent) return;
  if (T.active) await finishSession(false, true);
  if (typeof C !== 'undefined' && C.lesson) { C.lesson = null; document.body.classList.remove('in-lesson'); }
  if (typeof RD !== 'undefined') { RD.article = null; const pop = document.getElementById('rdPop'); if (pop) pop.remove(); }
  if (typeof LS !== 'undefined') { lsStopAudio(); LS.test = null; LS.fix = null; }
  DECK = deck === 'en' ? 'en' : 'math';
  store.set('deck', DECK);
  S.words = [];
  S.settings = {};
  document.body.classList.toggle('deck-en', DECK === 'en');
  $$('#deckSwitch button').forEach(b => b.classList.toggle('on', b.dataset.deck === DECK));
  $('.brand').textContent = DECK === 'en' ? '🇬🇧 MathVocab' : '∑ MathVocab';
  document.title = DECK === 'en' ? 'MathVocab · English' : 'MathVocab';
  api('settings').then(r => { S.settings = r.settings; }).catch(() => {});
  if (!silent) showTab(DECK === 'en' ? 'course' : (['course', 'reading', 'listening', 'irregular', 'practice', 'patterns'].includes(S.tab) ? 'home' : S.tab));
}

function init() {
  $$('#nav button').forEach(b => b.onclick = () => showTab(b.dataset.tab));
  $$('#deckSwitch button').forEach(b => b.onclick = () => setDeck(b.dataset.deck));
  setDeck(DECK, true);
  new MutationObserver(() => addSayButtons($('#stage'))).observe($('#stage'), { childList: true, subtree: true });
  setupAiSettings(); loadAi();

  // Главная
  // 1.10.1: кнопки Главной не зависят от последнего режима: «Повторить сегодня» и «Мои ошибки» — Микс,
  //         «Учить новые» — флешкарты (сначала знакомимся со словом)
  $('#btnToday').onclick = () => startSession({ scope: 'today', mode: 'mix' });
  $('#btnNew').onclick = () => startSession({ scope: 'new', mode: 'flash', newBtn: true });
  $('#btnErrors').onclick = () => startSession({ scope: 'errors', mode: 'mix' });
  $('#btnMix').onclick = () => startSession({ scope: 'mix', mode: 'mix' });
  $('#btnXpHelp').onclick = showXpHelp;

  // Тренировка
  $('#tSize').oninput = () => $('#tSize').dataset.touched = '1';
  $('#btnStart').onclick = () => startSession({
    scope: $('#tScope').value, category: $('#tCat').value, difficulty: $('#tDiff').value,
    size: parseInt($('#tSize').value, 10) || 20,
  });
  $('#btnQuit').onclick = async () => {
    if (await confirmBox('Завершить сессию?', `Ответы и прогресс слов уже сохранены.<br>Но копилка сессии <b>${IC('piggy')} ${T.xp}</b> сгорит: очки зачисляются только за пройденную до конца сессию.`, 'Завершить', 'danger'))
      finishSession(false);
  };

  // Словарь
  // Enter в любом поле формы — сохранить (поля примеров создаются динамически, поэтому слушаем всю форму)
  $('#wordForm').addEventListener('keydown', e => {
    if (e.target.tagName !== 'INPUT') return;
    if (e.key === 'Enter') { e.preventDefault(); saveWord(); }
    if (e.key === 'Escape' && F.editing) cancelEdit();
  });
  $('#btnAddExample').onclick = addExampleRow;
  $('#fExamples').onclick = e => {
    const del = e.target.closest('.ex-del');
    if (!del) return;
    const rows = $$('#fExamples .ex-row');
    const i = rows.indexOf(del.closest('.ex-row'));
    const list = rows.map(r => ({ en: $('.ex-en', r).value, ru: $('.ex-ru', r).value }));
    list.splice(i, 1);
    renderExampleRows(list);
  };
  renderExampleRows([]);
  $('#fTerm').oninput = checkDuplicate;
  $('#fCat').oninput = renderCatChips;
  $$('#fDiff button').forEach(b => b.onclick = () => setDiff(b.dataset.v));
  $('#btnSave').onclick = saveWord;
  $('#btnCancelEdit').onclick = cancelEdit;
  $('#btnDeleteWord').onclick = () => deleteWord(F.editing);
  $('#btnResetWord').onclick = async () => {
    if (!await confirmBox('Сбросить прогресс?', 'Слово снова станет «новым».', 'Сбросить', 'danger')) return;
    await api(`words/${F.editing}/reset`, 'POST', {});
    toast('Прогресс сброшен');
    reloadWords();
  };
  ['#qSearch', '#qCat', '#qDiff', '#qStatus', '#qSort'].forEach(s => $(s).addEventListener('input', renderTable));
  $('#wordsBody').onclick = e => {
    const del = e.target.closest('[data-del]');
    if (del) return deleteWord(+del.dataset.del);
    const tr = e.target.closest('tr[data-id]');
    if (tr) startEdit(+tr.dataset.id);
  };
  $('#btnImport').onclick = () => $('#fileImport').click();
  $('#fileImport').onchange = e => { const f = e.target.files[0]; e.target.value = ''; if (f) importFile(f); };
  $('#btnExport').onclick = () => download('/api/export?full=0');
  $('#btnExportFull').onclick = () => download('/api/export?full=1');
  $('#btnImportJson').onclick = () => $('#fileImportJson').click();
  $('#fileImportJson').onchange = e => { const fl = [...e.target.files]; e.target.value = ''; if (fl.length) importJsonFiles(fl); };
  // картинка в форме
  $('#btnImgPick').onclick = () => $('#fileImg').click();
  $('#fileImg').onchange = e => { const f = e.target.files[0]; e.target.value = ''; if (f) pickFormImage(f); };
  $('#btnImgRemove').onclick = () => setFormImage({ url: F.img.url, remove: true });
  const drop = $('#imgDrop');
  drop.ondragover = e => { e.preventDefault(); drop.classList.add('over'); };
  drop.ondragleave = () => drop.classList.remove('over');
  drop.ondrop = e => { e.preventDefault(); drop.classList.remove('over'); const f = e.dataTransfer.files[0]; if (f) pickFormImage(f); };
  document.addEventListener('paste', e => {
    if (S.tab !== 'dict') return;
    const item = [...(e.clipboardData ? e.clipboardData.items : [])].find(i => i.type.startsWith('image/'));
    if (!item) return;   // обычный текст вставляется как обычно
    e.preventDefault();
    pickFormImage(item.getAsFile());
  });
  setFormImage({});
  // миниатюры в таблице — открыть крупно
  $('#wordsBody').addEventListener('click', e => {
    const t = e.target.closest('[data-img]');
    if (!t) return;
    e.stopPropagation();
    const w = S.words.find(x => x.id === +t.dataset.img);
    if (w) showImage(w);
  }, true);
  // SVG-картинки подгружаются сами, как только появляются на странице
  new MutationObserver(() => { if (document.querySelector('.wimg[data-svg]')) hydrateImages(); })
    .observe(document.body, { childList: true, subtree: true });
  $('#btnExportJson').onclick = () => download('/api/export-json');
  $('#btnUpdateJson').onclick = () => $('#fileUpdateJson').click();
  $('#fileUpdateJson').onchange = e => { const fl = [...e.target.files]; e.target.value = ''; if (fl.length) updateJsonFiles(fl); };

  // Настройки
  $('#btnSaveSettings').onclick = saveSettings;
  $('#btnBackup').onclick = async () => {
    try { const r = await api('backup', 'POST', {}); toast('Копия сохранена:<br><small>' + esc(r.path) + '</small>', 'ok', 5000); }
    catch (e) { toast(esc(e.message), 'err'); }
  };
  $('#btnOpenFolder').onclick = () => api('open-folder', 'POST', {}).catch(e => toast(esc(e.message), 'err', 6000));

  // Сигнал «окно открыто» (нужен, только если программа открылась в обычном браузере)
  setInterval(() => api('ping', 'POST', {}).catch(() => {}), 20000);

  $('#btnTheme').onclick = toggleTheme;
  // цвет тёмной темы: меняется сразу, хранится в этом окне
  // фон: живой / без движения / однотонный (хранится в этом окне)
  $('#sBg').value = store.get('bg', 'anim');
  $('#sBg').onchange = e => { store.set('bg', e.target.value); document.documentElement.dataset.bg = e.target.value; };
  // звук достижений: хранится в этом окне, прослушать — кнопкой ▶
  $('#sAchSound').value = achSoundKind();
  $('#sAchSound').onchange = e => { store.set('ach_sound_kind', e.target.value); playAchSound(e.target.value); };
  $('#sAchSoundPlay').onclick = () => playAchSound($('#sAchSound').value);
  for (const w of ['ok', 'bad']) {
    const sel = $(w === 'ok' ? '#sSfxOk' : '#sSfxBad');
    sel.value = sfxKind(w);
    sel.onchange = e => { store.set('sfx_' + w, e.target.value); playSfx(w, e.target.value); };
    $(w === 'ok' ? '#sSfxOkPlay' : '#sSfxBadPlay').onclick = () => playSfx(w, sel.value);
  }
  $('#sDarkPal').value = store.get('dark_palette', 'indigo');
  $('#sDarkPal').onchange = e => {
    store.set('dark_palette', e.target.value);
    document.documentElement.dataset.dark = e.target.value;
    if (!isDarkNow()) toast('Цвет применится, когда включена тёмная тема (🌙 вверху)');
  };
  applyTheme(document.documentElement.dataset.theme || 'light');
  applyFontScale(store.get('font_scale', '100'));
  api('settings').then(r => { S.settings = r.settings; applyTheme(r.settings.theme || 'light'); applyFontScale(r.settings.font_scale); }).catch(() => {});
  showTab(DECK === 'en' ? 'course' : 'home');
}

init();

// 1.8.0: если окно совсем маленькое и «Дальше» всё равно не влезло — докручиваем до него сами
new MutationObserver(() => {
  const nr = document.querySelector('#nextRow:not(.hidden)');
  if (!nr || nr.dataset.seen) return;
  nr.dataset.seen = '1';
  requestAnimationFrame(() => { if (nr.getBoundingClientRect().bottom > innerHeight) nr.scrollIntoView({ block: 'end', behavior: 'smooth' }); });
}).observe(document.getElementById('stage'), { subtree: true, attributes: true, attributeFilter: ['class'], childList: true });
