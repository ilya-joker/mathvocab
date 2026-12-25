'use strict';
/* Мост между страницей и окном программы: страница может только сообщить выбранную тему
   (чтобы перекрасить заголовок окна) и что перенос данных закончен, и узнать дату последней копии на ПК.
   Больше ничего странице не доступно. */
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('mathvocabApp', {
  setTheme: theme => ipcRenderer.send('theme', String(theme)),
  moved: () => ipcRenderer.send('moved'),
  lastCopy: () => ipcRenderer.invoke('last-copy'),
});
