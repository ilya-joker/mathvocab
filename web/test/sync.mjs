/* Два устройства (ПК и телефон) с одним сайтом: общий прогресс, одновременные правки, пропавшая связь, перенос.
   SITE=http://localhost:8787 PASSWORD=… DATA=<копия папки MathVocab> node test/sync.mjs */
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
const { chromium } = createRequire(import.meta.url)('playwright');
const { SITE = 'http://localhost:8787', PASSWORD, DATA } = process.env;
const browser = await chromium.launch(), errors = [];
async function device() {
  const c = await browser.newContext(), p = await c.newPage();
  p.on('pageerror', e => errors.push(String(e)));
  await p.goto(SITE + '/login'); await p.fill('input[type=password]', PASSWORD); await p.click('button'); await p.waitForURL(SITE + '/');
  return p;
}
const set = (p, k, v) => p.evaluate(([k, v]) => store.set(k, v), [k, v]);
const get = (p, k) => p.evaluate(k => store.get(k, null), k);
const flush = p => p.evaluate(() => MvSync.push());
const pull = p => p.evaluate(() => MvSync.pull());
const [pc, ph] = await Promise.all([device(), device()]);
const tag = 't' + Date.now();

await set(pc, 'six', { [tag]: { score: 5 } }); await pc.waitForFunction(() => !MvSync.dirty().length);
await ph.reload(); assert.deepEqual((await get(ph, 'six'))[tag], { score: 5 }, 'после открытия видно на втором устройстве');

// одновременные правки разных и одной и той же записи
await set(pc, 'reading', { a: { read: 1 }, both: { read: 1 } }); await flush(pc); await pull(ph);
await set(pc, 'reading', { a: { read: 1 }, both: { read: 1, score: 3 }, pc: { read: 1 } });
await set(ph, 'reading', { a: { read: 1 }, both: { read: 1, mine: ['word'] }, ph: { read: 1 } });
await flush(pc); await flush(ph); await pull(pc);
const want = { a: { read: 1 }, both: { read: 1, score: 3, mine: ['word'] }, pc: { read: 1 }, ph: { read: 1 } };
assert.deepEqual(await get(ph, 'reading'), want); assert.deepEqual(await get(pc, 'reading'), want);

// исправленная ошибка не возвращается со второго устройства
await set(pc, 'course_mistakes', { x: { n: 1 }, y: { n: 1 } }); await flush(pc); await pull(ph);
await set(ph, 'course_mistakes', { y: { n: 1 } }); await set(pc, 'course_mistakes', { x: { n: 1 }, y: { n: 1 }, z: { n: 1 } });
await flush(ph); await flush(pc); await pull(ph);
assert.deepEqual(Object.keys(await get(pc, 'course_mistakes')).sort(), ['y', 'z']); assert.deepEqual(Object.keys(await get(ph, 'course_mistakes')).sort(), ['y', 'z']);

// без связи изменения остаются и уходят потом, даже после закрытия страницы
await ph.context().setOffline(true); await set(ph, 'course_level', 'c1'); assert.equal(await flush(ph), false);
await ph.context().setOffline(false); await ph.reload(); await ph.waitForFunction(() => !MvSync.dirty().length);
await pull(pc); assert.equal(await get(pc, 'course_level'), 'c1');

// личное для устройства не уходит
await set(pc, 'tts_voice', 'Windows ' + tag); await flush(pc); await pull(ph); assert.notEqual(await get(ph, 'tts_voice'), 'Windows ' + tag);

// опасные символы в значении не ломают страницу
await set(pc, 'draft_x', '</script><script>window.HACK=1</script>'); await flush(pc); await ph.reload();
assert.equal(await get(ph, 'draft_x'), '</script><script>window.HACK=1</script>'); assert.equal(await ph.evaluate(() => window.HACK), undefined);

// перенос с ПК: пробные значения забываются на обоих устройствах
if (DATA) {
  const dir = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'mv-')), 'MathVocab'); fs.cpSync(DATA, dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'web-local.json'), JSON.stringify({ mv_reading: '{"real":{"read":1}}', mv_activity: '{}' }));
  const t = await pc.context().newPage(); await t.goto(SITE + '/import'); await t.setInputFiles('#pick', dir); await t.waitForSelector('#go:not([hidden])');
  for (let i = 0; i < 2 && !(await t.textContent('#msg')).startsWith('Готово'); i++) { await t.click('#go'); await t.waitForFunction(() => /Готово|новее|совпали|Не удалось/.test(document.querySelector('#msg').textContent)); }
  assert.match(await t.textContent('#msg'), /Готово/);
  await pull(ph); await pc.reload();
  for (const p of [ph, pc]) { assert.deepEqual(await get(p, 'reading'), { real: { read: 1 } }); assert.equal(await get(p, 'six'), null); }
}
assert.deepEqual(errors, []);
console.log('общий прогресс: всё сошлось'); await browser.close();
