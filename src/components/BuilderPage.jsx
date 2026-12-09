import React, { useState, useRef, useEffect } from 'react';
import {
  fetchHeroesFromApi,
  fetchItemsFromApi,
  getFallbackHeroes,
  getFallbackItems
} from '../services/openDotaApi.js';

const SHOP_BATCH_SIZE = 12;

function armorMultiplier(armor) {
  return 1 - (0.06 * armor) / (1 + 0.06 * Math.abs(armor));
}

function formatNumber(value) {
  return Math.round(value).toLocaleString('uk-UA');
}

export default function BuilderPage({ onSaveBuild }) {
  const initialHeroes = getFallbackHeroes();
  const initialItems = getFallbackItems();

  const [heroes, setHeroes] = useState(initialHeroes);
  const [selectedHeroId, setSelectedHeroId] = useState(initialHeroes[0].id);

  const [shopItems, setShopItems] = useState(initialItems);
  const [searchQuery, setSearchQuery] = useState('');
  const [visibleShopCount, setVisibleShopCount] = useState(SHOP_BATCH_SIZE);

  const [isLoadingApi, setIsLoadingApi] = useState(false);
  const [apiStatus, setApiStatus] = useState({ type: 'idle', message: '' });

  const defaultStarter = ['blink', 'black_king_bar', 'greater_crit', 'phylactery']
    .map((k) => initialItems.find((i) => i.key === k))
    .filter(Boolean);

  const [slots, setSlots] = useState([
    defaultStarter[0] || null,
    defaultStarter[1] || null,
    defaultStarter[2] || null,
    defaultStarter[3] || null,
    null,
    null
  ]);
  const [consumedBuffs, setConsumedBuffs] = useState([]);

  const [armor, setArmor] = useState(10);
  const [resist, setResist] = useState(25);

  const [buildTitle, setBuildTitle] = useState('');
  const [heroRole, setHeroRole] = useState('mid');
  const [replayFileName, setReplayFileName] = useState('');
  const [buildNotes, setBuildNotes] = useState('');
  const [saveMessage, setSaveMessage] = useState('');

  const abortRef = useRef(null);
  const shopSentinelRef = useRef(null);

  useEffect(() => {
    handleSyncOpenDota();
    return () => {
      if (abortRef.current) {
        abortRef.current.abort();
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const filteredShopItems = shopItems.filter((item) =>
    item.name.toLowerCase().includes(searchQuery.trim().toLowerCase())
  );

  // Підвантажуємо наступну порцію предметів під час прокручування.
  useEffect(() => {
    const node = shopSentinelRef.current;
    if (!node) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) {
          setVisibleShopCount((prev) => Math.min(prev + SHOP_BATCH_SIZE, filteredShopItems.length));
        }
      },
      { rootMargin: '80px' }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [filteredShopItems.length]);

  const currentHero = heroes.find((h) => h.id === Number(selectedHeroId)) || heroes[0];

  const handleSyncOpenDota = async () => {
    if (isLoadingApi) return;

    if (abortRef.current) {
      abortRef.current.abort();
    }
    const controller = new AbortController();
    abortRef.current = controller;

    setIsLoadingApi(true);
    setApiStatus({
      type: 'loading',
      message: 'Завантаження всіх героїв та повної бази артефактів з OpenDota API...'
    });

    try {
      const [apiHeroes, apiItems] = await Promise.all([
        fetchHeroesFromApi(controller.signal),
        fetchItemsFromApi(controller.signal)
      ]);

      setHeroes(apiHeroes);
      setShopItems(apiItems);
      setVisibleShopCount(SHOP_BATCH_SIZE);

      const stillExists = apiHeroes.some((h) => h.id === Number(selectedHeroId));
      if (!stillExists && apiHeroes.length > 0) {
        setSelectedHeroId(apiHeroes[0].id);
      }

      setApiStatus({
        type: 'success',
        message: `Синхронізовано з OpenDota API: ${apiHeroes.length} героїв та ${apiItems.length} предметів доступні для збірки.`
      });
    } catch (error) {
      if (error.name === 'AbortError') return;
      setApiStatus({
        type: 'error',
        message: `Помилка з'єднання з OpenDota API (${error.message}). Залишено локальний набір.`
      });
    } finally {
      setIsLoadingApi(false);
    }
  };

  const addBuffIfNotExists = (buffItem) => {
    setConsumedBuffs((prev) => {
      if (prev.some((b) => b.name === buffItem.name)) return prev;
      return [...prev, buffItem];
    });
  };

  const handleEquipToSlot = (item) => {
    if (item.isAutoBuff) {
      addBuffIfNotExists(item);
      return;
    }
    const emptyIndex = slots.findIndex((slot) => slot === null);
    if (emptyIndex === -1) return;
    const next = [...slots];
    next[emptyIndex] = item;
    setSlots(next);
  };

  const handleConsumeMoonShardDirect = (item) => {
    if (consumedBuffs.some((b) => b.name === item.name)) return;
    addBuffIfNotExists({
      ...item,
      bonusAttackSpeed: 60,
      notes: '+60 Швидкості атаки (поглинутий баф)'
    });
  };

  const handleConsumeMoonShardFromSlot = (index, e) => {
    e.stopPropagation();
    const item = slots[index];
    if (!item || !item.isMoonShard) return;
    if (consumedBuffs.some((b) => b.name === item.name)) return;

    const next = [...slots];
    next[index] = null;
    setSlots(next);

    addBuffIfNotExists({
      ...item,
      bonusAttackSpeed: 60,
      notes: '+60 Швидкості атаки (поглинутий баф)'
    });
  };

  const handleRemoveSlot = (index) => {
    const next = [...slots];
    next[index] = null;
    setSlots(next);
  };

  const handleRemoveBuff = (name) => {
    setConsumedBuffs((prev) => prev.filter((b) => b.name !== name));
  };

  const handleClearSlots = () => {
    setSlots([null, null, null, null, null, null]);
    setConsumedBuffs([]);
  };

  // Підсумовуємо характеристики героя та всіх активних предметів.
  const allActiveItems = [...slots.filter(Boolean), ...consumedBuffs];
  const totalCost = allActiveItems.reduce((sum, item) => sum + (item.cost || 0), 0);
  const itemsBonusDamage = allActiveItems.reduce((sum, item) => sum + (item.bonusDamage || 0), 0);
  const itemsBonusAS = allActiveItems.reduce((sum, item) => sum + (item.bonusAttackSpeed || 0), 0);
  const itemsBonusHp = allActiveItems.reduce((sum, item) => sum + (item.bonusHealth || 0), 0);
  const itemsBonusMana = allActiveItems.reduce((sum, item) => sum + (item.bonusMana || 0), 0);
  const itemsBonusSpellAmp = allActiveItems.reduce((sum, item) => sum + (item.bonusSpellAmp || 0), 0);

  const totalHealth = currentHero.baseHealth + itemsBonusHp;
  const totalMana = currentHero.baseMana + itemsBonusMana;
  const hitDamage = currentHero.rawBaseAttack + itemsBonusDamage;
  const totalAttackSpeed = 100 + (currentHero.baseAgi || 20) + itemsBonusAS;
  const aps = Number((currentHero.baseAps * (totalAttackSpeed / 100)).toFixed(2));

  const armorRedPercent = Math.round((1 - armorMultiplier(armor)) * 100);
  const physicalDps = hitDamage * aps * armorMultiplier(armor);

  const amplifiedCombo = currentHero.comboDamage * (1 + itemsBonusSpellAmp / 100);
  const enoughMana = totalMana >= currentHero.comboMana;
  const realBurst = amplifiedCombo * (1 - resist / 100);

  const handleBuildSubmit = (e) => {
    e.preventDefault();
    if (!buildTitle.trim()) return;

    const equippedNames = [
      ...slots.filter(Boolean).map((i) => i.name),
      ...consumedBuffs.map((b) => `${b.name} (баф)`)
    ];
    onSaveBuild({
      hero: currentHero.localizedName,
      title: buildTitle.trim(),
      damageType: heroRole === 'mid' ? 'Магічний прокаст' : 'Фізичний DPS',
      dpsText:
        heroRole === 'mid'
          ? `${formatNumber(realBurst)} од.`
          : `${formatNumber(physicalDps)} од./сек`,
      cost: `${formatNumber(totalCost)} g`,
      replay: replayFileName || 'match_custom.dem',
      items: equippedNames
    });

    setSaveMessage(`Збірку «${buildTitle.trim()}» збережено та додано до каталогу!`);
    setBuildTitle('');
    setBuildNotes('');
  };

  const shownShopItems = filteredShopItems.slice(0, visibleShopCount);
  const hasMoreShopItems = visibleShopCount < filteredShopItems.length;
  const isInventoryFull = !slots.includes(null);

  return (
    <main id="main" className="container main-layout">
      <aside className="sidebar" aria-label="Розрахунок шкоди">
        <div className="sticky-panel">
          <h2>Розрахунок шкоди</h2>
          <div className="stat-group">
            <p>
              Вартість білду: <strong>{formatNumber(totalCost)} золота</strong>
            </p>
            <p>
              Здоров&apos;я / Мана:{' '}
              <strong>
                {formatNumber(totalHealth)} / {formatNumber(totalMana)}
              </strong>
            </p>
          </div>

          <div className="damage-box physical">
            <h3>1. Фізичний DPS (з руки)</h3>
            <p>Шкода за удар: {hitDamage} од.</p>
            <p>Ударів на секунду: {aps} / с</p>
            <p>Зниження шкоди бронею: {armorRedPercent}%</p>
            <p className="highlight" aria-live="polite">
              DPS по мішені: {formatNumber(physicalDps)} од./сек
            </p>
          </div>

          <div className="damage-box magical">
            <h3>2. Магічний прокаст (Burst)</h3>
            <p>
              Шкода комбо: {formatNumber(amplifiedCombo)} од.
              {itemsBonusSpellAmp > 0 ? ` (+${itemsBonusSpellAmp}% підсилення)` : ''}
            </p>
            <p>
              Мана на прокаст:{' '}
              <span className={enoughMana ? '' : 'mana-bad'}>
                {enoughMana ? 'Вистачає' : 'Не вистачає'}
              </span>{' '}
              ({formatNumber(currentHero.comboMana)} з {formatNumber(totalMana)})
            </p>
            <p>Зниження магічним опором: {resist}%</p>
            <p className="highlight" aria-live="polite">
              Реальний урон: {formatNumber(realBurst)} од.
            </p>
          </div>

          <div className="dummy-controls">
            <h3>Параметри манекена</h3>
            <label htmlFor="armor-range">
              Броня цілі: <span id="armor-val">{armor}</span>
            </label>
            <input
              type="range"
              id="armor-range"
              min="0"
              max="50"
              value={armor}
              onChange={(e) => setArmor(Number(e.target.value))}
            />

            <label htmlFor="resist-range">
              Магічний опір (%): <span id="resist-val">{resist}</span>%
            </label>
            <input
              type="range"
              id="resist-range"
              min="0"
              max="75"
              value={resist}
              onChange={(e) => setResist(Number(e.target.value))}
            />
          </div>
        </div>
      </aside>

      <section className="workspace" aria-label="Робоча область конструктора">
        <div className="card hero-banner">
          <img
            src={currentHero.img}
            alt={currentHero.localizedName}
            className="hero-avatar"
          />
          <div className="hero-info">
            <h1>Обраний герой: {currentHero.localizedName}</h1>
            <p>
              Атрибут: {currentHero.primaryAttr} | Базова атака: {currentHero.rawBaseAttack} | Швидкість руху: {currentHero.moveSpeed}
            </p>
          </div>
        </div>

        <div className="card api-hero-box" aria-labelledby="api-hero-title">
          <h2 id="api-hero-title">База героїв та артефактів OpenDota API</h2>
          <p className="muted">
            Натисніть кнопку синхронізації, щоб завантажити всіх героїв та повну крамницю артефактів Dota 2 для збірки білду.
          </p>

          <div className="api-controls-row">
            <div className="form-group api-select-group">
              <label htmlFor="hero-selector">Герой для розрахунку:</label>
              <select
                id="hero-selector"
                value={selectedHeroId}
                disabled={isLoadingApi}
                onChange={(e) => setSelectedHeroId(Number(e.target.value))}
              >
                {heroes.map((h) => (
                  <option key={h.id} value={h.id}>
                    {h.localizedName} ({h.primaryAttr})
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              className="btn-submit"
              disabled={isLoadingApi}
              aria-busy={isLoadingApi}
              onClick={handleSyncOpenDota}
            >
              {isLoadingApi ? 'Завантаження з OpenDota...' : 'Завантажити всіх героїв і предмети'}
            </button>
          </div>

          {apiStatus.message && (
            <p
              className={`game-message ${
                apiStatus.type === 'error'
                  ? 'is-error'
                  : apiStatus.type === 'success'
                  ? 'is-success'
                  : ''
              }`}
              role="status"
              aria-live="polite"
            >
              {apiStatus.message}
            </p>
          )}
        </div>

        <div className="card">
          <div className="inventory-header-row">
            <h2>Слоти інвентарю (6 артефактів)</h2>
            <button type="button" className="btn-secondary" onClick={handleClearSlots}>
              Очистити слоти
            </button>
          </div>
          <p className="muted">
            Натисніть на предмет у слоті, щоб прибрати його, або оберіть будь-який артефакт із крамниці нижче.
          </p>

          <div className="inventory-grid" role="list" aria-label="Слоти інвентарю">
            {slots.map((item, idx) =>
              item ? (
                <div
                  key={`${item.key}-${idx}`}
                  className="item-slot item-slot-btn"
                  role="listitem"
                  tabIndex={0}
                  title="Натисніть, щоб прибрати предмет"
                  onClick={() => handleRemoveSlot(idx)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      handleRemoveSlot(idx);
                    }
                  }}
                >
                  <img src={item.img} alt={item.name} />
                  <span className="price-badge">{item.cost}</span>
                  <p>{item.name}</p>
                  {item.isMoonShard && !consumedBuffs.some((b) => b.name === item.name) && (
                    <button
                      type="button"
                      className="consume-slot-btn"
                      onClick={(e) => handleConsumeMoonShardFromSlot(idx, e)}
                    >
                      З&apos;їсти (баф)
                    </button>
                  )}
                </div>
              ) : (
                <div
                  key={`empty-${idx}`}
                  className="item-slot empty"
                  role="listitem"
                  aria-label={`Порожній слот ${idx + 1}`}
                >
                  <span>+ Слот {idx + 1}</span>
                </div>
              )
            )}
          </div>

          <div className="consumed-buffs-box">
            <h3>Поглинуті бафи (не займають слот):</h3>
            {consumedBuffs.length === 0 ? (
              <p className="muted">
                Поки немає (Aghanim&apos;s Blessing та Aghanim&apos;s Shard додаються сюди автоматично; Moon Shard можна залишити в слоті або з&apos;їсти).
              </p>
            ) : (
              <div className="buffs-list">
                {consumedBuffs.map((buff) => (
                  <button
                    type="button"
                    key={buff.name}
                    className="buff-chip"
                    title="Натисніть, щоб прибрати баф"
                    onClick={() => handleRemoveBuff(buff.name)}
                  >
                    <img src={buff.img} alt={buff.name} />
                    <span>{buff.name} ({buff.cost.toLocaleString('uk-UA')} g)</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="quick-shop">
            <h3>Крамниця артефактів ({filteredShopItems.length} предметів)</h3>
            <div className="form-group shop-search-box">
              <label htmlFor="shop-search">Пошук предмета за назвою:</label>
              <input
                type="text"
                id="shop-search"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setVisibleShopCount(SHOP_BATCH_SIZE);
                }}
                placeholder="Введіть назву (наприклад: Butterfly, Skadi, Manta, Blink)..."
              />
            </div>

            {isInventoryFull && (
              <p className="game-message is-error" role="status">
                Усі 6 слотів заповнені. Клікніть по будь-якому предмету в інвентарі, щоб звільнити місце.
              </p>
            )}

            <div className="shop-catalog-scroll">
              <div className="shop-items-grid">
                {shownShopItems.map((item) =>
                  item.isMoonShard ? (
                    <div key={item.key} className="shop-card-btn shop-card-choice">
                      <img src={item.img} alt={item.name} loading="lazy" />
                      <div className="shop-card-info">
                        <strong>{item.name}</strong>
                        <span className="shop-card-cost">{item.cost.toLocaleString('uk-UA')} g</span>
                        <span className="shop-card-stats">{item.notes}</span>
                        <div className="moon-choice-actions">
                          <button
                            type="button"
                            className="choice-mini-btn"
                            disabled={isInventoryFull}
                            onClick={() => handleEquipToSlot(item)}
                          >
                            У слот (+140 AS)
                          </button>
                          <button
                            type="button"
                            className="choice-mini-btn choice-eat"
                            disabled={consumedBuffs.some((b) => b.name === item.name)}
                            onClick={() => handleConsumeMoonShardDirect(item)}
                          >
                            З&apos;їсти (+60 AS)
                          </button>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <button
                      type="button"
                      key={item.key}
                      className="shop-card-btn"
                      disabled={
                        item.isAutoBuff
                          ? consumedBuffs.some((b) => b.name === item.name)
                          : isInventoryFull
                      }
                      onClick={() => handleEquipToSlot(item)}
                    >
                      <img src={item.img} alt={item.name} loading="lazy" />
                      <div className="shop-card-info">
                        <strong>{item.name}</strong>
                        <span className="shop-card-cost">{item.cost.toLocaleString('uk-UA')} g</span>
                        <span className="shop-card-stats">
                          {item.isAutoBuff ? `${item.notes} (Без слоту)` : item.notes}
                        </span>
                      </div>
                    </button>
                  )
                )}
              </div>

              {hasMoreShopItems && (
                <div ref={shopSentinelRef} className="stream-sentinel" aria-live="polite">
                  Прокрутіть нижче для завантаження наступних предметів...
                </div>
              )}

              {filteredShopItems.length === 0 && (
                <p className="muted">Предметів за запитом «{searchQuery}» не знайдено.</p>
              )}
            </div>
          </div>
        </div>

        <div className="card">
          <h2>Порядок прокачки здібностей</h2>
          <ol className="skill-order">
            <li>Exort (рівень 1 — для добивання крипів)</li>
            <li>Quas (рівень 2 — регенерація здоров&apos;я на лінії)</li>
            <li>Invoke (рівень 3 — доступ до Sun Strike та Cold Snap)</li>
            <li>Wex (рівень 4 — підготовка до комбо через Tornado та Meteor)</li>
          </ol>
        </div>

        <div className="card">
          <h2 id="save-title">Зберегти білд та прикріпити реплей</h2>
          <form className="build-form" aria-labelledby="save-title" onSubmit={handleBuildSubmit}>
            <div className="form-group">
              <label htmlFor="build-title">Назва збірки:</label>
              <input
                type="text"
                id="build-title"
                name="build-title"
                value={buildTitle}
                onChange={(e) => setBuildTitle(e.target.value)}
                placeholder="Наприклад: Інвокер через прокаст 7.42"
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="hero-role">Основна роль:</label>
              <select
                id="hero-role"
                name="hero-role"
                value={heroRole}
                onChange={(e) => setHeroRole(e.target.value)}
              >
                <option value="mid">Midlane (Центральна лінія)</option>
                <option value="carry">Carry (Легка лінія)</option>
                <option value="support">Support (Підтримка)</option>
              </select>
            </div>

            <div className="form-group">
              <label htmlFor="replay-file">Файл реплею матчу (.dem):</label>
              <input
                type="file"
                id="replay-file"
                name="replay-file"
                accept=".dem"
                onChange={(e) =>
                  setReplayFileName(e.target.files && e.target.files[0] ? e.target.files[0].name : '')
                }
              />
            </div>

            <div className="form-group">
              <label htmlFor="build-notes">Примітки та таймінги:</label>
              <textarea
                id="build-notes"
                name="build-notes"
                rows="4"
                value={buildNotes}
                onChange={(e) => setBuildNotes(e.target.value)}
                placeholder="Опишіть тактику гри та порядок натискання кнопок..."
              />
            </div>

            <button type="submit" className="btn-submit">
              Опублікувати збірку
            </button>

            {saveMessage && (
              <p className="game-message is-success" role="status">
                {saveMessage}
              </p>
            )}
          </form>
        </div>
      </section>
    </main>
  );
}
