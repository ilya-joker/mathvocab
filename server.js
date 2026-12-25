'use strict';
/* =====================================================================
   MathVocab — «внутренности» программы: база данных, алгоритм повторения,
   очки, достижения, импорт/экспорт CSV.

   Как это устроено:
     * main.js открывает окно программы (Electron) и запускает этот файл;
     * здесь работает маленький локальный сервер (только 127.0.0.1 — снаружи
       к нему не подключиться), который отвечает интерфейсу из папки static/;
     * все данные — в одном файле SQLite: Документы\MathVocab\vocab.db.
       Для работы с SQLite используется sql.js (SQLite, собранный для JavaScript),
       поэтому ничего компилировать и ставить отдельно не нужно.

   Разделы файла:
     1. Настройки и константы
     2. База данных
     3. Интервальное повторение
     4. Сессии, очки, серия дней, достижения
     5. Слова
     6. Импорт / экспорт CSV
     7. Резервные копии
     8. HTTP-сервер
   ===================================================================== */

const http = require('http');
const fs = require('fs');
const path = require('path');
const initSqlJs = require('sql.js');
const AI = require('./ai');
const Dictation = require('./static/dictation.js');

// =====================================================================
// 1. НАСТРОЙКИ И КОНСТАНТЫ
// =====================================================================

// Настройки по умолчанию (меняются на экране «Настройки», хранятся в базе).
const DEFAULT_SETTINGS = {
  daily_goal: 20,          // дневная цель: сколько РАЗНЫХ слов потренировать за день
  session_size: 20,        // сколько слов в одной сессии
  new_per_day: 10,         // максимум новых слов в день (чтобы новые не вытесняли повторение)
  recent_error_days: 3,    // ошибки за сколько последних дней попадают в «Повторить сегодня»
  learned_streak: 3,       // слово «выучено», если подряд столько верных ответов...
  learned_interval: 7,     // ...и интервал повторения не меньше стольких дней
  card_direction: 'en',    // флешкарты: en = EN→RU, ru = RU→EN, mix = вперемешку
  theme: 'light',          // оформление: light = светлая, dark = тёмная, auto = как в Windows
  font_scale: '100',       // размер текста во всей программе, %
};
const SETTING_CHOICES = { card_direction: ['en', 'ru', 'mix'], theme: ['light', 'dark', 'auto'],
  font_scale: ['90', '100', '115', '130', '150', '175'] };

const MAX_BACKUPS = 15;    // сколько последних резервных копий хранить

// Уровни: сколько выученных слов нужно для каждого уровня. Дальше — +250 за уровень.
const LEVELS = [0, 5, 10, 20, 35, 50, 75, 100, 150, 200, 300, 400, 500, 700, 1000];

// Режимы тренировок (id используются и в интерфейсе)
//   слова:  flash, quiz, reverse, match, sentence
//   фразы в контексте (нужны примеры): cloze — вставь пропущенное, build — собери предложение,
//   translate — переведи предложение (нужен русский перевод примера)
const MODES = ['flash', 'quiz', 'reverse', 'match', 'sentence', 'cloze', 'build', 'translate', 'picture', 'listen', 'spell', 'dictation', 'mix'];
const EXAMPLE_MODES = ['cloze', 'build', 'translate', 'dictation'];
// для достижения «Универсал» — режимы, которые были до появления режимов «на слух»
const ACH_MODES = ['flash', 'quiz', 'reverse', 'match', 'sentence', 'cloze', 'build', 'translate', 'picture'];

// Звания — растут от ОЧКОВ (а «Уровень» — от выученных слов). Дальше — +5000 за звание.
const RANKS = [
  [0, 'Новичок'], [100, 'Ученик'], [250, 'Знаток'], [500, 'Практик'], [1000, 'Эксперт'],
  [2000, 'Мастер'], [3500, 'Гуру'], [5000, 'Профессор'], [7500, 'Академик'], [10000, 'Легенда'],
];

// Достижения (с версии 1.6.0 — в стиле Steam): картинка static/ach/<code>.jpg (если нет — значок-эмодзи),
// редкость (tier), скрытые (hidden) и раздел (deck: both / math / en).
// Условие: метрика val(m) ≥ goal. m считается в achMetrics(). Коды старых достижений не меняем.
const ACH_COURSE_ALL = [];
for (let w = 1; w <= 40; w++) for (const x of 'abc') ACH_COURSE_ALL.push(`w${String(w).padStart(2, '0')}${x}`);
// программы A1, A2, B1, C1: по 40 недель (1.24.0), как B2
const ACH_LEVEL = {};
for (const lv of ['a1', 'a2', 'b1', 'c1']) { ACH_LEVEL[lv] = []; for (let w = 1; w <= 40; w++) for (const x of 'abc') ACH_LEVEL[lv].push(`${lv}w${String(w).padStart(2, '0')}${x}`); }
const ACH_BLOCK1 = ACH_COURSE_ALL.slice(0, 12);
const ACH_LISTEN_MODES = ['listen', 'spell', 'dictation'];
const A = (code, icon, title, desc, tier, deck, goal, val, hidden = false) => ({ code, icon, title, desc, tier, deck, goal, val, hidden });
const ACHIEVEMENTS = [
  A('first_launch', '🚪', 'Начни с себя', 'Впервые открыть MathVocab', 'common', 'math', 1, () => 1),
  A('first_session', '🚀', 'Первый шаг', 'Завершить первую тренировку', 'common', 'both', 1, m => m.finished),
  A('streak_3', '🔥', 'Разогрев', 'Заниматься 3 дня подряд', 'common', 'both', 3, m => m.best),
  A('streak_7', '📅', 'Неделя без пропусков', 'Заниматься 7 дней подряд', 'rare', 'both', 7, m => m.best),
  A('streak_30', '🏆', 'Месяц силы', 'Заниматься 30 дней подряд', 'epic', 'both', 30, m => m.best),
  A('streak_100', '🐦‍🔥', 'Сто дней огня', 'Заниматься 100 дней подряд', 'legend', 'both', 100, m => m.best),
  A('goal', '🎯', 'Цель дня', 'Выполнить дневную цель', 'common', 'both', 1, m => m.goalDays),
  A('goal_30', '⚒️', 'Железная дисциплина', 'Выполнить дневную цель в 30 разных днях', 'epic', 'both', 30, m => m.goalDays),
  A('perfect', '💎', 'Без единой ошибки', 'Тренировка от 10 слов без ошибок', 'rare', 'both', 1, m => m.perfect10),
  A('perfect_5', '👑', 'Ювелир', '5 тренировок от 10 слов без ошибок', 'epic', 'both', 5, m => m.perfect10),
  A('learned_10', '🌱', 'Первая десятка', 'Выучить 10 слов', 'common', 'both', 10, m => m.learned),
  A('learned_50', '🌿', 'Полсотни', 'Выучить 50 слов', 'common', 'both', 50, m => m.learned),
  A('learned_100', '🌳', 'Сотня в кармане', 'Выучить 100 слов', 'rare', 'both', 100, m => m.learned),
  A('learned_250', '🧠', 'Ходячий словарь', 'Выучить 250 слов', 'epic', 'both', 250, m => m.learned),
  A('learned_500', '📚', 'Библиотекарь', 'Выучить 500 слов', 'epic', 'both', 500, m => m.learned),
  A('learned_1000', '🌲', 'Великое древо', 'Выучить 1000 слов', 'legend', 'both', 1000, m => m.learned),
  A('words_100', '🧰', 'Коллекционер', 'Собрать 100 слов в словаре', 'common', 'both', 100, m => m.words),
  A('words_500', '🏦', 'Хранитель знаний', 'Собрать 500 слов в словаре', 'rare', 'both', 500, m => m.words),
  A('all_modes', '🎲', 'Универсал', 'Пройти тренировку в каждом основном режиме', 'rare', 'both', ACH_MODES.length, m => m.modesDone),
  A('sessions_100', '💪', 'Сто тренировок', 'Завершить 100 тренировок', 'epic', 'both', 100, m => m.finished),
  A('xp_1000', '⭐', 'Тысячник', 'Набрать 1000 очков', 'common', 'both', 1000, m => m.xp),
  A('xp_5000', '🌟', 'Звезда', 'Набрать 5000 очков', 'rare', 'both', 5000, m => m.xp),
  A('xp_10000', '✨', 'Созвездие', 'Набрать 10 000 очков', 'epic', 'both', 10000, m => m.xp),
  A('xp_25000', '💥', 'Сверхновая', 'Набрать 25 000 очков', 'legend', 'both', 25000, m => m.xp),
  A('listen_first', '👂', 'Навострил уши', 'Пройти первую тренировку «На слух»', 'common', 'both', 1, m => m.listenDone),
  A('listen_all', '🎧', 'Тонкий слух', 'Пройти все три режима «На слух»', 'rare', 'both', 3, m => m.listenDone),
  A('dictation_perfect', '📝', 'Безупречный диктант', 'Диктант от 10 предложений без ошибок', 'epic', 'both', 1, m => m.dictPerfect),
  A('topic_calculus', '∫', 'Повелитель пределов', 'Выучить 50 слов с тегом Calculus', 'rare', 'math', 50, m => m.tag.calculus),
  A('topic_geometry', '📐', 'Геометр', 'Выучить 50 слов с тегом Geometry', 'rare', 'math', 50, m => m.tag.geometry),
  A('topic_algebra', '⚖️', 'Алгебраист', 'Выучить 50 слов с тегом Algebra', 'rare', 'math', 50, m => m.tag.algebra),
  A('topic_stats', '🎲', 'Повелитель вероятностей', 'Выучить 30 слов с тегами Probability / Statistics', 'rare', 'math', 30, m => m.tag.stats),
  A('topic_vectors', '🧭', 'Линейный алгебраист', 'Выучить 30 слов с тегами Vectors / Matrices', 'rare', 'math', 30, m => m.tag.vectors),
  A('topic_phrases', '🗣️', 'Голос учителя', 'Выучить 50 фраз (Explanation phrase / Classroom phrases)', 'epic', 'math', 50, m => m.tag.phrases),
  A('course_diag', '🧭', 'Точка отсчёта', 'Пройти входную диагностику', 'common', 'en', 1, m => m.diag),
  A('lesson_first', '✒️', 'Первый урок', 'Завершить первый урок курса', 'common', 'en', 1, m => m.lessons),
  A('lessons_10', '🚩', 'Набираю ход', 'Завершить 10 уроков курса', 'rare', 'en', 10, m => m.lessons),
  A('lesson_perfect', '🏅', 'Отличник', 'Пройти урок курса на 100%', 'rare', 'en', 1, m => m.lessonPerfect),
  A('block_1', '⛰️', 'Первая вершина', 'Пройти первый блок курса (недели 1–4)', 'epic', 'en', ACH_BLOCK1.length, m => m.block1),
  A('course_done', '🏰', 'Уровень B2', 'Пройти весь курс (40 недель)', 'legend', 'en', ACH_COURSE_ALL.length, m => m.courseAll),
  A('level_a1', '🌱', 'Уровень A1', 'Пройти всю программу A1 (40 недель)', 'epic', 'en', ACH_LEVEL.a1.length, m => m.level.a1),
  A('level_a2', '🌿', 'Уровень A2', 'Пройти всю программу A2 (40 недель)', 'epic', 'en', ACH_LEVEL.a2.length, m => m.level.a2),
  A('level_b1', '🌳', 'Уровень B1', 'Пройти всю программу B1 (40 недель)', 'epic', 'en', ACH_LEVEL.b1.length, m => m.level.b1),
  A('level_c1', '🎓', 'Уровень C1', 'Пройти всю программу C1 (40 недель)', 'legend', 'en', ACH_LEVEL.c1.length, m => m.level.c1),
  A('read_first', '📖', 'Первая статья', 'Прочитать первую статью', 'common', 'en', 1, m => m.read),
  A('read_5', '🐛', 'Книжный червь', 'Прочитать 5 статей', 'rare', 'en', 5, m => m.read),
  A('read_topics', '🌍', 'Широкий кругозор', 'Прочитать статьи на 5 разных тем', 'rare', 'en', 5, m => m.readTopics),
  A('read_all', '🏛️', 'Всё прочитано', 'Прочитать все статьи раздела «Чтение»', 'epic', 'en', 0, m => m.read),
  A('night_owl', '🦉', 'Сова', 'Позаниматься после полуночи', 'secret', 'both', 1, m => m.night, true),
  A('early_bird', '🐤', 'Жаворонок', 'Позаниматься рано утром, до 7:00', 'secret', 'both', 1, m => m.early, true),
  A('comeback', '🪃', 'Возвращение', 'Вернуться к занятиям после перерыва в 7 дней и больше', 'secret', 'both', 1, m => m.comeback, true),
  A('marathon', '🏃', 'Марафонец', 'Завершить 5 тренировок за один день', 'secret', 'both', 5, m => m.maxPerDay, true),
  A('double_day', '♾️', 'Два мира', 'В один день позаниматься и математикой, и английским', 'secret', 'both', 1, m => m.doubleDay, true),
];

class ApiError extends Error {}

