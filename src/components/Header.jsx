import React from 'react';
import { NavLink } from 'react-router-dom';

export default function Header() {
  return (
    <>
      <a className="skip-link" href="#main">
        Перейти до основного вмісту
      </a>

      <header className="site-header">
        <div className="container header-inner">
          <div className="logo">
            <span className="logo-badge">7.42a</span>
            <span className="logo-text">DotaMeta &amp; SkillHub</span>
          </div>

          <nav className="main-nav" aria-label="Головна навігація">
            <ul className="nav-list">
              <li>
                <NavLink
                  to="/builder"
                  className={({ isActive }) => (isActive ? 'active' : '')}
                >
                  Конструктор
                </NavLink>
              </li>
              <li>
                <NavLink
                  to="/catalog"
                  className={({ isActive }) => (isActive ? 'active' : '')}
                >
                  Каталог та Мапа
                </NavLink>
              </li>
              <li>
                <NavLink
                  to="/trainer"
                  className={({ isActive }) => (isActive ? 'active' : '')}
                >
                  Тренажер Invoker
                </NavLink>
              </li>
              <li>
                <NavLink
                  to="/profile"
                  className={({ isActive }) => (isActive ? 'active' : '')}
                >
                  Кабінет
                </NavLink>
              </li>
              <li>
                <a
                  href="/api/docs"
                  target="_blank"
                  rel="noreferrer"
                  title="Відкрити документацію сервісу"
                >
                  Документація API
                </a>
              </li>
            </ul>
          </nav>
        </div>
      </header>
    </>
  );
}
