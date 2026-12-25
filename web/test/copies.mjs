/* Копии базы: создание, список, скачивание, возврат, отмена возврата, сколько хранится, ночной запуск.
   Нужен `wrangler dev --test-scheduled`. SITE=http://localhost:8787 PASSWORD=… DATA=<копия папки MathVocab> node test/copies.mjs */
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
import path from 'node:path';
const { chromium } = createRequire(import.meta.url)('playwright');
const { SITE = 'http://localhost:8787', PASSWORD, DATA, SHOT } = process.env;
const browser = await chromium.launch(), p = await browser.newPage(), errors = [];
p.on('pageerror', e => errors.push(String(e)));
await p.goto(SITE + '/login?to=import'); await p.fill('input[type=password]', PASSWORD); await p.click('button'); await p.waitForURL(SITE + '/import');
const call = (url, method = 'GET', body) => p.evaluate(async ([url, method, body]) => {
  const r = await fetch(url, { method, headers: { 'x-app': 'mathvocab', 'content-type': 'application/json' }, body: body && JSON.stringify(body) });
  return r.json();
}, [url, method, body]);
const dump = () => call('/api/web/dump'), list = async () => (await call('/api/web/copies')).copies;

await p.waitForTimeout(500); assert.equal(await p.locator('#copies li').count(), (await list()).length);
await p.setInputFiles('#pick', DATA); await p.waitForSelector('#go:not([hidden])'); await p.click('#go'); await p.waitForTimeout(800);
if (await p.isVisible('#go')) await p.click('#go');
await p.waitForSelector('#open:not([hidden])', { timeout: 30000 });

const good = await dump();
await p.click('#copyNow'); await p.waitForFunction(() => document.querySelector('#cmsg').textContent === 'Копия сделана.');
const saved = (await list())[0];
assert.equal(saved.kind, 'manual'); assert.equal(saved.info.math, good.decks.math.words.rows.length);

// скачанный файл — те же данные
const file = await p.evaluate(async id => new Response((await fetch('/api/web/copies/file?id=' + id)).body.pipeThrough(new DecompressionStream('gzip'))).json(), saved.id);
assert.deepEqual(file, good);

// данные испорчены → «Вернуть» (первый щелчок только спрашивает)
const broken = structuredClone(good); broken.decks.math.words.rows.length = 5; broken.files = {}; broken.state = {}; broken.replace_newer = true;
await call('/api/web/import', 'POST', broken);
const spoiled = await dump(); assert.equal(spoiled.decks.math.words.rows.length < 100, true);
await p.reload(); const row = p.locator('#copies li', { hasText: 'сделана кнопкой' }).first();
await row.locator('button').click(); assert.deepEqual(await dump(), spoiled, 'один щелчок ничего не меняет');
if (SHOT) await p.screenshot({ path: path.join(SHOT, 'copies.png') });
await row.locator('button').click(); await p.waitForFunction(() => /^Готово/.test(document.querySelector('#cmsg').textContent), null, { timeout: 30000 });
assert.deepEqual(await dump(), good, 'после возврата всё как было');

// возврат можно отменить: прежние данные лежат в копии «перед заменой»
const before = (await list())[0]; assert.equal(before.kind, 'before');
await call('/api/web/copies/restore?id=' + before.id, 'POST'); assert.deepEqual(await dump(), spoiled);
await call('/api/web/copies/restore?id=' + saved.id, 'POST'); assert.deepEqual(await dump(), good);

// хранится не больше 10 копий кнопкой, ночные при этом не вытесняются
const nightly = (await list()).filter(c => c.kind === 'auto').length;
for (let i = 0; i < 12; i++) await call('/api/web/copies', 'POST');
assert.equal((await list()).filter(c => c.kind === 'manual').length, 10);
const r = await fetch(SITE + '/__scheduled?cron=0+0+*+*+*'); assert.equal(r.status, 200);
assert.equal((await list()).filter(c => c.kind === 'auto').length, nightly + 1, 'ночной запуск делает копию');

// без входа копии недоступны
const anon = await (await browser.newContext()).newPage();
for (const u of ['/api/web/copies', '/api/web/copies/file?id=' + saved.id]) assert.equal((await anon.request.get(SITE + u)).status(), 401);
assert.deepEqual(errors, []);
await browser.close();
console.log('PASS: копии');
