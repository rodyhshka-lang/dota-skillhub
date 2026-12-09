import express from 'express';
import { readBuilds, writeBuilds } from '../storage.js';

const router = express.Router();

function escapeXml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function buildsToXml(builds) {
  const itemsXml = builds
    .map(
      (b) => `  <build id="${escapeXml(b.id)}">
    <hero>${escapeXml(b.hero)}</hero>
    <title>${escapeXml(b.title)}</title>
    <damageType>${escapeXml(b.damageType)}</damageType>
    <dpsText>${escapeXml(b.dpsText)}</dpsText>
    <cost>${escapeXml(b.cost)}</cost>
    <replay>${escapeXml(b.replay)}</replay>
    <author>${escapeXml(b.author || 'Гість')}</author>
    <items>${(b.items || []).map((i) => `<item>${escapeXml(i)}</item>`).join('')}</items>
  </build>`
    )
    .join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>\n<builds count="${builds.length}">\n${itemsXml}\n</builds>`;
}

// Список збірок у форматі JSON або XML.
router.get('/', (req, res) => {
  const builds = readBuilds();
  if (req.query.format === 'xml' || req.headers.accept === 'application/xml') {
    return res.type('application/xml; charset=utf-8').send(buildsToXml(builds));
  }
  res.json({ builds, count: builds.length });
});

// Одна збірка за її ID.
router.get('/:id', (req, res) => {
  const targetId = Number(req.params.id);
  const found = readBuilds().find((b) => Number(b.id) === targetId);
  if (!found) {
    return res.status(404).json({ error: `Збірку з ID ${req.params.id} не знайдено.` });
  }
  if (req.query.format === 'xml') {
    return res.type('application/xml; charset=utf-8').send(buildsToXml([found]));
  }
  res.json({ build: found });
});

// Створення нової збірки.
router.post('/', (req, res) => {
  const build = req.body;
  if (!build || !build.title || !build.hero) {
    return res.status(400).json({ error: 'Поля hero та title є обовʼязковими.' });
  }

  const saved = {
    id: Date.now(),
    hero: String(build.hero),
    title: String(build.title),
    damageType: String(build.damageType || 'Комбінований'),
    items: Array.isArray(build.items) ? build.items : [],
    dpsText: String(build.dpsText || '—'),
    cost: String(build.cost || '0 g'),
    replay: String(build.replay || 'match_custom.dem'),
    author: req.user ? req.user.login : 'Гість'
  };

  const builds = readBuilds();
  builds.unshift(saved);
  writeBuilds(builds);

  res.status(201).json({
    message: 'Збірку створено та збережено через REST API (POST /api/v1/builds).',
    build: saved
  });
});

// Видалення збірки доступне адміністратору.
router.delete('/:id', (req, res) => {
  if (!req.user || req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Видалення збірок дозволено лише адміністратору.' });
  }
  const targetId = Number(req.params.id);
  const builds = readBuilds();
  const filtered = builds.filter((b) => Number(b.id) !== targetId);
  if (filtered.length === builds.length) {
    return res.status(404).json({ error: 'Збірку не знайдено.' });
  }
  writeBuilds(filtered);
  res.json({ ok: true, deletedId: targetId });
});

export default router;
