import sys,re
p=sys.argv[1]; s=open(p,encoding='utf-8').read()
a=s.index('// Достижения: код, значок, название, описание.'); b=s.index('class ApiError')
NEW_DEF = r'''// Достижения (с версии 1.6.0 — в стиле Steam): картинка static/ach/<code>.jpg (если нет — значок-эмодзи),
// редкость (tier), скрытые (hidden) и раздел (deck: both / math / en).
// Условие: метрика val(m) ≥ goal. m считается в achMetrics(). Коды старых достижений не меняем.
const ACH_COURSE_ALL = [];
for (let w = 1; w <= 40; w++) for (const x of 'abc') ACH_COURSE_ALL.push(`w${String(w).padStart(2, '0')}${x}`);
const ACH_BLOCK1 = ACH_COURSE_ALL.slice(0, 12);
const ACH_LISTEN_MODES = ['listen', 'spell', 'dictation'];
const A = (code, icon, title, desc, tier, deck, goal, val, hidden = false) => ({ code, icon, title, desc, tier, deck, goal, val, hidden });
const ACHIEVEMENTS = [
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

'''
s=s[:a]+NEW_DEF+s[b:]

# checkAchievements
a=s.index('function checkAchievements(s) {'); b=s.index('function statusCounts(s)')
NEW_CHECK = r'''let ACH_STATIC = null;          // папка static (для картинок достижений и списка статей)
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
    perfect10: db.val(`SELECT COUNT(*) FROM sessions WHERE ${fin} AND perfect=1 AND total>=10 AND mode != 'course'`),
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
    diag: 0, lessons: 0, lessonPerfect: 0, block1: 0, courseAll: 0, read: 0, readTopics: 0,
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
    m.diag = done.has('diag') ? 1 : 0;
    m.lessons = ls.filter(r => r.lesson_id !== 'diag').length;
    m.lessonPerfect = ls.some(r => r.lesson_id !== 'diag' && r.total > 0 && r.best_score >= r.total) ? 1 : 0;
    m.block1 = ACH_BLOCK1.filter(x => done.has(x)).length;
    m.courseAll = ACH_COURSE_ALL.filter(x => done.has(x)).length;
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

'''
s=s[:a]+NEW_CHECK+s[b:]
# statsData
old="""  const unlocked = {};
  for (const r of db.all('SELECT code, unlocked_at FROM achievements')) unlocked[r.code] = r.unlocked_at;
  return {"""
assert old in s; s=s.replace(old,"  return {")
old="    achievements: ACHIEVEMENTS.map(([code, icon, title, desc]) => ({ code, icon, title, desc, unlocked_at: unlocked[code] || null })),"
assert old in s; s=s.replace(old,"    achievements: achievementsData(s),")
# course result returns achievements
old="  return { ok: true, xp, xp_before: xpBefore, xp_after: xpBefore + xp, first_time: !old, streak: streakInfo().streak,"
assert old in s; s=s.replace(old,"  const newAch = checkAchievements(getSettings());\n  return { ok: true, xp, xp_before: xpBefore, xp_after: xpBefore + xp, first_time: !old, streak: streakInfo().streak, new_achievements: newAch,")
# reading table
old="CREATE INDEX IF NOT EXISTS idx_en_topics ON en_topics(topic);\n"
assert old in s; s=s.replace(old,old+"CREATE TABLE IF NOT EXISTS en_reading (\n  article_id TEXT PRIMARY KEY,\n  topic      TEXT NOT NULL DEFAULT '',\n  done_at    TEXT NOT NULL\n);\n")
# reading endpoint fn
old="function courseReset(body) {"
s=s.replace(old,'''/** «Чтение»: отметить статьи прочитанными (items: [{id, topic}]) — для достижений. */
function readingDone(body) {
  const items = Array.isArray(body.items) ? body.items.slice(0, 500) : [];
  for (const it of items) {
    const id = String((it && it.id) || ''), topic = String((it && it.topic) || '').slice(0, 60);
    if (/^[\\w.-]{1,80}$/.test(id)) db.run('INSERT OR IGNORE INTO en_reading(article_id, topic, done_at) VALUES (?,?,?)', [id, topic, now()]);
  }
  return { ok: true, new_achievements: checkAchievements(getSettings()) };
}

'''+old,1)
old="    if (is('/api/course/reset', 'POST')) return { json: courseReset(body) };"
assert old in s; s=s.replace(old,old+"\n    if (is('/api/course/reading-done', 'POST')) return { json: readingDone(body) };")
old="  fs.mkdirSync(dataDir, { recursive: true });\n  const ctx"
assert old in s; s=s.replace(old,"  fs.mkdirSync(dataDir, { recursive: true });\n  ACH_STATIC = staticDir;\n  const ctx",1)
open(p,'w',encoding='utf-8').write(s)
print('ok')
