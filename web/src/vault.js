/* Хранилище MathVocab: один Durable Object с базой SQLite. Здесь выполняется тот же код, что и в программе на ПК
   (server.js и ai.js), только база и картинки лежат в облаке. */
import { DurableObject } from 'cloudflare:workers';
import { timingSafeEqual, createHash } from 'node:crypto';
import app from '../.build/app/server.js';
import ai from '../.build/app/ai.js';
import bundled from '../.build/app/bundled.js';
import fs from './shim/fs.cjs';
import { CloudStore } from './store.js';

const PREFIX = { math: '', en: 'en__' };
const IMAGES = { math: '/data/images', en: '/data/images_en' };
const LOGIN_WINDOW = 15 * 60 * 1000, LOGIN_PER_IP = 8, LOGIN_TOTAL = 40;
const json = (obj, status = 200) => new Response(JSON.stringify(obj), {
  status, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' },
});

export class Vault extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.sql = ctx.storage.sql;
    this.usage = { read: 0, written: 0 };
    ctx.blockConcurrencyWhile(async () => {
      fs._init(this.sql);
      this.sql.exec('CREATE TABLE IF NOT EXISTS web_meta (key TEXT PRIMARY KEY, value TEXT NOT NULL)');
      this.sql.exec('CREATE TABLE IF NOT EXISTS web_logins (ts INTEGER NOT NULL, ip TEXT NOT NULL)');
      this.sql.exec('CREATE TABLE IF NOT EXISTS web_state (key TEXT PRIMARY KEY, value TEXT NOT NULL, rev INTEGER NOT NULL)');
      if (!this.meta('epoch')) this.setMeta('epoch', crypto.randomUUID());
      for (const id of ['math', 'en']) {
        app.DECKS[id] = { db: new CloudStore(ctx.storage, PREFIX[id], this.usage), images: IMAGES[id], backupDir: '/data/backups' };
      }
      this.setTz(Number(this.meta('tz') || 0));
      app.setClock(() => new Date(Date.now() + this.tz * 60000));   // часы сервера — UTC, «сегодня» — по часам устройства
      app.setStaticDir('/static');
      ai.init({ file: '/data/claude-ai.json', serverKeys: { gemini: env.GEMINI_API_KEY, groq: env.GROQ_API_KEY, claude: env.ANTHROPIC_API_KEY } });
      if (this.meta('build') !== bundled.buildId) {   // новая версия: обновить схему и добавить новые карточки
        await app.prepareDecks({ staticDir: '/static' });
        this.setMeta('build', bundled.buildId);
      }
    });
  }

  meta(key) { const r = this.sql.exec('SELECT value FROM web_meta WHERE key=?', key).toArray()[0]; return r && r.value; }
  setMeta(key, value) { this.sql.exec('INSERT OR REPLACE INTO web_meta(key, value) VALUES (?, ?)', key, String(value)); }
  setTz(min) { this.tz = Number.isFinite(min) && Math.abs(min) <= 14 * 60 ? min : 0; }

  /** Вход. Пароль сравнивается здесь, чтобы считать неудачные попытки. Возвращает 'ok' | 'wrong' | 'wait'. */
  login(password, ip) {
    const now = Date.now();
    this.sql.exec('DELETE FROM web_logins WHERE ts < ?', now - LOGIN_WINDOW);
    const bad = this.sql.exec('SELECT ip, COUNT(*) AS n FROM web_logins GROUP BY ip').toArray();
    const mine = (bad.find(r => r.ip === ip) || { n: 0 }).n;
    if (mine >= LOGIN_PER_IP || bad.reduce((s, r) => s + r.n, 0) >= LOGIN_TOTAL) return 'wait';
    const h = t => createHash('sha256').update(String(t)).digest();
    if (timingSafeEqual(h(password), h(this.env.APP_PASSWORD))) return 'ok';
    this.sql.exec('INSERT INTO web_logins(ts, ip) VALUES (?, ?)', now, ip);
    return 'wrong';
  }

  async fetch(request) {
    const url = new URL(request.url);
    if (/^\/images(-en)?\//.test(url.pathname)) return this.image(url.pathname);
    if (request.method !== 'GET' && request.headers.get('x-app') !== 'mathvocab') return json({ error: 'Forbidden' }, 403);
    const tz = request.headers.get('x-tz');
    if (tz !== null && tz !== '' && Number(tz) !== this.tz) { this.setTz(Number(tz)); this.setMeta('tz', this.tz); }
    if (url.pathname.startsWith('/api/web/')) return this.web(request, url);

    const before = { ...this.usage };
    const out = await app.handleApi({
      method: request.method, pathname: url.pathname, query: url.searchParams,
      deck: request.headers.get('x-deck') || url.searchParams.get('deck'), raw: await request.text(), ctx: { dataDir: 'облако Cloudflare', openFolder: null },
    });
    const res = out.file ? new Response(out.file, { status: out.status, headers: { 'Content-Type': out.type, 'Cache-Control': 'no-store', 'Content-Disposition': `attachment; filename="${out.name}"` } })
      : json(out.json, out.status);
    res.headers.set('X-Rows', `${this.usage.read - before.read}/${this.usage.written - before.written}`);   // расход бесплатного лимита
    return res;
  }

  image(pathname) {
    const en = pathname.startsWith('/images-en/');
    const name = decodeURIComponent(pathname.slice(en ? 11 : 8));
    if (!/^[\w.-]+$/.test(name)) return new Response('Not found', { status: 404 });
    let data;
    try { data = fs.readFileSync(`${IMAGES[en ? 'en' : 'math']}/${name}`); } catch (_) { return new Response('Not found', { status: 404 }); }
    const ext = (name.match(/\.\w+$/) || [''])[0].toLowerCase();
    return new Response(data, { headers: {
      'Content-Type': app.CONTENT_TYPES[ext] || 'application/octet-stream',
      'Cache-Control': 'private, max-age=31536000, immutable',   // у новой картинки всегда новое имя
      'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'", 'X-Content-Type-Options': 'nosniff',
    } });
  }

  // ---------- прогресс из памяти окна (pages/sync.js) ----------
  /** Значения, изменённые после версии since. */
  state(since) {
    const items = this.sql.exec('SELECT key, value, rev FROM web_state WHERE rev > ?', since).toArray().map(r => [r.key, r.value, r.rev]);
    return { epoch: this.meta('epoch'), rev: items.reduce((m, r) => Math.max(m, r[2]), since), items };
  }
  /** items: [ключ, значение, версия, от которой меняли]. Если на сервере уже новее — не затираем, а возвращаем новое. */
  saveState({ epoch, items }) {
    if (epoch !== this.meta('epoch')) return this.state(0);
    const saved = [], newer = [];
    this.ctx.storage.transactionSync(() => {
      let top = this.sql.exec('SELECT COALESCE(MAX(rev), 0) AS r FROM web_state').one().r;
      for (const [key, value, from] of (Array.isArray(items) ? items : []).slice(0, 200)) {
        if (!/^mv_[\w.:-]{1,80}$/.test(key) || typeof value !== 'string' || value.length > 1e6) continue;
        const cur = this.sql.exec('SELECT value, rev FROM web_state WHERE key=?', key).toArray()[0];
        if (cur && cur.rev !== from && cur.value !== value) { newer.push([key, cur.value, cur.rev]); continue; }
        if (cur && cur.value === value) { saved.push([key, cur.rev]); continue; }
        this.sql.exec('INSERT OR REPLACE INTO web_state(key, value, rev) VALUES (?, ?, ?)', key, value, ++top);
        saved.push([key, top]);
      }
    });
    return { epoch, saved, newer };
  }

  // ---------- перенос данных и копия ----------
  async web(request, url) {
    if (url.pathname === '/api/web/state') {
      return json(request.method === 'GET' ? this.state(url.searchParams.get('epoch') === this.meta('epoch') ? Number(url.searchParams.get('since')) || 0 : 0) : this.saveState(await request.json()));
    }
    if (url.pathname === '/api/web/summary' && request.method === 'GET') return json(this.summary());
    if (url.pathname === '/api/web/dump' && request.method === 'GET') {
      return new Response(JSON.stringify(this.dump()), { headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store',
        'Content-Disposition': `attachment; filename="mathvocab-copy-${new Date(Date.now() + this.tz * 60000).toISOString().slice(0, 10)}.json"` } });
    }
    if (url.pathname.startsWith('/api/web/copies')) {
      try { return await this.copiesApi(request, url); } catch (e) { console.error(e); return json({ error: 'Не получилось: ' + e.message }, 500); }
    }
    if (url.pathname === '/api/web/import' && request.method === 'POST') {
      try { return await this.importAll(await request.json()); } catch (e) { console.error(e); return json({ error: 'Не удалось перенести: ' + e.message }, 400); }
    }
    return json({ error: 'Неизвестная команда' }, 404);
  }

  // ---------- копии базы (copies.js) ----------
  copies() {
    const ns = this.env.LOCAL_DEV ? this.env.COPIES : this.env.COPIES.jurisdiction('eu');
    return ns.get(ns.idFromName('main'));
  }
  /** kind: auto — ночью, manual — кнопкой, before — перед заменой данных. Пустую базу не копируем, чтобы не вытеснять хорошие копии. */
  async saveCopy(kind) {
    const d = this.dump(), count = (deck, t) => (d.decks[deck][t] ? d.decks[deck][t].rows.length : 0);
    if (!count('math', 'reviews') && !count('en', 'reviews')) return false;
    const info = { math: count('math', 'words'), en: count('en', 'words'), answers: count('math', 'reviews') + count('en', 'reviews') };
    const gz = await new Response(new Blob([JSON.stringify(d)]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer();
    await this.copies().save(kind, info, new Uint8Array(gz));
    return true;
  }
  async copiesApi(request, url) {
    const store = this.copies();
    if (url.pathname === '/api/web/copies') {
      if (request.method === 'POST') await this.saveCopy('manual');
      let list = await store.list();
      if (!list.length && await this.saveCopy('auto')) list = await store.list();      // первая копия — сразу, не дожидаясь ночи
      return json({ copies: list });
    }
    const gz = await store.read(Number(url.searchParams.get('id')));
    if (!gz) return json({ error: 'Такой копии уже нет. Обновите страницу.' }, 404);
    if (url.pathname === '/api/web/copies/file' && request.method === 'GET') {
      return new Response(gz, { headers: { 'Content-Type': 'application/gzip', 'Cache-Control': 'no-store', 'Content-Disposition': `attachment; filename="mathvocab-copy-${Number(url.searchParams.get('id'))}.json.gz"` } });
    }
    if (url.pathname === '/api/web/copies/restore' && request.method === 'POST') {
      const data = await new Response(new Blob([gz]).stream().pipeThrough(new DecompressionStream('gzip'))).json();
      return this.importAll({ ...data, replace_newer: true });
    }
    return json({ error: 'Неизвестная команда' }, 404);
  }

  /** Таблицы колоды: имя в файле ПК → имя в облаке. */
  tables(deck) {
    const names = this.sql.exec("SELECT name FROM sqlite_master WHERE type='table'").toArray().map(r => r.name)
      .filter(n => !/^(sqlite_|_cf_|web_)/.test(n));
    return new Map(deck === 'math' ? names.filter(n => !n.startsWith('en_')).map(n => [n, n])
      : names.filter(n => n.startsWith('en_')).map(n => [n.startsWith('en__') ? n.slice(4) : n, n]));
  }

  summary() {
    const out = {};
    for (const deck of ['math', 'en']) {
      out[deck] = { tables: {}, last: this.lastSession(deck) };
      for (const [n, real] of this.tables(deck)) out[deck].tables[n] = this.sql.exec(`SELECT COUNT(*) AS n FROM "${real}"`).one().n;
      const dir = IMAGES[deck];
      out[deck].images = this.sql.exec('SELECT COUNT(*) AS n FROM web_files WHERE path > ? AND path < ?', dir + '/', dir + '0').one().n;
    }
    return out;
  }
  lastSession(deck) { return this.sql.exec(`SELECT MAX(started_at) AS t FROM ${PREFIX[deck]}sessions`).one().t || ''; }

  dump() {
    const out = { format: 'mathvocab-web-1', decks: {}, files: {}, state: Object.fromEntries(this.state(0).items.map(([k, v]) => [k, v])) };
    for (const deck of ['math', 'en']) {
      out.decks[deck] = {};
      for (const [n, real] of this.tables(deck)) {
        const cur = this.sql.exec(`SELECT * FROM "${real}"`);
        out.decks[deck][n] = { cols: cur.columnNames, rows: [...cur.raw()] };
      }
    }
    for (const r of this.sql.exec("SELECT path, data FROM web_files WHERE path LIKE '/data/images%'")) out.files[r.path.slice(6)] = Buffer.from(r.data).toString('base64');
    return out;
  }

  /** Заменить всё содержимое облака данными с ПК (или из скачанной копии). Одна транзакция: либо всё, либо ничего. */
  async importAll(data) {
    if (!data || data.format !== 'mathvocab-web-1' || !data.decks || !data.decks.math || !data.decks.en) throw new Error('это не данные MathVocab');
    const newest = d => { const t = data.decks[d].sessions; if (!t) return ''; const i = t.cols.indexOf('started_at'); return t.rows.reduce((m, r) => (String(r[i]) > m ? String(r[i]) : m), ''); };
    const newer = ['math', 'en'].filter(d => this.lastSession(d) > newest(d));
    if (newer.length && !data.replace_newer) {
      return json({ error: 'На сайте есть занятия новее, чем в этих файлах. При переносе они пропадут.', newer: true }, 409);
    }
    await this.saveCopy('before');      // если замена окажется ошибкой, прежние данные можно вернуть
    try { this.setMeta('before_import', await this.ctx.storage.getCurrentBookmark()); } catch (_) { /* на локальном сервере точек отката нет */ }
    this.ctx.storage.transactionSync(() => {
      for (const deck of ['math', 'en']) {
        for (const [n, real] of this.tables(deck)) {
          this.sql.exec(`DELETE FROM "${real}"`);
          const t = data.decks[deck][n];
          if (!t || !t.rows.length) continue;
          const have = new Set(this.sql.exec(`PRAGMA table_info("${real}")`).toArray().map(c => c.name));
          const idx = t.cols.map((c, i) => [c, i]).filter(([c]) => have.has(c));
          const q = `INSERT INTO "${real}"(${idx.map(([c]) => `"${c}"`).join(',')}) VALUES (${idx.map(() => '?').join(',')})`;
          for (const r of t.rows) this.sql.exec(q, ...idx.map(([, i]) => r[i]));
        }
      }
      this.sql.exec("DELETE FROM web_files WHERE path LIKE '/data/images%'");
      for (const [p, b64] of Object.entries(data.files || {})) {
        if (!/^images(_en)?\/[\w.-]+$/.test(p)) throw new Error('странное имя картинки: ' + p);
        fs.writeFileSync('/data/' + p, Buffer.from(b64, 'base64'));
      }
    });
    if (data.state && typeof data.state === 'object') {   // прогресс чтения, аудирования и т. п. заменяем целиком; новый epoch — знак устройствам забыть старый
      this.sql.exec('DELETE FROM web_state');
      this.setMeta('epoch', crypto.randomUUID());
      this.saveState({ epoch: this.meta('epoch'), items: Object.entries(data.state).filter(([k]) => /^mv_/.test(k)).map(([k, v]) => [k, v, 0]) });
    }
    await app.prepareDecks({ staticDir: '/static' });   // недостающие колонки, настройки и карточки из обновлений
    return json({ ok: true, summary: this.summary() });
  }
}
