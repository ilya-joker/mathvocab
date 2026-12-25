'use strict';
/* Замена модуля fs для веб-версии. server.js и ai.js работают с файлами синхронно, поэтому файлы
   (картинки слов, настройки проверки) лежат в той же базе Durable Object, в таблице web_files.
   Пути /static/… — файлы сборки, только для чтения. */
const { files } = require('../../.build/app/bundled.js');

let sql = null;
const norm = p => String(p).replace(/\/+/g, '/').replace(/\/$/, '');
const enoent = p => Object.assign(new Error('ENOENT: нет файла ' + p), { code: 'ENOENT' });

function readRaw(p) {
  p = norm(p);
  if (p in files) return Buffer.from(files[p], 'utf8');
  const r = sql.exec('SELECT data FROM web_files WHERE path=?', p).toArray()[0];
  if (!r) throw enoent(p);
  return Buffer.from(r.data);
}

module.exports = {
  _init(s) {
    sql = s;
    sql.exec('CREATE TABLE IF NOT EXISTS web_files (path TEXT PRIMARY KEY, data BLOB NOT NULL)');
  },
  readFileSync(p, enc) { const b = readRaw(p); return enc ? b.toString('utf8') : b; },
  writeFileSync(p, data) {
    const b = Buffer.from(data);
    sql.exec('INSERT OR REPLACE INTO web_files(path, data) VALUES (?, ?)', norm(p), b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength));
  },
  existsSync(p) {
    p = norm(p);
    if (p in files || Object.keys(files).some(f => f.startsWith(p + '/'))) return true;
    return sql.exec('SELECT 1 FROM web_files WHERE path=? OR (path > ? AND path < ?) LIMIT 1', p, p + '/', p + '0').toArray().length > 0;
  },
  readdirSync(p) {
    p = norm(p) + '/';
    const db = sql.exec('SELECT path FROM web_files WHERE path > ? AND path < ?', p, p.slice(0, -1) + '0').toArray().map(r => r.path);
    return [...new Set([...Object.keys(files), ...db].filter(f => f.startsWith(p)).map(f => f.slice(p.length).split('/')[0]))];
  },
  unlinkSync(p) { if (!sql.exec('DELETE FROM web_files WHERE path=?', norm(p)).rowsWritten) throw enoent(p); },
  renameSync(a, b) { module.exports.writeFileSync(b, readRaw(a)); module.exports.unlinkSync(a); },
  copyFileSync(a, b) { module.exports.writeFileSync(b, readRaw(a)); },
  mkdirSync() { /* папок нет */ },
};
