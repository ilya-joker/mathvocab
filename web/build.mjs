/* Сборка веб-версии из общего кода программы.
   Берёт ../server.js, ../ai.js и ../static и складывает в .build/:
     app/     — серверная часть, где fs / sql.js / electron заменены облачными заглушками;
     public/  — страницы и озвучка (пакеты примерно по 1 МБ: у Cloudflare лимит 20 000 файлов и 25 МиБ на файл). */
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(HERE, '..');
const OUT = path.join(HERE, '.build');
const STATIC = path.join(ROOT, 'static');
const BUNDLE = 1024 * 1024;
const read = f => fs.readFileSync(f, 'utf8');
const write = (f, d) => { fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, d); };

fs.rmSync(OUT, { recursive: true, force: true });

// ---------- серверная часть ----------
const SHIMS = { fs: '../../src/shim/fs.cjs', 'sql.js': '../../src/shim/empty.cjs', electron: '../../src/shim/empty.cjs' };
const id = createHash('sha256');
for (const f of ['server.js', 'ai.js']) {
  const src = read(path.join(ROOT, f)).replace(/require\('(fs|sql\.js|electron)'\)/g, (_, m) => `require('${SHIMS[m]}')`)
    .replace(/require\.resolve\('sql\.js[^']*'\)/g, "''");
  id.update(src);
  write(path.join(OUT, 'app', f), src);
}
write(path.join(OUT, 'app/static/dictation.js'), read(path.join(STATIC, 'dictation.js')));
write(path.join(OUT, 'app/package.json'), '{"type":"commonjs"}\n');

// файлы, которые серверу нужны синхронно: список картинок достижений, список статей, карточки из обновлений
const files = {};
for (const n of fs.readdirSync(path.join(STATIC, 'ach'))) files[`/static/ach/${n}`] = '';
files['/static/reading/index.json'] = read(path.join(STATIC, 'reading/index.json'));
for (const n of fs.readdirSync(path.join(STATIC, 'new_words')).filter(x => x.endsWith('.json'))) {
  files[`/static/new_words/${n}`] = read(path.join(STATIC, 'new_words', n));
}
id.update(JSON.stringify(files));
write(path.join(OUT, 'app/bundled.js'), `module.exports = ${JSON.stringify({ buildId: id.digest('hex').slice(0, 16), files })};\n`);

// ---------- страницы ----------
const PUB = path.join(OUT, 'public');
fs.cpSync(STATIC, path.join(PUB, 'static'), { recursive: true, filter: f => f !== path.join(STATIC, 'audio') });
fs.cpSync(path.join(HERE, 'pages'), path.join(PUB, 'static/web'), { recursive: true });
fs.copyFileSync(path.join(HERE, 'node_modules/sql.js/dist/sql-wasm.js'), path.join(PUB, 'static/web/sql-wasm.js'));
fs.copyFileSync(path.join(HERE, 'node_modules/sql.js/dist/sql-wasm.wasm'), path.join(PUB, 'static/web/sql-wasm.wasm'));
let html = read(path.join(STATIC, 'index.html'));
const inject = (mark, text) => {
  if (html.split(mark).length !== 2) throw new Error('index.html: не найдено место для вставки: ' + mark);
  html = html.replace(mark, () => text + mark);
};
html = html.replace('initial-scale=1"', 'initial-scale=1, viewport-fit=cover"');
inject('</head>', `<link rel="manifest" href="/manifest.webmanifest">
<link rel="apple-touch-icon" href="/static/web/icon-180.png">
<meta name="apple-mobile-web-app-title" content="MathVocab">
<link rel="stylesheet" href="/static/web/web.css">
`);
inject('<script>\n  // Тема применяется', '<!--state-->\n<script src="/static/web/sync.js"></script>\n');   // общий прогресс нужен раньше темы
inject('<script src="/static/dictation.js"></script>', '<script src="/static/web/web.js"></script>\n');
fs.rmSync(path.join(PUB, 'static/index.html'));
write(path.join(PUB, 'index.html'), html);
write(path.join(PUB, 'manifest.webmanifest'), JSON.stringify({
  name: 'MathVocab', short_name: 'MathVocab', lang: 'ru', start_url: '/', scope: '/', display: 'standalone',
  background_color: '#f4f5f9', theme_color: '#4f46e5',
  icons: [{ src: '/static/icon.png', sizes: '256x256', type: 'image/png' }, { src: '/static/web/icon-512.png', sizes: '512x512', type: 'image/png' }],
}));

// ---------- озвучка ----------
// pack.json: ключ → [номер pack, смещение, длина]. Режем каждый pack на пакеты по порядку, поэтому новая
// озвучка добавляет новые пакеты и не меняет старые (их не нужно загружать заново).
const AUDIO = path.join(STATIC, 'audio');
const pack = JSON.parse(read(path.join(AUDIO, 'pack.json')));
const byPack = new Map();
for (const [key, [n, off, len]] of Object.entries(pack)) {
  if (!byPack.has(n)) byPack.set(n, []);
  byPack.get(n).push([key, off, len]);
}
const loc = {};   // первые 2 знака ключа → { ключ: [пакет, смещение, длина] }
let count = 0, bundles = 0;
for (const [n, list] of [...byPack].sort((a, b) => a[0] - b[0])) {
  const data = fs.readFileSync(path.join(AUDIO, `pack${n}.bin`));
  list.sort((a, b) => a[1] - b[1]);
  let parts = [], size = 0, i = 0;
  const flush = () => {
    if (!parts.length) return;
    write(path.join(PUB, `_audio/${n}-${i}.bin`), Buffer.concat(parts));
    parts = []; size = 0; i++; bundles++;
  };
  for (const [key, off, len] of list) {
    if (off + len > data.length) throw new Error(`pack${n}.bin короче, чем записано в pack.json (${key})`);
    if (size && size + len > BUNDLE) flush();
    (loc[key.slice(0, 2)] ||= {})[key] = [`${n}-${i}`, size, len];
    parts.push(data.subarray(off, off + len)); size += len; count++;
  }
  flush();
}
for (const [p, m] of Object.entries(loc)) write(path.join(PUB, `_audio/loc/${p}.json`), JSON.stringify(m));
write(path.join(PUB, 'static/audio/index.json'), JSON.stringify(Object.keys(pack)));

const all = fs.readdirSync(PUB, { recursive: true, withFileTypes: true }).filter(e => e.isFile());
const big = all.filter(e => fs.statSync(path.join(e.parentPath, e.name)).size > 25 * 1024 * 1024);
if (all.length > 20000 || big.length) throw new Error(`Не помещается в бесплатный тариф: файлов ${all.length}, больших ${big.map(e => e.name)}`);
console.log(`Готово: файлов ${all.length}, записей озвучки ${count} в ${bundles} пакетах`);
