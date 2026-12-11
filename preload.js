'use strict';
/* Мост между страницей и окном программы: страница может только сообщить выбранную тему
   (чтобы перекрасить заголовок окна). Больше ничего странице не доступно. */
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('mathvocabApp', {
  setTheme: theme => ipcRenderer.send('theme', String(theme)),
});
