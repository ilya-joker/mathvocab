/* Вход, страницы и озвучка. Всё, что связано с данными, передаётся хранилищу (vault.js). */
export { Vault } from './vault.js';
export { Copies } from './copies.js';

const COOKIE = 'mv_session';
const LIFE = 390 * 86400;            // браузеры хранят cookie не дольше 400 дней
const RENEW = 300 * 86400;           // осталось меньше — продлеваем при заходе
const PUBLIC = new Set(['/manifest.webmanifest', '/static/icon.png', '/static/web/icon-180.png', '/static/web/icon-512.png']);

const enc = new TextEncoder();
const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
async function sign(env, text) {
  const key = await crypto.subtle.importKey('raw', enc.encode('mathvocab-session:' + env.APP_PASSWORD), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return hex(await crypto.subtle.sign('HMAC', key, enc.encode(text)));
}
const now = () => Math.floor(Date.now() / 1000);
async function newCookie(env) {
  const exp = String(now() + LIFE);
  return `${COOKIE}=${exp}.${await sign(env, exp)}; Path=/; Max-Age=${LIFE}; HttpOnly; Secure; SameSite=Lax`;
}
/** Срок действия cookie (секунды) или 0, если входа нет. */
async function session(request, env) {
  const m = (request.headers.get('Cookie') || '').match(new RegExp(`(?:^|;\\s*)${COOKIE}=(\\d{10})\\.([0-9a-f]{64})(?:;|$)`));
  if (!m || Number(m[1]) < now()) return 0;
  const want = await sign(env, m[1]);
  let diff = 0;
  for (let i = 0; i < 64; i++) diff |= want.charCodeAt(i) ^ m[2].charCodeAt(i);
  return diff ? 0 : Number(m[1]);
}

function vault(env) {
  const ns = env.LOCAL_DEV ? env.VAULT : env.VAULT.jurisdiction('eu');   // данные и запросы к Gemini — из Евросоюза
  return ns.get(ns.idFromName('main'));
}
const asset = (env, url, path, request) => env.ASSETS.fetch(new Request(new URL(path, url), request ? { headers: request.headers } : undefined));

const page = (title, body, status = 200) => new Response(`<!doctype html><html lang="ru"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover"><title>${title}</title>
<link rel="manifest" href="/manifest.webmanifest"><link rel="icon" href="/static/icon.png"><link rel="apple-touch-icon" href="/static/web/icon-180.png">
<meta name="apple-mobile-web-app-title" content="MathVocab">
<style>:root{color-scheme:light dark}body{margin:0;min-height:100dvh;display:grid;place-items:center;font:17px/1.5 system-ui,sans-serif;background:light-dark(#f4f5f9,#12141c);color:light-dark(#1f2333,#e8eaf2)}
main{width:min(340px,calc(100vw - 48px));text-align:center}img{width:72px;height:72px}h1{font-size:24px;margin:12px 0 20px}
input,button{box-sizing:border-box;width:100%;font:inherit;padding:13px 14px;border-radius:12px;border:1px solid light-dark(#cfd3e2,#3a3f55);background:light-dark(#fff,#1c1f2b);color:inherit}
button{margin-top:12px;border:0;background:#4f46e5;color:#fff;font-weight:600}.e{color:light-dark(#b42318,#ff9b8f);margin:14px 0 0}</style></head>
<body><main><img src="/static/icon.png" alt=""><h1>MathVocab</h1>${body}</main></body></html>`,
{ status, headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' } });
const loginPage = (err, status) => page('MathVocab: вход', `<form method="post"><input type="hidden" name="username" value="mathvocab" autocomplete="username">
<input type="password" name="password" placeholder="Пароль" aria-label="Пароль" autocomplete="current-password" required autofocus><button>Войти</button>${err ? `<p class="e" role="alert">${err}</p>` : ''}</form>`, status);

/** Одна запись озвучки. Safari просит звук частями (Range), поэтому отвечаем 206. */
async function audio(request, env, url, key) {
  const missing = () => new Response('Not found', { status: 404 });
  const loc = await asset(env, url, `/_audio/loc/${key.slice(0, 2)}.json`);
  if (!loc.ok) return missing();
  const e = (await loc.json())[key];
  if (!e) return missing();
  const pack = await asset(env, url, `/_audio/${e[0]}.bin`);
  if (!pack.ok) return missing();
  const clip = new Uint8Array(await pack.arrayBuffer(), e[1], e[2]);
  const headers = { 'Content-Type': 'audio/ogg', 'Accept-Ranges': 'bytes', 'Cache-Control': 'private, max-age=31536000, immutable' };
  const m = /^bytes=(\d*)-(\d*)$/.exec(request.headers.get('Range') || '');
  if (!m || (!m[1] && !m[2])) return new Response(clip, { headers });
  const start = m[1] ? Number(m[1]) : Math.max(0, clip.length - Number(m[2]));
  const end = m[1] && m[2] ? Math.min(Number(m[2]), clip.length - 1) : clip.length - 1;
  if (start > end) return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${clip.length}` } });
  return new Response(clip.subarray(start, end + 1), { status: 206, headers: { ...headers, 'Content-Range': `bytes ${start}-${end}/${clip.length}` } });
}

async function handle(request, env) {
  const url = new URL(request.url), p = url.pathname;
  if (request.method === 'GET' && PUBLIC.has(p)) return asset(env, url, p, request);
  if (!env.APP_PASSWORD) return page('MathVocab', '<p>Сайт почти готов: осталось добавить секрет APP_PASSWORD в настройках Cloudflare.</p>', 503);
  if (p === '/login') {
    if (request.method !== 'POST') return loginPage('', 200);
    if (request.headers.get('Origin') && request.headers.get('Origin') !== url.origin) return loginPage('Откройте страницу входа заново.', 403);
    const password = String((await request.formData()).get('password') || '');
    const r = await vault(env).login(password, request.headers.get('CF-Connecting-IP') || 'local');
    if (r === 'wait') return loginPage('Слишком много попыток. Подождите 15 минут.', 429);
    if (r !== 'ok') return loginPage('Пароль не подошёл.', 401);
    return new Response(null, { status: 303, headers: { Location: url.searchParams.get('to') === 'import' ? '/import' : '/', 'Set-Cookie': await newCookie(env) } });
  }
  const exp = await session(request, env);
  if (!exp) {
    if ((p === '/' || p === '/import') && request.method === 'GET') return new Response(null, { status: 303, headers: { Location: p === '/' ? '/login' : '/login?to=import', 'Cache-Control': 'no-store' } });
    return new Response(JSON.stringify({ error: 'Нужно войти заново.' }), { status: 401, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' } });
  }
  if (p === '/logout' && request.method === 'POST') {
    return new Response(null, { status: 303, headers: { Location: '/login', 'Set-Cookie': `${COOKIE}=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Lax` } });
  }
  if (p.startsWith('/api/') || /^\/images(-en)?\//.test(p)) return vault(env).fetch(request);
  if (request.method !== 'GET' && request.method !== 'HEAD') return new Response(null, { status: 405 });
  const a = p.match(/^\/static\/audio\/([0-9a-f]{16})\.ogg$/);
  if (a) return audio(request, env, url, a[1]);
  if (p === '/') {
    // общий прогресс вставляем прямо в страницу: app.js читает его сразу при загрузке
    const [html, state] = await Promise.all([asset(env, url, '/index.html').then(r => r.text()), vault(env).state(0)]);
    const inline = `<script>window.MV_STATE=${JSON.stringify(state).replace(/</g, '\\u003c')}</script>`;
    const res = new Response(html.replace('<!--state-->', () => inline), { headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' } });
    if (exp - now() < RENEW) res.headers.append('Set-Cookie', await newCookie(env));
    return res;
  }
  return asset(env, url, p === '/import' ? '/static/web/import.html' : p, request);
}

export default {
  async fetch(request, env) {
    const r = await handle(request, env);
    const res = new Response(r.body, r);
    res.headers.set('X-Robots-Tag', 'noindex, nofollow');
    res.headers.set('X-Frame-Options', 'DENY');
    res.headers.set('Referrer-Policy', 'same-origin');
    return res;
  },
  // каждую ночь (wrangler.jsonc → triggers)
  async scheduled(_event, env) { await vault(env).saveCopy('auto'); },
};
