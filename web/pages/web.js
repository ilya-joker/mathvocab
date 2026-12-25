'use strict';
/* Веб-версия: загружается до app.js и подстраивает программу под браузер и iPhone.
   Сам app.js общий с программой на ПК. */
window.MV_WEB = true;
document.documentElement.dataset.web = '1';
const WEB_PHONE = matchMedia('(pointer: coarse)').matches && Math.min(screen.width, screen.height) <= 500;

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
    // размер текста у телефона свой: общая настройка подобрана под экран ПК
    const font = WEB_PHONE && path.split('?')[0] === '/api/settings';
    if (font && init.body) {
      const { font_scale: v, ...rest } = JSON.parse(init.body);
      if (v) localStorage.setItem('mvweb_font', v);
      init = { ...init, body: JSON.stringify(rest) };
    }
    let r;
    try { r = await realFetch(input, init); } catch (e) {
      if (!path.startsWith('/api/') || init.keepalive) throw e;
      return reply({ error: 'Нет связи с сайтом. Проверьте интернет и повторите.' }, 503);
    }
    if (r.status === 401) location.href = '/login';
    if (font && r.ok) {
      const j = await r.json();
      j.settings.font_scale = localStorage.getItem('mvweb_font') || '100';
      return reply(j);
    }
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
    // текст про файлы на ПК здесь неверен: данные лежат на сайте, копии хранит программа на ПК
    for (const id of ['dbPath', 'backupPath']) el(id).closest('p').hidden = true;
    const note = document.createElement('p');
    note.className = 'muted';
    note.innerHTML = 'Все слова и прогресс хранятся на сайте. Каждую ночь сайт сам делает копию и хранит последние 30. <a href="/import">Копии и восстановление</a><br><span>Ещё одну копию раз в день сохраняет программа на ПК.</span>';
    b.before(note);
    const app = window.mathvocabApp;
    if (app && app.lastCopy) app.lastCopy().then(c => {
      if (!c) return;
      const day = c.date && c.date.split('-').reverse().join('.');
      note.querySelector('span').textContent = 'Ещё одну копию раз в день сохраняет эта программа в папку Документы\\MathVocab\\backups (последние 30). '
        + (day ? `Последняя копия: ${day}.` : 'Копий пока нет.') + (c.error ? ` Сегодня копия не удалась: ${c.error}.` : '');
    }).catch(() => {});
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

// ---------- Телефон: меню внизу, настройки шестерёнкой в шапке (вид — в web.css) ----------
document.addEventListener('DOMContentLoaded', () => {
  const ICONS = { home: 'goal', train: 'practice', dict: 'dictionary', stats: 'trophy' };
  for (const [tab, icon] of Object.entries(ICONS)) {
    document.querySelector(`#nav [data-tab="${tab}"]`).insertAdjacentHTML('afterbegin', `<img class="ico nav-ico" src="/static/icons/${icon}.jpg" alt="">`);
  }
  const settings = document.querySelector('#nav [data-tab="settings"]');
  const gear = document.createElement('button');
  gear.id = 'btnWebSettings'; gear.type = 'button'; gear.textContent = '⚙️'; gear.setAttribute('aria-label', 'Настройки');
  gear.addEventListener('click', () => settings.click());
  document.querySelector('.top-badges').append(gear);
  new MutationObserver(() => gear.classList.toggle('active', settings.classList.contains('active'))).observe(settings, { attributes: true, attributeFilter: ['class'] });
  const form = document.getElementById('wordForm');
  form.insertAdjacentHTML('afterbegin', '<button class="btn primary big" id="btnWebAdd" type="button">＋ Добавить слово</button>');
  document.getElementById('btnWebAdd').addEventListener('click', () => { form.classList.add('open'); document.getElementById('fTerm').focus(); });
  // новая вкладка на телефоне начинается сверху, а не там, где остановилась прошлая
  document.getElementById('nav').addEventListener('click', e => { if (e.target.closest('button') && innerWidth <= 700) scrollTo(0, 0); });
});

// ---------- Телефон: выделили слово пальцем → «В карточки» ----------
// Safari не присылает mouseup, когда двигают «ручки» выделения. Ждём, пока выделение остановится, и присылаем его сами.
(() => {
  let timer = 0, finger = false;
  document.addEventListener('pointerdown', e => { finger = e.pointerType === 'touch'; }, true);
  document.addEventListener('selectionchange', () => {
    clearTimeout(timer);
    if (!finger) return;
    timer = setTimeout(() => {
      const sel = getSelection(), n = sel.rangeCount && !sel.isCollapsed ? sel.getRangeAt(0).startContainer : null;
      const el = n && (n.nodeType === 1 ? n : n.parentElement);
      if (!el) { document.querySelectorAll('.rd-selbtn').forEach(b => b.remove()); return; }   // выделение сняли
      document.documentElement.dataset.selbtn = sel.getRangeAt(0).getBoundingClientRect().bottom > innerHeight * 0.6 ? 'top' : 'bottom';
      el.dispatchEvent(new MouseEvent('mouseup', { bubbles: true, button: 0 }));
    }, 400);
  });
})();
