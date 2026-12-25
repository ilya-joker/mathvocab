/* Копии базы. Лежат в отдельном Durable Object: если с основной базой что-то случится, копии останутся целы.
   Одна копия — это сжатый файл /api/web/dump (примерно 0,5 МБ). */
import { DurableObject } from 'cloudflare:workers';

const KEEP = { auto: 30, manual: 10, before: 10 };      // ночные, сделанные кнопкой, сделанные перед заменой данных
const PART = 1024 * 1024;                               // в одной строке базы — не больше 2 МБ

export class Copies extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.sql = ctx.storage.sql;
    this.sql.exec('CREATE TABLE IF NOT EXISTS copies (id INTEGER PRIMARY KEY AUTOINCREMENT, at TEXT NOT NULL, kind TEXT NOT NULL, info TEXT NOT NULL, size INTEGER NOT NULL)');
    this.sql.exec('CREATE TABLE IF NOT EXISTS parts (copy INTEGER NOT NULL, n INTEGER NOT NULL, data BLOB NOT NULL, PRIMARY KEY (copy, n))');
  }

  save(kind, info, bytes) {
    this.ctx.storage.transactionSync(() => {
      const { id } = this.sql.exec('INSERT INTO copies(at, kind, info, size) VALUES (?, ?, ?, ?) RETURNING id', new Date().toISOString(), kind, JSON.stringify(info), bytes.length).one();
      for (let n = 0; n * PART < bytes.length; n++) this.sql.exec('INSERT INTO parts(copy, n, data) VALUES (?, ?, ?)', id, n, bytes.slice(n * PART, (n + 1) * PART));
      const old = this.sql.exec('SELECT id FROM copies WHERE kind=? ORDER BY id DESC LIMIT -1 OFFSET ?', kind, KEEP[kind]).toArray();
      for (const r of old) {
        this.sql.exec('DELETE FROM parts WHERE copy=?', r.id);
        this.sql.exec('DELETE FROM copies WHERE id=?', r.id);
      }
    });
  }

  list() {
    return this.sql.exec('SELECT id, at, kind, info, size FROM copies ORDER BY id DESC').toArray().map(r => ({ ...r, info: JSON.parse(r.info) }));
  }

  /** Сжатые данные копии или null. */
  read(id) {
    const parts = this.sql.exec('SELECT data FROM parts WHERE copy=? ORDER BY n', id).toArray().map(r => new Uint8Array(r.data));
    if (!parts.length) return null;
    const out = new Uint8Array(parts.reduce((s, p) => s + p.length, 0));
    parts.reduce((at, p) => { out.set(p, at); return at + p.length; }, 0);
    return out;
  }
}
