# MathVocab в вебе

Тот же MathVocab, что и на ПК, но в браузере и с одной базой в облаке. Только для одного человека, вход по паролю.
Работает на бесплатном тарифе Cloudflare.

- `src/worker.js`: вход, страницы, озвучка.
- `src/vault.js`: хранилище (Durable Object с SQLite). Выполняет общий код `../server.js` и `../ai.js`.
- `src/store.js`: методы класса `Store` из `server.js` поверх облачной базы. Таблицы «Английского» лежат с приставкой `en__`.
- `src/shim/fs.cjs`: замена файлов на диске (картинки слов и настройки проверки лежат в той же базе).
- `pages/`: то, что есть только в вебе (`web.js` загружается перед `app.js`; `import.html` доступна по адресу `/import`).
- `pages/sync.js`: прогресс, который `app.js` хранит в localStorage (чтение, аудирование, «6 минут», паузы уроков, ошибки, звуки), лежит в общей базе. Проверка: `test/sync.mjs`.
- `build.mjs`: сборка в `.build/`. Озвучка режется на пакеты примерно по 1 МБ: на бесплатном тарифе не больше 20 000 файлов по 25 МиБ.

## Установка (один раз)

1. На [dash.cloudflare.com](https://dash.cloudflare.com) откройте Workers & Pages → Create application → GitHub и выберите репозиторий `mathvocab`.
2. Настройки проекта: имя `mathvocab`, ветка `main`, папка (Root directory) `web`, сборка (Build command) `npm run build`, публикация (Deploy command) `npx wrangler deploy`.
3. После первой публикации: Settings → Variables and Secrets, тип Secret: `APP_PASSWORD` (длинный пароль для входа), `GEMINI_API_KEY`, по желанию `GROQ_API_KEY`.
4. Откройте адрес сайта, войдите, затем на ПК откройте `/import` и выберите папку `Документы\MathVocab`.

Смена `APP_PASSWORD` завершает вход на всех устройствах. После каждого слияния в `main` сайт обновляется сам.

## Локально

```
npm install
echo "APP_PASSWORD=любой" > .dev.vars && echo "LOCAL_DEV=1" >> .dev.vars
npm run dev
```

`test/parity.mjs` переносит копию данных и сверяет ответы сайта с ответами программы на ПК.
