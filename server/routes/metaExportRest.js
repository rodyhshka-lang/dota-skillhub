import express from 'express';
import { readBuilds } from '../storage.js';

const router = express.Router();

// Експорт збірки у звичайний текстовий файл.
router.get('/builds/:id.txt', (req, res) => {
  const targetId = Number(req.params.id);
  const build = readBuilds().find((b) => Number(b.id) === targetId);

  if (!build) {
    return res.status(404).type('text/plain; charset=utf-8').send('Збірку не знайдено.');
  }

  const lines = [
    '====================================================',
    '  DOTAMETA & SKILLHUB — ЕКСПОРТ ЗБІРКИ (PATCH 7.42a)',
    '====================================================',
    `ID збірки:      ${build.id}`,
    `Герой:          ${build.hero}`,
    `Назва білду:    ${build.title}`,
    `Автор:          ${build.author || 'Гість'}`,
    `Тип шкоди:      ${build.damageType}`,
    `Показник DPS:   ${build.dpsText}`,
    `Загальна ціна:  ${build.cost}`,
    `Файл реплею:    ${build.replay}`,
    '----------------------------------------------------',
    'Склад артефактів:',
    ...(build.items && build.items.length > 0
      ? build.items.map((item, i) => `  ${i + 1}. ${item}`)
      : ['  (Артефакти не вказані)']),
    '===================================================='
  ];

  res.setHeader('Content-Disposition', `attachment; filename="build_${build.id}.txt"`);
  res.type('text/plain; charset=utf-8').send(lines.join('\n'));
});

export default router;
