import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const DATA_DIR = path.join(__dirname, 'data');
export const USERS_FILE = path.join(DATA_DIR, 'users.json');
export const COMMENTS_FILE = path.join(DATA_DIR, 'comments.txt');
export const BUILDS_FILE = path.join(DATA_DIR, 'builds.json');

export function hashPassword(password, salt = crypto.randomBytes(16).toString('hex')) {
  const derivedKey = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derivedKey}`;
}

export function verifyPassword(password, storedHash) {
  if (!storedHash || !storedHash.includes(':')) return false;
  const [salt, originalKey] = storedHash.split(':');
  const derivedKey = crypto.scryptSync(password, salt, 64).toString('hex');
  const a = Buffer.from(originalKey, 'hex');
  const b = Buffer.from(derivedKey, 'hex');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export function ensureStorageInitialized() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }

  if (!fs.existsSync(USERS_FILE)) {
    const defaultUsers = [
      {
        id: 1,
        login: 'player',
        passwordHash: hashPassword('Dota2026'),
        role: 'player',
        rank: 'Divine III',
        favoriteHero: 'Invoker',
        createdAt: '2026-11-20'
      },
      {
        id: 2,
        login: 'admin',
        passwordHash: hashPassword('Admin2026'),
        role: 'admin',
        rank: 'Immortal (Top 500)',
        favoriteHero: 'Bloodseeker',
        createdAt: '2026-11-15'
      }
    ];
    fs.writeFileSync(USERS_FILE, JSON.stringify(defaultUsers, null, 2), 'utf-8');
  }

  if (!fs.existsSync(COMMENTS_FILE)) {
    const initialLines = [
      '1|SunStrike_Master|01.12.2026, 14:20|Перевірив білд на Інвокера в калькуляторі — проти 15 броні DPS реально вражає, але без BKB складно реалізувати.',
      '2|DotaEnjoyer_UA|01.12.2026, 19:45|Дякую за реплей на Bloodseeker! Дуже крутий таймінг виходу в ліс на 7-й хвилині.',
      '3|KezMain2026|02.12.2026, 11:10|У стійці катани з Daedalus крит вилітає майже кожен другий удар, топ збірка для пабліків.',
      '4|MidOrFeed_99|03.12.2026, 16:05|Проти високого магічного опору в 7.42a краще додати Caduceus або Hex.',
      '5|SupportMain_KPI|04.12.2026, 18:30|Корисна міні-мапа для новачків, одразу видно контроль рун і позицію Рошана.',
      '6|RoshHunter_UA|05.12.2026, 12:15|Conquistador’s Boots ідеально заходять на мобільних кері в ранньому мітгеймі!'
    ];
    fs.writeFileSync(COMMENTS_FILE, initialLines.join('\n') + '\n', 'utf-8');
  }

  if (!fs.existsSync(BUILDS_FILE)) {
    const initialBuilds = [
      {
        id: 101,
        hero: 'Invoker',
        title: 'Classic Exort Combo (7.42a)',
        damageType: 'Магічний прокаст',
        items: ['Blink Dagger', 'Black King Bar', "Aghanim's Scepter", 'Octarine Core'],
        dpsText: '2 250 од.',
        cost: '15 300 g',
        replay: 'match_88412.dem',
        author: 'SunStrike_Master'
      },
      {
        id: 102,
        hero: 'Bloodseeker',
        title: 'Conquistador Rupture Carry',
        damageType: 'Фізичний DPS',
        items: ["Conquistador's Boots (7.42)", 'Maelstrom', 'Black King Bar', 'Butterfly'],
        dpsText: '435 од./сек',
        cost: '19 550 g',
        replay: 'match_88499.dem',
        author: 'admin'
      },
      {
        id: 103,
        hero: 'Pudge',
        title: 'Unkillable Tank',
        damageType: 'Комбінований',
        items: ['Blink Dagger', 'Eternal Shroud', "Aghanim's Scepter", 'Heart of Tarrasque'],
        dpsText: '290 од./сек',
        cost: '15 400 g',
        replay: 'match_88510.dem',
        author: 'player'
      }
    ];
    fs.writeFileSync(BUILDS_FILE, JSON.stringify(initialBuilds, null, 2), 'utf-8');
  }
}

function readJsonFile(filePath) {
  return JSON.parse(fs.readFileSync(filePath, 'utf-8'));
}

function writeJsonFile(filePath, data) {
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf-8');
}

export function readUsers() {
  ensureStorageInitialized();
  return readJsonFile(USERS_FILE);
}

export function writeUsers(users) {
  writeJsonFile(USERS_FILE, users);
}

export function readComments() {
  ensureStorageInitialized();
  const raw = fs.readFileSync(COMMENTS_FILE, 'utf-8');
  return raw
    .split(/\r?\n/)
    .filter((line) => line.trim().length > 0)
    .map((line) => {
      const [id, author, date, ...rest] = line.split('|');
      return {
        id: Number(id) || Date.now(),
        author: author || 'Гість',
        date: date || 'Нещодавно',
        text: rest.join('|')
      };
    });
}

export function writeComments(comments) {
  const lines = comments.map((c) => {
    const safeAuthor = String(c.author).replace(/\|/g, '/').replace(/\r?\n/g, ' ');
    const safeDate = String(c.date).replace(/\|/g, '/');
    const safeText = String(c.text).replace(/\|/g, '/').replace(/\r?\n/g, ' ');
    return `${c.id}|${safeAuthor}|${safeDate}|${safeText}`;
  });
  fs.writeFileSync(COMMENTS_FILE, lines.join('\n') + (lines.length ? '\n' : ''), 'utf-8');
}

export function readBuilds() {
  ensureStorageInitialized();
  return readJsonFile(BUILDS_FILE);
}

export function writeBuilds(builds) {
  writeJsonFile(BUILDS_FILE, builds);
}
