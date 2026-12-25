'use strict';
/* Веб-версия: загружается до app.js и подстраивает программу под браузер и iPhone.
   Сам app.js общий с программой на ПК. */
window.MV_WEB = true;
document.documentElement.dataset.web = '1';

// ---------- Запросы: часовой пояс устройства, вход, пропавшая связь ----------
(() => {
  const realFetch = window.fetch.bind(window);
  const reply = (obj, status = 200) => new Response(JSON.stringify(obj), { status, headers: { 'Content-Type': 'application/json' } });
  window.fetch = async (input, init = {}) => {
    const path = typeof input === 'string' ? input : input.url;
    if (path === '/api/ping') return reply({ app: 'mathvocab' });      // нужен только программе на ПК
    if (path.startsWith('/static/audio/index.json')) init = { ...init, cache: 'no-cache' };
    if (path.startsWith('/api/')) {
      const headers = new Headers(init.headers);
      headers.set('X-Tz', String(-new Date().getTimezoneOffset()));
      init = { ...init, headers };
    }
    let r;
    try { r = await realFetch(input, init); } catch (e) {
      if (!path.startsWith('/api/') || init.keepalive) throw e;
      return reply({ error: 'Нет связи с сайтом. Проверьте интернет и повторите.' }, 503);
    }
    if (r.status === 401) location.href = '/login';
    return r;
  };
})();

// ---------- Звук на iPhone ----------
// Safari включает звук только у элементов <audio>, которые запустили касанием. Поэтому при первом касании
// «открываем» несколько элементов и дальше используем их по кругу вместо новых.
(() => {
  const NativeAudio = window.Audio;
  const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  if (!ios) return;
  const SILENCE = '/static/web/silence.wav';
  const pool = Array.from({ length: 6 }, () => { const a = new NativeAudio(); a.preload = 'auto'; return a; });
  let next = 0, unlocked = false;
  const unlock = () => {
    if (unlocked) return;
    unlocked = true;
    for (const a of pool) {
      if (a.dataset.used) continue;
      a.src = SILENCE;
      a.play().catch(() => { unlocked = false; });
    }
  };
  for (const ev of ['touchend', 'click', 'keydown']) document.addEventListener(ev, unlock, { capture: true, passive: true });
  window.Audio = function (src) {
    if (!src || String(src).startsWith('blob:')) return new NativeAudio(src);   // длинные записи запускаются кнопкой, им хватает своего элемента
    let a = pool[next];
    for (let i = 0; i < pool.length && !a.paused && !a.ended; i++) { next = (next + 1) % pool.length; a = pool[next]; }
    next = (next + 1) % pool.length;
    a.pause();
    a.onended = a.onerror = a.onplay = a.onpause = a.ontimeupdate = a.onloadedmetadata = null;
    a.dataset.used = '1'; a.volume = 1; a.playbackRate = 1; a.src = src;
    return a;
  };
  window.Audio.prototype = NativeAudio.prototype;
})();

// ---------- Настройки, которых нет на ПК ----------
document.addEventListener('DOMContentLoaded', () => {
  const el = id => document.getElementById(id);
  if (el('btnOpenFolder')) el('btnOpenFolder').hidden = true;
  const backup = el('btnBackup');
  if (backup) {
    const b = backup.cloneNode(false);       // без обработчика из app.js: копия скачивается файлом
    b.textContent = 'Скачать копию';
    b.addEventListener('click', () => { location.href = '/api/web/dump'; });
    backup.replaceWith(b);
    const exit = document.createElement('form');
    exit.method = 'post'; exit.action = '/logout'; exit.style.display = 'inline';
    exit.innerHTML = '<button class="btn">Выйти на этом устройстве</button>';
    b.after(' ', exit);
  }
});

// ---------- Вернулись на страницу: показать то, что сделано на другом устройстве ----------
(() => {
  let hiddenAt = 0;
  const refresh = async () => {
    const changed = await MvSync.pull();
    if (!changed && Date.now() - hiddenAt < 60000) return;
    if (T.active || document.querySelector('.modal:not(.hidden)')) return;            // тренировку и открытые окна не трогаем
    const courseHome = S.tab === 'course' && !C.lesson && document.querySelector('#tab-course .c-week-row');
    if (['home', 'stats', 'practice'].includes(S.tab) || courseHome) showTab(S.tab);
  };
  document.addEventListener('visibilitychange', () => { if (document.hidden) hiddenAt = Date.now(); else refresh().catch(() => {}); });
})();
