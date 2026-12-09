import express from 'express';
import { readComments, writeComments } from '../storage.js';

const router = express.Router();

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function getCommentPage(query) {
  const page = Math.max(1, parseInt(query.page, 10) || 1);
  const limit = Math.max(1, Math.min(20, parseInt(query.limit, 10) || 3));
  const comments = readComments();
  const total = comments.length;
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const start = (page - 1) * limit;

  return {
    page,
    limit,
    total,
    totalPages,
    items: comments.slice(start, start + limit)
  };
}

// Коментарі з розбиттям на сторінки.
router.get('/', (req, res) => {
  const result = getCommentPage(req.query);

  res.json({
    ...result,
    hasMore: result.page < result.totalPages
  });
});

// HTML-фрагмент коментарів для вставлення на сторінку.
router.get('/html', (req, res) => {
  const { page, total, totalPages, items } = getCommentPage(req.query);

  const htmlFragment = items
    .map(
      (c) => `
      <article class="comment-item" data-comment-id="${c.id}">
        <div class="comment-header">
          <strong>${escapeHtml(c.author)}</strong>
          <span class="comment-date">${escapeHtml(c.date)} (HTML-фрагмент REST)</span>
        </div>
        <p>${escapeHtml(c.text)}</p>
      </article>`
    )
    .join('\n');

  res.setHeader('X-Page', String(page));
  res.setHeader('X-Total-Pages', String(totalPages));
  res.setHeader('X-Total-Count', String(total));
  res.type('text/html; charset=utf-8').send(htmlFragment);
});

// Додавання коментаря.
router.post('/', (req, res) => {
  const { author, text } = req.body || {};
  const cleanAuthor = String(req.user ? req.user.login : author || '').trim();
  const cleanText = String(text || '').trim();

  if (!cleanAuthor || !cleanText) {
    return res.status(400).json({ error: 'Вкажіть нікнейм та текст коментаря.' });
  }

  const now = new Date();
  const dateStr = now.toLocaleString('uk-UA', {
    timeZone: 'Europe/Kyiv',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });

  const newComment = {
    id: Date.now(),
    author: cleanAuthor,
    date: dateStr,
    text: cleanText
  };

  const comments = readComments();
  comments.unshift(newComment);
  writeComments(comments);

  res.status(201).json({
    message: 'Коментар збережено у файл comments.txt через REST API.',
    comment: newComment
  });
});

// Видаляти коментарі може лише адміністратор.
router.delete('/:id', (req, res) => {
  if (!req.user || req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Видалення коментарів дозволено лише адміністратору.' });
  }
  const targetId = Number(req.params.id);
  const comments = readComments();
  const filtered = comments.filter((c) => c.id !== targetId);
  writeComments(filtered);
  res.json({ ok: true, deletedId: targetId, remaining: filtered.length });
});

export default router;
