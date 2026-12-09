import React, { useState, useEffect, useCallback } from 'react';

const ROUND_SECONDS = 30;
const MAX_ORBS = 3;
const KEYS_STORAGE = 'invoker-keys';
const BEST_STORAGE = 'invoker-best-score';

const ORB_TITLES = { quas: 'Quas', wex: 'Wex', exort: 'Exort' };
const ACTION_TITLES = { quas: 'Quas', wex: 'Wex', exort: 'Exort', invoke: 'Invoke' };
const ACTIONS = ['quas', 'wex', 'exort', 'invoke'];

const SPELLS = [
  { name: 'Cold Snap', orbs: ['quas', 'quas', 'quas'] },
  { name: 'Ghost Walk', orbs: ['quas', 'quas', 'wex'] },
  { name: 'Ice Wall', orbs: ['quas', 'quas', 'exort'] },
  { name: 'EMP', orbs: ['wex', 'wex', 'wex'] },
  { name: 'Tornado', orbs: ['wex', 'wex', 'quas'] },
  { name: 'Alacrity', orbs: ['wex', 'wex', 'exort'] },
  { name: 'Sun Strike', orbs: ['exort', 'exort', 'exort'] },
  { name: 'Forge Spirit', orbs: ['exort', 'exort', 'quas'] },
  { name: 'Chaos Meteor', orbs: ['exort', 'exort', 'wex'] },
  { name: 'Deafening Blast', orbs: ['quas', 'wex', 'exort'] }
];

const DEFAULT_BINDINGS = {
  quas: { code: 'KeyQ', label: 'Q' },
  wex: { code: 'KeyW', label: 'W' },
  exort: { code: 'KeyE', label: 'E' },
  invoke: { code: 'KeyR', label: 'R' }
};

const FORBIDDEN_CODES = new Set([
  'Tab', 'Enter', 'Space', 'CapsLock', 'NumLock', 'ScrollLock', 'Pause', 'ContextMenu',
  'ShiftLeft', 'ShiftRight', 'ControlLeft', 'ControlRight',
  'AltLeft', 'AltRight', 'MetaLeft', 'MetaRight'
]);

const SPECIAL_LABELS = { ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→' };

function loadInitialBindings() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEYS_STORAGE));
    const codes = ACTIONS.map((a) => saved[a].code);
    const valid = ACTIONS.every(
      (a) => typeof saved[a].code === 'string' && typeof saved[a].label === 'string'
    );
    if (valid && new Set(codes).size === ACTIONS.length) {
      return saved;
    }
  } catch {
    // Якщо збережені клавіші не вдалося прочитати, використовуємо стандартні.
  }
  return JSON.parse(JSON.stringify(DEFAULT_BINDINGS));
}

function loadInitialBest() {
  try {
    return Number(localStorage.getItem(BEST_STORAGE)) || 0;
  } catch {
    return 0;
  }
}

function comboKey(list) {
  return list.slice().sort().join('+');
}

function findSpell(list) {
  return SPELLS.find((spell) => comboKey(spell.orbs) === comboKey(list)) || null;
}

function labelFromEvent(event) {
  if (event.key.length === 1) {
    return event.key.toUpperCase();
  }
  return SPECIAL_LABELS[event.key] || event.key;
}

function isForbidden(code) {
  return FORBIDDEN_CODES.has(code) || /^F\d+$/.test(code);
}

