'use strict';
/* Общий прогресс, который программа на ПК хранит в памяти окна (localStorage): чтение, аудирование, «6 минут»,
   входной тест, пауза урока, список ошибок, звуки и оформление. В вебе он лежит в общей базе.

   app.js по-прежнему читает и пишет localStorage. Этот файл загружается раньше всех:
     1) берёт свежие значения, вставленные сервером в страницу (window.MV_STATE);
     2) отправляет каждое изменение на сервер;
     3) при возвращении на страницу забирает то, что сделано на другом устройстве.
   Если одно и то же менялось на двух устройствах, значения объединяются по записям (урок, статья, выпуск). */
const MvSync = (() => {
  const BASE = 'mvsync_base';                              // значения на момент последней синхронизации: { epoch, rev, keys: { ключ: [rev, строка] } }
  const LOCAL = new Set(['activity', 'deck', 'mode', 'theme', 'font_scale', 'tts_voice', 'stats_days', 'map_view', 'lastCat', 'lastDiff'].map(k => 'mv_' + k));
  const DEEP = new Set(['mv_reading', 'mv_listening', 'mv_six']);   // объединять и внутри записи
  const ATOMIC = new Set(['mv_placement', 'mv_placement_result']);
  const synced = k => /^mv_[\w.:-]{1,80}$/.test(k) && !LOCAL.has(k);
  const nativeSet = Storage.prototype.setItem;
  const rawSet = (k, v) => nativeSet.call(localStorage, k, v);
  const parse = s => { try { return s === null || s === undefined ? undefined : JSON.parse(s); } catch (_) { return undefined; } };
  const plain = v => !!v && typeof v === 'object' && !Array.isArray(v);
  const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);

  /** Трёхстороннее объединение: что изменилось здесь — отсюда, остальное — с сервера. */
  function merge(base, mine, theirs, depth) {
    if (eq(mine, base)) return theirs;
    if (eq(theirs, base) || depth <= 0 || !plain(mine) || !plain(theirs)) return mine;
    const b = plain(base) ? base : {}, out = {};
    for (const k of new Set([...Object.keys(theirs), ...Object.keys(mine)])) {
      const v = merge(b[k], mine[k], theirs[k], depth - 1);
      if (v !== undefined) out[k] = v;
    }
    return out;
  }

  let timer = null, busy = null;
  let base = parse(localStorage.getItem(BASE));
  if (!base || !base.keys) base = { epoch: '', rev: 0, keys: {} };
  const saveBase = () => { try { rawSet(BASE, JSON.stringify(base)); } catch (_) { /* места нет — просто отправим лишний раз */ } };
  const localKeys = () => Object.keys(localStorage).filter(synced);
  const dirty = () => localKeys().filter(k => localStorage.getItem(k) !== (base.keys[k] || [])[1]);

  /** Принять значения с сервера. Возвращает true, если на этом устройстве что-то поменялось. */
  function apply(st) {
    let changed = false;
    if (st.epoch !== base.epoch) {      // на сайт заново перенесли данные с ПК: здешние старые значения больше не нужны
      if (base.epoch) for (const k of localKeys()) { localStorage.removeItem(k); changed = true; }
      base = { epoch: st.epoch, rev: 0, keys: {} };
    }
    for (const [k, value, rev] of st.items) {
      if (!synced(k)) continue;
      const old = (base.keys[k] || [])[1], mine = localStorage.getItem(k);
      let next = value;
      if (mine !== null && mine !== old && mine !== value) {
        next = JSON.stringify(merge(parse(old), parse(mine), parse(value), ATOMIC.has(k) ? 0 : DEEP.has(k) ? 2 : 1));
      }
      if (next !== mine) { rawSet(k, next); changed = true; }
      base.keys[k] = [rev, value];
    }
    base.rev = Math.max(base.rev, st.rev);
    saveBase();
    if (dirty().length) later();
    return changed;
  }

  const call = (method, body, keepalive) => fetch('/api/web/state' + (method === 'GET' ? `?since=${base.rev}&epoch=${encodeURIComponent(base.epoch)}` : ''), {
    method, keepalive, headers: { 'X-App': 'mathvocab', 'Content-Type': 'application/json' }, body: body && JSON.stringify(body),
  });
  const later = (ms = 700) => { clearTimeout(timer); timer = setTimeout(push, ms); };

  async function pushNow() {
    for (let i = 0; i < 4; i++) {
      const items = dirty().map(k => [k, localStorage.getItem(k), (base.keys[k] || [0])[0]]);
      if (!items.length) return true;
      const r = await call('POST', { epoch: base.epoch, items });
      if (!r.ok) return false;
      const j = await r.json();
      if (j.epoch !== base.epoch) { apply(j); continue; }
      for (const [k, rev] of j.saved) base.keys[k] = [rev, items.find(x => x[0] === k)[1]];
      apply({ epoch: j.epoch, rev: base.rev, items: j.newer });      // это же менялось на другом устройстве — объединяем и отправляем снова
    }
    return !dirty().length;
  }
  function push() {
    clearTimeout(timer);
    if (!busy) busy = pushNow().catch(() => false).then(ok => { busy = null; if (!ok) later(20000); return ok; });
    return busy;
  }
  async function pull() {
    await push();
    try { const r = await call('GET'); return r.ok ? apply(await r.json()) : false; } catch (_) { return false; }
  }

  Storage.prototype.setItem = function (k, v) {
    nativeSet.call(this, k, v);
    if (this === localStorage && synced(k)) later();
  };
  if (window.MV_STATE) apply(window.MV_STATE);
  else if (dirty().length) later();
  addEventListener('online', () => later(0));
  document.addEventListener('visibilitychange', () => { if (document.hidden && dirty().length) push(); });
  return { pull, push, dirty, merge };
})();
