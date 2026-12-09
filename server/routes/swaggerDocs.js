import express from 'express';

const router = express.Router();

const OPENAPI_SPEC = {
  openapi: '3.0.3',
  info: {
    title: 'DotaMeta & SkillHub REST API',
    version: '1.0.0',
    description:
      'RESTful API веб-застосунку DotaMeta & SkillHub (Лабораторна робота №6). Підтримує формати JSON, XML, HTML-фрагменти та plain text.'
  },
  servers: [{ url: '/', description: 'Поточний сервер (Cloud / Local)' }],
  paths: {
    '/api/v1/builds': {
      get: {
        summary: 'Отримати список усіх збірок (JSON або XML)',
        parameters: [
          {
            name: 'format',
            in: 'query',
            required: false,
            schema: { type: 'string', enum: ['json', 'xml'] },
            description: 'Формат відповіді (json за замовчуванням або xml)'
          }
        ],
        responses: {
          200: { description: 'Список збережених збірок' }
        }
      },
      post: {
        summary: 'Створити нову збірку артефактів',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['hero', 'title'],
                properties: {
                  hero: { type: 'string', example: 'Invoker' },
                  title: { type: 'string', example: 'Swagger Test Build 7.42a' },
                  damageType: { type: 'string', example: 'Магічний прокаст' },
                  items: {
                    type: 'array',
                    items: { type: 'string' },
                    example: ['Blink Dagger', 'Black King Bar', 'Phylactery']
                  },
                  dpsText: { type: 'string', example: '2 400 од.' },
                  cost: { type: 'string', example: '8 700 g' }
                }
              }
            }
          }
        },
        responses: {
          201: { description: 'Збірку успішно створено' },
          400: { description: 'Помилка валідації' }
        }
      }
    },
    '/api/v1/builds/{id}': {
      get: {
        summary: 'Отримати одну збірку за її ID',
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer', example: 101 } }],
        responses: {
          200: { description: 'Дані збірки' },
          404: { description: 'Збірку не знайдено' }
        }
      },
      delete: {
        summary: 'Видалити збірку за ID (потрібна сесія admin)',
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer', example: 101 } }],
        responses: {
          200: { description: 'Збірку видалено' },
          403: { description: 'Доступ лише для адміністратора' }
        }
      }
    },
    '/api/v1/comments': {
      get: {
        summary: 'Отримати коментарі з пагінацією у форматі JSON',
        parameters: [
          { name: 'page', in: 'query', schema: { type: 'integer', default: 1 } },
          { name: 'limit', in: 'query', schema: { type: 'integer', default: 3 } }
        ],
        responses: { 200: { description: 'Порція коментарів' } }
      },
      post: {
        summary: 'Додати новий коментар у файл comments.txt',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['author', 'text'],
                properties: {
                  author: { type: 'string', example: 'SwaggerTester' },
                  text: { type: 'string', example: 'Тестовий коментар через Swagger UI!' }
                }
              }
            }
          }
        },
        responses: { 201: { description: 'Коментар додано' } }
      }
    },
    '/api/v1/comments/html': {
      get: {
        summary: 'Отримати згенерований HTML-фрагмент коментарів для AJAX-вставки',
        parameters: [
          { name: 'page', in: 'query', schema: { type: 'integer', default: 1 } },
          { name: 'limit', in: 'query', schema: { type: 'integer', default: 3 } }
        ],
        responses: { 200: { description: 'HTML-розмітка списку коментарів (text/html)' } }
      }
    },
    '/api/v1/export/builds/{id}.txt': {
      get: {
        summary: 'Експортувати картку збірки у текстовий файл (.txt)',
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer', example: 101 } }],
        responses: { 200: { description: 'Текстовий звіт (text/plain)' } }
      }
    },
    '/api/auth/login': {
      post: {
        summary: 'Авторизація користувача (встановлює HttpOnly cookie)',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  login: { type: 'string', example: 'admin' },
                  password: { type: 'string', example: 'Admin2026' }
                }
              }
            }
          }
        },
        responses: { 200: { description: 'Успішний вхід' }, 401: { description: 'Невірні дані' } }
      }
    }
  }
};

// Опис API у форматі OpenAPI.
router.get('/openapi.json', (req, res) => {
  res.json(OPENAPI_SPEC);
});

// Сторінка документації Swagger UI.
router.get('/docs', (req, res) => {
  const html = `<!DOCTYPE html>
<html lang="uk">
<head>
  <meta charset="UTF-8" />
  <title>Swagger UI — DotaMeta & SkillHub REST API</title>
  <link rel="stylesheet" href="https://unpkg.com/swagger-ui-dist@5/swagger-ui.css" />
</head>
<body>
  <div id="swagger-ui"></div>
  <script src="https://unpkg.com/swagger-ui-dist@5/swagger-ui-bundle.js"></script>
  <script>
    window.onload = function () {
      SwaggerUIBundle({
        url: '/api/openapi.json',
        dom_id: '#swagger-ui'
      });
    };
  </script>
</body>
</html>`;
  res.type('text/html; charset=utf-8').send(html);
});

export default router;
