import React, { useState, useEffect } from 'react';
import {
  registerUserOnServer,
  loginUserOnServer,
  logoutUserOnServer,
  fetchCurrentSession
} from '../services/localServerApi.js';

export default function ProfilePage({ currentUser, onAuthChange, currentTheme, onThemeChange }) {
  const [authMode, setAuthMode] = useState('login'); // 'login' | 'register'
  const [loginInput, setLoginInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [favoriteHeroInput, setFavoriteHeroInput] = useState('Invoker');

  const [loginFormatHint, setLoginFormatHint] = useState('');
  const [statusMsg, setStatusMsg] = useState({ type: 'idle', text: '' });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [adminUsers, setAdminUsers] = useState([]);

  useEffect(() => {
    if (currentUser && currentUser.role === 'admin') {
      fetchCurrentSession().then((data) => {
        if (data.usersList) setAdminUsers(data.usersList);
      });
    } else {
      setAdminUsers([]);
    }
  }, [currentUser]);

  const handleLoginBlur = () => {
    const val = loginInput.trim();
    if (!val) {
      setLoginFormatHint('Поле логіну порожнє.');
      return;
    }
    const validPattern = /^[a-zA-Z0-9_]{3,20}$/;
    if (!validPattern.test(val)) {
      setLoginFormatHint('Логін має містити 3–20 латинських літер, цифр або підкреслення.');
    } else {
      setLoginFormatHint('Формат логіну коректний.');
    }
  };

  const handleAuthSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    setStatusMsg({ type: 'idle', text: '' });

    try {
      if (authMode === 'register') {
        const res = await registerUserOnServer({
          login: loginInput,
          password: passwordInput,
          favoriteHero: favoriteHeroInput
        });
        setStatusMsg({ type: 'success', text: res.message });
      } else {
        const res = await loginUserOnServer({
          login: loginInput,
          password: passwordInput
        });
        setStatusMsg({ type: 'success', text: res.message });
      }
      setLoginInput('');
      setPasswordInput('');
      if (onAuthChange) await onAuthChange();
    } catch (err) {
      setStatusMsg({ type: 'error', text: err.message });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleLogout = async () => {
    await logoutUserOnServer();
    setStatusMsg({ type: 'idle', text: 'Ви вийшли з акаунту.' });
    if (onAuthChange) await onAuthChange();
  };

  return (
    <main id="main" className="container single-column">
      <section className="card" aria-labelledby="profile-title">
        <h1 id="profile-title">Особистий кабінет</h1>
        <p className="muted">
          Увійдіть у свій профіль або створіть новий акаунт, щоб зберігати власні збірки, керувати улюбленими героями та залишати коментарі.
        </p>

        <div className="theme-cookie-bar">
          <span>Тема оформлення інтерфейсу:</span>
          <div className="theme-buttons-row">
            <button
              type="button"
              className={`btn-secondary ${currentTheme === 'day' ? 'active-theme-btn' : ''}`}
              onClick={() => onThemeChange && onThemeChange('day')}
            >
              Денна тема
            </button>
            <button
              type="button"
              className={`btn-secondary ${currentTheme === 'night' ? 'active-theme-btn' : ''}`}
              onClick={() => onThemeChange && onThemeChange('night')}
            >
              Нічна тема
            </button>
            <button
              type="button"
              className="btn-secondary"
              onClick={() => onThemeChange && onThemeChange('auto')}
            >
              Автоматично (за часом доби)
            </button>
          </div>
        </div>

        {!currentUser ? (
          <>
            <div className="auth-tabs-row">
              <button
                type="button"
                className={authMode === 'login' ? 'btn-submit' : 'btn-secondary'}
                onClick={() => {
                  setAuthMode('login');
                  setStatusMsg({ type: 'idle', text: '' });
                }}
              >
                Вхід в акаунт
              </button>
              <button
                type="button"
                className={authMode === 'register' ? 'btn-submit' : 'btn-secondary'}
                onClick={() => {
                  setAuthMode('register');
                  setStatusMsg({ type: 'idle', text: '' });
                }}
              >
                Реєстрація нового гравця
              </button>
            </div>

            <form className="build-form login-form" onSubmit={handleAuthSubmit}>
              <div className="form-group">
                <label htmlFor="user-login">Логін гравця:</label>
                <input
                  type="text"
                  id="user-login"
                  name="user-login"
                  value={loginInput}
                  onChange={(e) => setLoginInput(e.target.value)}
                  onBlur={handleLoginBlur}
                  placeholder="Наприклад: player або admin"
                  required
                />
                {loginFormatHint && (
                  <small className="input-hint" aria-live="polite">
                    {loginFormatHint}
                  </small>
                )}
              </div>

              <div className="form-group">
                <label htmlFor="user-password">Пароль:</label>
                <input
                  type="password"
                  id="user-password"
                  name="user-password"
                  value={passwordInput}
                  onChange={(e) => setPasswordInput(e.target.value)}
                  placeholder="Введіть пароль..."
                  required
                />
              </div>

              {authMode === 'register' && (
                <div className="form-group">
                  <label htmlFor="user-fav-hero">Улюблений герой:</label>
                  <input
                    type="text"
                    id="user-fav-hero"
                    name="user-fav-hero"
                    value={favoriteHeroInput}
                    onChange={(e) => setFavoriteHeroInput(e.target.value)}
                    placeholder="Invoker, Bloodseeker, Juggernaut..."
                  />
                </div>
              )}

              <button type="submit" className="btn-submit" disabled={isSubmitting}>
                {isSubmitting
                  ? 'Обробка на сервері...'
                  : authMode === 'register'
                  ? 'Зареєструватися'
                  : 'Увійти в систему'}
              </button>

              {statusMsg.text && (
                <p
                  className={`game-message ${statusMsg.type === 'error' ? 'is-error' : 'is-success'}`}
                  role="alert"
                >
                  {statusMsg.text}
                </p>
              )}
            </form>

          </>
        ) : (
          <div className="user-cabinet" id="user-cabinet">
            <div className="cabinet-header">
              <h2>Вітаємо, {currentUser.login}!</h2>
              <span className="role-badge">
                {currentUser.role === 'admin' ? 'Адміністратор сайту' : 'Гравець Dota 2'}
              </span>
            </div>

            <div className="cabinet-stats">
              <p>
                Ранг у рейтингу: <strong>{currentUser.rank}</strong>
              </p>
              <p>
                Сигнатурний герой: <strong>{currentUser.favoriteHero}</strong>
              </p>
              <p>
                Дата реєстрації: <strong>{currentUser.createdAt}</strong>
              </p>
            </div>

            {currentUser.role === 'admin' && adminUsers.length > 0 && (
              <div className="admin-panel">
                <h3>Панель адміністратора — Зареєстровані користувачі</h3>
                <p className="muted">
                  Як адміністратор, ви також можете видаляти будь-які коментарі та збірки на вкладці «Каталог та Мапа».
                </p>
                <table className="builds-table">
                  <thead>
                    <tr>
                      <th scope="col">Логін</th>
                      <th scope="col">Роль</th>
                      <th scope="col">Ранг</th>
                      <th scope="col">Герой</th>
                      <th scope="col">Захист пароля</th>
                    </tr>
                  </thead>
                  <tbody>
                    {adminUsers.map((u) => (
                      <tr key={u.id}>
                        <td>{u.login}</td>
                        <td>{u.role}</td>
                        <td>{u.rank}</td>
                        <td>{u.favoriteHero}</td>
                        <td>
                          <code>{u.hashPreview}</code>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            <button type="button" className="btn-secondary" onClick={handleLogout}>
              Вийти з акаунту
            </button>
          </div>
        )}
      </section>
    </main>
  );
}