// ---------- Даты (всё по местному времени компьютера) ----------
const pad = n => String(n).padStart(2, '0');
const fmtDate = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
let clock = () => new Date();                 // в тестах можно подменить «сегодня»
const today = () => fmtDate(clock());
const now = () => {
  const d = clock();
  return `${fmtDate(d)}T${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
};
const daysFromToday = n => {
  const d = clock();
  return fmtDate(new Date(d.getFullYear(), d.getMonth(), d.getDate() + n));
};
const parseDay = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const round2 = x => Math.round(x * 100) / 100;

// =====================================================================
// 2. БАЗА ДАННЫХ
// =====================================================================

const SCHEMA = `
-- Слова. Поля после added_at — служебные, для интервального повторения.
CREATE TABLE IF NOT EXISTS words (
  id             INTEGER PRIMARY KEY AUTOINCREMENT,
  term           TEXT NOT NULL,              -- английский термин / выражение
  translation    TEXT NOT NULL,              -- перевод на русский
  context        TEXT NOT NULL DEFAULT '',   -- пример употребления
  category       TEXT NOT NULL DEFAULT '',   -- темы через запятую: "Fractions, Algebra"
  difficulty     TEXT NOT NULL DEFAULT 'Medium',  -- Easy / Medium / Hard
  added_at       TEXT NOT NULL,              -- когда добавлено
  due_date       TEXT,                       -- когда повторять (NULL = слово новое)
  interval       REAL NOT NULL DEFAULT 0,    -- текущий интервал в днях
  ease           REAL NOT NULL DEFAULT 2.5,  -- «лёгкость»: во сколько раз растёт интервал
  reps           INTEGER NOT NULL DEFAULT 0, -- сколько всего успешных повторений
  lapses         INTEGER NOT NULL DEFAULT 0, -- сколько раз забывал
  correct_streak INTEGER NOT NULL DEFAULT 0, -- верных ответов подряд (по расписанию)
  first_seen     TEXT,                       -- день первой тренировки
  last_review    TEXT,                       -- время последнего ответа
  last_result    TEXT,                       -- known / unsure / wrong
  last_wrong_at  TEXT,                       -- время последней ошибки
  learned_at     TEXT,                       -- когда стало «выученным»
  last_wrong_session INTEGER,                -- в какой сессии была последняя ошибка
  cleared_at     TEXT,                       -- когда исправил ошибку в ДРУГОЙ сессии
  definition     TEXT NOT NULL DEFAULT '',   -- определение (на английском или русском)
  notes          TEXT NOT NULL DEFAULT '',   -- заметка по употреблению
  source_url     TEXT NOT NULL DEFAULT '',   -- ссылка на источник
  alternatives   TEXT NOT NULL DEFAULT '[]', -- «Тоже верно»: JSON-список синонимов и сокращений
  image          TEXT NOT NULL DEFAULT '',   -- имя файла картинки в папке images ('' = нет)
  image_meta     TEXT NOT NULL DEFAULT '',   -- JSON: { alt, source_url, author, license }
  cloze_parts    TEXT NOT NULL DEFAULT '',   -- «Вставь пропущенное»: ручное деление фразы на куски через «|» ('' = авто)
  cloze_stats    TEXT NOT NULL DEFAULT '{}'  -- JSON по кускам: { "кусок": { n, w, last, t } } — показы, ошибки, последний результат и время
);

-- Примеры употребления: сколько угодно на одно слово. Первый (pos = 0) — главный,
-- он же дублируется в words.context (так старые части программы работают как раньше).
CREATE TABLE IF NOT EXISTS examples (
  id      INTEGER PRIMARY KEY AUTOINCREMENT,
  word_id INTEGER NOT NULL,
  pos     INTEGER NOT NULL DEFAULT 0,        -- порядок примера
  en      TEXT NOT NULL,                     -- предложение на английском
  ru      TEXT NOT NULL DEFAULT ''           -- перевод (может быть пустым)
);
CREATE INDEX IF NOT EXISTS idx_examples_word ON examples(word_id, pos);

-- Сессии тренировок
CREATE TABLE IF NOT EXISTS sessions (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  started_at    TEXT NOT NULL,
  finished_at   TEXT,                 -- NULL = сессию бросили, не закончив
  day           TEXT NOT NULL,
  mode          TEXT NOT NULL,
  scope         TEXT NOT NULL DEFAULT '',
  total         INTEGER NOT NULL DEFAULT 0,  -- сколько разных слов
  correct_first INTEGER NOT NULL DEFAULT 0,  -- сколько верно с первой попытки
  xp            INTEGER NOT NULL DEFAULT 0,
  perfect       INTEGER NOT NULL DEFAULT 0,
  learned_after INTEGER NOT NULL DEFAULT 0   -- сколько слов выучено на момент окончания
);

-- Журнал всех ответов (из него считается статистика)
CREATE TABLE IF NOT EXISTS reviews (
  id             INTEGER PRIMARY KEY AUTOINCREMENT,
  word_id        INTEGER NOT NULL,
  session_id     INTEGER,
  ts             TEXT NOT NULL,
  day            TEXT NOT NULL,
  mode           TEXT NOT NULL,
  result         TEXT NOT NULL,      -- known / unsure / wrong
  first          INTEGER NOT NULL,   -- 1 = первый ответ на это слово в этой сессии
  became_learned INTEGER NOT NULL DEFAULT 0,
  note           TEXT NOT NULL DEFAULT ''   -- в режиме «Составь предложение» — ваше предложение
);
CREATE INDEX IF NOT EXISTS idx_reviews_day ON reviews(day);
CREATE INDEX IF NOT EXISTS idx_reviews_session ON reviews(session_id, word_id);

CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS achievements (code TEXT PRIMARY KEY, unlocked_at TEXT NOT NULL);
-- 1.18.0: время занятий (static/stats.js считает секунды, пока идёт само занятие, а не меню)
CREATE TABLE IF NOT EXISTS activity (
  day     TEXT NOT NULL,
  hour    INTEGER NOT NULL,
  section TEXT NOT NULL,               -- words / course / reading / listening / irregular / patterns
  detail  TEXT NOT NULL DEFAULT '',    -- для words — режим (quiz, flash…), для course — lesson / practice
  est     INTEGER NOT NULL DEFAULT 0,  -- 1 = оценка по журналу ответов (занятия до 1.18.0)
  seconds REAL NOT NULL DEFAULT 0,
  PRIMARY KEY (day, hour, section, detail, est)
);
`;

// Колонки, добавленные после первой версии: в старой базе они допишутся сами.
const MIGRATIONS = {
  words: {
    last_wrong_session: 'INTEGER', cleared_at: 'TEXT',
    definition: "TEXT NOT NULL DEFAULT ''", notes: "TEXT NOT NULL DEFAULT ''", source_url: "TEXT NOT NULL DEFAULT ''",
    alternatives: "TEXT NOT NULL DEFAULT '[]'", image: "TEXT NOT NULL DEFAULT ''", image_meta: "TEXT NOT NULL DEFAULT ''",
    cloze_parts: "TEXT NOT NULL DEFAULT ''", cloze_stats: "TEXT NOT NULL DEFAULT '{}'",   // 1.7.8
  },
};

/** Слова, у которых есть context, но ещё нет записи в examples, получают её (перенос из старой версии). */
function backfillExamples() {
  db.run("INSERT INTO examples(word_id, pos, en, ru) SELECT id, 0, context, '' FROM words " +
    "WHERE context != '' AND NOT EXISTS (SELECT 1 FROM examples e WHERE e.word_id = words.id)");
}

/** Обёртка над sql.js: база живёт в памяти и сохраняется в файл после каждого изменения. */
class Store {
  constructor(SQL, file) {
    this.file = file;
    this.db = fs.existsSync(file) ? new SQL.Database(fs.readFileSync(file)) : new SQL.Database();
    this.dirty = !fs.existsSync(file);
  }
  all(sql, params = []) {
    const st = this.db.prepare(sql);
    try {
      st.bind(params.map(v => (v === undefined ? null : typeof v === 'boolean' ? Number(v) : v)));
      const out = [];
      while (st.step()) out.push(st.getAsObject());
      return out;
    } finally { st.free(); }
  }
  get(sql, params = []) { return this.all(sql, params)[0]; }
  val(sql, params = []) { const r = this.get(sql, params); return r ? Object.values(r)[0] : undefined; }
  run(sql, params = []) {
    this.all(sql, params);
    this.dirty = true;
    return { lastId: this.val('SELECT last_insert_rowid()') };
  }
  exec(sql) { this.db.exec(sql); this.dirty = true; }
  /** Выполнить fn одной транзакцией. При ошибке всё откатывается; keep = false — откатить и без ошибки (предпросмотр). */
  tx(fn, keep = true) {
    this.exec('BEGIN');
    let r;
    try { r = fn(); } catch (e) { this.exec('ROLLBACK'); throw e; }
    this.exec(keep ? 'COMMIT' : 'ROLLBACK');
    return r;
  }
  /** Сохранить на диск: сначала во временный файл, потом подменить — так файл не испортится при сбое. */
  save() {
    if (!this.dirty) return;
    const data = Buffer.from(this.db.export());
    const tmp = this.file + '.tmp';
    try {
      fs.writeFileSync(tmp, data);
      fs.renameSync(tmp, this.file);
    } catch (e) {
      // файл может быть временно занят (например, синхронизацией OneDrive) — пишем напрямую
      fs.writeFileSync(this.file, data);
      try { fs.unlinkSync(tmp); } catch (_) { /* не важно */ }
    }
    this.dirty = false;
  }
}

let db = null;   // текущая база (Store)

// ---------------------------------------------------------------------
// Колоды (с версии 1.5.0): «Математика» (vocab.db) и «Английский» (english.db).
// У каждой колоды своя база, картинки и резервные копии, поэтому слова, статистика
// и очки не смешиваются. Какая колода нужна, интерфейс сообщает заголовком X-Deck
// (или ?deck=en в ссылке). Перед каждым запросом подставляем нужную базу в db.
// ---------------------------------------------------------------------
const DECK_IDS = ['math', 'en'];
const DECKS = {};          // id → { db, images, backupDir, imagesUrl }
let CUR_DECK = 'math';
function useDeck(id) {
  const d = DECKS[id] || DECKS.math;
  CUR_DECK = DECKS[id] ? id : 'math';
  db = d.db;
  IMAGES_DIR = d.images;
  return d;
}
const imagesUrl = () => (CUR_DECK === 'en' ? '/images-en/' : '/images/');
// Оформление и размер текста — общие для обеих колод (хранятся в базе математики).
const SHARED_SETTINGS = ['theme', 'font_scale'];

function initDb(seedFile) {
  db.exec(SCHEMA);
  for (const [table, cols] of Object.entries(MIGRATIONS)) {
    const have = new Set(db.all(`PRAGMA table_info(${table})`).map(r => r.name));
    for (const [col, typ] of Object.entries(cols)) {
      if (!have.has(col)) db.exec(`ALTER TABLE ${table} ADD COLUMN ${col} ${typ}`);
    }
  }
  backfillExamples();   // старым словам — запись в examples из поля context
  for (const [k, v] of Object.entries(DEFAULT_SETTINGS)) {
    db.run('INSERT OR IGNORE INTO settings(key, value) VALUES (?, ?)', [k, JSON.stringify(v)]);
  }
  // При самом первом запуске загружаем стартовые слова из seed_words.csv
  if (!db.get("SELECT value FROM settings WHERE key='seeded'")) {
    if (seedFile && fs.existsSync(seedFile) && db.val('SELECT COUNT(*) FROM words') === 0) {
      importCsvBuffer(fs.readFileSync(seedFile));
    }
    db.run("INSERT OR REPLACE INTO settings(key, value) VALUES ('seeded', '1')");
  }
  db.save();
}

function getSettings() {
  const s = { ...DEFAULT_SETTINGS };
  for (const r of db.all('SELECT key, value FROM settings')) {
    if (r.key in s) { try { s[r.key] = JSON.parse(r.value); } catch (_) { /* оставляем по умолчанию */ } }
  }
  if (CUR_DECK !== 'math' && DECKS.math) {
    for (const r of DECKS.math.db.all('SELECT key, value FROM settings')) {
      if (SHARED_SETTINGS.includes(r.key)) { try { s[r.key] = JSON.parse(r.value); } catch (_) { /* как есть */ } }
    }
  }
  return s;
}

// ---------------------------------------------------------------------
// Статус слова: new (новое) / learning (в процессе) / learned (выучено)
// ---------------------------------------------------------------------
function statusOf(w, s) {
  if (!w.last_review) return 'new';
  if (w.correct_streak >= Number(s.learned_streak) && w.interval >= Number(s.learned_interval)) return 'learned';
  return 'learning';
}

/** То же самое, но в виде SQL-выражения (для подсчётов). */
function statusSql(s) {
  return "CASE WHEN last_review IS NULL THEN 'new' " +
    `WHEN correct_streak >= ${parseInt(s.learned_streak, 10)} AND interval >= ${Number(s.learned_interval)} ` +
    "THEN 'learned' ELSE 'learning' END";
}

/** Условие «недавно ошибочное слово»:
 *   - ошибка была за последние N дней (N — в настройках, по умолчанию 3);
 *   - и СЕГОДНЯ слово ещё не исправлено в отдельной сессии.
 *  Повтор внутри той же сессии, где ошибся, не считается — слово остаётся в списке,
 *  пока не ответишь верно в другой сессии. На следующий день (в пределах N дней) оно
 *  снова появится в «Повторить сегодня» — так ошибки закрепляются несколько дней. */
function recentErrorSql(s) {
  const since = daysFromToday(-(Math.max(1, parseInt(s.recent_error_days, 10)) - 1));
  const cond = '(last_wrong_at IS NOT NULL AND substr(last_wrong_at, 1, 10) >= ? ' +
    'AND NOT (cleared_at IS NOT NULL AND cleared_at >= last_wrong_at AND substr(cleared_at, 1, 10) = ?))';
  return [cond, [since, today()]];
}

/** 1.9.16: условие «ошибка ещё открыта» для «Повторить сегодня» (и его счётчика на главной).
 *  Слово уходит из списка на сегодня, если:
 *   - ошибку уже исправили в другой сессии (1.9.4), или
 *   - сегодня его уже повторяли в «Повторить сегодня» / «Мои ошибки» / «Микс» и последний ответ был
 *     верным (ошибся → слово вернулось в очередь → ответил верно). Ошибки из «Учить новые» по-прежнему
 *     один раз попадают сюда.
 *  Раньше такое слово оставалось «на сегодня» до верного ответа С ПЕРВОГО раза в новой сессии,
 *  и счётчик никогда не доходил до нуля. Завтра оно всё равно вернётся по расписанию
 *  (а в «Моих ошибках» остаётся по прежнему правилу). */
function openErrorSql(s) {
  const [errC, errP] = recentErrorSql(s);
  const cond = `(${errC} AND NOT (cleared_at IS NOT NULL AND cleared_at >= last_wrong_at) ` +
    "AND NOT (last_result IS NOT NULL AND last_result != 'wrong' AND last_review >= last_wrong_at " +
    'AND substr(last_review, 1, 10) = ? AND EXISTS (SELECT 1 FROM reviews r JOIN sessions se ON se.id = r.session_id ' +
    "WHERE r.word_id = words.id AND r.day = ? AND se.scope IN ('today', 'errors', 'mix'))))";
  return [cond, [...errP, today(), today()]];
}

/** Условие «пора повторить по расписанию». */
const dueSql = () => ['(due_date IS NOT NULL AND due_date <= ?)', [today()]];

const countLearned = s => db.val(`SELECT COUNT(*) FROM words WHERE ${statusSql(s)} = 'learned'`);

// =====================================================================
// 3. ИНТЕРВАЛЬНОЕ ПОВТОРЕНИЕ (упрощённый SM-2, как в Anki)
// =====================================================================
//
// Ответы бывают трёх видов:
//   known  — «Знал» / верный ответ в квизе
//   unsure — «Не уверен» (засчитывается, но интервал растёт слабо, а «лёгкость» слова падает)
//   wrong  — «Не знал» / ошибка
//
// Правила:
//   * Верный ответ: интервал 1 день → 3 дня → дальше умножается на ease (≈2.5).
//   * «Не уверен»: интервал ×1.2 (минимум 1 день), ease −0.15, серия верных не растёт.
//   * Ошибка: интервал сбрасывается в 0, слово снова «на сегодня», ease −0.2, серия = 0.
//   * Ошибка внутри сессии: интерфейс возвращает слово в очередь, пока не ответишь верно.
//     Когда ответил верно — следующее повторение завтра.
//   * Интервал меняется только по ПЕРВОМУ ответу на слово в сессии и только если слову
//     уже пора (или оно новое). Иначе можно было бы «выучить» слово за один вечер,
//     прогнав его 3 раза подряд. Ошибка же сбрасывает интервал всегда.

function applyAnswer(body) {
  const s = getSettings();
  const sid = body.session_id ?? null;
  const wid = parseInt(body.word_id, 10) || 0;
  const mode = String(body.mode || '');
  const result = String(body.result || '');
  const note = String(body.note || '').slice(0, 2000);
  if (!['known', 'unsure', 'wrong'].includes(result)) throw new ApiError('Неизвестный результат ответа');
  const w = db.get('SELECT * FROM words WHERE id=?', [wid]);
  if (!w) throw new ApiError('Слово не найдено (возможно, удалено)');

  const prev = db.all('SELECT result FROM reviews WHERE session_id=? AND word_id=? ORDER BY id', [sid, wid]).map(r => r.result);
  const first = prev.length === 0;
  const lastWrong = prev.lastIndexOf('wrong');
  const wasWrong = lastWrong >= 0;
  // «исправился»: после последней ошибки уже был верный ответ
  const recovered = wasWrong && prev.slice(lastWrong + 1).some(r => r !== 'wrong');

  const t = today(), n = now();
  let iv = Number(w.interval), ease = Number(w.ease), streak = Number(w.correct_streak);
  const isDue = w.due_date === null || w.due_date <= t;

  const upd = { last_review: n, last_result: result };
  if (!w.first_seen) upd.first_seen = t;

  if (result === 'wrong') {
    if (!wasWrong) {   // штрафуем один раз за сессию, даже если ошибся несколько раз
      Object.assign(upd, { interval: 0, ease: round2(Math.max(1.3, ease - 0.2)), correct_streak: 0,
        lapses: w.lapses + 1, due_date: t });
    }
    upd.last_wrong_at = n;
    upd.last_wrong_session = sid;
  } else {
    if (w.last_wrong_at && w.last_wrong_session !== sid) upd.cleared_at = n;   // исправил в другой сессии
    if (wasWrong) {
      if (!recovered) Object.assign(upd, { interval: 1, due_date: daysFromToday(1) });  // повтор завтра
    } else if (first && isDue) {
      let newIv;
      if (result === 'known') {
        newIv = iv < 1 ? 1 : iv < 3 ? 3 : iv * ease;
        streak += 1;
      } else {   // unsure
        newIv = Math.max(1, iv * 1.2);
        ease = Math.max(1.3, ease - 0.15);
      }
      newIv = Math.min(newIv, 365);
      Object.assign(upd, { interval: round2(newIv), ease: round2(ease), correct_streak: streak,
        reps: w.reps + 1, due_date: daysFromToday(Math.max(1, Math.round(newIv))) });
    }
  }

  // «Вставь пропущенное» для длинной фразы (1.7.8): какой кусок пропускали и как ответил —
  // по этому в следующий раз выбирается кусок (давно не было / была ошибка). Карточка всё равно одна.
  if (body.cloze_part) {
    const key = String(body.cloze_part).toLowerCase().replace(/\s+/g, ' ').trim().slice(0, 300);
    const st = parseJson(w.cloze_stats, {});
    const c = st[key] || { n: 0, w: 0 };
    c.n += 1;
    if (result === 'wrong') c.w += 1;
    c.last = result;
    c.t = n;
    st[key] = c;
    upd.cloze_stats = JSON.stringify(st);
  }

  const before = statusOf(w, s), after = statusOf({ ...w, ...upd }, s);
  const became = before !== 'learned' && after === 'learned';
  if (became) upd.learned_at = t;

  const keys = Object.keys(upd);
  db.run(`UPDATE words SET ${keys.map(k => k + '=?').join(', ')} WHERE id=?`, [...keys.map(k => upd[k]), wid]);
  db.run('INSERT INTO reviews(word_id, session_id, ts, day, mode, result, first, became_learned, note) VALUES (?,?,?,?,?,?,?,?,?)',
    [wid, sid, n, t, mode, result, first ? 1 : 0, became ? 1 : 0, note]);
  return { ok: true, status: after, became_learned: became };
}

// =====================================================================
// 4. СЕССИИ, ОЧКИ, СЕРИЯ ДНЕЙ, ДОСТИЖЕНИЯ
// =====================================================================

const parseJson = (t, d) => { try { return t ? JSON.parse(t) : d; } catch (_) { return d; } };
const wordDict = (w, s) => ({
  ...w, status: statusOf(w, s),
  alternatives: parseJson(w.alternatives, []),
  image_meta: parseJson(w.image_meta, {}),
  cloze_stats: parseJson(w.cloze_stats, {}),
  image_url: w.image ? imagesUrl() + encodeURIComponent(w.image) : '',
});

/** Добавить к словам список примеров: w.examples = [{en, ru}, ...] */
function attachExamples(words) {
  const byWord = new Map();
  for (const e of db.all('SELECT word_id, en, ru FROM examples ORDER BY word_id, pos, id')) {
    if (!byWord.has(e.word_id)) byWord.set(e.word_id, []);
    byWord.get(e.word_id).push({ en: e.en, ru: e.ru });
  }
  for (const w of words) w.examples = byWord.get(w.id) || [];
  return words;
}

/** Привести список примеров к виду [{en, ru}] (принимает и просто строки). */
function cleanExamples(list) {
  if (!Array.isArray(list)) return [];
  return list.map(e => (typeof e === 'string' ? { en: e, ru: '' } : { en: String(e?.en ?? ''), ru: String(e?.ru ?? '') }))
    .map(e => ({ en: e.en.trim(), ru: e.ru.trim() })).filter(e => e.en);
}

/** Заменить все примеры слова. Первый пример попадает и в поле context. */
function setExamples(wordId, list) {
  db.run('DELETE FROM examples WHERE word_id=?', [wordId]);
  list.forEach((e, i) => db.run('INSERT INTO examples(word_id, pos, en, ru) VALUES (?,?,?,?)', [wordId, i, e.en, e.ru]));
  db.run('UPDATE words SET context=? WHERE id=?', [list[0] ? list[0].en : '', wordId]);
}
const getExamples = id => db.all('SELECT en, ru FROM examples WHERE word_id=? ORDER BY pos, id', [id]);

/** Фильтр по теме и сложности (для начала сессии). */
function filterSql(body) {
  const where = [], params = [];
  const cat = String(body.category || '').trim();
  if (cat) {
    // темы хранятся как "A, B" — ищем точное совпадение одной из тем
    where.push("(',' || REPLACE(category, ', ', ',') || ',') LIKE ?");
    params.push(`%,${cat},%`);
  }
  const diff = String(body.difficulty || '').trim();
  if (diff) { where.push('difficulty = ?'); params.push(diff); }
  return [where, params];
}

const newIntroducedToday = () => db.val('SELECT COUNT(*) FROM words WHERE first_seen = ?', [today()]);

function startSession(body) {
  const s = getSettings();
  const mode = body.mode || 'flash';
  if (!MODES.includes(mode)) throw new ApiError('Неизвестный режим');
  const scope = body.scope || 'today';
  let size = Math.max(1, Math.min(200, parseInt(body.size, 10) || s.session_size));
  const [where, params] = filterSql(body);
  let order = 'RANDOM()';
  let orderParams = [];
  // упражнениям на фразы нужны слова с примерами (а «переводу» — с русским переводом примера)
  if (mode === 'translate') where.push("EXISTS (SELECT 1 FROM examples e WHERE e.word_id = words.id AND e.ru != '')");
  else if (EXAMPLE_MODES.includes(mode)) where.push('EXISTS (SELECT 1 FROM examples e WHERE e.word_id = words.id)');
  else if (mode === 'picture') where.push("image != ''");
  if (mode === 'dictation') {          // 1.17.0: слова, у которых во всех примерах почти одни формулы, в диктант не берём
    const byWord = new Map();
    for (const e of db.all('SELECT word_id, en FROM examples')) byWord.set(e.word_id, [...(byWord.get(e.word_id) || []), e]);
    const bad = [...byWord].filter(([, exs]) => !Dictation.candidates(exs).length).map(([id]) => id);
    if (bad.length) where.push(`id NOT IN (${bad.join(',')})`);
  }

  if (scope === 'today') {             // пора по расписанию + недавние ошибки
    const [dueC, dueP] = dueSql();
    // 1.9.4 / 1.9.16: исправленная ошибка больше не тянет слово сюда (дальше — по расписанию);
    //        среди равных — сначала те, что видели давно
    const [openErr, errP] = openErrorSql(s);
    where.push(`(${dueC} OR ${openErr})`);
    params.push(...dueP, ...errP);
    order = `CASE WHEN ${openErr} THEN 0 ELSE 1 END, due_date, last_review, RANDOM()`;
    orderParams = errP;
  } else if (scope === 'errors') {     // только недавние ошибки
    const [errC, errP] = recentErrorSql(s);
    where.push(errC);
    params.push(...errP);
  } else if (scope === 'new') {        // новые слова (с дневным лимитом)
    where.push('last_review IS NULL');
    order = 'added_at, id';
    const left = Number(s.new_per_day) - newIntroducedToday();
    if (!body.force) {
      if (left <= 0) return { error: 'new_limit', limit: s.new_per_day, introduced: newIntroducedToday() };
      size = Math.min(size, left);
    }
  } else if (scope === 'ids') {        // конкретные слова (например «ещё раз ошибки этой сессии»)
    const ids = (body.ids || []).map(i => parseInt(i, 10) || 0).slice(0, 500);
    if (!ids.length) ids.push(0);
    where.push(`id IN (${ids.map(() => '?').join(',')})`);
    params.push(...ids);
  } else if (scope === 'mix') {        // 1.9.13: «Микс» — сначала «на сегодня», потом изученные, давно не виденные первыми
    const [dueC, dueP] = dueSql();
    const [errC, errP] = recentErrorSql(s);
    where.push(`(last_review IS NOT NULL OR ${dueC})`);
    params.push(...dueP);
    order = `CASE WHEN (${dueC} OR ${errC}) THEN 0 ELSE 1 END, last_review, RANDOM()`;
    orderParams = [...dueP, ...errP];
  } else if (scope === 'practice') {   // свободная тренировка: уже изученные слова
    where.push('last_review IS NOT NULL');
    // 1.9.4: по кругу — сначала слова, которые давно не попадались, сегодняшние в конце;
    //        после «Повторить сегодня» сегодняшние не берём вовсе (только что их повторили)
    if (body.fallback === 'today') { where.push('substr(last_review, 1, 10) < ?'); params.push(today()); }
    order = 'CASE WHEN substr(last_review, 1, 10) = ? THEN 1 ELSE 0 END, last_review, RANDOM()';
    orderParams = [today()];
  } else if (scope !== 'all') {
    throw new ApiError('Неизвестный набор слов');
  }

  let sql = 'SELECT * FROM words';
  if (where.length) sql += ' WHERE ' + where.join(' AND ');
  sql += ` ORDER BY ${order} LIMIT ?`;
  const words = attachExamples(db.all(sql, [...params, ...orderParams, size]).map(w => wordDict(w, s)));

  if (!words.length) {
    const msgs = {
      today: 'На сегодня по расписанию всё повторено 🎉 Выберите «Какие слова» → «Свободная тренировка».',
      errors: 'Недавних ошибок нет 👍',
      new: 'Новых слов нет — добавьте их в «Словаре».',
      practice: 'Пока нет изученных слов — начните с «Учить новые».',
      mix: 'Пока нет изученных слов — начните с «Учить новые».',
    };
    let msg = msgs[scope] || 'Нет подходящих слов.';
    if (mode === 'picture') msg = 'Нет подходящих слов с картинками. Добавьте картинки в «Словаре» (или импортом JSON).';
    else if (EXAMPLE_MODES.includes(mode)) {
      msg = mode === 'translate'
        ? 'Нет подходящих слов с переведёнными примерами. Добавьте перевод примера в «Словаре» или выберите другой режим.'
        : 'Нет подходящих слов с примерами. Добавьте примеры в «Словаре» или выберите другой режим.';
    }
    return { session_id: null, words: [], pool: [], message: msg };
  }
  const { lastId } = db.run('INSERT INTO sessions(started_at, day, mode, scope) VALUES (?,?,?,?)', [now(), today(), mode, scope]);
  // pool — все слова словаря: из них интерфейс берёт неверные варианты для квизов и матчинга
  const pool = db.all('SELECT id, term, translation FROM words');
  const learned_total = scope === 'practice' ? db.val('SELECT COUNT(*) FROM words WHERE last_review IS NOT NULL') : undefined;
  return { session_id: lastId, words, pool, xp_total: xpTotal(), learned_total };
}

function finishSession(body) {
  const s = getSettings();
  const sid = body.session_id;
  const completed = body.completed !== false;
  if (!db.get('SELECT id FROM sessions WHERE id=?', [sid])) throw new ApiError('Сессия не найдена');
  const firsts = db.all('SELECT r.word_id, r.result, w.term, w.translation FROM reviews r ' +
    'LEFT JOIN words w ON w.id = r.word_id WHERE r.session_id=? AND r.first=1', [sid]);
  const total = firsts.length;
  const correctFirst = firsts.filter(r => r.result !== 'wrong').length;
  const became = db.val('SELECT COUNT(*) FROM reviews WHERE session_id=? AND became_learned=1', [sid]);
  const perfect = total >= 5 && correctFirst === total;

  // ОЧКИ даются за ЗАВЕРШЁННУЮ сессию:
  //   10 за саму сессию + 3 за каждое слово, верное с первого раза + 1 за каждое слово
  //   + 20 бонус за идеальную сессию + 15 за каждое слово, ставшее «выученным».
  const breakdown = [];
  if (completed && total > 0) {
    breakdown.push({ label: 'Сессия завершена', xp: 10 });
    breakdown.push({ label: `Слов в сессии: ${total} × 1`, xp: total });
    if (correctFirst) breakdown.push({ label: `Верно с первого раза: ${correctFirst} × 3`, xp: 3 * correctFirst });
    if (perfect) breakdown.push({ label: 'Без единой ошибки 💎', xp: 20 });
    if (became) breakdown.push({ label: `Стали выученными: ${became} × 15 🎓`, xp: 15 * became });
  }
  const xp = breakdown.reduce((a, b) => a + b.xp, 0);
  const xpBefore = xpTotal();

  const learnedAfter = countLearned(s);
  db.run('UPDATE sessions SET finished_at=?, total=?, correct_first=?, xp=?, perfect=?, learned_after=? WHERE id=?',
    [completed && total > 0 ? now() : null, total, correctFirst, xp, perfect ? 1 : 0, learnedAfter, sid]);
  const newAch = checkAchievements(s);
  return {
    total, correct_first: correctFirst,
    accuracy: total ? Math.round(100 * correctFirst / total) : 0,
    xp, perfect, became_learned: became, completed,
    wrong_words: firsts.filter(r => r.result === 'wrong' && r.term)
      .map(r => ({ id: r.word_id, term: r.term, translation: r.translation })),
    new_achievements: newAch, learned_total: learnedAfter,
    streak: streakInfo().streak,
    breakdown, xp_before: xpBefore, xp_after: xpBefore + xp,
    rank_before: rankInfo(xpBefore), rank_after: rankInfo(xpBefore + xp),
  };
}

const xpTotal = () => db.val('SELECT COALESCE(SUM(xp),0) FROM sessions');

/** Звание по очкам: название, границы и доля заполнения до следующего. */
function rankInfo(xp) {
  const list = RANKS.map(r => [...r]);
  while (list[list.length - 1][0] <= xp) {
    const [th] = list[list.length - 1];
    list.push([th + 5000, `Легенда ${list.length - RANKS.length + 1}`]);
  }
  let i = 0;
  list.forEach((r, j) => { if (xp >= r[0]) i = j; });
  const from = list[i][0], to = list[i + 1][0];
  return { index: i, name: list[i][1], next: list[i + 1][1], from, to, xp, progress: (xp - from) / (to - from) };
}

/** 1.13.2: дни занятий по ОБЕИМ колодам: день → { math, en }. Математика: завершённые сессии;
 *  английский: сессии (тренировки, курс, глаголы) и прочитанные статьи. */
function activityDays() {
  const out = new Map();
  for (const id of ['math', 'en']) {
    const d = DECKS[id];
    if (!d || !d.db) continue;
    const add = day => {
      if (!day || !/^\d{4}-\d{2}-\d{2}$/.test(day)) return;
      const r = out.get(day) || { math: false, en: false };
      r[id] = true; out.set(day, r);
    };
    d.db.all('SELECT DISTINCT day FROM sessions WHERE finished_at IS NOT NULL AND total > 0').forEach(r => add(r.day));
    if (id === 'en') {
      try { d.db.all('SELECT DISTINCT substr(done_at, 1, 10) AS day FROM en_reading').forEach(r => add(r.day)); } catch (_) { /* нет таблицы */ }
    }
  }
  return out;
}

/** 1.14.0: заморозки серии. Каждые FREEZE_EVERY дней занятий дают одну заморозку (не больше FREEZE_MAX).
 *  Пропущенный день (кроме сегодняшнего) сам тратит заморозку — серия не сгорает, но и не растёт.
 *  Всё считается заново из истории занятий, отдельного хранения нет. */
const FREEZE_EVERY = 5, FREEZE_MAX = 3;

/** Серия дней: сколько дней подряд занимался хоть в одном разделе (1.13.2: общая для математики и английского).
 *  Если сегодня ещё не занимался — серия считается до вчерашнего дня (ещё не потеряна).
 *  calendar — последние 28 дней с пометкой, чем занимался (math / en) и где сработала заморозка (frozen). */
function streakInfo() {
  const act = activityDays();
  const t = today();
  const sorted = [...act.keys()].filter(d => d <= t).sort();
  let streak = 0, best = 0, freezes = 0, earned = 0;
  const frozen = new Set();
  if (sorted.length) {
    const d = parseDay(sorted[0]);
    for (let ds = fmtDate(d); ds <= t; d.setDate(d.getDate() + 1), ds = fmtDate(d)) {
      if (act.has(ds)) {
        streak++;
        earned++;
        if (earned >= FREEZE_EVERY) {
          if (freezes < FREEZE_MAX) freezes++;
          earned = 0;
        }
        if (freezes >= FREEZE_MAX) earned = 0;   // копилка полна — счётчик не идёт
      } else if (ds === t) {
        // сегодня ещё можно успеть
      } else if (streak > 0 && freezes > 0) {
        freezes--; frozen.add(ds);
      } else {
        streak = 0;
      }
      best = Math.max(best, streak);
    }
  }
  const todayDone = act.has(t);
  const calendar = [];
  for (let i = 27; i >= 0; i--) {
    const day = daysFromToday(-i), r = act.get(day) || {};
    calendar.push({ day, math: !!r.math, en: !!r.en, frozen: frozen.has(day) });
  }
  const tr = act.get(t) || {};
  const yest = daysFromToday(-1);
  return { streak, best, today_done: todayDone, today_math: !!tr.math, today_en: !!tr.en, calendar,
    freezes, freeze_max: FREEZE_MAX, freeze_every: FREEZE_EVERY,
    freeze_next: freezes >= FREEZE_MAX ? 0 : FREEZE_EVERY - earned,
    frozen_yesterday: frozen.has(yest), frozen_total: frozen.size };
}

function levelInfo(learned) {
  const th = [...LEVELS];
  while (th[th.length - 1] <= learned) th.push(th[th.length - 1] + 250);
  let lv = 1;
  th.forEach((v, i) => { if (learned >= v) lv = i + 1; });
  const from = th[lv - 1], to = th[lv];
  return { level: lv, from, to, learned, progress: to > from ? (learned - from) / (to - from) : 1 };
}

let ACH_STATIC = null;          // папка static (для картинок достижений и списка статей)
let ACH_READ_TOTAL = null;
function achReadTotal() {
  if (ACH_READ_TOTAL === null) {
    try { ACH_READ_TOTAL = JSON.parse(fs.readFileSync(path.join(ACH_STATIC, 'reading', 'index.json'), 'utf8')).length || 0; }
    catch (_) { ACH_READ_TOTAL = 0; }
  }
  return ACH_READ_TOTAL;
}
const achList = () => ACHIEVEMENTS.filter(a => a.deck === 'both' || a.deck === CUR_DECK);
const achGoal = a => (a.code === 'read_all' ? achReadTotal() : a.goal);
const hasTable = name => !!db.get("SELECT 1 FROM sqlite_master WHERE type='table' AND name=?", [name]);

/** Всё, из чего считаются достижения (по текущей колоде). */
function achMetrics(s) {
  const fin = 'finished_at IS NOT NULL';
  const learnedCond = `(${statusSql(s)}) = 'learned'`;
  const tagLearned = cats => db.val(`SELECT COUNT(*) FROM words WHERE ${learnedCond} AND (` +
    cats.map(() => "(',' || REPLACE(LOWER(COALESCE(category,'')), ', ', ',') || ',') LIKE ?").join(' OR ') + ')',
    cats.map(c => `%,${c.toLowerCase()},%`));
  const modes = new Set(db.all(`SELECT DISTINCT mode FROM sessions WHERE ${fin}`).map(r => r.mode));
  const days = db.all(`SELECT day, COUNT(*) AS n FROM sessions WHERE ${fin} AND total > 0 GROUP BY day ORDER BY day`);
  let comeback = 0;
  for (let i = 1; i < days.length; i++) {
    if ((parseDay(days[i].day) - parseDay(days[i - 1].day)) / 86400000 >= 8) comeback = 1;
  }
  const hours = db.all(`SELECT CAST(substr(started_at, 12, 2) AS INTEGER) AS h FROM sessions WHERE ${fin} AND total > 0`).map(r => r.h);
  let doubleDay = 0;
  const other = DECKS[CUR_DECK === 'en' ? 'math' : 'en'];
  if (other && other.db) {
    const od = new Set(other.db.all(`SELECT DISTINCT day FROM sessions WHERE ${fin} AND total > 0`).map(r => r.day));
    doubleDay = days.some(d => od.has(d.day)) ? 1 : 0;
  }
  const m = {
    finished: db.val(`SELECT COUNT(*) FROM sessions WHERE ${fin}`),
    best: streakInfo().best,
    goalDays: db.all('SELECT day FROM reviews GROUP BY day HAVING COUNT(DISTINCT word_id) >= ?', [parseInt(s.daily_goal, 10)]).length,
    perfect10: db.val(`SELECT COUNT(*) FROM sessions WHERE ${fin} AND perfect=1 AND total>=10 AND mode NOT IN ('course', 'course_practice', 'irregular', 'patterns')`),
    learned: countLearned(s),
    words: db.val('SELECT COUNT(*) FROM words'),
    modesDone: ACH_MODES.filter(x => modes.has(x)).length,
    xp: xpTotal(),
    listenDone: ACH_LISTEN_MODES.filter(x => modes.has(x)).length,
    dictPerfect: db.val(`SELECT COUNT(*) FROM sessions WHERE ${fin} AND mode='dictation' AND perfect=1 AND total>=10`),
    tag: {},
    night: hours.some(h => h >= 0 && h < 5) ? 1 : 0,
    early: hours.some(h => h >= 5 && h < 7) ? 1 : 0,
    comeback, doubleDay,
    maxPerDay: days.reduce((x, d) => Math.max(x, d.n), 0),
    diag: 0, lessons: 0, lessonPerfect: 0, block1: 0, courseAll: 0, level: { a1: 0, a2: 0, b1: 0, c1: 0 }, read: 0, readTopics: 0,
  };
  if (CUR_DECK === 'math') {
    m.tag = {
      calculus: tagLearned(['Calculus']), geometry: tagLearned(['Geometry']), algebra: tagLearned(['Algebra']),
      stats: tagLearned(['Probability', 'Statistics']), vectors: tagLearned(['Vectors', 'Matrices']),
      phrases: tagLearned(['Explanation phrase', 'Classroom phrases']),
    };
  }
  if (CUR_DECK === 'en' && hasTable('en_lessons')) {
    const ls = db.all('SELECT lesson_id, best_score, total FROM en_lessons');
    const done = new Set(ls.map(r => r.lesson_id));
    m.diag = ls.some(r => /diag$/.test(r.lesson_id)) ? 1 : 0;
    m.lessons = ls.filter(r => !/diag$/.test(r.lesson_id)).length;
    m.lessonPerfect = ls.some(r => !/diag$/.test(r.lesson_id) && r.total > 0 && r.best_score >= r.total) ? 1 : 0;
    m.block1 = ACH_BLOCK1.filter(x => done.has(x)).length;
    m.courseAll = ACH_COURSE_ALL.filter(x => done.has(x)).length;
    for (const lv of Object.keys(ACH_LEVEL)) m.level[lv] = ACH_LEVEL[lv].filter(x => done.has(x)).length;
  }
  if (CUR_DECK === 'en' && hasTable('en_reading')) {
    m.read = db.val('SELECT COUNT(*) FROM en_reading');
    m.readTopics = db.val('SELECT COUNT(DISTINCT topic) FROM en_reading');
  }
  return m;
}

const achImg = code => (ACH_STATIC && fs.existsSync(path.join(ACH_STATIC, 'ach', code + '.jpg')) ? `/static/ach/${code}.jpg` : null);
const achPublic = a => ({ code: a.code, icon: a.icon, title: a.title, desc: a.desc, tier: a.tier, hidden: a.hidden, img: achImg(a.code) });

function checkAchievements(s) {
  const have = new Set(db.all('SELECT code FROM achievements').map(r => r.code));
  const m = achMetrics(s);
  const out = [];
  for (const a of achList()) {
    const goal = achGoal(a);
    if (!have.has(a.code) && goal > 0 && a.val(m) >= goal) {
      db.run('INSERT INTO achievements(code, unlocked_at) VALUES (?,?)', [a.code, now()]);
      out.push(achPublic(a));
    }
  }
  if (out.length) db.save();
  return out;
}

/** Список для экрана «Достижения»: всё о каждом, с прогрессом. */
function achievementsData(s) {
  const m = achMetrics(s);
  const unlocked = {};
  for (const r of db.all('SELECT code, unlocked_at FROM achievements')) unlocked[r.code] = r.unlocked_at;
  return achList().map(a => {
    const goal = achGoal(a);
    return { ...achPublic(a), unlocked_at: unlocked[a.code] || null, goal, cur: Math.min(goal, a.val(m) || 0) };
  });
}

function statusCounts(s) {
  const counts = { new: 0, learning: 0, learned: 0 };
  for (const r of db.all(`SELECT ${statusSql(s)} AS st, COUNT(*) AS c FROM words GROUP BY st`)) counts[r.st] = r.c;
  return counts;
}

function homeData() {
  const s = getSettings();
  const newAch = checkAchievements(s);
  const [dueC, dueP] = dueSql();
  const [errC, errP] = recentErrorSql(s);
  const counts = statusCounts(s);
  const newTotal = db.val('SELECT COUNT(*) FROM words WHERE last_review IS NULL');
  const newLeft = Math.max(0, Number(s.new_per_day) - newIntroducedToday());
  return {
    ...streakInfo(),
    goal: parseInt(s.daily_goal, 10),
    today_words: db.val('SELECT COUNT(DISTINCT word_id) FROM reviews WHERE day=?', [today()]),
    xp_total: db.val('SELECT COALESCE(SUM(xp),0) FROM sessions'),
    xp_today: db.val('SELECT COALESCE(SUM(xp),0) FROM sessions WHERE day=?', [today()]),
    level: levelInfo(counts.learned),
    rank: rankInfo(xpTotal()),
    to_review: db.val(`SELECT COUNT(*) FROM words WHERE ${dueC} OR ${openErrorSql(s)[0]}`, [...dueP, ...openErrorSql(s)[1]]),
    errors: db.val(`SELECT COUNT(*) FROM words WHERE ${errC}`, errP),
    new_total: newTotal, new_available: Math.min(newTotal, newLeft),
    counts, total_words: counts.new + counts.learning + counts.learned,
    new_achievements: newAch,
  };
}

// ---------------------------------------------------------------------
// 1.18.0: время занятий и статистика за период
// ---------------------------------------------------------------------
const ACT_SECTIONS = ['words', 'course', 'reading', 'listening', 'irregular', 'patterns'];
const ACT_WRITE_MODES = ['sentence', 'translate'];   // здесь можно долго думать над текстом
/** Сколько секунд без ответа ещё считается работой над карточкой (дальше — отошёл). Как в static/stats.js. */
const actGap = mode => (ACT_WRITE_MODES.includes(mode) ? 180 : 90);

/** Метка времени → Date. Старые занятия по глаголам и конструкциям писали время в UTC («…Z»). */
const parseTs = ts => new Date(ts);
const localTs = ts => {
  if (!/Z$/.test(String(ts))) return ts;
  const d = parseTs(ts);
  return `${fmtDate(d)}T${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
};

function addActivity(day, hour, section, detail, seconds, est = 0) {
  db.run('INSERT INTO activity(day, hour, section, detail, est, seconds) VALUES (?,?,?,?,?,?) ' +
    'ON CONFLICT(day, hour, section, detail, est) DO UPDATE SET seconds = seconds + excluded.seconds',
  [day, hour, section, detail, est, seconds]);
}

/** Секунды от интерфейса: [{ day, hour, section, detail, seconds }]. */
function saveActivity(body) {
  const items = Array.isArray(body.items) ? body.items.slice(0, 2000) : [];
  for (const it of items) {
    const day = String((it && it.day) || ''), hour = parseInt(it && it.hour, 10), section = String((it && it.section) || '');
    const detail = String((it && it.detail) || ''), sec = Number(it && it.seconds);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || !(hour >= 0 && hour <= 23) || !ACT_SECTIONS.includes(section)) continue;
    if (!/^[\w-]{0,30}$/.test(detail) || !(sec > 0)) continue;
    addActivity(day, hour, section, detail, Math.min(sec, 3600));
  }
  return { ok: true };
}

/** Один раз, при первом запуске 1.18.0: примерное время прошлых занятий.
 *  Карточки — промежутки между ответами (не длиннее actGap), занятия курса и тренажёры — от начала до конца
 *  (не дольше часа / получаса: могла быть пауза). Чтение и аудирование раньше времени не записывали. */
function backfillActivity() {
  if (db.get("SELECT value FROM settings WHERE key='activity_backfill'")) return;
  const add = (from, sec, section, detail) => {   // раскладываем по часам
    let t = from.getTime();
    const end = t + sec * 1000;
    while (t < end) {
      const d = new Date(t);
      const next = Math.min(end, new Date(d.getFullYear(), d.getMonth(), d.getDate(), d.getHours() + 1).getTime());
      addActivity(fmtDate(d), d.getHours(), section, detail, (next - t) / 1000, 1);
      t = next;
    }
  };
  let sid = null, prev = null;
  for (const r of db.all('SELECT r.session_id, r.ts, r.mode, s.started_at FROM reviews r JOIN sessions s ON s.id = r.session_id ORDER BY r.session_id, r.id')) {
    if (r.session_id !== sid) { sid = r.session_id; prev = parseTs(r.started_at); }
    const t = parseTs(r.ts), sec = Math.min(actGap(r.mode), (t - prev) / 1000);
    if (sec > 0) add(new Date(t.getTime() - sec * 1000), sec, 'words', r.mode);
    prev = t;
  }
  const kinds = { course: ['course', 'lesson', 3600], course_practice: ['course', 'practice', 1800], irregular: ['irregular', '', 1800], patterns: ['patterns', '', 1800] };
  for (const r of db.all("SELECT mode, started_at, finished_at FROM sessions WHERE finished_at IS NOT NULL AND mode IN ('course', 'course_practice', 'irregular', 'patterns')")) {
    const [section, detail, cap] = kinds[r.mode];
    const end = parseTs(r.finished_at), sec = Math.min(cap, (end - parseTs(r.started_at)) / 1000);
    if (sec > 0) add(new Date(end.getTime() - sec * 1000), sec, section, detail);
  }
  db.run("INSERT INTO settings(key, value) VALUES ('activity_backfill', ?)", [JSON.stringify(now())]);
}

/** Время по обеим колодам: строки { day, hour, section, detail, seconds, est }; карточки математики — раздел 'math'. */
function activityRows() {
  const out = [];
  for (const id of DECK_IDS) {
    if (!DECKS[id] || !DECKS[id].db) continue;
    for (const r of DECKS[id].db.all('SELECT * FROM activity')) out.push({ ...r, section: id === 'math' ? 'math' : r.section });
  }
  return out;
}

/** Что сделано в английских разделах за период (для подписи рядом со временем). */
function doneInPeriod(from) {
  const en = DECKS.en && DECKS.en.db;
  if (!en) return {};
  const n = mode => en.val("SELECT COUNT(*) FROM sessions WHERE mode=? AND finished_at IS NOT NULL AND total > 0 AND day >= ?", [mode, from]);
  return {
    lessons: n('course'), course_practice: n('course_practice'), irregular: n('irregular'), patterns: n('patterns'),
    reading: en.val('SELECT COUNT(*) FROM en_reading WHERE substr(done_at, 1, 10) >= ?', [from]),
  };
}

/** days — сколько последних дней показывать (0 = всё время). */
function statsData(days = 30) {
  const s = getSettings();
  const counts = statusCounts(s);
  const t = today();
  const act = activityRows();
  const wordsBy = {}, seen = new Map();
  // по дням: разные слова, из них новые (первый ответ на слово за всё время), точность первого ответа, ставшие выученными
  for (const r of db.all('SELECT day, word_id, COUNT(*) AS answers, SUM(first) AS firsts, ' +
    "SUM(CASE WHEN first=1 AND result!='wrong' THEN 1 ELSE 0 END) AS ok, MAX(became_learned) AS became " +
    'FROM reviews GROUP BY day, word_id ORDER BY day')) {
    const d = wordsBy[r.day] || (wordsBy[r.day] = { words: 0, fresh: 0, answers: 0, firsts: 0, ok: 0, became: 0 });
    d.words++; d.answers += r.answers; d.firsts += r.firsts; d.ok += r.ok; d.became += r.became;
    if (!seen.has(r.word_id)) { seen.set(r.word_id, r.day); d.fresh++; }
  }
  const firstDay = [...Object.keys(wordsBy), ...act.map(r => r.day), t].sort()[0];
  const span = Math.max(1, Math.round((parseDay(t) - parseDay(firstDay)) / 86400000) + 1);
  const n = days > 0 ? days : Math.max(7, span);
  const from = daysFromToday(1 - n), prevFrom = daysFromToday(1 - 2 * n);

  const learnedByDay = {};
  for (const r of db.all('SELECT day, learned_after AS m FROM sessions WHERE finished_at IS NOT NULL ORDER BY id')) learnedByDay[r.day] = r.m;
  let learned = db.val('SELECT learned_after FROM sessions WHERE finished_at IS NOT NULL AND day < ? ORDER BY id DESC LIMIT 1', [from]) || 0;
  const timeBy = {}, sections = {}, hours = Array(24).fill(0), modeTime = {};
  let prevSeconds = 0, allSeconds = 0, estInPeriod = false;
  for (const r of act) {
    allSeconds += r.seconds;
    if (r.day >= prevFrom && r.day < from) prevSeconds += r.seconds;
    if (r.day < from || r.day > t) continue;
    if (r.est) estInPeriod = true;
    const d = timeBy[r.day] || (timeBy[r.day] = {});
    d[r.section] = (d[r.section] || 0) + r.seconds;
    sections[r.section] = (sections[r.section] || 0) + r.seconds;
    hours[r.hour] += r.seconds;
    if (r.section === (CUR_DECK === 'en' ? 'words' : 'math')) modeTime[r.detail] = (modeTime[r.detail] || 0) + r.seconds;
  }
  const daily = [];
  for (let i = 0; i < n; i++) {
    const d = daysFromToday(1 - n + i);
    if (d in learnedByDay) learned = learnedByDay[d];
    if (d === t) learned = counts.learned;
    daily.push({ day: d, ...(wordsBy[d] || { words: 0, fresh: 0, answers: 0, firsts: 0, ok: 0, became: 0 }), learned, time: timeBy[d] || {} });
  }
  const modes = db.all('SELECT mode, COUNT(*) AS answers, SUM(first) AS firsts, ' +
    "SUM(CASE WHEN first=1 AND result!='wrong' THEN 1 ELSE 0 END) AS ok FROM reviews WHERE day >= ? GROUP BY mode ORDER BY answers DESC", [from])
    .map(m => ({ ...m, seconds: modeTime[m.mode] || 0 }));
  // нагрузка на неделю вперёд: сегодня — вместе с просроченными
  const due = {};
  for (const r of db.all('SELECT CASE WHEN due_date < ? THEN ? ELSE due_date END AS d, COUNT(*) AS c FROM words WHERE due_date IS NOT NULL GROUP BY d', [t, t])) due[r.d] = r.c;
  const forecast = Array.from({ length: 7 }, (_, i) => ({ day: daysFromToday(i), count: due[daysFromToday(i)] || 0 }));
  const tot = db.get("SELECT COUNT(*) AS n, SUM(CASE WHEN result!='wrong' THEN 1 ELSE 0 END) AS ok FROM reviews WHERE first=1");
  return {
    counts, total_words: counts.new + counts.learning + counts.learned, days, from, daily, modes, forecast,
    time: { sections, hours, prev_seconds: days > 0 && firstDay <= prevFrom ? prevSeconds : null, all_seconds: allSeconds, estimated: estInPeriod, done: doneInPeriod(from) },
    distinct_words: db.val('SELECT COUNT(DISTINCT word_id) FROM reviews WHERE day >= ?', [from]),
    sessions: db.all('SELECT id, day, started_at, mode, scope, total, correct_first, xp, perfect FROM sessions ' +
      'WHERE finished_at IS NOT NULL ORDER BY id DESC LIMIT 30').map(r => ({ ...r, started_at: localTs(r.started_at) })),
    answers_total: tot.n || 0,
    accuracy_total: tot.n ? Math.round(100 * (tot.ok || 0) / tot.n) : null,
    sessions_total: db.val('SELECT COUNT(*) FROM sessions WHERE finished_at IS NOT NULL'),
    xp_total: db.val('SELECT COALESCE(SUM(xp),0) FROM sessions'),
    ...streakInfo(),
    hardest: db.all('SELECT id, term, translation, lapses FROM words WHERE lapses > 0 ORDER BY lapses DESC, ease LIMIT 10'),
    achievements: achievementsData(s),
  };
}

// =====================================================================
// 5. СЛОВА: добавление, редактирование, удаление
// =====================================================================

const DIFF_ALIASES = {
  easy: 'Easy', 'легко': 'Easy', 'лёгкое': 'Easy', 'легкое': 'Easy', 'лёгкий': 'Easy', 'легкий': 'Easy', 1: 'Easy',
  medium: 'Medium', 'средне': 'Medium', 'среднее': 'Medium', 'средний': 'Medium', 2: 'Medium',
  hard: 'Hard', 'сложно': 'Hard', 'сложное': 'Hard', 'сложный': 'Hard', 'трудно': 'Hard', 3: 'Hard',
};
const normDiff = v => DIFF_ALIASES[String(v ?? '').trim().toLowerCase()] || 'Medium';

/** 'Fractions;  algebra , Fractions' → 'Fractions, algebra' (без повторов). */
function normCats(v) {
  const out = [];
  for (let c of String(v ?? '').split(/[,;|]/)) {
    c = c.trim();
    if (c && !out.some(o => o.toLowerCase() === c.toLowerCase())) out.push(c);
  }
  return out.join(', ');
}
const mergeCats = (a, b) => normCats(`${a}, ${b}`);

/** «Тоже верно»: список строк без пустых и повторов (принимает массив или строку через ; или перевод строки). */
function cleanAlternatives(v) {
  const list = Array.isArray(v) ? v : String(v ?? '').split(/[;\n|]/);
  const out = [];
  for (let a of list) {
    a = String(a ?? '').trim().replace(/\s+/g, ' ');
    if (a && !out.some(o => o.toLowerCase() === a.toLowerCase())) out.push(a);
  }
  return out;
}

function cleanWord(body) {
  const term = String(body.term ?? '').trim();
  const translation = String(body.translation ?? '').trim();
  if (!term || !translation) throw new ApiError('Нужно заполнить Term и Translation');
  const w = {
    term, translation,
    category: normCats(body.category),
    difficulty: normDiff(body.difficulty ?? 'Medium'),
  };
  // необязательные поля: если их не прислали — при редактировании они не меняются
  for (const k of ['definition', 'notes', 'source_url']) if (body[k] !== undefined) w[k] = String(body[k] ?? '').trim();
  if (body.cloze_parts !== undefined) w.cloze_parts = cleanClozeParts(body.cloze_parts);
  if (body.alternatives !== undefined) w.alternatives = JSON.stringify(cleanAlternatives(body.alternatives));
  if (body.examples !== undefined) w.examples = cleanExamples(body.examples);
  else if (body.context !== undefined) w.examples = cleanExamples([String(body.context)]);
  return w;
}

/** Ручное деление на куски: «a b | c d | e» → тот же вид с одним пробелом вокруг «|». */
function cleanClozeParts(v) {
  const parts = String(v ?? '').split('|').map(x => x.replace(/\s+/g, ' ').trim()).filter(Boolean);
  return parts.length > 1 ? parts.join(' | ') : '';
}

function addWord(body) {
  const w = cleanWord(body);
  const { lastId } = db.run('INSERT INTO words(term, translation, category, difficulty, definition, notes, source_url, alternatives, added_at) ' +
    'VALUES (?,?,?,?,?,?,?,?,?)',
    [w.term, w.translation, w.category, w.difficulty, w.definition || '', w.notes || '', w.source_url || '', w.alternatives || '[]', now()]);
  setExamples(lastId, w.examples || []);
  if (w.cloze_parts) db.run('UPDATE words SET cloze_parts=? WHERE id=?', [w.cloze_parts, lastId]);
  applyImageFromBody(lastId, body);
  return { ok: true, id: lastId };
}

/** Картинка из формы: image_data = data:URL (новая картинка) или image_remove = true. */
function applyImageFromBody(id, body) {
  if (body.image_remove) removeImage(id);
  if (body.image_data) {
    const img = parseDataUrl(body.image_data);
    saveImage(id, img, { alt: String(body.image_alt ?? '').trim(), source_url: '', author: '', license: 'own' });
  }
}

function updateWord(id, body) {
  const w = cleanWord(body);
  const cols = ['term', 'translation', 'category', 'difficulty', 'definition', 'notes', 'source_url', 'alternatives', 'cloze_parts'].filter(k => k in w);
  db.run(`UPDATE words SET ${cols.map(k => k + '=?').join(', ')} WHERE id=?`, [...cols.map(k => w[k]), id]);
  if (w.examples) setExamples(id, w.examples);
  applyImageFromBody(id, body);
  return { ok: true };
}

/** Кнопка «Мой ответ тоже верный» → добавить вариант в «Тоже верно» этого слова. */
function addAlternative(id, value) {
  const w = db.get('SELECT alternatives FROM words WHERE id=?', [id]);
  if (!w) throw new ApiError('Слово не найдено');
  const list = cleanAlternatives([...parseJson(w.alternatives, []), String(value ?? '')]);
  db.run('UPDATE words SET alternatives=? WHERE id=?', [JSON.stringify(list), id]);
  return { ok: true, alternatives: list };
}

// =====================================================================
// 5б. КАРТИНКИ
// =====================================================================
// Картинки лежат файлами в папке «Документы\MathVocab\images», в базе — только имя файла.
// (Не в самой базе: база перезаписывается после каждого ответа, и OneDrive выгружал бы её целиком.)
// SVG перед сохранением ОЧИЩАЮТСЯ: остаются только простые фигуры и текст — без скриптов,
// внешних ссылок и встроенных картинок. Это важно, потому что SVG показываются прямо в странице
// (так их линии перекрашиваются под светлую и тёмную тему).

let IMAGES_DIR = null;
const IMG_EXT = { 'image/png': '.png', 'image/jpeg': '.jpg', 'image/gif': '.gif', 'image/webp': '.webp', 'image/svg+xml': '.svg' };
const MAX_IMAGE = 5 * 1024 * 1024;
const SVG_TAGS = new Set(['svg', 'g', 'defs', 'marker', 'line', 'path', 'polygon', 'polyline', 'circle', 'ellipse', 'rect',
  'text', 'tspan', 'title', 'desc', 'lineargradient', 'radialgradient', 'stop', 'clippath', 'use', 'pattern', 'symbol', 'mask']);

function sanitizeSvg(text) {
  let s = String(text ?? '');
  if (s.length > 1024 * 1024) throw new ApiError('SVG слишком большой');
  s = s.replace(/<\?xml[\s\S]*?\?>/g, '').replace(/<!DOCTYPE[\s\S]*?>/gi, '').replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<!\[CDATA\[[\s\S]*?\]\]>/g, '')
    .replace(/<(script|style|foreignObject|iframe|object|embed|audio|video)\b[\s\S]*?<\/\1\s*>/gi, '');
  s = s.replace(/<(\/?)([a-zA-Z][\w:-]*)((?:\s+[^\s=>\/]+(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+))?)*)\s*(\/?)>/g,
    (m, close, tag, attrs, selfClose) => {
      if (!SVG_TAGS.has(tag.toLowerCase())) return '';
      if (close) return `</${tag}>`;
      const kept = [];
      attrs.replace(/([^\s=>\/]+)(?:\s*=\s*("[^"]*"|'[^']*'|[^\s>]+))?/g, (a, name, val) => {
        const n = name.toLowerCase();
        const v = String(val ?? '').replace(/^["']|["']$/g, '');
        if (!/^[a-z][\w:.-]*$/i.test(name) || n.startsWith('on')) return '';
        if ((n === 'href' || n === 'xlink:href') && !v.startsWith('#')) return '';
        if (/javascript:|expression\s*\(|url\s*\(\s*['"]?\s*(?!#)/i.test(v)) return '';
        kept.push(`${name}="${v.replace(/"/g, '&quot;')}"`);
        return '';
      });
      return `<${tag}${kept.length ? ' ' + kept.join(' ') : ''}${selfClose ? '/' : ''}>`;
    });
  s = s.trim();
  if (!/^<svg[\s>]/i.test(s)) throw new ApiError('Это не SVG-картинка');
  if (!/^<svg[^>]*xmlns=/i.test(s)) s = s.replace(/^<svg/i, '<svg xmlns="http://www.w3.org/2000/svg"');
  return s;
}

function parseDataUrl(u) {
  const m = /^data:([\w/+.-]+)(;charset=[\w-]+)?;base64,([\s\S]*)$/.exec(String(u ?? ''));
  if (!m) throw new ApiError('Картинка в неизвестном формате');
  return { mime: m[1].toLowerCase(), buffer: Buffer.from(m[3], 'base64') };
}

/** Проверить картинку: формат, размер; SVG — очистить. Возвращает { mime, buffer }. */
function checkImage({ mime, buffer }) {
  mime = String(mime || '').toLowerCase().split(';')[0].trim();
  if (!IMG_EXT[mime]) throw new ApiError(`формат «${mime || '?'}» не поддерживается (нужен PNG, JPG, GIF, WebP или SVG)`);
  if (!buffer || !buffer.length) throw new ApiError('пустой файл');
  if (buffer.length > MAX_IMAGE) throw new ApiError('файл больше 5 МБ');
  if (mime === 'image/svg+xml') buffer = Buffer.from(sanitizeSvg(buffer.toString('utf8')), 'utf8');
  return { mime, buffer };
}

function removeImage(id) {
  const w = db.get('SELECT image FROM words WHERE id=?', [id]);
  if (w && w.image && IMAGES_DIR) { try { fs.unlinkSync(path.join(IMAGES_DIR, w.image)); } catch (_) { /* уже нет */ } }
  db.run("UPDATE words SET image='', image_meta='' WHERE id=?", [id]);
}

function saveImage(id, img, meta = {}) {
  const { mime, buffer } = checkImage(img);
  removeImage(id);
  fs.mkdirSync(IMAGES_DIR, { recursive: true });
  const name = `w${id}-${Date.now().toString(36)}${IMG_EXT[mime]}`;
  fs.writeFileSync(path.join(IMAGES_DIR, name), buffer);
  const m = {};
  for (const k of ['alt', 'source_url', 'author', 'license']) if (meta[k]) m[k] = String(meta[k]).trim();
  db.run('UPDATE words SET image=?, image_meta=? WHERE id=?', [name, JSON.stringify(m), id]);
  return name;
}

/** Скачать картинку по ссылке (для импорта JSON с type: "url"). */
async function downloadImage(url) {
  if (!/^https?:\/\//i.test(url)) throw new ApiError('ссылка должна начинаться с http(s)://');
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 20000);
  try {
    const r = await fetch(url, { signal: ctrl.signal, headers: { 'User-Agent': 'MathVocab/1.3 (personal vocabulary app)' } });
    if (!r.ok) throw new ApiError(`сервер ответил ${r.status}`);
    const buffer = Buffer.from(await r.arrayBuffer());
    return checkImage({ mime: r.headers.get('content-type'), buffer });
  } catch (e) {
    throw new ApiError(e.name === 'AbortError' ? 'не скачалась за 20 секунд' : (e instanceof ApiError ? e.message : 'не скачалась: ' + e.message));
  } finally { clearTimeout(timer); }
}

function resetWord(id) {
  db.run('UPDATE words SET due_date=NULL, interval=0, ease=2.5, reps=0, lapses=0, correct_streak=0, ' +
    'first_seen=NULL, last_review=NULL, last_result=NULL, last_wrong_at=NULL, learned_at=NULL, ' +
    'last_wrong_session=NULL, cleared_at=NULL WHERE id=?', [id]);
  return { ok: true };
}

// =====================================================================
// 6. ИМПОРТ / ЭКСПОРТ CSV
// =====================================================================
//
// Экспорт: кодировка utf-8-sig (Excel правильно видит русский), все поля в кавычках (QUOTE_ALL).
// Импорт понимает: разделители «,» «;» и табуляцию; кодировки UTF-8 и Windows-1251;
// заголовки на английском или русском. Если такой Term уже есть — темы ОБЪЕДИНЯЮТСЯ
// (так одно слово может состоять в нескольких темах), остальные поля обновляются по желанию.

const HEADER_MAP = {
  term: 'term', 'термин': 'term', 'слово': 'term', word: 'term', english: 'term',
  translation: 'translation', 'перевод': 'translation', russian: 'translation',
  context: 'context', example: 'context', 'context / example': 'context', 'пример': 'context', 'контекст': 'context',
  category: 'category', topic: 'category', 'тема': 'category', 'категория': 'category', 'category / topic': 'category', tags: 'category',
  difficulty: 'difficulty', 'сложность': 'difficulty',
  definition: 'definition', 'определение': 'definition', notes: 'notes', 'заметка': 'notes', 'заметки': 'notes',
  sourceurl: 'source_url', source_url: 'source_url', source: 'source_url', 'источник': 'source_url',
  // поля прогресса (есть в «полном» экспорте — для переноса базы со всей историей)
  addedat: 'added_at', duedate: 'due_date', interval: 'interval', ease: 'ease', reps: 'reps', lapses: 'lapses',
  correctstreak: 'correct_streak', firstseen: 'first_seen', lastreview: 'last_review', lastresult: 'last_result',
  lastwrongat: 'last_wrong_at', learnedat: 'learned_at',
};
const BASIC_COLS = ['term', 'translation', 'context', 'category', 'difficulty'];
const EXTRA_COLS = ['definition', 'notes', 'source_url'];
const PROGRESS_COLS = ['added_at', 'due_date', 'interval', 'ease', 'reps', 'lapses', 'correct_streak',
  'first_seen', 'last_review', 'last_result', 'last_wrong_at', 'learned_at'];
const CSV_HEADERS = {
  term: 'Term', translation: 'Translation', context: 'Context', category: 'Category', difficulty: 'Difficulty', definition: 'Definition', notes: 'Notes', source_url: 'SourceUrl',
  added_at: 'AddedAt', due_date: 'DueDate', interval: 'Interval', ease: 'Ease', reps: 'Reps', lapses: 'Lapses',
  correct_streak: 'CorrectStreak', first_seen: 'FirstSeen', last_review: 'LastReview', last_result: 'LastResult',
  last_wrong_at: 'LastWrongAt', learned_at: 'LearnedAt',
};

function decodeBuffer(buf) {
  try { return new TextDecoder('utf-8', { fatal: true }).decode(buf); }   // BOM убирается сам
  catch (_) { return new TextDecoder('windows-1251').decode(buf); }
}

/** Разбор CSV с учётом кавычек (внутри кавычек могут быть запятые и переносы строк). */
function parseCsv(text, delim) {
  const rows = [];
  let row = [], field = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) {
      if (c === '"') {
        if (text[i + 1] === '"') { field += '"'; i++; } else q = false;
      } else field += c;
    } else if (c === '"') q = true;
    else if (c === delim) { row.push(field); field = ''; }
    else if (c === '\n') { row.push(field); rows.push(row); row = []; field = ''; }
    else if (c !== '\r') field += c;
  }
  if (field !== '' || row.length) { row.push(field); rows.push(row); }
  return rows;
}

function importCsvBuffer(buf, updateExisting = false) {
  const text = decodeBuffer(buf);
  const firstLine = text.split('\n', 1)[0];
  const delim = [',', ';', '\t'].reduce((a, b) => (firstLine.split(b).length > firstLine.split(a).length ? b : a));
  const rows = parseCsv(text, delim).filter(r => r.some(c => c.trim()));
  if (!rows.length) throw new ApiError('Файл пустой');

  const mapHeader = h => { const k = h.trim().toLowerCase(); return HEADER_MAP[k] || HEADER_MAP[k.replace(/ /g, '')] || null; };
  let header = rows[0].map(mapHeader);
  let body = rows;
  if (header.includes('term') && header.includes('translation')) body = rows.slice(1);
  else header = [...BASIC_COLS];   // заголовка нет — колонки идут в стандартном порядке

  const existing = new Map(db.all('SELECT * FROM words').map(r => [r.term.trim().toLowerCase(), r]));
  let added = 0, updated = 0, skipped = 0;
  for (const row of body) {
    const rec = {};
    header.forEach((key, i) => { if (key && i < row.length) rec[key] = row[i].trim(); });
    const term = rec.term || '', tr = rec.translation || '';
    if (!term || !tr) { skipped++; continue; }

    // поля прогресса (если файл — «полный» экспорт): для новых слов берём всегда,
    // для существующих — только если выбрано «обновлять существующие»
    const progress = {};
    for (const k of PROGRESS_COLS) if (rec[k]) progress[k] = rec[k];
    for (const k of ['interval', 'ease']) {
      if (k in progress) { const v = parseFloat(progress[k].replace(',', '.')); if (isNaN(v)) delete progress[k]; else progress[k] = v; }
    }
    for (const k of ['reps', 'lapses', 'correct_streak']) {
      if (k in progress) { const v = parseInt(progress[k], 10); if (isNaN(v)) delete progress[k]; else progress[k] = v; }
    }

    const old = existing.get(term.toLowerCase());
    if (old) {
      const ch = {};
      const cats = mergeCats(old.category, rec.category || '');
      if (cats !== old.category) ch.category = cats;
      if (!old.context && rec.context) ch.context = rec.context;
      for (const k of EXTRA_COLS) if (!old[k] && rec[k]) ch[k] = rec[k];
      if (updateExisting) {
        if (tr !== old.translation) ch.translation = tr;
        if (rec.context && rec.context !== old.context) ch.context = rec.context;
        if (rec.difficulty && normDiff(rec.difficulty) !== old.difficulty) ch.difficulty = normDiff(rec.difficulty);
        for (const k of EXTRA_COLS) if (rec[k] && rec[k] !== old[k]) ch[k] = rec[k];
        for (const [k, v] of Object.entries(progress)) if (k !== 'added_at') ch[k] = v;
      }
      const keys = Object.keys(ch);
      if (keys.length) {
        db.run(`UPDATE words SET ${keys.map(k => k + '=?').join(', ')} WHERE id=?`, [...keys.map(k => ch[k]), old.id]);
        if ('context' in ch) {   // главный пример поменялся — обновляем и список примеров
          const ex = getExamples(old.id);
          if (ex.length) { ex[0].en = ch.context; setExamples(old.id, ex); } else setExamples(old.id, [{ en: ch.context, ru: '' }]);
        }
        Object.assign(old, ch);
        updated++;
      } else skipped++;
    } else {
      const rec2 = {
        term, translation: tr, context: rec.context || '', category: normCats(rec.category),
        difficulty: normDiff(rec.difficulty || 'Medium'), added_at: now(), ...progress,
      };
      for (const k of EXTRA_COLS) if (rec[k]) rec2[k] = rec[k];
      const keys = Object.keys(rec2);
      const { lastId } = db.run(`INSERT INTO words(${keys.join(', ')}) VALUES (${keys.map(() => '?').join(',')})`, keys.map(k => rec2[k]));
      existing.set(term.toLowerCase(), { ...rec2, id: lastId });
      added++;
    }
  }
  backfillExamples();
  return { added, updated, skipped };
}

function exportCsv(full) {
  const cols = full ? [...BASIC_COLS, ...EXTRA_COLS, ...PROGRESS_COLS] : BASIC_COLS;
  const q = v => '"' + String(v ?? '').replace(/"/g, '""') + '"';   // QUOTE_ALL
  const lines = [cols.map(c => q(CSV_HEADERS[c])).join(',')];
  for (const r of db.all('SELECT * FROM words ORDER BY id')) lines.push(cols.map(c => q(r[c])).join(','));
  return Buffer.concat([Buffer.from([0xEF, 0xBB, 0xBF]), Buffer.from(lines.join('\r\n') + '\r\n', 'utf8')]);  // utf-8-sig
}

// ---------------------------------------------------------------------
// 6б. ИМПОРТ / ЭКСПОРТ JSON (формат как в math_words_import.json)
// ---------------------------------------------------------------------
// Файл: { "words": [ { term, translation, definition, examples: [{en, ru}], notes,
//                      difficulty, tags: [...], source_url }, ... ] }
//
// Правила:
//   * Точный дубликат — тот же term без учёта регистра и пробелов. Новое слово НЕ создаётся,
//     но существующее ДОПОЛНЯЕТСЯ: новые темы, новые примеры, пустые определение/заметка/ссылка.
//     Перевод, сложность и прогресс существующего слова не трогаются.
//   * Почти дубликат — то же выражение в другой записи: «slope (gradient)» ≈ «slope»,
//     «to solve for (x)» ≈ «to solve for», «to factor out / take out» ≈ «to factor out».
//     С ним поступаем так же: дополняем существующее слово.
//   * Новые слова получают то же начальное состояние, что и добавленные вручную («новое»).
//   * Сначала всегда предпросмотр (dry run): всё делается внутри транзакции и откатывается.

const normKey = s => String(s ?? '').replace(/\s+/g, '').toLowerCase();
const normSentence = s => String(s ?? '').toLowerCase().replace(/[’‘]/g, "'").replace(/\s+/g, ' ').replace(/[\s.!?…]+$/, '').trim();

/** Варианты выражения без скобок, «to » и с разбиением по «/»: «to plug in / plug back in» → {plug in, plug back in} */
function termVariants(term) {
  const out = new Set();
  for (let p of String(term).toLowerCase().replace(/\(.*?\)/g, ' ').split('/')) {
    p = p.replace(/^\s*to\s+/, '').replace(/[.!?]+\s*$/, '').replace(/\s+/g, ' ').trim();
    if (p.length >= 3) out.add(p);
  }
  return out;
}

async function importJsonText(text, { dryRun = true, backupDir = null, files = {}, updateExisting = false } = {}) {
  let data;
  try { data = JSON.parse(String(text).replace(/^﻿/, '')); } catch (e) { throw new ApiError('Файл не похож на JSON: ' + e.message); }
  const list = Array.isArray(data) ? data : data && Array.isArray(data.words) ? data.words : null;
  if (!list) throw new ApiError('В файле нет списка слов (ожидается поле "words")');

  const report = { dry_run: dryRun, total: list.length, added: [], merged: [], unchanged: [], errors: [], warnings: [], backup: null,
    images_added: 0, update_existing: updateExisting };

  // Картинки по ссылкам скачиваем ДО начала записи в базу (пока идёт скачивание, база не заблокирована).
  const downloaded = new Map();
  if (!dryRun) {
    for (const raw of list) {
      const im = raw && raw.image;
      if (im && im.type === 'url' && im.url && !downloaded.has(im.url)) {
        try { downloaded.set(im.url, await downloadImage(String(im.url))); }
        catch (e) { downloaded.set(im.url, { error: e.message }); }
      }
    }
  }
  if (!dryRun && backupDir) report.backup = backupDb(backupDir, 'before_json_import');

  /** Подготовить картинку записи: { img, meta } или { error } или null (картинки нет). */
  const prepareImage = im => {
    if (!im || typeof im !== 'object' || !im.type) return null;
    const meta = { alt: im.alt, source_url: im.source_url, author: im.author, license: im.license };
    try {
      if (im.type === 'svg') return { img: checkImage({ mime: 'image/svg+xml', buffer: Buffer.from(String(im.svg ?? ''), 'utf8') }), meta };
      if (im.type === 'data') return { img: checkImage(parseDataUrl(im.data)), meta };
      if (im.type === 'file') {
        const f = files[im.file] || files[String(im.file || '').split(/[\\/]/).pop()];
        if (!f) return { error: `файл «${im.file}» не выбран вместе с JSON` };
        return { img: checkImage(parseDataUrl(f)), meta };
      }
      if (im.type === 'url') {
        if (dryRun) return { img: null, meta, later: true };   // в предпросмотре не скачиваем
        const d = downloaded.get(im.url);
        return d && !d.error ? { img: d, meta } : { error: d ? d.error : 'нет ссылки' };
      }
      return { error: `неизвестный тип картинки «${im.type}»` };
    } catch (e) { return { error: e.message }; }
  };

  db.tx(() => {
    // все слова базы: по точному ключу и по вариантам (для почти дубликатов)
    const words = db.all('SELECT * FROM words ORDER BY id');
    const byKey = new Map(words.map(w => [normKey(w.term), w]));
    const variantsOf = new Map(words.map(w => [w.id, termVariants(w.term)]));
    // Уточнение в скобках: «base (of a triangle)» и «base (of a power)» — это РАЗНЫЕ слова,
    // хотя без скобок оба превращаются в «base». Если скобки есть у обоих и они разные — не дубликат.
    const parenOf = t => (String(t).match(/\([^)]*\)/g) || []).map(p => p.slice(1, -1).trim().toLowerCase()).join('|');
    const findNear = term => {
      const v = termVariants(term);
      const pa = parenOf(term);
      let best = null, score = 0;
      for (const w of words) {
        const pb = parenOf(w.term);
        if (pa && pb && pa !== pb) continue;
        const n = [...variantsOf.get(w.id)].filter(x => v.has(x)).length;
        if (n > score) { best = w; score = n; }
      }
      return best;
    };

    list.forEach((raw, i) => {
      const where = `запись №${i + 1}`;
      if (!raw || typeof raw !== 'object') { report.errors.push(`${where}: это не объект`); return; }
      const term = String(raw.term ?? '').trim(), translation = String(raw.translation ?? '').trim();
      if (!term || !translation) { report.errors.push(`${where}${term ? ` («${term}»)` : ''}: пустой term или translation — пропущена`); return; }
      const tags = Array.isArray(raw.tags) ? raw.tags.map(String) : raw.tags ? String(raw.tags).split(/[,;|]/) : [];
      const examples = cleanExamples(raw.examples);
      const rec = {
        term, translation, examples, category: normCats(tags.join(', ')),
        definition: String(raw.definition ?? '').trim(), notes: String(raw.notes ?? '').trim(),
        source_url: String(raw.source_url ?? '').trim(),
        alternatives: cleanAlternatives(raw.alternatives || []),
        cloze_parts: cleanClozeParts(raw.cloze_parts),
      };
      const pic = prepareImage(raw.image);
      if (pic && pic.error) report.warnings.push(`«${term}»: картинка не добавлена — ${pic.error}`);
      const rawDiff = String(raw.difficulty ?? '').trim();
      rec.difficulty = normDiff(rawDiff || 'Medium');
      if (rawDiff && !DIFF_ALIASES[rawDiff.toLowerCase()]) report.warnings.push(`«${term}»: неизвестная сложность «${rawDiff}» — поставлено Medium`);

      // ---- дубликат?
      let old = byKey.get(normKey(term)), kind = 'exact';
      if (!old) { old = findNear(term); kind = 'near'; }
      if (old) {
        const changes = [], ch = {};
        const cats = mergeCats(old.category, rec.category);
        if (cats !== old.category) { ch.category = cats; changes.push('темы → ' + cats); }
        for (const [k, label] of [['definition', 'определение'], ['notes', 'заметка'], ['source_url', 'ссылка']]) {
          if (!old[k] && rec[k]) { ch[k] = rec[k]; changes.push('+ ' + label); }
          else if (updateExisting && rec[k] && rec[k] !== old[k]) { ch[k] = rec[k]; changes.push(label + ' обновлено'); }
        }
        if (updateExisting && normKey(old.translation) !== normKey(translation)) { ch.translation = translation; changes.push('перевод обновлён'); }
        if (updateExisting && rawDiff && rec.difficulty !== old.difficulty) { ch.difficulty = rec.difficulty; changes.push('сложность → ' + rec.difficulty); }
        if (rec.cloze_parts && rec.cloze_parts !== (old.cloze_parts || '') && (updateExisting || !old.cloze_parts)) {
          ch.cloze_parts = rec.cloze_parts; changes.push('куски для пропуска');
        }
        const oldAlt = parseJson(old.alternatives, []);
        const newAlt = cleanAlternatives([...oldAlt, ...rec.alternatives]);
        if (newAlt.length > oldAlt.length) {
          ch.alternatives = JSON.stringify(newAlt);
          changes.push('«Тоже верно»: + ' + newAlt.slice(oldAlt.length).join(', '));
        }
        const ex = getExamples(old.id);
        let exAdded = 0, ruAdded = 0;
        for (const e of rec.examples) {
          const same = ex.find(x => normSentence(x.en) === normSentence(e.en));
          if (!same) { ex.push(e); exAdded++; } else if (!same.ru && e.ru) { same.ru = e.ru; ruAdded++; }
        }
        if (exAdded) changes.push(`+ ${exAdded} ${exAdded === 1 ? 'пример' : exAdded < 5 ? 'примера' : 'примеров'}`);
        if (ruAdded) changes.push(`+ перевод к ${ruAdded} примеру`);
        const notes = [];
        if (!updateExisting && normKey(old.translation) !== normKey(translation)) notes.push(`перевод в базе оставлен: «${old.translation}» (в файле: «${translation}»)`);
        const keys = Object.keys(ch);
        if (keys.length) db.run(`UPDATE words SET ${keys.map(k => k + '=?').join(', ')} WHERE id=?`, [...keys.map(k => ch[k]), old.id]);
        if (exAdded || ruAdded) setExamples(old.id, ex);
        Object.assign(old, ch);
        if (pic && !pic.error) {
          if (old.image) notes.push('картинка уже есть — не заменена (заменить можно в форме слова)');
          else {
            if (!dryRun) { old.image = saveImage(old.id, pic.img, pic.meta); }
            else old.image = 'pending';
            changes.push(pic.later ? '+ картинка (будет скачана)' : '+ картинка');
            report.images_added++;
          }
        }
        const item = { term, db_term: old.term, kind, changes, notes };
        (changes.length ? report.merged : report.unchanged).push(item);
        return;
      }

      // ---- новое слово: состояние как у добавленного вручную
      const { lastId } = db.run('INSERT INTO words(term, translation, category, difficulty, definition, notes, source_url, alternatives, added_at) ' +
        'VALUES (?,?,?,?,?,?,?,?,?)',
        [term, translation, rec.category, rec.difficulty, rec.definition, rec.notes, rec.source_url, JSON.stringify(rec.alternatives), now()]);
      setExamples(lastId, rec.examples);
      if (rec.cloze_parts) db.run('UPDATE words SET cloze_parts=? WHERE id=?', [rec.cloze_parts, lastId]);
      let hasPic = false;
      if (pic && !pic.error) {
        if (!dryRun) saveImage(lastId, pic.img, pic.meta);
        hasPic = true;
        report.images_added++;
      }
      const w = db.get('SELECT * FROM words WHERE id=?', [lastId]);
      words.push(w); byKey.set(normKey(term), w); variantsOf.set(lastId, termVariants(term));
      report.added.push({
        term, translation, category: rec.category, difficulty: rec.difficulty,
        examples: rec.examples.length, has_definition: !!rec.definition, has_notes: !!rec.notes, has_image: hasPic,
      });
    });

  }, !dryRun);
  return report;
}

// ---------------------------------------------------------------------
// 6в. ОБНОВЛЕНИЕ ИЗ JSON (кнопка «🔄 Обновить из JSON»)
// ---------------------------------------------------------------------
// Формат файла тот же, что для импорта. Для каждой записи ищется слово с ТЕМ ЖЕ term
// (без учёта регистра и пробелов; «почти дубликаты» здесь не ищутся — только точное совпадение).
//   * найдено → поля translation, definition, examples (в порядке из файла), notes, difficulty,
//     tags, alternatives, image ЗАМЕНЯЮТСЯ значениями из файла;
//       – поле, которого в записи нет, не трогается;
//       – поле с пустым значением ("" или []) очищает его у слова; translation очистить нельзя;
//       – "image": null убирает картинку;
//   * не найдено → слово НЕ создаётся, попадает в отчёт;
//   * прогресс повторений, дата добавления, статистика — не меняются никогда.
// Сначала предпросмотр (было → стало по каждому слову), потом резервная копия и запись.
// Заменённые картинки не удаляются, а переносятся в backups\replaced_images_<дата> — чтобы
// резервная копия базы оставалась полной.

const UPDATE_FIELDS = [
  ['translation', 'перевод'], ['definition', 'определение'], ['examples', 'примеры'], ['notes', 'заметка'],
  ['difficulty', 'сложность'], ['tags', 'темы'], ['alternatives', 'тоже верно'], ['image', 'картинка'],
  ['cloze_parts', 'куски для пропуска'], ['term', 'слово (переименовано)'],
];

async function updateJsonText(text, { dryRun = true, backupDir = null, files = {} } = {}) {
  let data;
  try { data = JSON.parse(String(text).replace(/^﻿/, '')); } catch (e) { throw new ApiError('Файл не похож на JSON: ' + e.message); }
  const list = Array.isArray(data) ? data : data && Array.isArray(data.words) ? data.words : null;
  if (!list) throw new ApiError('В файле нет списка слов (ожидается поле "words")');

  const report = { dry_run: dryRun, total: list.length, changed: [], unchanged: [], not_found: [], errors: [], warnings: [],
    backup: null, moved_images: null };

  // картинки по ссылкам скачиваем заранее (только при настоящей записи)
  const downloaded = new Map();
  if (!dryRun) {
    for (const raw of list) {
      const im = raw && raw.image;
      if (im && im.type === 'url' && im.url && !downloaded.has(im.url)) {
        try { downloaded.set(im.url, await downloadImage(String(im.url))); } catch (e) { downloaded.set(im.url, { error: e.message }); }
      }
    }
  }

  /** Картинка из записи: { img, meta, preview } | { remove: true } | { error } */
  const prepare = im => {
    if (im === null) return { remove: true };
    if (typeof im !== 'object' || !im.type) return { error: 'непонятное поле image' };
    const meta = { alt: im.alt, source_url: im.source_url, author: im.author, license: im.license };
    try {
      let img;
      if (im.type === 'svg') img = checkImage({ mime: 'image/svg+xml', buffer: Buffer.from(String(im.svg ?? ''), 'utf8') });
      else if (im.type === 'data') img = checkImage(parseDataUrl(im.data));
      else if (im.type === 'file') {
        const f = files[im.file] || files[String(im.file || '').split(/[\\/]/).pop()];
        if (!f) return { error: `файл «${im.file}» не выбран вместе с JSON` };
        img = checkImage(parseDataUrl(f));
      } else if (im.type === 'url') {
        if (dryRun) return { img: null, meta, later: im.url, preview: { url: im.url } };
        const d = downloaded.get(im.url);
        if (!d || d.error) return { error: d ? d.error : 'нет ссылки' };
        img = d;
      } else return { error: `неизвестный тип картинки «${im.type}»` };
      const preview = img.mime === 'image/svg+xml' ? { svg: img.buffer.toString('utf8') }
        : { data: `data:${img.mime};base64,${img.buffer.toString('base64')}` };
      return { img, meta, preview };
    } catch (e) { return { error: e.message }; }
  };

  const words = db.all('SELECT * FROM words ORDER BY id');
  const byKey = new Map(words.map(w => [normKey(w.term), w]));
  const seen = new Set();
  const plan = [];   // { w, set: {колонка: значение}, examples, image }

  list.forEach((raw, i) => {
    const where = `запись №${i + 1}`;
    if (!raw || typeof raw !== 'object') { report.errors.push(`${where}: это не объект`); return; }
    const term = String(raw.term ?? '').trim();
    if (!term) { report.errors.push(`${where}: пустой term — пропущена`); return; }
    const key = normKey(term);
    const w = byKey.get(key);
    if (!w) { report.not_found.push(term); return; }
    if (seen.has(key)) report.warnings.push(`«${term}» встречается в файле несколько раз — применена последняя запись`);
    seen.add(key);

    const changes = [], set = {};
    let examples = null, image = null;
    const diff = (field, before, after) => { changes.push({ field, label: UPDATE_FIELDS.find(f => f[0] === field)[1], before, after }); };

    // 1.11.2: "new_term" — переименовать карточку (словарная форма: learned them by heart → learn by heart)
    if ('new_term' in raw) {
      const v = String(raw.new_term ?? '').trim();
      const other = v && byKey.get(normKey(v));
      if (!v) report.warnings.push(`«${term}»: пустой new_term — слово не переименовано`);
      else if (other && other.id !== w.id) report.warnings.push(`«${term}»: «${v}» уже есть в карточках — не переименовано`);
      else if (v !== w.term) { set.term = v; diff('term', w.term, v); }
    }
    if ('translation' in raw) {
      const v = String(raw.translation ?? '').trim();
      if (!v) report.warnings.push(`«${term}»: пустой translation — перевод не изменён`);
      else if (v !== w.translation) { set.translation = v; diff('translation', w.translation, v); }
    }
    for (const k of ['definition', 'notes']) {
      if (!(k in raw)) continue;
      const v = String(raw[k] ?? '').trim();
      if (v !== (w[k] || '')) { set[k] = v; diff(k, w[k] || '', v); }
    }
    if ('difficulty' in raw) {
      const rawDiff = String(raw.difficulty ?? '').trim();
      if (!DIFF_ALIASES[rawDiff.toLowerCase()]) report.warnings.push(`«${term}»: неизвестная сложность «${rawDiff}» — не изменена`);
      else if (normDiff(rawDiff) !== w.difficulty) { set.difficulty = normDiff(rawDiff); diff('difficulty', w.difficulty, set.difficulty); }
    }
    if ('tags' in raw) {
      const tags = Array.isArray(raw.tags) ? raw.tags.map(String) : raw.tags ? String(raw.tags).split(/[,;|]/) : [];
      const v = normCats(tags.join(', '));
      if (v !== w.category) { set.category = v; diff('tags', w.category, v); }
    }
    if ('alternatives' in raw) {
      const before = parseJson(w.alternatives, []), after = cleanAlternatives(raw.alternatives || []);
      if (JSON.stringify(before) !== JSON.stringify(after)) { set.alternatives = JSON.stringify(after); diff('alternatives', before, after); }
    }
    if ('cloze_parts' in raw) {
      const v = cleanClozeParts(raw.cloze_parts);
      if (v !== (w.cloze_parts || '')) { set.cloze_parts = v; diff('cloze_parts', w.cloze_parts || '', v); }
    }
    if ('examples' in raw) {
      const before = getExamples(w.id), after = cleanExamples(raw.examples);
      const same = before.length === after.length && before.every((e, j) => e.en === after[j].en && e.ru === after[j].ru);
      if (!same) { examples = after; diff('examples', before, after); }
    }
    if ('image' in raw) {
      const p = prepare(raw.image);
      if (p.error) report.warnings.push(`«${term}»: картинка не изменена — ${p.error}`);
      else if (p.remove) { if (w.image) { image = p; diff('image', imagesUrl() + encodeURIComponent(w.image), null); } }
      else {
        let same = false;
        if (w.image && p.img) {
          try { same = fs.readFileSync(path.join(IMAGES_DIR, w.image)).equals(p.img.buffer); } catch (_) { same = false; }
        }
        const metaSame = JSON.stringify(parseJson(w.image_meta, {})) === JSON.stringify(Object.fromEntries(
          ['alt', 'source_url', 'author', 'license'].filter(k => p.meta[k]).map(k => [k, String(p.meta[k]).trim()])));
        if (!same || !metaSame) {
          image = p;
          diff('image', w.image ? imagesUrl() + encodeURIComponent(w.image) : null,
            same ? { same: true, alt: p.meta.alt || '' } : { ...p.preview, alt: p.meta.alt || '' });
        }
      }
    }
    if (changes.length) {
      report.changed.push({ term, db_term: w.term, id: w.id, changes });
      plan.push({ w, set, examples, image });
    } else report.unchanged.push(term);
  });

  if (dryRun || !plan.length) return report;

  // ---- запись: резервная копия → транзакция → перенос старых картинок
  if (backupDir) report.backup = backupDb(backupDir, 'before_json_update');
  const stamp = path.basename(report.backup || `x_${Date.now()}`).replace(/^vocab_|\.db$/g, '');
  const movedDir = path.join(backupDir || path.join(IMAGES_DIR, '..'), `replaced_images_${stamp}`);
  const oldFiles = [], newFiles = [];
  try {
    db.tx(() => {
    for (const { w, set, examples, image } of plan) {
      const keys = Object.keys(set);
      if (keys.length) db.run(`UPDATE words SET ${keys.map(k => k + '=?').join(', ')} WHERE id=?`, [...keys.map(k => set[k]), w.id]);
      if (examples) setExamples(w.id, examples);
      if (image) {
        if (w.image) oldFiles.push(w.image);
        if (image.remove) db.run("UPDATE words SET image='', image_meta='' WHERE id=?", [w.id]);
        else {
          fs.mkdirSync(IMAGES_DIR, { recursive: true });
          const name = `w${w.id}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}${IMG_EXT[image.img.mime]}`;
          fs.writeFileSync(path.join(IMAGES_DIR, name), image.img.buffer);
          newFiles.push(name);
          const m = {};
          for (const k of ['alt', 'source_url', 'author', 'license']) if (image.meta[k]) m[k] = String(image.meta[k]).trim();
          db.run('UPDATE words SET image=?, image_meta=? WHERE id=?', [name, JSON.stringify(m), w.id]);
        }
      }
    }
    });
  } catch (e) {
    for (const n of newFiles) { try { fs.unlinkSync(path.join(IMAGES_DIR, n)); } catch (_) { /* нет — и ладно */ } }
    throw e;
  }
  // старые картинки — в папку рядом с резервной копией (не удаляем)
  if (oldFiles.length) {
    fs.mkdirSync(movedDir, { recursive: true });
    for (const n of oldFiles) {
      try { fs.renameSync(path.join(IMAGES_DIR, n), path.join(movedDir, n)); } catch (_) { /* файла уже нет */ }
    }
    report.moved_images = movedDir;
  }
  return report;
}

/** Экспорт всего словаря в тот же JSON-формат (можно хранить как резерв или переносить). */
function exportJson() {
  const words = attachExamples(db.all('SELECT * FROM words ORDER BY id'));
  const out = words.map(w => {
    const rec = {
      term: w.term, translation: w.translation, definition: w.definition || '', examples: w.examples,
      notes: w.notes || '', difficulty: w.difficulty, tags: w.category ? w.category.split(', ') : [], source_url: w.source_url || '',
      alternatives: parseJson(w.alternatives, []),
    };
    if (w.cloze_parts) rec.cloze_parts = w.cloze_parts;
    if (w.image && IMAGES_DIR) {
      try {
        const buf = fs.readFileSync(path.join(IMAGES_DIR, w.image));
        const meta = parseJson(w.image_meta, {});
        const ext = path.extname(w.image).toLowerCase();
        const mime = Object.keys(IMG_EXT).find(k => IMG_EXT[k] === ext);
        rec.image = ext === '.svg'
          ? { type: 'svg', svg: buf.toString('utf8'), ...meta }
          : { type: 'data', data: `data:${mime};base64,${buf.toString('base64')}`, ...meta };
      } catch (_) { /* файл пропал — экспортируем без картинки */ }
    }
    return rec;
  });
  return Buffer.from(JSON.stringify({ source: `MathVocab export ${today()}`, count: out.length, words: out }, null, 2), 'utf8');
}

// =====================================================================
// 7. РЕЗЕРВНЫЕ КОПИИ
// =====================================================================

function backupDb(backupDir, tag = 'auto') {
  db.save();
  if (!fs.existsSync(db.file)) return null;
  fs.mkdirSync(backupDir, { recursive: true });
  const d = clock();
  const stamp = `${fmtDate(d)}_${pad(d.getHours())}${pad(d.getMinutes())}${pad(d.getSeconds())}`;
  const dst = path.join(backupDir, `vocab_${stamp}_${tag}.db`);
  fs.copyFileSync(db.file, dst);
  const files = fs.readdirSync(backupDir).filter(n => /^vocab_.*\.db$/.test(n)).sort();
  for (const old of files.slice(0, Math.max(0, files.length - MAX_BACKUPS))) {
    try { fs.unlinkSync(path.join(backupDir, old)); } catch (_) { /* не важно */ }
  }
  return dst;
}

/** Раз в день при запуске делаем копию базы — на всякий случай. */
function autoBackup(backupDir) {
  try {
    if (fs.existsSync(backupDir) && fs.readdirSync(backupDir).some(n => n.startsWith(`vocab_${today()}_`))) return;
    backupDb(backupDir, 'auto');
  } catch (e) { console.error('Не удалось сделать резервную копию', e); }
}

// =====================================================================
// 7a. КУРС АНГЛИЙСКОГО (только в базе english.db)
// =====================================================================
// Сами уроки лежат в static/course/*.json. Здесь хранятся только результаты:
//   en_lessons — лучший и последний результат по каждому уроку;
//   en_topics  — сколько заданий по каждой грамматической теме сделано и сколько верно
//                (по этой статистике видно слабые темы).
const COURSE_SCHEMA = `
CREATE TABLE IF NOT EXISTS en_lessons (
  lesson_id   TEXT PRIMARY KEY,
  attempts    INTEGER NOT NULL DEFAULT 0,
  best_score  INTEGER NOT NULL DEFAULT 0,
  last_score  INTEGER NOT NULL DEFAULT 0,
  total       INTEGER NOT NULL DEFAULT 0,
  first_done  TEXT,
  last_done   TEXT,
  data        TEXT NOT NULL DEFAULT '{}'
);
CREATE TABLE IF NOT EXISTS en_topics (
  id      INTEGER PRIMARY KEY AUTOINCREMENT,
  topic   TEXT NOT NULL,
  day     TEXT NOT NULL,
  lesson_id TEXT NOT NULL DEFAULT '',
  correct INTEGER NOT NULL DEFAULT 0,
  total   INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS idx_en_topics ON en_topics(topic);
CREATE TABLE IF NOT EXISTS en_reading (
  article_id TEXT PRIMARY KEY,
  topic      TEXT NOT NULL DEFAULT '',
  done_at    TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS en_irregular (
  verb_id   TEXT PRIMARY KEY,
  interval  REAL NOT NULL DEFAULT 0,
  ease      REAL NOT NULL DEFAULT 2.5,
  due_date  TEXT,
  streak    INTEGER NOT NULL DEFAULT 0,
  reps      INTEGER NOT NULL DEFAULT 0,
  lapses    INTEGER NOT NULL DEFAULT 0,
  err_open  INTEGER NOT NULL DEFAULT 0,
  err_info  TEXT NOT NULL DEFAULT '',
  first_at  TEXT NOT NULL,
  last_at   TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS en_patterns (
  item_id   TEXT PRIMARY KEY,
  interval  REAL NOT NULL DEFAULT 0,
  ease      REAL NOT NULL DEFAULT 2.5,
  due_date  TEXT,
  streak    INTEGER NOT NULL DEFAULT 0,
  reps      INTEGER NOT NULL DEFAULT 0,
  lapses    INTEGER NOT NULL DEFAULT 0,
  err_open  INTEGER NOT NULL DEFAULT 0,
  err_info  TEXT NOT NULL DEFAULT '',
  first_at  TEXT NOT NULL,
  last_at   TEXT NOT NULL
);
`;

function courseProgress() {
  const lessons = {};
  for (const r of db.all('SELECT * FROM en_lessons')) lessons[r.lesson_id] = { ...r, data: parseJson(r.data, {}) };
  // по темам: всё время и последние 30 дней
  const since = daysFromToday(-29);
  const topics = db.all('SELECT topic, SUM(correct) AS correct, SUM(total) AS total, ' +
    'SUM(CASE WHEN day >= ? THEN correct ELSE 0 END) AS c30, SUM(CASE WHEN day >= ? THEN total ELSE 0 END) AS t30, ' +
    'MAX(day) AS last_day FROM en_topics GROUP BY topic ORDER BY topic', [since, since]);
  // 1.9.2: процент по теме — по последним 20 ответам (а не за всё время), чтобы было видно текущий уровень
  // и до 100 % можно было подняться. Записи en_topics — пачки (урок/тренировка), берём с конца.
  const RECENT = 20;
  const rows = db.all('SELECT topic, correct, total FROM en_topics WHERE total > 0 ORDER BY id DESC');
  const recent = {};
  for (const r of rows) {
    const x = recent[r.topic] || (recent[r.topic] = { c: 0, n: 0 });
    if (x.n >= RECENT) continue;
    const take = Math.min(RECENT - x.n, r.total);
    x.c += r.correct * take / r.total; x.n += take;
  }
  for (const t of topics) {
    t.all_correct = t.correct; t.all_total = t.total;
    const x = recent[t.topic];
    if (x) { t.correct = Math.round(x.c); t.total = x.n; }
  }
  const week = db.all("SELECT DISTINCT day FROM sessions WHERE mode='course' AND finished_at IS NOT NULL AND day >= ?",
    [daysFromToday(-6)]).length;
  return { lessons, topics, lessons_last7: week, today: today() };
}

function courseResult(body) {
  const id = String(body.lesson_id || '').trim();
  if (!/^[\w.-]{1,40}$/.test(id)) throw new ApiError('Неверный номер урока');
  const total = Math.max(0, parseInt(body.total, 10) || 0);
  const score = Math.max(0, Math.min(total, parseInt(body.score, 10) || 0));
  const data = JSON.stringify(body.data && typeof body.data === 'object' ? body.data : {}).slice(0, 200000);
  const old = db.get('SELECT * FROM en_lessons WHERE lesson_id=?', [id]);
  if (old) {
    db.run('UPDATE en_lessons SET attempts=attempts+1, best_score=MAX(best_score, ?), last_score=?, total=?, last_done=?, data=? WHERE lesson_id=?',
      [score, score, total, now(), data, id]);
  } else {
    db.run('INSERT INTO en_lessons(lesson_id, attempts, best_score, last_score, total, first_done, last_done, data) VALUES (?,?,?,?,?,?,?,?)',
      [id, 1, score, score, total, now(), now(), data]);
  }
  const topics = body.topics && typeof body.topics === 'object' ? body.topics : {};
  for (const [t, v] of Object.entries(topics)) {
    const c = Math.max(0, parseInt(v && v[0], 10) || 0), n = Math.max(0, parseInt(v && v[1], 10) || 0);
    if (n && /^[\w:.-]{1,60}$/.test(t)) db.run('INSERT INTO en_topics(topic, day, lesson_id, correct, total) VALUES (?,?,?,?,?)', [t, today(), id, Math.min(c, n), n]);
  }
  // Очки и серия дней: урок считается как завершённая сессия.
  // 15 за урок + 1 за каждое верное задание (+10, если урок пройден впервые).
  const xp = total ? 15 + score + (old ? 0 : 10) : 0;
  const xpBefore = xpTotal();
  if (total) {
    db.run('INSERT INTO sessions(started_at, finished_at, day, mode, scope, total, correct_first, xp, perfect, learned_after) VALUES (?,?,?,?,?,?,?,?,?,?)',
      [body.started_at || now(), now(), today(), 'course', id, total, score, xp, score === total ? 1 : 0, countLearned(getSettings())]);
  }
  const newAch = checkAchievements(getSettings());
  return { ok: true, xp, xp_before: xpBefore, xp_after: xpBefore + xp, first_time: !old, streak: streakInfo().streak, new_achievements: newAch,
    rank_before: rankInfo(xpBefore), rank_after: rankInfo(xpBefore + xp) };
}

/**
 * 1.9.0: «Работа над ошибками» — дополнительная тренировка по темам.
 * Не урок программы: в en_lessons не пишется, но статистика тем и очки учитываются
 * (5 за тренировку + 1 за верное), в серию дней тоже идёт.
 */
function coursePractice(body) {
  const total = Math.max(0, Math.min(200, parseInt(body.total, 10) || 0));
  const score = Math.max(0, Math.min(total, parseInt(body.score, 10) || 0));
  const topics = body.topics && typeof body.topics === 'object' ? body.topics : {};
  for (const [t, v] of Object.entries(topics)) {
    const c = Math.max(0, parseInt(v && v[0], 10) || 0), n = Math.max(0, parseInt(v && v[1], 10) || 0);
    if (n && /^[\w:.-]{1,60}$/.test(t)) db.run('INSERT INTO en_topics(topic, day, lesson_id, correct, total) VALUES (?,?,?,?,?)', [t, today(), 'practice', Math.min(c, n), n]);
  }
  const xp = total ? 5 + score : 0;
  const xpBefore = xpTotal();
  if (total) {
    db.run('INSERT INTO sessions(started_at, finished_at, day, mode, scope, total, correct_first, xp, perfect, learned_after) VALUES (?,?,?,?,?,?,?,?,?,?)',
      [body.started_at || now(), now(), today(), 'course_practice', 'practice', total, score, xp, score === total ? 1 : 0, countLearned(getSettings())]);
  }
  const newAch = checkAchievements(getSettings());
  return { ok: true, xp, xp_after: xpBefore + xp, streak: streakInfo().streak, new_achievements: newAch };
}

/** «Чтение»: отметить статьи прочитанными (items: [{id, topic}]) — для достижений. */
function readingDone(body) {
  const items = Array.isArray(body.items) ? body.items.slice(0, 500) : [];
  for (const it of items) {
    const id = String((it && it.id) || ''), topic = String((it && it.topic) || '').slice(0, 60);
    if (/^[\w.-]{1,80}$/.test(id)) db.run('INSERT OR IGNORE INTO en_reading(article_id, topic, done_at) VALUES (?,?,?)', [id, topic, now()]);
  }
  return { ok: true, new_achievements: checkAchievements(getSettings()) };
}

// ---------------------------------------------------------------------
// 1.11.0: «Неправильные глаголы» — интервальное повторение по каждому глаголу (как у слов):
//   верно: интервал 1 → 3 → ×ease; ошибка: интервал 0 (снова «на сегодня»), ease −0.2, серия 0,
//   ошибка открыта (err_open) до следующего верного ответа — так глагол попадает в «Работу над ошибками».
//   Выучен: серия ≥ learned_streak и интервал ≥ learned_interval (те же настройки, что у слов).
// ---------------------------------------------------------------------
function irregularState() {
  const s = getSettings();
  const verbs = {};
  for (const r of db.all('SELECT * FROM en_irregular')) {
    r.learned = r.streak >= Number(s.learned_streak) && r.interval >= Number(s.learned_interval);
    verbs[r.verb_id] = r;
  }
  return { today: today(), verbs };
}
function irregularAnswer(body) {
  const id = String(body.id || '');
  if (!/^[a-z]{1,20}$/.test(id)) throw new ApiError('Неизвестный глагол');
  const ok = !!body.ok;
  const info = String(body.info || '').slice(0, 120);
  const r = db.get('SELECT * FROM en_irregular WHERE verb_id=?', [id]);
  if (!r) db.run('INSERT INTO en_irregular(verb_id, first_at, last_at) VALUES (?,?,?)', [id, now(), now()]);
  const w = r || { interval: 0, ease: 2.5, streak: 0, reps: 0, lapses: 0 };
  let iv = Number(w.interval), ease = Number(w.ease), streak = Number(w.streak);
  if (ok) {
    // повтор раньше срока (свободная тренировка) интервал не растит — только серию не сбрасывает
    const early = r && r.due_date && r.due_date > today() && !body.force;
    if (!early) { iv = iv < 1 ? 1 : iv < 3 ? 3 : Math.round(iv * ease * 100) / 100; streak += 1; }
    db.run('UPDATE en_irregular SET interval=?, streak=?, reps=reps+1, err_open=0, due_date=?, last_at=? WHERE verb_id=?',
      [iv, streak, early ? r.due_date : daysFromToday(Math.round(iv)), now(), id]);
  } else {
    db.run('UPDATE en_irregular SET interval=0, ease=?, streak=0, reps=reps+1, lapses=lapses+1, err_open=1, err_info=?, due_date=?, last_at=? WHERE verb_id=?',
      [Math.round(Math.max(1.3, ease - 0.2) * 100) / 100, info, today(), now(), id]);
  }
  return { ok: true, verb: db.get('SELECT * FROM en_irregular WHERE verb_id=?', [id]) };
}
function irregularDone(body) {
  const total = Math.max(0, Math.min(300, parseInt(body.total, 10) || 0));
  const score = Math.max(0, Math.min(total, parseInt(body.score, 10) || 0));
  const xp = total ? 5 + score : 0;
  const xpBefore = xpTotal();
  if (total) {
    db.run('INSERT INTO sessions(started_at, finished_at, day, mode, scope, total, correct_first, xp, perfect, learned_after) VALUES (?,?,?,?,?,?,?,?,?,?)',
      [body.started_at || now(), now(), today(), 'irregular', String(body.scope || '').slice(0, 20), total, score, xp, score === total ? 1 : 0, countLearned(getSettings())]);
  }
  return { ok: true, xp, xp_after: xpBefore + xp, streak: streakInfo().streak, new_achievements: checkAchievements(getSettings()) };
}

// ---------------------------------------------------------------------
// 1.16.0: тренажёр «Герундий, инфинитив и предлоги» (static/patterns.js) — то же интервальное повторение,
//   что у «Глаголов», только по конструкциям (enjoy + -ing, depend on, interested in…). Таблица en_patterns.
// ---------------------------------------------------------------------
function patternsState() {
  const s = getSettings();
  const items = {};
  for (const r of db.all('SELECT * FROM en_patterns')) {
    r.learned = r.streak >= Number(s.learned_streak) && r.interval >= Number(s.learned_interval);
    items[r.item_id] = r;
  }
  return { today: today(), items };
}
function patternsAnswer(body) {
  const id = String(body.id || '');
  if (!/^[a-z0-9_]{1,40}$/.test(id)) throw new ApiError('Неизвестная конструкция');
  const ok = !!body.ok;
  const info = String(body.info || '').slice(0, 160);
  const r = db.get('SELECT * FROM en_patterns WHERE item_id=?', [id]);
  if (!r) db.run('INSERT INTO en_patterns(item_id, first_at, last_at) VALUES (?,?,?)', [id, now(), now()]);
  const w = r || { interval: 0, ease: 2.5, streak: 0 };
  let iv = Number(w.interval), ease = Number(w.ease), streak = Number(w.streak);
  if (ok) {
    const early = r && r.due_date && r.due_date > today() && !body.force;   // повтор раньше срока интервал не растит
    if (!early) { iv = iv < 1 ? 1 : iv < 3 ? 3 : Math.round(iv * ease * 100) / 100; streak += 1; }
    db.run('UPDATE en_patterns SET interval=?, streak=?, reps=reps+1, err_open=0, due_date=?, last_at=? WHERE item_id=?',
      [iv, streak, early ? r.due_date : daysFromToday(Math.round(iv)), now(), id]);
  } else {
    db.run('UPDATE en_patterns SET interval=0, ease=?, streak=0, reps=reps+1, lapses=lapses+1, err_open=1, err_info=?, due_date=?, last_at=? WHERE item_id=?',
      [Math.round(Math.max(1.3, ease - 0.2) * 100) / 100, info, today(), now(), id]);
  }
  return { ok: true, item: db.get('SELECT * FROM en_patterns WHERE item_id=?', [id]) };
}
function patternsDone(body) {
  const total = Math.max(0, Math.min(300, parseInt(body.total, 10) || 0));
  const score = Math.max(0, Math.min(total, parseInt(body.score, 10) || 0));
  const xp = total ? 5 + score : 0;
  const xpBefore = xpTotal();
  if (total) {
    db.run('INSERT INTO sessions(started_at, finished_at, day, mode, scope, total, correct_first, xp, perfect, learned_after) VALUES (?,?,?,?,?,?,?,?,?,?)',
      [body.started_at || now(), now(), today(), 'patterns', String(body.scope || '').slice(0, 20), total, score, xp, score === total ? 1 : 0, countLearned(getSettings())]);
  }
  return { ok: true, xp, xp_after: xpBefore + xp, streak: streakInfo().streak, new_achievements: checkAchievements(getSettings()) };
}

function courseReset(body) {
  const id = String(body.lesson_id || '');
  if (id === '*') { db.run('DELETE FROM en_lessons'); db.run('DELETE FROM en_topics'); }
  else { db.run('DELETE FROM en_lessons WHERE lesson_id=?', [id]); db.run('DELETE FROM en_topics WHERE lesson_id=?', [id]); }
  return { ok: true };
}

// =====================================================================
// 8. HTTP-СЕРВЕР (API для интерфейса)
// =====================================================================

const CONTENT_TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.png': 'image/png', '.ico': 'image/x-icon', '.svg': 'image/svg+xml',
  '.jpg': 'image/jpeg', '.gif': 'image/gif', '.webp': 'image/webp',
};

/** Картинки слов: /images/<имя файла> из папки images. */
function serveImage(res, pathname) {
  const en = pathname.startsWith('/images-en/');
  const dir = en ? DECKS.en && DECKS.en.images : DECKS.math && DECKS.math.images;
  const name = decodeURIComponent(pathname.slice(en ? '/images-en/'.length : '/images/'.length));
  if (!dir || !/^[\w.-]+$/.test(name)) return send(res, 404, Buffer.from('Not found'), 'text/plain');
  fs.readFile(path.join(dir, name), (err, data) => {
    if (err) return send(res, 404, Buffer.from('Not found'), 'text/plain');
    send(res, 200, data, CONTENT_TYPES[path.extname(name).toLowerCase()] || 'application/octet-stream',
      { 'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'", 'X-Content-Type-Options': 'nosniff' });
  });
}

/** Все команды интерфейса. Возвращает { json } или { csv, name }. */
function route(method, pathname, query, body, ctx) {
  const s = getSettings();
  const m = pathname.match(/^\/api\/words\/(\d+)(\/reset|\/alternatives)?$/);
  const is = (p, meth) => pathname === p && method === meth;

  if (pathname === '/api/ping') return { json: { app: 'mathvocab', deck: CUR_DECK } };
  // 1.8.3: проверка предложений через Claude (ключ хранится вне базы, см. ai.js)
  if (pathname.startsWith('/api/ai/')) {
    if (is('/api/ai/status', 'GET')) return { json: AI.status(today()) };
    if (is('/api/ai/options', 'POST')) { AI.setOptions(body); return { json: AI.status(today()) }; }
    if (is('/api/ai/key', 'POST')) {
      if (AI.status(today()).server_keys) throw new ApiError('В веб-версии ключи меняются в секретах Cloudflare, а не здесь.');
      const key = String(body.key || '').trim();
      const pv = AI.status(today()).provider;
      if (!key) { AI.setKey(null); return { json: AI.status(today()) }; }
      if (pv === 'claude' && !/^sk-ant-[\w-]{20,}$/.test(key)) throw new ApiError('Это не похоже на ключ Claude API (он начинается с sk-ant-).');
      if (pv === 'gemini' && !/^[\w.-]{20,200}$/.test(key)) throw new ApiError('Это не похоже на ключ Gemini API (обычно начинается с AIza…).');
      if (pv === 'groq' && !/^gsk_[\w-]{20,200}$/.test(key)) throw new ApiError('Это не похоже на ключ Groq (он начинается с gsk_).');
      return AI.testKey(key).then(() => { AI.setKey(key); return { json: AI.status(today()) }; },
        e => { throw new ApiError(AI.explain(e)); });
    }
    if (is('/api/ai/check', 'POST')) {
      return AI.check(body, today()).then(r => ({ json: r }), e => { throw new ApiError(e.message); });
    }
    // 1.9.0: перевод и письмо в уроках курса
    if (is('/api/ai/task', 'POST')) {
      return AI.checkTask(body, today()).then(r => ({ json: r }), e => { throw new ApiError(e.message); });
    }
    // 1.9.6: перевод выделенного в «Чтении» слова/фразы
    if (is('/api/ai/lookup', 'POST')) {
      return AI.lookup(body, today()).then(r => ({ json: r }), e => { throw new ApiError(e.message); });
    }
  }
  if (pathname.startsWith('/api/course/')) {
    if (CUR_DECK !== 'en') throw new ApiError('Курс есть только в разделе «Английский»');
    if (is('/api/course/progress', 'GET')) return { json: courseProgress() };
    if (is('/api/course/result', 'POST')) return { json: courseResult(body) };
    if (is('/api/course/reset', 'POST')) return { json: courseReset(body) };
    if (is('/api/course/reading-done', 'POST')) return { json: readingDone(body) };
    if (is('/api/course/practice', 'POST')) return { json: coursePractice(body) };
    if (is('/api/course/irregular', 'GET')) return { json: irregularState() };
    if (is('/api/course/irregular/answer', 'POST')) return { json: irregularAnswer(body) };
    if (is('/api/course/irregular/done', 'POST')) return { json: irregularDone(body) };
    if (is('/api/course/irregular/reset', 'POST')) { db.run('DELETE FROM en_irregular'); return { json: { ok: true } }; }
    if (is('/api/course/patterns', 'GET')) return { json: patternsState() };   // 1.16.0
    if (is('/api/course/patterns/answer', 'POST')) return { json: patternsAnswer(body) };
    if (is('/api/course/patterns/done', 'POST')) return { json: patternsDone(body) };
    if (is('/api/course/patterns/reset', 'POST')) { db.run('DELETE FROM en_patterns'); return { json: { ok: true } }; }
  }
  if (is('/api/home', 'GET')) return { json: homeData() };
  if (is('/api/stats', 'GET')) {
    const d = parseInt(query.get('days') ?? '30', 10);
    return { json: statsData(d >= 0 && d <= 3650 ? d : 30) };
  }
  if (is('/api/activity', 'POST')) return { json: saveActivity(body) };   // 1.18.0
  if (is('/api/settings', 'GET')) return { json: { settings: s, db_path: db.file, backup_dir: ctx.backupDir } };
  if (is('/api/settings', 'POST')) {
    for (let [k, v] of Object.entries(body)) {
      if (!(k in DEFAULT_SETTINGS)) continue;
      if (typeof DEFAULT_SETTINGS[k] === 'number') v = Math.max(1, Math.min(1000, parseInt(v, 10) || 1));
      else if (SETTING_CHOICES[k] && !SETTING_CHOICES[k].includes(v)) continue;
      const target = SHARED_SETTINGS.includes(k) && DECKS.math ? DECKS.math.db : db;
      target.run('INSERT OR REPLACE INTO settings(key, value) VALUES (?,?)', [k, JSON.stringify(v)]);
    }
    return { json: { ok: true, settings: getSettings() } };
  }
  if (is('/api/words', 'GET')) return { json: { words: attachExamples(db.all('SELECT * FROM words ORDER BY id DESC').map(w => wordDict(w, s))) } };
  if (is('/api/words', 'POST')) return { json: addWord(body) };
  if (m && method === 'PUT' && !m[2]) return { json: updateWord(Number(m[1]), body) };
  if (m && method === 'POST' && m[2] === '/reset') return { json: resetWord(Number(m[1])) };
  if (m && method === 'POST' && m[2] === '/alternatives') return { json: addAlternative(Number(m[1]), body.add) };
  if (m && method === 'DELETE' && !m[2]) {
    removeImage(Number(m[1]));
    db.run('DELETE FROM words WHERE id=?', [Number(m[1])]);
    db.run('DELETE FROM examples WHERE word_id=?', [Number(m[1])]);
    return { json: { ok: true } };
  }
  if (is('/api/session/start', 'POST')) return { json: startSession(body) };
  if (is('/api/answer', 'POST')) return { json: applyAnswer(body) };
  if (is('/api/session/finish', 'POST')) return { json: finishSession(body) };
  if (is('/api/import', 'POST')) return { json: importCsvBuffer(Buffer.from(body.data || '', 'base64'), !!body.update_existing) };
  if (is('/api/update-json', 'POST')) {
    return updateJsonText(body.text || '', { dryRun: body.dry_run !== false, backupDir: ctx.backupDir, files: body.files || {} })
      .then(json => ({ json }));
  }
  if (is('/api/import-json', 'POST')) {
    return importJsonText(body.text || '', {
      dryRun: body.dry_run !== false, backupDir: ctx.backupDir, files: body.files || {}, updateExisting: !!body.update_existing,
    }).then(json => ({ json }));
  }
  if (is('/api/export-json', 'GET')) return { file: exportJson(), type: 'application/json; charset=utf-8', name: `${CUR_DECK === 'en' ? 'english' : 'mathvocab'}_${today()}.json` };
  if (is('/api/export', 'GET')) {
    const full = query.get('full') === '1';
    return { csv: exportCsv(full), name: `${CUR_DECK === 'en' ? 'english' : 'mathvocab'}_${full ? 'full_' : ''}${today()}.csv` };
  }
  if (is('/api/backup', 'POST')) return { json: { ok: true, path: backupDb(ctx.backupDir, 'manual') } };
  if (is('/api/open-folder', 'POST')) {
    if (ctx.openFolder) { ctx.openFolder(); return { json: { ok: true } }; }
    throw new ApiError('Папка с данными: ' + ctx.dataDir);
  }
  throw new ApiError('Неизвестная команда: ' + pathname);
}

function send(res, code, data, type, extra = {}) {
  res.writeHead(code, { 'Content-Type': type, 'Content-Length': data.length, 'Cache-Control': 'no-store', ...extra });
  res.end(data);
}
const sendJson = (res, obj, code = 200) => send(res, code, Buffer.from(JSON.stringify(obj), 'utf8'), 'application/json; charset=utf-8');

// Записанный голос: .ogg лежат в нескольких файлах pack0.bin, pack1.bin… (оглавление pack.json,
// список ключей index.json). В установленной программе — в папке resources\audio рядом с app.asar,
// при запуске из исходников — в static/audio.
let AUDIO_PACK = null;
function audioDir(staticDir) {
  const cands = [process.resourcesPath && path.join(process.resourcesPath, 'audio'), path.join(staticDir, 'audio')].filter(Boolean);
  return cands.find(d => fs.existsSync(path.join(d, 'pack.json'))) || null;
}
function serveAudio(res, key, staticDir) {
  try {
    if (!AUDIO_PACK) {
      const dir = audioDir(staticDir);
      AUDIO_PACK = { dir, index: dir ? JSON.parse(fs.readFileSync(path.join(dir, 'pack.json'), 'utf8')) : {}, data: {} };
    }
    if (key === 'index') {
      return send(res, 200, Buffer.from(JSON.stringify(Object.keys(AUDIO_PACK.index))), 'application/json; charset=utf-8');
    }
    const e = AUDIO_PACK.index[key];
    if (!e) return send(res, 404, Buffer.from('Not found'), 'text/plain');
    const [n, off, len] = e;
    const buf = AUDIO_PACK.data[n] || (AUDIO_PACK.data[n] = fs.readFileSync(path.join(AUDIO_PACK.dir, `pack${n}.bin`)));
    send(res, 200, buf.subarray(off, off + len), 'audio/ogg', { 'Cache-Control': 'max-age=86400' });
  } catch (err) {
    send(res, 404, Buffer.from('Not found'), 'text/plain');
  }
}

/** 1.17.0: карточки, которые приходят вместе с обновлением: static/new_words/<math|en>-*.json (формат импорта).
 *  Каждый файл импортируется один раз (отметка в settings), поэтому удалённая карточка не вернётся. */
async function importBundled(deck, staticDir, backupDir) {
  const dir = path.join(staticDir, 'new_words');
  if (!fs.existsSync(dir)) return;
  for (const f of fs.readdirSync(dir).filter(n => n.startsWith(deck + '-') && n.endsWith('.json')).sort()) {
    const key = 'bundled:' + f;
    if (db.get('SELECT value FROM settings WHERE key=?', [key])) continue;
    try {
      const r = await importJsonText(fs.readFileSync(path.join(dir, f), 'utf8'), { dryRun: false, backupDir });
      db.run('INSERT INTO settings(key, value) VALUES (?, ?)', [key, JSON.stringify(now())]);
      db.save();
      console.log(`Новые карточки ${f}: добавлено ${r.added.length}, дополнено ${r.merged.length}`);
    } catch (e) { console.error(`Не удалось добавить карточки ${f}:`, e); }   // программа всё равно запускается
  }
}

function serveStatic(res, pathname, staticDir) {
  if (pathname === '/' || pathname === '/index.html') pathname = '/static/index.html';
  const am = pathname.match(/^\/static\/audio\/([0-9a-f]{16}|index)\.(ogg|json)$/);
  if (am) return serveAudio(res, am[1], staticDir);
  if (!pathname.startsWith('/static/')) return send(res, 404, Buffer.from('Not found'), 'text/plain');
  const file = path.normalize(path.join(staticDir, decodeURIComponent(pathname.slice('/static/'.length))));
  if (!file.startsWith(path.normalize(staticDir + path.sep))) return send(res, 404, Buffer.from('Not found'), 'text/plain');
  fs.readFile(file, (err, data) => {
    if (err) return send(res, 404, Buffer.from('Not found'), 'text/plain');
    send(res, 200, data, CONTENT_TYPES[path.extname(file)] || 'application/octet-stream');
  });
}

/** Подготовить обе колоды (DECKS уже заполнен): резервная копия, схема, стартовые слова, карточки из обновления. */
async function prepareDecks({ seedFile = null, staticDir }) {
  for (const id of ['en', 'math']) {
    const d = useDeck(id);
    autoBackup(d.backupDir);   // копия делается ДО обновления схемы — на случай, если что-то пойдёт не так
    initDb(id === 'math' ? seedFile : null);
    if (id === 'en') { db.exec(COURSE_SCHEMA); db.save(); }
    try { backfillActivity(); db.save(); } catch (e) { console.error('Не удалось оценить время прошлых занятий', e); }
    await importBundled(id, staticDir, d.backupDir);
  }
}

// Пока идёт долгая операция (импорт с загрузкой картинок) в одной колоде,
// запросы к другой колоде просим подождать — чтобы запись не попала не в ту базу.
let busy = 0, busyDeck = null;

/** Выполнить команду интерфейса. Общая часть для программы на ПК и для веб-версии (web/src/vault.js).
 *  raw — тело запроса строкой. Возвращает { status, json } или { status, file, type, name }. */
async function handleApi({ method, pathname, query, deck, raw, ctx }) {
  try {
    const body = raw ? JSON.parse(raw) : {};
    deck = deck === 'en' ? 'en' : 'math';
    if (busy && busyDeck !== deck) throw new ApiError('Подождите несколько секунд: идёт импорт в другом разделе');
    const d = useDeck(deck);
    let out = route(method, pathname, query, body, { ...ctx, backupDir: d.backupDir, deck });
    if (out && typeof out.then === 'function') {
      busy++; busyDeck = deck;
      try { out = await out; } finally { busy--; if (!busy) busyDeck = null; useDeck(deck); }
    }
    db.save();
    if (out.csv || out.file) return { status: 200, file: out.csv || out.file, type: out.type || 'text/csv; charset=utf-8', name: out.name };
    return { status: 200, json: out.json };
  } catch (e) {
    if (e instanceof ApiError) return { status: 400, json: { error: e.message } };
    console.error(e);
    return { status: 500, json: { error: 'Внутренняя ошибка: ' + e.message } };
  }
}

/**
 * Запуск сервера.
 *   dataDir   — папка с базой (vocab.db) и резервными копиями
 *   seedFile  — стартовые слова (загружаются при самом первом запуске)
 *   staticDir — папка с интерфейсом
 *   openFolder — функция «открыть папку с данными» (её даёт main.js)
 *   port      — 0 = любой свободный порт
 */
async function startServer({ dataDir, seedFile, staticDir, openFolder = null, port = 0, aiFile = null, aiCrypt = null }) {
  fs.mkdirSync(dataDir, { recursive: true });
  AI.init({ file: aiFile || path.join(dataDir, 'claude-ai.json'), crypt: aiCrypt });
  ACH_STATIC = staticDir;
  const ctx = { dataDir, backupDir: path.join(dataDir, 'backups'), openFolder };
  // wasm-файл SQLite читаем сами — так это работает и внутри собранной программы
  const SQL = await initSqlJs({ wasmBinary: fs.readFileSync(require.resolve('sql.js/dist/sql-wasm.wasm')) });
  DECKS.math = { db: new Store(SQL, path.join(dataDir, 'vocab.db')), images: path.join(dataDir, 'images'), backupDir: ctx.backupDir };
  DECKS.en = { db: new Store(SQL, path.join(dataDir, 'english.db')), images: path.join(dataDir, 'images_en'),
    backupDir: path.join(ctx.backupDir, 'english') };
  await prepareDecks({ seedFile, staticDir });
  const server = http.createServer((req, res) => {
    // защита: принимаем запросы только по адресу 127.0.0.1 / localhost
    const host = (req.headers.host || '').split(':')[0];
    if (host !== '127.0.0.1' && host !== 'localhost') return send(res, 403, Buffer.from('Forbidden'), 'text/plain');
    const url = new URL(req.url, 'http://127.0.0.1');
    if (!url.pathname.startsWith('/api/')) {
      if (req.method !== 'GET') return send(res, 405, Buffer.alloc(0), 'text/plain');
      return /^\/images(-en)?\//.test(url.pathname) ? serveImage(res, url.pathname) : serveStatic(res, url.pathname, staticDir);
    }
    // изменяющие запросы принимаем только от нашей страницы (защита от чужих сайтов)
    if (req.method !== 'GET' && req.headers['x-app'] !== 'mathvocab') return send(res, 403, Buffer.from('Forbidden'), 'text/plain');
    const chunks = [];
    let size = 0;
    req.on('data', c => { size += c.length; if (size <= 50 * 1024 * 1024) chunks.push(c); });
    req.on('end', async () => {
      if (size > 50 * 1024 * 1024) return sendJson(res, { error: 'Слишком большой запрос (больше 50 МБ)' }, 400);
      const out = await handleApi({
        method: req.method, pathname: url.pathname, query: url.searchParams, ctx,
        deck: req.headers['x-deck'] || url.searchParams.get('deck'), raw: Buffer.concat(chunks).toString('utf8'),
      });
      if (out.file) return send(res, out.status, out.file, out.type, { 'Content-Disposition': `attachment; filename="${out.name}"` });
      sendJson(res, out.json, out.status);
    });
  });
  await new Promise((resolve, reject) => { server.once('error', reject); server.listen(port, '127.0.0.1', resolve); });
  const url = `http://127.0.0.1:${server.address().port}/`;
  return {
    url, server, dbPath: db.file,
    close() { for (const d of Object.values(DECKS)) { try { d.db.save(); } catch (_) { /* ничего */ } } server.close(); },
  };
}

module.exports = {
  startServer,
  importJsonText: (...a) => importJsonText(...a),
  // веб-версия (web/src/vault.js): та же логика, но база и файлы в облаке
  handleApi, prepareDecks, DECKS, CONTENT_TYPES,
  setClock: f => { clock = f; },
  setStaticDir: d => { ACH_STATIC = d; },
  _test: { setClock: f => { clock = f; }, route: (...a) => route(...a), useDeck: id => useDeck(id), termVariants, sanitizeSvg },
};

// Запуск без Electron — для отладки в браузере:  node server.js
if (require.main === module) {
  startServer({
    dataDir: process.env.MATHVOCAB_DATA || path.join(__dirname, 'data'),
    seedFile: path.join(__dirname, 'seed_words.csv'),
    staticDir: path.join(__dirname, 'static'),
    port: Number(process.env.PORT || 8765),
  }).then(s => console.log('MathVocab работает: ' + s.url + '  (Ctrl+C — выход)'));
}
