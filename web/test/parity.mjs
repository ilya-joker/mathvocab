/* Сверка веб-версии с программой на ПК: переносит папку с данными через страницу /import и сравнивает ответы
   обоих серверов до и после одинаковых занятий.
   Запуск: DATA=<копия папки MathVocab> SITE=http://localhost:8787 PASSWORD=… node test/parity.mjs
   (сайт — wrangler dev; нужны playwright и npm install в корне репозитория). */
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

process.env.TZ = 'Asia/Yerevan';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const { startServer } = require('../../server.js');
const { DATA, SITE = 'http://localhost:8787', PASSWORD, SHOTS } = process.env;
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'mv-'));
fs.cpSync(DATA, path.join(tmp, 'MathVocab'), { recursive: true });
const dir = path.join(tmp, 'MathVocab');
// перенос — из нетронутой копии; ПК-сервер при запуске сам добавляет новые карточки, как и сайт
const src = path.join(tmp, 'src', 'MathVocab'); fs.cpSync(DATA, src, { recursive: true });
const pc = await startServer({ dataDir: dir, seedFile: null, staticDir: path.resolve('../static') });

const browser = await chromium.launch();
const page = await browser.newPage({ timezoneId: 'Asia/Yerevan', viewport: { width: 1280, height: 800 } });
const errors = []; page.on('pageerror', e => errors.push(String(e)));
await page.goto(SITE + '/'); assert.match(page.url(), /\/login$/);
await page.fill('input[type=password]', PASSWORD); await page.click('button'); await page.waitForURL(SITE + '/');
await page.goto(SITE + '/import');
await page.setInputFiles('#pick', src);
await page.waitForSelector('#go:not([hidden])');
await page.click('#go');
await page.waitForFunction(() => /Готово|Не удалось|новее|не совпали/.test(document.querySelector('#msg').textContent), null, { timeout: 60000 });
if (/новее/.test(await page.textContent('#msg'))) { console.log('защита от старых данных сработала'); await page.click('#go'); await page.waitForFunction(() => /Готово|не совпали|Не удалось/.test(document.querySelector('#msg').textContent)); }
console.log(await page.textContent('#msg'));
if (SHOTS) await page.screenshot({ path: SHOTS + '/import.png', fullPage: true });

const cookie = (await page.context().cookies()).map(c => `${c.name}=${c.value}`).join('; ');
const rows = {};
async function call(base, deck, p, method = 'GET', body) {
  const r = await fetch(base + p, { method, headers: { Cookie: cookie, 'X-App': 'mathvocab', 'X-Deck': deck, 'X-Tz': '240' }, body: body && JSON.stringify(body) });
  if (r.headers.get('x-rows')) rows[`${method} ${p} (${deck})`] = r.headers.get('x-rows');
  const t = await r.text(); return { status: r.status, body: t.startsWith('{') ? JSON.parse(t) : t };
}
const PCB = pc.url.replace(/\/$/, '');
const both = (deck, p, m, b) => Promise.all([call(PCB, deck, p, m, b), call(SITE, deck, p, m, b)]);
// время ответа может отличаться на секунду-другую
const calm = o => JSON.parse(JSON.stringify(o, (k, v) => (k === 'db_path' || k === 'backup_dir' ? undefined : typeof v === 'string' ? v.replace(/T\d\d:\d\d:\d\d/g, 'T') : v)));
let n = 0;
async function same(deck, p, m, b) {
  const [x, y] = await both(deck, p, m, b);
  assert.deepEqual(calm(y), calm(x), `${deck} ${m || 'GET'} ${p}`); n++; return [x.body, y.body];
}
const READ = { math: ['/api/home', '/api/stats?days=30', '/api/stats?days=0', '/api/words', '/api/settings', '/api/export?full=1'],
  en: ['/api/home', '/api/stats?days=30', '/api/stats?days=0', '/api/words', '/api/settings', '/api/export?full=1', '/api/course/progress', '/api/course/irregular', '/api/course/patterns'] };
const readAll = async () => { for (const d of ['math', 'en']) for (const p of READ[d]) await same(d, p); };
await readAll(); console.log('до занятий: совпало', n);

