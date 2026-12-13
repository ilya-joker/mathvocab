'use strict';
/* =====================================================================
   MathVocab — окно программы (Electron).
   Запускает «внутренности» (server.js) и открывает окно с интерфейсом.
   Данные лежат в  Документы\MathVocab\vocab.db  (+ папка backups).
   ===================================================================== */
const { app, BrowserWindow, Menu, shell, dialog, session, ipcMain, nativeTheme, safeStorage } = require('electron');
const path = require('path');
const { startServer } = require('./server');

let win = null;
let srv = null;

// Постоянный порт: адрес страницы одинаковый при каждом запуске, поэтому окно «помнит»
// мелочи (последний режим, тему в форме и т.п.). Если порт занят — берётся любой свободный.
const PORT = 47815;

// Страница сообщает выбранную тему → красим заголовок окна Windows и фон окна
ipcMain.on('theme', (_e, theme) => {
  nativeTheme.themeSource = theme === 'auto' ? 'system' : theme === 'dark' ? 'dark' : 'light';
  if (win) win.setBackgroundColor(nativeTheme.shouldUseDarkColors ? '#12141c' : '#f4f5f9');
});

// Только одна копия программы: при повторном запуске просто показываем уже открытое окно.
if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (win) { if (win.isMinimized()) win.restore(); win.focus(); }
  });

  app.whenReady().then(async () => {
    const dataDir = path.join(app.getPath('documents'), 'MathVocab');
    const opts = {
      dataDir,
      seedFile: path.join(__dirname, 'seed_words.csv'),
      staticDir: path.join(__dirname, 'static'),
      openFolder: () => shell.openPath(dataDir),
      // 1.8.3: ключ Claude API — в AppData\Roaming\MathVocab (не в OneDrive), зашифрован средствами Windows
      aiFile: path.join(app.getPath('userData'), 'claude-ai.json'),
      aiCrypt: safeStorage.isEncryptionAvailable() ? {
        encrypt: t => safeStorage.encryptString(t).toString('base64'),
        decrypt: b => safeStorage.decryptString(Buffer.from(b, 'base64')),
      } : null,
    };
    try {
      try { srv = await startServer({ ...opts, port: PORT }); }
      catch (e) { if (e.code === 'EADDRINUSE') srv = await startServer({ ...opts, port: 0 }); else throw e; }
    } catch (e) {
      dialog.showErrorBox('MathVocab', 'Программа не смогла запуститься:\n\n' + (e.stack || e));
      app.quit();
      return;
    }

    // Экспорт CSV: спрашиваем, куда сохранить файл (по умолчанию — «Загрузки»)
    session.defaultSession.on('will-download', (_e, item) => {
      item.setSaveDialogOptions({ defaultPath: path.join(app.getPath('downloads'), item.getFilename()) });
    });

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
    win.maximize();
    win.show();
    win.loadURL(srv.url);
    // F12 — инструменты разработчика (если захотите что-то отладить)
    win.webContents.on('before-input-event', (_e, input) => {
      if (input.type === 'keyDown' && input.key === 'F12') win.webContents.toggleDevTools();
    });
    // внешние ссылки открываем в обычном браузере
    win.webContents.setWindowOpenHandler(({ url }) => { shell.openExternal(url); return { action: 'deny' }; });
    win.on('closed', () => { win = null; });
  });

  app.on('window-all-closed', () => {
    if (srv) srv.close();
    app.quit();
  });
}
