# Лабораторная работа №6. SSO через Google

Приложение на Node.js (Express + Passport), в котором вход выполняется через Google (OAuth 2.0 / OpenID Connect, протокол Authorization Code).

## Что реализовано

| Маршрут | Доступ | Описание |
|---|---|---|
| `GET /` | публичный | Главная, показывает состояние входа |
| `GET /login` | публичный | Страница с кнопкой «Войти через Google» |
| `GET /auth/google` | публичный | Редирект на Google (запрос `profile`, `email`) |
| `GET /auth/google/callback` | публичный | Приём `code` от Google, обмен на токен, создание сессии |
| `GET /profile` | только после входа | Имя, email, фото, Google ID, время входов |
| `GET /api/me` | только после входа | То же в JSON |
| `GET /logout` | любой | Уничтожает сессию |

Особенности:
- Пользователь регистрируется автоматически при первом входе. Ключ — неизменяемый Google ID (`sub`), а не email.
- В сессии хранится только id пользователя; cookie `httpOnly`, `sameSite=lax`, `secure` в production.
- Вывод экранируется (защита от XSS), неавторизованные запросы к защищённым страницам уходят на `/login`.
- Секреты читаются из `.env`, в репозиторий они не попадают (`.gitignore`).

## Как работает SSO (для отчёта)

1. Пользователь нажимает «Войти через Google» → `GET /auth/google`.
2. Приложение отвечает редиректом на `accounts.google.com` с `client_id`, `redirect_uri`, `scope`, `response_type=code`.
3. Пользователь входит в Google и даёт согласие на доступ к профилю и email.
4. Google перенаправляет браузер на `redirect_uri` с одноразовым `code`.
5. Сервер приложения обменивает `code` + `client_secret` на токены (прямой запрос сервер→Google), получает профиль.
6. Вызывается `verify`-колбэк: пользователь находится или создаётся, Passport кладёт его id в сессию.
7. Дальнейшие запросы авторизуются по cookie сессии.

## Настройка Google Cloud (один раз)

1. Откройте <https://console.cloud.google.com/> и создайте проект.
2. **APIs & Services → OAuth consent screen**: тип *External*, укажите название приложения и свой email. В режиме *Testing* добавьте свой Google-аккаунт в **Test users**.
3. **APIs & Services → Credentials → Create credentials → OAuth client ID**:
   - Application type: **Web application**
   - Authorized JavaScript origins: `http://localhost:3000`
   - Authorized redirect URIs: `http://localhost:3000/auth/google/callback`
4. Скопируйте **Client ID** и **Client secret**.

## Запуск

```bash
npm install
cp .env.example .env      # Windows: copy .env.example .env
# впишите GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET и случайный SESSION_SECRET
npm start
```

Откройте <http://localhost:3000> → «Войти» → «Войти через Google».

Сгенерировать `SESSION_SECRET`:
```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

## Частые ошибки

- **redirect_uri_mismatch** — адрес в `.env` и в Google Console не совпадает символ в символ (порт, `http`/`https`, слэш).
- **Error 403: access_denied** — приложение в режиме Testing, а ваш аккаунт не добавлен в Test users.
- После входа возвращает на `/login?error=1` — неверный Client secret или пользователь отказался от доступа.

## Структура

```
server.js        — сервер, стратегия Passport, маршруты
public/style.css — оформление
.env.example     — шаблон настроек
package.json
```

## Идеи для доработки

- Хранить пользователей в БД (SQLite/PostgreSQL) и сессии в Redis/БД.
- Ограничить вход доменом (`profile._json.hd`).
- Добавить второго провайдера (GitHub, Яндекс ID).
