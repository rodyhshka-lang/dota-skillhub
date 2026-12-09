import express from 'express';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import React from 'react';
import { renderToString } from 'react-dom/server';
import {
  ensureStorageInitialized,
  readUsers,
  writeUsers,
  readComments,
  readBuilds,
  hashPassword,
  verifyPassword
} from './storage.js';
import commentsRestRouter from './routes/commentsRest.js';
import buildsRestRouter from './routes/buildsRest.js';
import metaExportRestRouter from './routes/metaExportRest.js';
import swaggerDocsRouter from './routes/swaggerDocs.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3001;
const sessions = new Map();

function parseCookies(cookieHeader = '') {
  const list = {};
  cookieHeader.split(';').forEach((cookie) => {
    const parts = cookie.split('=');
    const key = parts.shift()?.trim();
    if (!key) return;
    list[key] = decodeURIComponent(parts.join('='));
  });
  return list;
}

ensureStorageInitialized();
app.use(express.json());

app.use((req, res, next) => {
  req.cookies = parseCookies(req.headers.cookie || '');
  const sid = req.cookies.dota_session;
  req.user = sid && sessions.has(sid) ? sessions.get(sid) : null;
  next();
});

function getServerTimeContext(cookieTheme) {
  const now = new Date();
  const kyivHourStr = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Europe/Kyiv',
    hour: '2-digit',
    hour12: false
  }).format(now);
  const hour = Number(kyivHourStr) % 24;
  const isNightHours = hour >= 20 || hour < 6;
  const effectiveTheme = cookieTheme || (isNightHours ? 'night' : 'day');
  const timeString = now.toLocaleTimeString('uk-UA', {
    timeZone: 'Europe/Kyiv',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit'
  });
  const periodLabel = isNightHours ? 'Нічний режим (20:00–06:00)' : 'Денний режим (06:00–20:00)';
  return { hour, isNightHours, effectiveTheme, timeString, periodLabel };
}

// Формуємо інформаційний блок на сервері.
app.get('/api/ssr/banner', (req, res) => {
  const usersCount = readUsers().length;
  const commentsCount = readComments().length;
  const buildsCount = readBuilds().length;
  const { effectiveTheme, timeString, periodLabel } = getServerTimeContext(req.cookies.dota_theme);

  const userGreeting = req.user
    ? `Активна сесія: ${req.user.login} (${req.user.role === 'admin' ? 'Адміністратор' : 'Гравець'})`
    : 'Гість (увійдіть у кабінет для збереження збірок)';

  const ssrElement = React.createElement(
    'div',
    { className: `ssr-banner-content theme-${effectiveTheme}` },
    React.createElement(
      'strong',
      null,
      `Час порталу: ${timeString} — ${periodLabel}`
    ),
    React.createElement(
      'p',
      null,
      `${userGreeting} | Файлова БД: користувачів — ${usersCount}, коментарів — ${commentsCount}, збірок — ${buildsCount}.`
    )
  );

  res.json({
    html: renderToString(ssrElement),
    theme: effectiveTheme,
    serverTime: timeString
  });
});

// Збереження вибраної теми в cookie.
app.post('/api/preferences/theme', (req, res) => {
  const { theme } = req.body || {};
  if (theme === 'auto') {
    res.setHeader('Set-Cookie', 'dota_theme=; Path=/; Max-Age=0; SameSite=Lax');
  } else if (theme === 'day' || theme === 'night') {
    res.setHeader('Set-Cookie', `dota_theme=${theme}; Path=/; Max-Age=86400; SameSite=Lax`);
  }
  const ctx = getServerTimeContext(theme === 'auto' ? undefined : theme);
  res.json({ ok: true, theme: ctx.effectiveTheme });
});

