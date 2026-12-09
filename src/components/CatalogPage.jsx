import React, { useState, useEffect } from 'react';
import { fetchLiveMatchBuilds } from '../services/openDotaApi.js';
import {
  fetchCommentsPage,
  fetchCommentsHtmlFragment,
  postCommentToServer,
  deleteCommentOnServer
} from '../services/localServerApi.js';

export default function CatalogPage({
  builds,
  onImportBuilds,
  onDeleteBuild,
  currentUser,
  onCommentChange
}) {
  const [selectedSide, setSelectedSide] = useState(null);

  const [renderMode, setRenderMode] = useState('json'); // 'json' | 'html'
  const [comments, setComments] = useState([]);
  const [commentsHtml, setCommentsHtml] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalComments, setTotalComments] = useState(0);
  const [isLoadingComments, setIsLoadingComments] = useState(false);

  const [authorInput, setAuthorInput] = useState('');
  const [textInput, setTextInput] = useState('');
  const [commentStatus, setCommentStatus] = useState({ type: 'idle', message: '' });

  const [isLoadingMatches, setIsLoadingMatches] = useState(false);
  const [matchStatus, setMatchStatus] = useState({ type: 'idle', message: '' });

  const loadComments = async (targetPage, append = false, modeOverride = renderMode) => {
    setIsLoadingComments(true);
    try {
      if (modeOverride === 'html') {
        const data = await fetchCommentsHtmlFragment(targetPage, 3);
        setCommentsHtml((prev) => (append ? `${prev}\n${data.html}` : data.html));
        setPage(data.page);
        setTotalPages(data.totalPages);
        setTotalComments(data.total);
      } else {
        const data = await fetchCommentsPage(targetPage, 3);
        setComments((prev) => (append ? [...prev, ...data.items] : data.items));
        setPage(data.page);
        setTotalPages(data.totalPages);
        setTotalComments(data.total);
      }
    } catch (err) {
      setCommentStatus({
        type: 'error',
        message: err.message || 'Не вдалося завантажити коментарі.'
      });
    } finally {
      setIsLoadingComments(false);
    }
  };

  useEffect(() => {
    loadComments(1, false, renderMode);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [renderMode]);

  const handleFetchLiveBuilds = async () => {
    if (isLoadingMatches) return;
    setIsLoadingMatches(true);
    setMatchStatus({
      type: 'loading',
      message: 'Завантаження реальних збірок з останніх про-матчів через OpenDota API...'
    });

    try {
      const liveBuilds = await fetchLiveMatchBuilds();
      onImportBuilds(liveBuilds);
      setMatchStatus({
        type: 'success',
        message: `Додано ${liveBuilds.length} актуальних збірок із реальних матчів OpenDota API.`
      });
    } catch (err) {
      setMatchStatus({
        type: 'error',
        message: err.message || 'Помилка завантаження матчів із OpenDota API.'
      });
    } finally {
      setIsLoadingMatches(false);
    }
  };

  const handleAddComment = async (e) => {
    e.preventDefault();
    const authorToSend = currentUser ? currentUser.login : authorInput.trim();
    if (!authorToSend || !textInput.trim()) return;

    try {
      const res = await postCommentToServer({
        author: authorToSend,
        text: textInput.trim()
      });
      setAuthorInput('');
      setTextInput('');
      setCommentStatus({
        type: 'success',
        message: res.message
      });
      await loadComments(1, false, renderMode);
      if (onCommentChange) onCommentChange();
    } catch (err) {
      setCommentStatus({
        type: 'error',
        message: err.message
      });
    }
  };

  const handleLoadNextPage = () => {
    if (isLoadingComments || page >= totalPages) return;
    loadComments(page + 1, true, renderMode);
  };

  const handleDeleteComment = async (id) => {
    try {
      await deleteCommentOnServer(id);
      await loadComments(1, false, renderMode);
      if (onCommentChange) onCommentChange();
    } catch (err) {
      setCommentStatus({ type: 'error', message: err.message });
    }
  };

  return (
    <main id="main" className="container single-column">
      <section className="card" aria-labelledby="catalog-title">
        <div className="inventory-header-row">
          <h1 id="catalog-title">Каталог популярних збірок</h1>
          <div className="rest-actions-row">
            <a
              href="/api/v1/builds?format=xml"
              target="_blank"
              rel="noreferrer"
              className="btn-secondary"
            >
              Завантажити в XML
            </a>
            <button
              type="button"
              className="btn-submit"
              disabled={isLoadingMatches}
              aria-busy={isLoadingMatches}
              onClick={handleFetchLiveBuilds}
            >
              {isLoadingMatches ? 'Завантаження матчів...' : 'Підтягнути збірки зі свіжих матчів API'}
            </button>
          </div>
        </div>

        {matchStatus.message && (
          <p
            className={`game-message ${
              matchStatus.type === 'error'
                ? 'is-error'
                : matchStatus.type === 'success'
                ? 'is-success'
                : ''
            }`}
            role="status"
            aria-live="polite"
          >
            {matchStatus.message}
          </p>
        )}

        <table className="builds-table">
          <caption>Збережені збірки гравців та актуальні білди з OpenDota</caption>
          <thead>
            <tr>
              <th scope="col">Герой</th>
              <th scope="col">Назва білду</th>
              <th scope="col">Артефакти</th>
              <th scope="col">DPS / KDA</th>
              <th scope="col">Вартість</th>
              <th scope="col">Експорт та дії</th>
            </tr>
          </thead>
          <tbody>
            {builds.map((b, index) => (
              <tr key={`${b.title}-${b.replay}-${index}`}>
                <td>{b.hero}</td>
                <td>{b.title}</td>
                <td>{b.items && b.items.length > 0 ? b.items.join(', ') : b.damageType}</td>
                <td>{b.dpsText}</td>
                <td>{b.cost}</td>
                <td>
                  {b.id ? (
                    <a
                      href={`/api/v1/export/builds/${b.id}.txt`}
                      target="_blank"
                      rel="noreferrer"
                    >
                      Завантажити .txt
                    </a>
                  ) : (() => {
                    const matchId = String(b.replay || '').replace(/\D/g, '');
                    return matchId ? (
                      <a
                        href={`https://www.opendota.com/matches/${matchId}`}
                        target="_blank"
                        rel="noreferrer"
                        title="Відкрити статистику цього матчу на OpenDota"
                      >
                        Матч #{matchId}
                      </a>
                    ) : (
                      <span>{b.replay || 'Локальний білд'}</span>
                    );
                  })()}
                  {currentUser && currentUser.role === 'admin' && b.id && (
                    <button
                      type="button"
                      className="btn-secondary admin-del-btn"
                      onClick={() => onDeleteBuild && onDeleteBuild(b.id)}
                    >
                      Видалити
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section className="card" aria-labelledby="map-title">
        <h2 id="map-title">Інтерактивна мапа позицій (натисніть на базу Radiant або Dire)</h2>
        <p className="muted">
          Клікніть у лівий нижній кут (Сили Світла) або у правий верхній кут (Сили Пітьми), щоб підсвітити підказки по лініях.
        </p>
        <div className="map-wrapper">
          <img
            src="/minimap.png"
            alt="Міні-мапа Dota 2 з клікабельними зонами баз Radiant і Dire"
            useMap="#dota-map"
            width="400"
            height="400"
          />
          <map name="dota-map">
            <area
              shape="rect"
              coords="0,200,200,400"
              href="#radiant-info"
              alt="База Radiant"
              title="Сили Світла (Radiant)"
              onClick={() => setSelectedSide('radiant')}
            />
            <area
              shape="rect"
              coords="200,0,400,200"
              href="#dire-info"
              alt="База Dire"
              title="Сили Пітьми (Dire)"
              onClick={() => setSelectedSide('dire')}
            />
          </map>
        </div>

        <div className="sides-info">
          <div
            id="radiant-info"
            className={`side-box ${selectedSide === 'radiant' ? 'is-highlighted-side' : ''}`}
          >
            <h3>Сили Світла (Radiant)</h3>
            <p>Зручніший доступ до стаків древніх крипів у нижньому лісі та швидший контроль нижньої руни багатства.</p>
          </div>
          <div
            id="dire-info"
            className={`side-box ${selectedSide === 'dire' ? 'is-highlighted-side' : ''}`}
          >
            <h3>Сили Пітьми (Dire)</h3>
            <p>Стратегічна перевага під час контролю лігва Рошана у верхній частині мапи та швидкий вихід у трикутник.</p>
          </div>
        </div>
      </section>

      <section className="card" aria-labelledby="comments-title">
        <div className="inventory-header-row">
          <h2 id="comments-title">
            Обговорення білдів ({totalComments})
          </h2>
          <div className="rest-actions-row">
            <button
              type="button"
              className={renderMode === 'json' ? 'btn-submit' : 'btn-secondary'}
              onClick={() => setRenderMode('json')}
            >
              Стандартний вигляд
            </button>
            <button
              type="button"
              className={renderMode === 'html' ? 'btn-submit' : 'btn-secondary'}
              onClick={() => setRenderMode('html')}
            >
              Компактний список
            </button>
          </div>
        </div>

        <form className="build-form comment-form" aria-labelledby="comments-title" onSubmit={handleAddComment}>
          <div className="form-group">
            <label htmlFor="comment-author">Ваш нікнейм:</label>
            <input
              type="text"
              id="comment-author"
              name="comment-author"
              value={currentUser ? currentUser.login : authorInput}
              readOnly={Boolean(currentUser)}
              onChange={(e) => setAuthorInput(e.target.value)}
              placeholder="Введіть нікнейм..."
              required
            />
          </div>
          <div className="form-group">
            <label htmlFor="comment-text">Текст коментаря:</label>
            <textarea
              id="comment-text"
              name="comment-text"
              rows="3"
              value={textInput}
              onChange={(e) => setTextInput(e.target.value)}
              placeholder="Поділіться враженнями або порадою щодо збірки..."
              required
            />
          </div>
          <button type="submit" className="btn-submit">
            Надіслати коментар
          </button>

          {commentStatus.message && (
            <p
              className={`game-message ${
                commentStatus.type === 'error' ? 'is-error' : 'is-success'
              }`}
              role="status"
            >
              {commentStatus.message}
            </p>
          )}
        </form>

        {renderMode === 'html' ? (
          <div
            className="comments-list"
            id="comments-container"
            aria-live="polite"
            dangerouslySetInnerHTML={{ __html: commentsHtml }}
          />
        ) : (
          <div className="comments-list" id="comments-container" aria-live="polite">
            {comments.map((c) => (
              <article key={c.id} className="comment-item">
                <div className="comment-header">
                  <strong>{c.author}</strong>
                  <span className="comment-date">{c.date}</span>
                </div>
                <p>{c.text}</p>
                {currentUser && currentUser.role === 'admin' && (
                  <button
                    type="button"
                    className="btn-secondary admin-del-btn"
                    onClick={() => handleDeleteComment(c.id)}
                  >
                    Видалити
                  </button>
                )}
              </article>
            ))}
          </div>
        )}

        <div className="load-more-wrapper">
          <button
            type="button"
            className="btn-secondary"
            id="load-more-comments"
            disabled={isLoadingComments || page >= totalPages}
            onClick={handleLoadNextPage}
          >
            {isLoadingComments
              ? 'Завантаження коментарів...'
              : page < totalPages
              ? `Завантажити ще (сторінка ${page + 1} з ${totalPages})`
              : `Усі коментарі завантажено (сторінка ${page} із ${totalPages})`}
          </button>
        </div>
      </section>
    </main>
  );
}
