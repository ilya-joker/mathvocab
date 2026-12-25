'use strict';
/* =====================================================================
   MathVocab — окно программы (Electron).
   С версии 2.0.0 программа открывает сайт MathVocab: у ПК и телефона одна база и один прогресс.
   Самый первый запуск 2.0.0 — переезд: программа сохраняет в папку Документы\MathVocab то, что раньше
   помнило только её окно (чтение, аудирование, «6 минут», паузы уроков), и открывает страницу переноса.
   Старые файлы vocab.db и english.db остаются на ПК нетронутыми.
   Раз в день программа сама сохраняет копию данных сайта в Документы\MathVocab\backups.
   ===================================================================== */
const { app, BrowserWindow, Menu, shell, dialog, session, ipcMain, nativeTheme } = require('electron');
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const SITE = new URL(process.env.MATHVOCAB_SITE || 'https://mathvocab.ilya-koloshin.workers.dev').origin;
const PORT = 47815;          // адрес прежней программы: память её окна привязана к нему
let win = null;

const onSite = url => { try { return new URL(url).origin === SITE; } catch (_) { return false; } };
const movedFile = () => path.join(app.getPath('userData'), 'web.json');
const moved = () => { try { return JSON.parse(fs.readFileSync(movedFile(), 'utf8')).site === SITE; } catch (_) { return false; } };

// Страница сообщает выбранную тему → красим заголовок окна Windows и фон окна
ipcMain.on('theme', (_e, theme) => {
  nativeTheme.themeSource = theme === 'auto' ? 'system' : theme === 'dark' ? 'dark' : 'light';
  if (win) win.setBackgroundColor(nativeTheme.shouldUseDarkColors ? '#12141c' : '#f4f5f9');
});
// Страница переноса сообщает, что всё перенесено → дальше программа сразу открывает сайт
ipcMain.on('moved', e => {
  if (e.senderFrame && onSite(e.senderFrame.url)) fs.writeFileSync(movedFile(), JSON.stringify({ site: SITE, moved_at: new Date().toISOString() }));
});

/** Память окна прежней программы → Документы\MathVocab\web-local.json (его читает страница переноса). */
async function saveWindowMemory() {
  const dataDir = path.join(app.getPath('documents'), 'MathVocab');
  if (!fs.existsSync(path.join(dataDir, 'vocab.db'))) return;      // переносить нечего
  const { startServer } = require('./server');
  const srv = await startServer({ dataDir, seedFile: path.join(__dirname, 'seed_words.csv'), staticDir: path.join(__dirname, 'static'), port: PORT });
  try {
    await win.loadURL(srv.url);
    const saved = await win.webContents.executeJavaScript("Object.fromEntries(Object.entries(localStorage).filter(([k]) => k.startsWith('mv_')))");
    if (Object.keys(saved).length) fs.writeFileSync(path.join(dataDir, 'web-local.json'), JSON.stringify(saved));
    await win.loadURL('about:blank');
  } finally { srv.close(); }
}

// ---------- копия данных сайта на ПК ----------
const KEEP_COPIES = 30;
const COPY_NAME = /^site-\d{4}-\d\d-\d\d\.json\.gz$/;
const copyDir = () => path.join(app.getPath('documents'), 'MathVocab', 'backups');
const copies = () => { try { return fs.readdirSync(copyDir()).filter(n => COPY_NAME.test(n)).sort(); } catch (_) { return []; } };
let copyError = '', copying = false;

/** Раз в день: все данные сайта → backups\site-ГГГГ-ММ-ДД.json.gz. Храним последние 30 копий, остальные файлы в папке не трогаем. */
async function dailyCopy() {
  const d = new Date(), pad = n => String(n).padStart(2, '0');
  const name = `site-${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}.json.gz`;
  if (copying || copies().includes(name)) return;
  copying = true;
  try {
    const res = await session.defaultSession.fetch(SITE + '/api/web/dump', { credentials: 'include', cache: 'no-store' });
    if (res.status === 401) return;                                  // ещё не вошли: сделаем копию после входа
    if (!res.ok) throw new Error('сайт ответил ' + res.status);
    const text = await res.text(), data = JSON.parse(text);
    if (data.format !== 'mathvocab-web-1' || !data.decks.math.words.rows.length) throw new Error('сайт прислал неполные данные');
    fs.mkdirSync(copyDir(), { recursive: true });
    const file = path.join(copyDir(), name);
    fs.writeFileSync(file + '.tmp', zlib.gzipSync(text));
    fs.renameSync(file + '.tmp', file);                              // недописанный файл не останется под именем копии
    copyError = '';
    for (const old of copies().slice(0, -KEEP_COPIES)) fs.unlinkSync(path.join(copyDir(), old));
  } catch (e) {
    copyError = e.message || String(e);
  } finally { copying = false; }
}
// Настройки показывают, когда сделана последняя копия
ipcMain.handle('last-copy', async e => {
  if (!e.senderFrame || !onSite(e.senderFrame.url)) return null;
  await dailyCopy();
  const last = copies().pop();
  return { date: last ? last.slice(5, 15) : '', error: copyError };
});

