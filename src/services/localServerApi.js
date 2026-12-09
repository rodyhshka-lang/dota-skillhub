async function requestJson(url, options = {}, errorMessage = 'Помилка запиту до сервера.') {
  const response = await fetch(url, {
    credentials: 'include',
    ...options
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.error || errorMessage);
  }

  return data;
}

function postJson(body) {
  return {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  };
}

export async function fetchSsrBanner() {
  return requestJson('/api/ssr/banner', {}, 'Не вдалося отримати SSR-блок із сервера.');
}

export async function setServerThemePreference(theme) {
  return requestJson(
    '/api/preferences/theme',
    postJson({ theme }),
    'Помилка зміни теми.'
  );
}

export async function fetchCurrentSession() {
  const response = await fetch('/api/auth/me', { credentials: 'include' });
  if (!response.ok) return { user: null };
  return response.json();
}

export async function registerUserOnServer({ login, password, favoriteHero }) {
  return requestJson(
    '/api/auth/register',
    postJson({ login, password, favoriteHero }),
    'Помилка реєстрації.'
  );
}

export async function loginUserOnServer({ login, password }) {
  return requestJson(
    '/api/auth/login',
    postJson({ login, password }),
    'Помилка входу.'
  );
}

export async function logoutUserOnServer() {
  await fetch('/api/auth/logout', {
    method: 'POST',
    credentials: 'include'
  });
}

export async function fetchCommentsPage(page = 1, limit = 3) {
  return requestJson(
    `/api/v1/comments?page=${page}&limit=${limit}`,
    {},
    'Не вдалося завантажити коментарі з REST API.'
  );
}

export async function fetchCommentsHtmlFragment(page = 1, limit = 3) {
  const response = await fetch(`/api/v1/comments/html?page=${page}&limit=${limit}`, {
    credentials: 'include'
  });

  if (!response.ok) {
    throw new Error('Не вдалося отримати HTML-фрагмент коментарів.');
  }

  return {
    html: await response.text(),
    page: Number(response.headers.get('X-Page')) || page,
    totalPages: Number(response.headers.get('X-Total-Pages')) || 1,
    total: Number(response.headers.get('X-Total-Count')) || 0
  };
}

export async function postCommentToServer({ author, text }) {
  return requestJson(
    '/api/v1/comments',
    postJson({ author, text }),
    'Помилка збереження коментаря.'
  );
}

export async function deleteCommentOnServer(id) {
  return requestJson(
    `/api/v1/comments/${id}`,
    { method: 'DELETE' },
    'Помилка видалення коментаря.'
  );
}

export async function fetchServerBuilds() {
  return requestJson(
    '/api/v1/builds',
    {},
    'Не вдалося завантажити збірки з REST API.'
  );
}

export async function saveBuildToServer(buildPayload) {
  return requestJson(
    '/api/v1/builds',
    postJson(buildPayload),
    'Помилка збереження збірки.'
  );
}

export async function deleteBuildOnServer(id) {
  return requestJson(
    `/api/v1/builds/${id}`,
    { method: 'DELETE' },
    'Помилка видалення збірки.'
  );
}
