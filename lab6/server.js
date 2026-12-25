require('dotenv').config();

const path = require('path');
const express = require('express');
const session = require('express-session');
const passport = require('passport');
const GoogleStrategy = require('passport-google-oauth20').Strategy;

const {
  GOOGLE_CLIENT_ID,
  GOOGLE_CLIENT_SECRET,
  GOOGLE_CALLBACK_URL = 'http://localhost:3000/auth/google/callback',
  SESSION_SECRET,
  PORT = 3000,
} = process.env;

if (!GOOGLE_CLIENT_ID || !GOOGLE_CLIENT_SECRET || !SESSION_SECRET) {
  console.error('Заполните GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET и SESSION_SECRET в файле .env');
  process.exit(1);
}

const app = express();

// ---- Хранилище пользователей (в памяти; для лабораторной достаточно) ----
// Ключ — Google ID (поле sub), он неизменен, в отличие от email.
const users = new Map();

// ---- Настройка Passport ----
passport.use(
  new GoogleStrategy(
    {
      clientID: GOOGLE_CLIENT_ID,
      clientSecret: GOOGLE_CLIENT_SECRET,
      callbackURL: GOOGLE_CALLBACK_URL,
      scope: ['profile', 'email'],
    },
    (accessToken, refreshToken, profile, done) => {
      // Вызывается после успешного обмена code -> token и получения профиля.
      let user = users.get(profile.id);
      if (!user) {
        user = {
          id: profile.id,
          name: profile.displayName,
          email: profile.emails && profile.emails[0] && profile.emails[0].value,
          emailVerified: profile.emails && profile.emails[0] && profile.emails[0].verified,
          photo: profile.photos && profile.photos[0] && profile.photos[0].value,
          createdAt: new Date().toISOString(),
        };
        users.set(profile.id, user); // регистрация при первом входе
      }
      user.lastLoginAt = new Date().toISOString();
      return done(null, user);
    }
  )
);

// В сессии храним только id, остальное берём из хранилища.
passport.serializeUser((user, done) => done(null, user.id));
passport.deserializeUser((id, done) => done(null, users.get(id) || false));

// ---- Middleware ----
app.use(
  session({
    secret: SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      sameSite: 'lax', // нужен lax, чтобы cookie ушла при редиректе с Google
      secure: process.env.NODE_ENV === 'production',
      maxAge: 1000 * 60 * 60, // 1 час
    },
  })
);
app.use(passport.initialize());
app.use(passport.session());

function ensureAuth(req, res, next) {
  if (req.isAuthenticated()) return next();
  res.redirect('/login');
}

const esc = (s = '') =>
  String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const page = (title, body) => `<!doctype html>
<html lang="ru"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<link rel="stylesheet" href="/style.css"></head>
<body><main class="card">${body}</main></body></html>`;

// ---- Маршруты ----
app.use(express.static(path.join(__dirname, 'public')));

app.get('/', (req, res) => {
  const body = req.user
    ? `<h1>Привет, ${esc(req.user.name)}!</h1>
       <p>Вы вошли через Google.</p>
       <p><a class="btn" href="/profile">Профиль</a>
          <a class="btn secondary" href="/logout">Выйти</a></p>`
    : `<h1>Лабораторная №6: SSO</h1>
       <p>Публичная страница. Войдите, чтобы увидеть профиль.</p>
       <p><a class="btn" href="/login">Войти</a></p>`;
  res.send(page('Главная', body));
});

app.get('/login', (req, res) => {
  if (req.user) return res.redirect('/profile');
  res.send(
    page(
      'Вход',
      `<h1>Вход</h1>
       <a class="btn google" href="/auth/google">Войти через Google</a>
       ${req.query.error ? '<p class="err">Не удалось войти. Попробуйте ещё раз.</p>' : ''}`
    )
  );
});

// 1) Перенаправляем пользователя на страницу согласия Google
app.get(
  '/auth/google',
  passport.authenticate('google', { scope: ['profile', 'email'], prompt: 'select_account' })
);

// 2) Google возвращает пользователя сюда с ?code=...
app.get(
  '/auth/google/callback',
  passport.authenticate('google', { failureRedirect: '/login?error=1' }),
  (req, res) => res.redirect('/profile')
);

// Защищённая страница
app.get('/profile', ensureAuth, (req, res) => {
  const u = req.user;
  res.send(
    page(
      'Профиль',
      `<h1>Профиль</h1>
       ${u.photo ? `<img class="avatar" src="${esc(u.photo)}" alt="avatar" referrerpolicy="no-referrer">` : ''}
       <table>
         <tr><th>Имя</th><td>${esc(u.name)}</td></tr>
         <tr><th>Email</th><td>${esc(u.email)} ${u.emailVerified ? '✔' : ''}</td></tr>
         <tr><th>Google ID</th><td>${esc(u.id)}</td></tr>
         <tr><th>Первый вход</th><td>${esc(u.createdAt)}</td></tr>
         <tr><th>Последний вход</th><td>${esc(u.lastLoginAt)}</td></tr>
       </table>
       <p><a class="btn secondary" href="/">На главную</a>
          <a class="btn secondary" href="/logout">Выйти</a></p>`
    )
  );
});

// JSON-версия для проверки
app.get('/api/me', ensureAuth, (req, res) => res.json(req.user));

app.get('/logout', (req, res, next) => {
  req.logout((err) => {
    if (err) return next(err);
    req.session.destroy(() => {
      res.clearCookie('connect.sid');
      res.redirect('/');
    });
  });
});

app.listen(PORT, () => console.log(`Сервер запущен: http://localhost:${PORT}`));
