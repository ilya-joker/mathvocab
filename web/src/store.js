/* База одной колоды поверх SQLite Durable Object. Те же методы, что у класса Store в server.js.
   Обе колоды живут в одной базе, поэтому таблицы «Английского» получают приставку en__
   (таблицы курса en_lessons, en_topics… есть только там и остаются как есть). */
const SHARED = 'words|examples|sessions|reviews|settings|achievements|activity';
const AFTER_KEYWORD = new RegExp(`\\b(FROM|JOIN|INTO|UPDATE|TABLE|EXISTS|ON|table_info\\()(\\s*)(${SHARED})\\b`, 'g');
const QUALIFIER = new RegExp(`\\b(${SHARED})\\.`, 'g');

export function deckSql(sql, prefix) {
  if (!prefix) return sql;
  return sql.replace(/--[^\n]*/g, '').split(/('(?:[^']|'')*')/).map((part, i) => (i % 2 ? part
    : part.replace(AFTER_KEYWORD, (_, k, sp, t) => k + sp + prefix + t).replace(QUALIFIER, prefix + '$1.').replace(/\bidx_/g, prefix + 'idx_'))).join('');
}

class Undo extends Error {}

export class CloudStore {
  constructor(storage, prefix, usage) {
    this.storage = storage; this.sql = storage.sql; this.prefix = prefix; this.usage = usage;
    this.file = 'облако Cloudflare'; this.cache = new Map();
  }
  text(sql) {
    let t = this.cache.get(sql);
    if (t === undefined) { t = deckSql(sql, this.prefix); if (this.cache.size < 500) this.cache.set(sql, t); }
    return t;
  }
  all(sql, params = []) {
    const cur = this.sql.exec(this.text(sql), ...params.map(v => (v === undefined ? null : typeof v === 'boolean' ? Number(v) : v)));
    const rows = cur.toArray();
    this.usage.read += cur.rowsRead; this.usage.written += cur.rowsWritten;
    return rows;
  }
  get(sql, params = []) { return this.all(sql, params)[0]; }
  val(sql, params = []) { const r = this.get(sql, params); return r ? Object.values(r)[0] : undefined; }
  run(sql, params = []) { this.all(sql, params); return { lastId: this.val('SELECT last_insert_rowid() AS id') }; }
  exec(sql) { this.all(sql); }
  tx(fn, keep = true) {
    let r;
    try { this.storage.transactionSync(() => { r = fn(); if (!keep) throw new Undo(); }); } catch (e) { if (!(e instanceof Undo)) throw e; }
    return r;
  }
  save() { /* каждая запись уже сохранена */ }
}