// Реєстрація та вхід користувачів.
app.post('/api/auth/register', (req, res) => {
  const { login, password, favoriteHero } = req.body || {};
  const cleanLogin = String(login || '').trim();
  const cleanPass = String(password || '');

  if (cleanLogin.length < 3) {
    return res.status(400).json({ error: 'Логін має містити щонайменше 3 символи.' });
  }
  if (cleanPass.length < 4) {
    return res.status(400).json({ error: 'Пароль має містити щонайменше 4 символи.' });
  }

  const users = readUsers();
  if (users.some((u) => u.login.toLowerCase() === cleanLogin.toLowerCase())) {
    return res.status(409).json({ error: `Користувач «${cleanLogin}» уже зареєстрований.` });
  }

  const newUser = {
    id: Date.now(),
    login: cleanLogin,
    passwordHash: hashPassword(cleanPass),
    role: 'player',
    rank: 'Legend II',
    favoriteHero: String(favoriteHero || 'Invoker').trim() || 'Invoker',
    createdAt: new Date().toISOString().slice(0, 10)
  };

  users.push(newUser);
  writeUsers(users);

  const publicUser = {
    id: newUser.id,
    login: newUser.login,
    role: newUser.role,
    rank: newUser.rank,
    favoriteHero: newUser.favoriteHero,
    createdAt: newUser.createdAt
  };

  const sid = crypto.randomUUID();
  sessions.set(sid, publicUser);
  res.setHeader('Set-Cookie', `dota_session=${sid}; Path=/; HttpOnly; SameSite=Lax; Max-Age=86400`);

  res.status(201).json({
    message: `Акаунт «${newUser.login}» успішно зареєстровано.`,
    user: publicUser
  });
});

app.post('/api/auth/login', (req, res) => {
  const { login, password } = req.body || {};
  const cleanLogin = String(login || '').trim();
  const cleanPass = String(password || '');

  const users = readUsers();
  const found = users.find((u) => u.login.toLowerCase() === cleanLogin.toLowerCase());

  if (!found || !verifyPassword(cleanPass, found.passwordHash)) {
    return res.status(401).json({ error: 'Невірний логін або пароль.' });
  }

  const publicUser = {
    id: found.id,
    login: found.login,
    role: found.role,
    rank: found.rank,
    favoriteHero: found.favoriteHero,
    createdAt: found.createdAt
  };

  const sid = crypto.randomUUID();
  sessions.set(sid, publicUser);
  res.setHeader('Set-Cookie', `dota_session=${sid}; Path=/; HttpOnly; SameSite=Lax; Max-Age=86400`);

  res.json({
    message: 'Вхід виконано успішно.',
    user: publicUser
  });
});

app.get('/api/auth/me', (req, res) => {
  const response = { user: req.user };
  if (req.user && req.user.role === 'admin') {
    response.usersList = readUsers().map((u) => ({
      id: u.id,
      login: u.login,
      role: u.role,
      rank: u.rank,
      favoriteHero: u.favoriteHero,
      createdAt: u.createdAt,
      hashPreview: `${u.passwordHash.slice(0, 18)}...`
    }));
  }
  res.json(response);
});

app.post('/api/auth/logout', (req, res) => {
  const sid = req.cookies.dota_session;
  if (sid) sessions.delete(sid);
  res.setHeader('Set-Cookie', 'dota_session=; Path=/; HttpOnly; Max-Age=0; SameSite=Lax');
  res.json({ ok: true });
});

// Підключаємо маршрути REST API.
app.use('/api/v1/comments', commentsRestRouter);
app.use('/api/v1/builds', buildsRestRouter);
app.use('/api/v1/export', metaExportRestRouter);
app.use('/api', swaggerDocsRouter);

// У production віддаємо зібраний React-застосунок.
const distPath = path.join(__dirname, '..', 'dist');
if (fs.existsSync(distPath)) {
  app.use(express.static(distPath));
  app.get('*', (req, res) => {
    if (req.path.startsWith('/api')) {
      return res.status(404).json({ error: 'API ендпоінт не знайдено.' });
    }
    res.sendFile(path.join(distPath, 'index.html'));
  });
}

app.listen(PORT, () => {
  console.log(`[DotaMeta REST Server] Запущено на порту ${PORT}`);
  console.log(`[Swagger UI] Документація API: /api/docs`);
});