function offlinePage(target) {
  const dark = nativeTheme.shouldUseDarkColors;
  return 'data:text/html;charset=utf-8,' + encodeURIComponent(`<title>MathVocab</title><body style="margin:0;height:100vh;display:grid;place-items:center;font:18px/1.5 'Segoe UI',sans-serif;background:${dark ? '#12141c' : '#f4f5f9'};color:${dark ? '#e6e8f0' : '#1f2333'}">
<div style="text-align:center"><h2>Нет связи с сайтом MathVocab</h2><p>Проверьте интернет. Прогресс хранится на сайте и не пропал.</p>
<p><a href="${target}" style="display:inline-block;padding:12px 22px;border-radius:12px;background:#4f46e5;color:#fff;text-decoration:none">Повторить</a></p></div>`);
}

// Только одна копия программы: при повторном запуске просто показываем уже открытое окно.
if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (win) { if (win.isMinimized()) win.restore(); win.focus(); }
  });
  app.on('window-all-closed', () => app.quit());

  app.whenReady().then(async () => {
    // Сохранение файлов: спрашиваем, куда (по умолчанию — «Загрузки»)
    session.defaultSession.on('will-download', (_e, item) => {
      item.setSaveDialogOptions({ defaultPath: path.join(app.getPath('downloads'), item.getFilename()) });
    });
    // Микрофон и прочие разрешения — только нашему сайту
    session.defaultSession.setPermissionRequestHandler((wc, _permission, allow) => allow(onSite(wc.getURL())));

    Menu.setApplicationMenu(null);
    win = new BrowserWindow({
      width: 1200, height: 860, minWidth: 760, minHeight: 560,
      title: 'MathVocab',
      show: false,
      icon: path.join(__dirname, 'static', 'icon.png'),
      backgroundColor: '#f4f5f9',
      autoHideMenuBar: true,
      webPreferences: { contextIsolation: true, preload: path.join(__dirname, 'preload.js') },
    });
    const wc = win.webContents;
    win.on('closed', () => { win = null; });
    // F5 — обновить страницу, F12 — инструменты разработчика
    wc.on('before-input-event', (_e, input) => {
      if (input.type !== 'keyDown') return;
      if (input.key === 'F5') wc.reload();
      if (input.key === 'F12') wc.toggleDevTools();
    });
    // внешние ссылки открываем в обычном браузере
    const outside = url => { if (/^https?:/.test(url)) shell.openExternal(url); };
    wc.setWindowOpenHandler(({ url }) => { outside(url); return { action: 'deny' }; });
    wc.on('will-navigate', e => { if (!onSite(e.url)) { e.preventDefault(); outside(e.url); } });
    wc.on('did-fail-load', (_e, code, _text, url, isMain) => {
      if (isMain && code !== -3 && onSite(url)) win.loadURL(offlinePage(url));      // -3: загрузку сменила другая
    });

    // копия — после открытия сайта; если программа не закрывается сутками, проверяем раз в час
    wc.on('did-finish-load', () => { if (onSite(wc.getURL()) && moved()) dailyCopy(); });
    setInterval(() => { if (moved()) dailyCopy(); }, 3600e3);

    const first = !moved();
    if (first) {
      try { await saveWindowMemory(); } catch (e) {
        dialog.showErrorBox('MathVocab', 'Не удалось подготовить перенос. Закройте другие окна MathVocab и запустите программу ещё раз.\n\n' + (e.message || e));
        app.quit();
        return;
      }
    }
    win.maximize();
    win.show();
    win.loadURL(SITE + (first ? '/import' : '/')).catch(() => {});      // ошибку покажет did-fail-load
  });
}