for (const deck of ['math', 'en']) {
  const words = (await call(PCB, deck, '/api/words')).body.words;
  const [a, b] = await both(deck, '/api/session/start', 'POST', { mode: 'quiz', scope: 'practice', size: 10 });
  assert.equal(b.status, 200); assert.equal(a.body.session_id, b.body.session_id); const sid = a.body.session_id;
  for (const [i, w] of words.slice(0, 8).entries()) {
    await same(deck, '/api/answer', 'POST', { session_id: sid, word_id: w.id, mode: 'quiz', result: ['known', 'wrong', 'unsure'][i % 3] });
  }
  await same(deck, '/api/session/finish', 'POST', { session_id: sid });
  const wrd = { term: 'zz test ' + deck, translation: 'проверка', category: 'Algebra', examples: [{ en: 'A zz test here.', ru: 'Пример' }] };
  const [added] = await same(deck, '/api/words', 'POST', wrd); const id = added.id || (added.word && added.word.id);
  if (id) { await same(deck, `/api/words/${id}`, 'PUT', { ...wrd, translation: 'проверка 2' }); await same(deck, `/api/words/${id}/alternatives`, 'POST', { add: 'zz' }); await same(deck, `/api/words/${id}/reset`, 'POST', {}); }
  const imp = { words: [{ term: 'imported ' + deck, translation: 'импорт', examples: [{ en: 'We imported it.', ru: '' }], image: { type: 'svg', svg: '<svg viewBox="0 0 1 1"></svg>' } }] };
  const clean = async (dry) => { const [x, y] = await both(deck, '/api/import-json', 'POST', { text: JSON.stringify(imp), dry_run: dry }); delete x.body.backup; delete y.body.backup; assert.deepEqual(y, x); n++; };
  await clean(true); await same(deck, '/api/export?full=1'); await clean(false); await same(deck, '/api/export?full=1');
  await same(deck, '/api/activity', 'POST', { items: [{ day: '2026-12-25', hour: 20, section: 'words', detail: 'quiz', seconds: 60 }] });
  if (id) await same(deck, `/api/words/${id}`, 'DELETE');
}
await same('en', '/api/course/result', 'POST', { lesson_id: 'w01a', score: 9, total: 10, topics: { articles: { correct: 3, total: 4 } } });
await same('en', '/api/course/irregular/answer', 'POST', { id: 'go', ok: true });
await same('en', '/api/course/patterns/answer', 'POST', { id: 'enjoy', ok: false, info: 'x' });
await same('en', '/api/course/reading-done', 'POST', { article_id: 'test', topic: 'Science' });
await same('math', '/api/settings', 'POST', { daily_goal: 25, theme: 'dark' });
{ // картинки: имена новых содержат время, поэтому в списке слов сверяем без них
  const strip = o => JSON.parse(JSON.stringify(o).replace(/(w\d+)-[a-z0-9]+\.svg/g, '$1.svg'));
  for (const d of ['math', 'en']) for (const p of READ[d]) { const [x, y] = await both(d, p); assert.deepEqual(strip(calm(y)), strip(calm(x)), `${d} ${p}`); n++; }
}
console.log('после занятий: совпало', n);

// озвучка: байты совпадают, перемотка работает
const pack = JSON.parse(fs.readFileSync('../static/audio/pack.json', 'utf8'));
const keys = Object.keys(pack), pick = Array.from({ length: 60 }, (_, i) => keys[Math.floor(i * keys.length / 60)]);
await Promise.all(pick.map(async k => {
  const [f, off, len] = pack[k], h = fs.openSync(`../static/audio/pack${f}.bin`), want = Buffer.alloc(len); fs.readSync(h, want, 0, len, off); fs.closeSync(h);
  const u = `${SITE}/static/audio/${k}.ogg`;
  assert.ok(Buffer.from(await (await fetch(u, { headers: { Cookie: cookie } })).arrayBuffer()).equals(want), k);
  const part = await fetch(u, { headers: { Cookie: cookie, Range: 'bytes=10-19' } }); assert.equal(part.status, 206);
  assert.ok(Buffer.from(await part.arrayBuffer()).equals(want.subarray(10, 20)));
}));
assert.equal((await fetch(`${SITE}/static/audio/${keys[0]}.ogg`)).status, 401);
assert.equal((await fetch(`${SITE}/_audio/0-0.bin`)).status, 401);
console.log('озвучка: 60 записей совпали');

await page.goto(SITE + '/'); await page.waitForTimeout(1500);
if (SHOTS) await page.screenshot({ path: SHOTS + '/home.png' });
const phone = await browser.newPage({ viewport: { width: 393, height: 852 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, storageState: await page.context().storageState() });
phone.on('pageerror', e => errors.push('phone ' + e));
await phone.goto(SITE + '/'); await phone.waitForTimeout(1500);
if (SHOTS) await phone.screenshot({ path: SHOTS + '/phone.png' });
assert.deepEqual(errors, []);
console.log('строк прочитано/записано:', Object.fromEntries(Object.entries(rows).filter(([, v]) => parseInt(v, 10) > 3000)));
await browser.close(); pc.close(); process.exit(0);