export default function TrainerPage() {
  const [bindings, setBindings] = useState(loadInitialBindings);
  const [bestScore, setBestScore] = useState(loadInitialBest);
  const [orbs, setOrbs] = useState([]);
  const [rebinding, setRebinding] = useState(null);

  const [mode, setMode] = useState('timed');
  const [running, setRunning] = useState(false);
  const [score, setScore] = useState(0);
  const [timeLeft, setTimeLeft] = useState(ROUND_SECONDS);
  const [currentSpell, setCurrentSpell] = useState(null);
  const [pressedAction, setPressedAction] = useState(null);

  const [gameMsg, setGameMsg] = useState({ text: '', kind: '' });
  const [keyMsg, setKeyMsg] = useState({ text: '', kind: '' });

  const pickNextSpell = useCallback((excludeSpell) => {
    let candidate;
    do {
      candidate = SPELLS[Math.floor(Math.random() * SPELLS.length)];
    } while (candidate === excludeSpell);
    return candidate;
  }, []);

  // Таймер тренування.
  useEffect(() => {
    if (!running || mode !== 'timed') return;

    const timerId = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timerId);
          setRunning(false);
          setCurrentSpell(null);
          setScore((finalScore) => {
            setBestScore((prevBest) => {
              const updated = Math.max(prevBest, finalScore);
              try {
                localStorage.setItem(BEST_STORAGE, String(updated));
              } catch {
                // Помилку читання локальних даних пропускаємо.
              }
              setGameMsg({
                text: `Час вийшов! Рахунок: ${finalScore}. Рекорд: ${updated}.`,
                kind: 'success'
              });
              return updated;
            });
            return finalScore;
          });
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timerId);
  }, [running, mode]);

  const handleStart = () => {
    setOrbs([]);
    setScore(0);
    setTimeLeft(ROUND_SECONDS);
    setRunning(true);
    setCurrentSpell(pickNextSpell(null));
    setGameMsg({
      text:
        mode === 'timed'
          ? 'Поїхали! Створюйте заклинання якнайшвидше.'
          : 'Тренуйтесь без обмеження в часі.',
      kind: ''
    });
  };

  const handleModeChange = (newMode) => {
    setMode(newMode);
    setRunning(false);
    setCurrentSpell(null);
    setScore(0);
    setTimeLeft(ROUND_SECONDS);
    setGameMsg({ text: '', kind: '' });
  };

  const performAction = useCallback(
    (action) => {
      setPressedAction(action);
      setTimeout(() => setPressedAction(null), 120);

      if (action === 'quas' || action === 'wex' || action === 'exort') {
        setOrbs((prev) => {
          const next = [...prev, action];
          if (next.length > MAX_ORBS) next.shift();
          return next;
        });
        return;
      }

      if (action === 'invoke') {
        const made = orbs.length === MAX_ORBS ? findSpell(orbs) : null;
        if (!made) {
          setGameMsg({
            text: 'Потрібно три сфери, щоб викликати заклинання.',
            kind: 'error'
          });
          return;
        }
        if (!running) {
          setGameMsg({ text: `Створено: ${made.name}.`, kind: '' });
          return;
        }
        if (made === currentSpell) {
          setScore((s) => s + 1);
          setGameMsg({ text: `Вірно! ${made.name}.`, kind: 'success' });
          setCurrentSpell((prevSpell) => pickNextSpell(prevSpell));
        } else {
          setGameMsg({
            text: `Не те: ви створили ${made.name}.`,
            kind: 'error'
          });
        }
      }
    },
    [orbs, running, currentSpell, pickNextSpell]
  );

  // Обробка натискань клавіш.
  useEffect(() => {
    const onKeyDown = (event) => {
      if (rebinding) {
        event.preventDefault();
        if (event.code === 'Escape') {
          setRebinding(null);
          setKeyMsg({ text: 'Зміну скасовано.', kind: '' });
          return;
        }
        if (isForbidden(event.code)) {
          setKeyMsg({
            text: 'Цю клавішу призначити не можна. Оберіть іншу.',
            kind: 'error'
          });
          return;
        }
        const owner = ACTIONS.find(
          (a) => a !== rebinding && bindings[a].code === event.code
        );
        if (owner) {
          setKeyMsg({
            text: `Клавіша ${labelFromEvent(event)} уже використовується для «${ACTION_TITLES[owner]}».`,
            kind: 'error'
          });
          return;
        }

        const newLabel = labelFromEvent(event);
        const nextBindings = {
          ...bindings,
          [rebinding]: { code: event.code, label: newLabel }
        };
        setBindings(nextBindings);
        try {
          localStorage.setItem(KEYS_STORAGE, JSON.stringify(nextBindings));
        } catch {
          // Помилку читання локальних даних пропускаємо.
        }
        setKeyMsg({
          text: `Збережено: «${ACTION_TITLES[rebinding]}» тепер на клавіші ${newLabel}.`,
          kind: 'success'
        });
        setRebinding(null);
        return;
      }

      if (event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
      const tag = event.target.tagName;
      if (tag === 'SELECT' || tag === 'INPUT' || tag === 'TEXTAREA') return;

      const matchedAction = ACTIONS.find((a) => bindings[a].code === event.code);
      if (matchedAction) {
        event.preventDefault();
        performAction(matchedAction);
      }
    };

    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [rebinding, bindings, performAction]);

  const handleResetKeys = () => {
    const reset = JSON.parse(JSON.stringify(DEFAULT_BINDINGS));
    setBindings(reset);
    setRebinding(null);
    try {
      localStorage.setItem(KEYS_STORAGE, JSON.stringify(reset));
    } catch {
      // Помилку читання локальних даних пропускаємо.
    }
    setKeyMsg({ text: 'Клавіші скинуто до Q / W / E / R.', kind: 'success' });
  };

  let taskHeading = 'Натисніть «Почати»';
  if (running && currentSpell) {
    taskHeading = currentSpell.name;
  } else if (!running && mode === 'timed' && timeLeft === 0) {
    taskHeading = 'Раунд завершено';
  }

  return (
    <main id="main" className="container main-layout">
      <section className="workspace" aria-label="Ігрова зона тренажера">
        <section className="card trainer-arena" aria-labelledby="trainer-title">
          <h1 id="trainer-title">Тренажер комбінацій Інвокера</h1>
          <p className="muted">
            Натискайте клавіші сфер, щоб набрати три сфери, і клавішу Invoke, щоб створити заклинання. Підказки комбінацій розташовані праворуч.
          </p>

          <div className="trainer-mode">
            <label htmlFor="mode-select">Режим:</label>
            <select
              id="mode-select"
              value={mode}
              onChange={(e) => handleModeChange(e.target.value)}
            >
              <option value="timed">На час (30 сек)</option>
              <option value="practice">Вільне тренування</option>
            </select>
            <button type="button" className="btn-submit" id="start-btn" onClick={handleStart}>
              Почати
            </button>
          </div>

          <div className="target-spell-box" aria-live="polite">
            <span>Поточне завдання:</span>
            <h2 id="task-name">{taskHeading}</h2>
            <p>
              Рахунок: <strong id="score">{score}</strong> | Час:{' '}
              <strong id="time-left">{mode === 'timed' ? `${timeLeft} сек` : '∞'}</strong> | Рекорд:{' '}
              <strong id="best-score">{bestScore}</strong>
            </p>
          </div>

          <p
            id="game-message"
            className={`game-message ${gameMsg.kind ? `is-${gameMsg.kind}` : ''}`}
            role="status"
          >
            {gameMsg.text}
          </p>

          <div className="spheres-display" role="group" aria-label="Активні сфери">
            {[0, 1, 2].map((idx) => {
              const orb = orbs[idx];
              return (
                <div
                  key={idx}
                  className={`sphere-slot ${orb ? `sphere ${orb}` : ''}`}
                  role="img"
                  aria-label={orb ? `Сфера ${ORB_TITLES[orb]}` : 'Порожній слот'}
                >
                  <span>{orb ? bindings[orb].label : ''}</span>
                </div>
              );
            })}
          </div>

          <div className="controls-bar" role="group" aria-label="Керування сферами">
            {ACTIONS.map((action) => (
              <button
                key={action}
                type="button"
                className={`spell-btn ${action}-btn ${pressedAction === action ? 'is-pressed' : ''}`}
                aria-keyshortcuts={bindings[action].label}
                onClick={() => performAction(action)}
              >
                {ACTION_TITLES[action]} ({bindings[action].label})
              </button>
            ))}
          </div>
        </section>

        <section className="card" aria-labelledby="keys-title">
          <h2 id="keys-title">Налаштування клавіш</h2>
          <p className="muted">
            Натисніть «Змінити», потім потрібну клавішу. Esc скасовує зміну. Налаштування зберігаються в браузері.
          </p>
          <table className="builds-table keys-table">
            <caption>Клавіші для кожної дії</caption>
            <thead>
              <tr>
                <th scope="col">Дія</th>
                <th scope="col">Клавіша</th>
                <th scope="col">Зміна</th>
              </tr>
            </thead>
            <tbody>
              {ACTIONS.map((action) => {
                const isWaiting = rebinding === action;
                return (
                  <tr key={action}>
                    <th scope="row">{ACTION_TITLES[action]}</th>
                    <td>
                      <kbd className="key-badge">{bindings[action].label}</kbd>
                    </td>
                    <td>
                      <button
                        type="button"
                        className={`btn-secondary ${isWaiting ? 'is-waiting' : ''}`}
                        onClick={(e) => {
                          setRebinding(action);
                          setKeyMsg({
                            text: `Натисніть нову клавішу для «${ACTION_TITLES[action]}». Esc скасовує зміну.`,
                            kind: ''
                          });
                          e.currentTarget.blur();
                        }}
                      >
                        {isWaiting ? 'Натисніть клавішу…' : 'Змінити'}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          <p
            id="key-message"
            className={`game-message ${keyMsg.kind ? `is-${keyMsg.kind}` : ''}`}
            role="status"
          >
            {keyMsg.text}
          </p>
          <button type="button" className="btn-secondary" id="reset-keys" onClick={handleResetKeys}>
            Скинути до Q / W / E / R
          </button>
        </section>
      </section>

      <aside className="sidebar" aria-labelledby="spells-ref-title">
        <div className="sticky-panel">
          <h2 id="spells-ref-title">Список комбінацій</h2>
          <ul className="spells-ref-list">
            {SPELLS.map((spell) => (
              <li key={spell.name} className="spell-ref-item">
                <span className="spell-ref-name">{spell.name}</span>
                <span className="spell-ref-orbs">
                  {spell.orbs.map((orb, i) => (
                    <kbd key={`${spell.name}-${i}`} className={`orb-mini ${orb}`}>
                      <span>{bindings[orb].label}</span>
                    </kbd>
                  ))}
                </span>
              </li>
            ))}
          </ul>
        </div>
      </aside>
    </main>
  );
}
