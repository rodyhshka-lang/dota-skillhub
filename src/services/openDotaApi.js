const BASE_URL = 'https://api.opendota.com/api';
const CDN_BASE = 'https://cdn.cloudflare.steamstatic.com';
const REQUEST_TIMEOUT_MS = 8000;

const ATTR_LABELS = {
  str: 'Сила',
  agi: 'Спритність',
  int: 'Інтелект',
  all: 'Універсальний'
};

// Які категорії предметів можна показувати в магазині.
const VALID_SHOP_QUALS = new Set([
  'component',
  'common',
  'rare',
  'epic',
  'artifact',
  'secret_shop',
  'consumable'
]);

// Деякі старі предмети ще є в даних OpenDota, тому прибираємо їх окремо.
const REMOVED_ITEMS = new Set([
  'javelin',
  'khanda',
  'helm_of_the_overlord',
  'cornucopia',
  'ring_of_aquila',
  'medallion_of_courage',
  'wraith_pact',
  'necronomicon',
  'necronomicon_2',
  'necronomicon_3',
  'hood_of_defiance',
  'iron_talon',
  'poor_mans_shield',
  'tome_of_knowledge'
]);

const FALLBACK_HEROES = [
  {
    id: 74,
    name: 'npc_dota_hero_invoker',
    localizedName: 'Invoker',
    primaryAttr: 'Універсальний',
    primaryAttrCode: 'all',
    rawBaseAttack: 48,
    baseAps: 0.68,
    baseAgi: 14,
    moveSpeed: 285,
    baseMana: 1320,
    baseHealth: 2450,
    comboDamage: 2250,
    comboMana: 1100,
    img: `${CDN_BASE}/apps/dota2/images/dota_react/heroes/invoker.png`
  },
  {
    id: 4,
    name: 'npc_dota_hero_bloodseeker',
    localizedName: 'Bloodseeker',
    primaryAttr: 'Спритність',
    primaryAttrCode: 'agi',
    rawBaseAttack: 62,
    baseAps: 0.72,
    baseAgi: 24,
    moveSpeed: 300,
    baseMana: 980,
    baseHealth: 2680,
    comboDamage: 1450,
    comboMana: 650,
    img: `${CDN_BASE}/apps/dota2/images/dota_react/heroes/bloodseeker.png`
  },
  {
    id: 8,
    name: 'npc_dota_hero_juggernaut',
    localizedName: 'Juggernaut',
    primaryAttr: 'Спритність',
    primaryAttrCode: 'agi',
    rawBaseAttack: 56,
    baseAps: 0.78,
    baseAgi: 34,
    moveSpeed: 305,
    baseMana: 890,
    baseHealth: 2510,
    comboDamage: 1620,
    comboMana: 720,
    img: `${CDN_BASE}/apps/dota2/images/dota_react/heroes/juggernaut.png`
  },
  {
    id: 14,
    name: 'npc_dota_hero_pudge',
    localizedName: 'Pudge',
    primaryAttr: 'Сила',
    primaryAttrCode: 'str',
    rawBaseAttack: 70,
    baseAps: 0.59,
    baseAgi: 14,
    moveSpeed: 280,
    baseMana: 940,
    baseHealth: 3450,
    comboDamage: 1580,
    comboMana: 580,
    img: `${CDN_BASE}/apps/dota2/images/dota_react/heroes/pudge.png`
  }
];

const PATCH_742_ITEMS = [
  {
    id: 9001,
    key: 'caduceus',
    name: 'Caduceus (7.42)',
    cost: 5400,
    bonusDamage: 12,
    bonusAttackSpeed: 10,
    bonusHealth: 450,
    bonusMana: 420,
    bonusSpellAmp: 8,
    notes: 'Новий предмет 7.42 (Force Staff + Phylactery). Відштовхує союзника, лікує та посилює заклинання.',
    img: `${CDN_BASE}/apps/dota2/images/dota_react/items/phylactery.png`
  },
  {
    id: 9002,
    key: 'skypiercer',
    name: 'Skypiercer (7.42)',
    cost: 4900,
    bonusDamage: 48,
    bonusAttackSpeed: 25,
    bonusHealth: 320,
    bonusMana: 0,
    bonusSpellAmp: 0,
    notes: 'Новий предмет 7.42 (покращення Heaven’s Halberd). Пробиває броню та накладає роззброєння.',
    img: `${CDN_BASE}/apps/dota2/images/dota_react/items/heavens_halberd.png`
  },
  {
    id: 9003,
    key: 'starforge',
    name: 'Starforge (7.42)',
    cost: 4600,
    bonusDamage: 20,
    bonusAttackSpeed: 0,
    bonusHealth: 300,
    bonusMana: 480,
    bonusSpellAmp: 12,
    notes: 'Новий предмет 7.42 для кастерів і дізейблерів: добиває ворогів із низьким здоров’ям.',
    img: `${CDN_BASE}/apps/dota2/images/dota_react/items/kaya.png`
  },
  {
    id: 9004,
    key: 'sabatons_of_mordiggian',
    name: 'Sabatons of Mordiggian (7.42)',
    cost: 4400,
    bonusDamage: 55,
    bonusAttackSpeed: 30,
    bonusHealth: 400,
    bonusMana: 0,
    bonusSpellAmp: 0,
    notes: 'Новий предмет 7.42 на базі Armlet: прискорює рух і дає потужний приріст сили та атаки.',
    img: `${CDN_BASE}/apps/dota2/images/dota_react/items/armlet.png`
  },
  {
    id: 9009,
    key: 'conquistadors_boots',
    name: "Conquistador's Boots (7.42)",
    cost: 2850,
    bonusDamage: 32,
    bonusAttackSpeed: 20,
    bonusHealth: 0,
    bonusMana: 0,
    bonusSpellAmp: 0,
    notes: 'Апгрейд Phase Boots у 7.42 (Phase Boots + Quarterstaff): +50 Швидкості руху, +32 Шкоди, +20 AS, +4 Броні.',
    img: `${CDN_BASE}/apps/dota2/images/dota_react/items/phase_boots.png`
  },
  {
    id: 9005,
    key: 'ristuls_devotion',
    name: "Ristul's Devotion (7.42)",
    cost: 3800,
    bonusDamage: 18,
    bonusAttackSpeed: 0,
    bonusHealth: 250,
    bonusMana: 250,
    bonusSpellAmp: 0,
    notes: 'Новий предмет 7.42 (Vladmir’s Offering + Voodoo Mask): аура вампіризму 20% і спел-вампіризму 18%.',
    img: `${CDN_BASE}/apps/dota2/images/dota_react/items/vladmir.png`
  },
  {
    id: 9006,
    key: 'phylactery',
    name: 'Phylactery',
    cost: 2400,
    bonusDamage: 7,
    bonusAttackSpeed: 7,
    bonusHealth: 350,
    bonusMana: 300,
    bonusSpellAmp: 0,
    notes: '+7 до всіх атрибутів, +200 HP, +200 Мани. Спрямоване заклинання завдає додаткової шкоди та сповільнює.',
    img: `${CDN_BASE}/apps/dota2/images/dota_react/items/phylactery.png`
  },
  {
    id: 9007,
    key: 'bloodslinger',
    name: 'Bloodslinger (7.42a)',
    cost: 925,
    bonusDamage: 6,
    bonusAttackSpeed: 0,
    bonusHealth: 50,
    bonusMana: 120,
    bonusSpellAmp: 0,
    notes: 'Новий стартовий артефакт 7.42a: дальня граната зі сповільненням 30% (витрачає 100 HP).',
    img: `${CDN_BASE}/apps/dota2/images/dota_react/items/blood_grenade.png`
  },
  {
    id: 9008,
    key: 'quarterstaff',
    name: 'Quarterstaff (7.42)',
    cost: 900,
    bonusDamage: 10,
    bonusAttackSpeed: 10,
    bonusHealth: 0,
    bonusMana: 0,
    bonusSpellAmp: 0,
    notes: 'Повернутий у 7.42 базовий предмет (+10 Шкоди, +10 Швидкості атаки).',
    img: `${CDN_BASE}/apps/dota2/images/dota_react/items/quarterstaff.png`
  }
];

const FALLBACK_ITEMS = [
  ...PATCH_742_ITEMS,
  {
    id: 1,
    key: 'blink',
    name: 'Blink Dagger',
    cost: 2250,
    bonusDamage: 0,
    bonusAttackSpeed: 0,
    bonusHealth: 0,
    bonusMana: 0,
    bonusSpellAmp: 0,
    notes: 'Миттєва телепортація на відстань до 1200 одиниць.',
    img: `${CDN_BASE}/apps/dota2/images/dota_react/items/blink.png`
  },
  {
    id: 116,
    key: 'black_king_bar',
    name: 'Black King Bar',
    cost: 4050,
    bonusDamage: 24,
    bonusAttackSpeed: 0,
    bonusHealth: 220,
    bonusMana: 0,
    bonusSpellAmp: 0,
    notes: '+10 Сили, +24 Шкоди. Дає імунітет до ефектів та опір магії.',
    img: `${CDN_BASE}/apps/dota2/images/dota_react/items/black_king_bar.png`
  },
  {
    id: 141,
    key: 'greater_crit',
    name: 'Daedalus',
    cost: 5100,
    bonusDamage: 88,
    bonusAttackSpeed: 0,
    bonusHealth: 0,
    bonusMana: 0,
    bonusSpellAmp: 0,
    notes: '+88 Шкоди, 30% шанс завдати критичного удару (225%).',
    img: `${CDN_BASE}/apps/dota2/images/dota_react/items/greater_crit.png`
  },
  {
    id: 108,
    key: 'ultimate_scepter',
    name: "Aghanim's Scepter",
    cost: 4200,
    bonusDamage: 10,
    bonusAttackSpeed: 10,
    bonusHealth: 395,
    bonusMana: 295,
    bonusSpellAmp: 0,
    notes: '+10 до всіх атрибутів, +175 HP, +175 Мани, покращує здібності.',
    img: `${CDN_BASE}/apps/dota2/images/dota_react/items/ultimate_scepter.png`
  },
  {
    id: 609,
    key: 'aghanims_shard',
    name: "Aghanim's Shard",
    cost: 1400,
    bonusDamage: 0,
    bonusAttackSpeed: 0,
    bonusHealth: 0,
    bonusMana: 0,
    bonusSpellAmp: 0,
    isAutoBuff: true,
    notes: 'Покращує існуючу або додає нову здібність героя (не займає слот).',
    img: `${CDN_BASE}/apps/dota2/images/dota_react/items/aghanims_shard.png`
  },
  {
    id: 247,
    key: 'moon_shard',
    name: 'Moon Shard',
    cost: 4000,
    bonusDamage: 0,
    bonusAttackSpeed: 140,
    bonusHealth: 0,
    bonusMana: 0,
    bonusSpellAmp: 0,
    isMoonShard: true,
    notes: '+140 Швидкості атаки у слоті або +60 при поглинанні.',
    img: `${CDN_BASE}/apps/dota2/images/dota_react/items/moon_shard.png`
  }
].sort((a, b) => b.cost - a.cost);

function createTimeoutController(externalSignal) {
  const controller = new AbortController();
  const timerId = setTimeout(() => {
    controller.abort(new Error('Час очікування відповіді від OpenDota API вичерпано.'));
  }, REQUEST_TIMEOUT_MS);

  if (externalSignal) {
    externalSignal.addEventListener('abort', () => {
      clearTimeout(timerId);
      controller.abort(externalSignal.reason);
    });
  }

  return {
    signal: controller.signal,
    cleanup: () => clearTimeout(timerId)
  };
}

function mapHeroFromApi(raw) {
  const avgBaseAttack = Math.round(((raw.base_attack_min || 45) + (raw.base_attack_max || 55)) / 2);
  const baseAgi = raw.base_agi || 20;
  const baseAps = Number((1 / (raw.attack_rate || 1.7)).toFixed(2));
  const baseHealth = (raw.base_health || 200) + (raw.base_str || 20) * 22 + 1100;
  const baseMana = (raw.base_mana || 75) + (raw.base_int || 20) * 12 + 650;

  return {
    id: raw.id,
    name: raw.name,
    localizedName: raw.localized_name,
    primaryAttr: ATTR_LABELS[raw.primary_attr] || 'Універсальний',
    primaryAttrCode: raw.primary_attr || 'all',
    rawBaseAttack: avgBaseAttack,
    baseAps,
    baseAgi,
    moveSpeed: raw.move_speed || 295,
    baseMana,
    baseHealth,
    comboDamage: raw.primary_attr === 'int' || raw.primary_attr === 'all' ? 2250 : 1550,
    comboMana: raw.primary_attr === 'int' || raw.primary_attr === 'all' ? 1100 : 680,
    img: raw.img ? `${CDN_BASE}${raw.img}` : `${CDN_BASE}/apps/dota2/images/dota_react/heroes/invoker.png`
  };
}

function extractItemBonuses(item) {
  let bonusDamage = 0;
  let bonusAttackSpeed = 0;
  let bonusHealth = 0;
  let bonusMana = 0;
  let bonusSpellAmp = 0;
  const statLines = [];

  if (Array.isArray(item.attrib)) {
    for (const attr of item.attrib) {
      const key = (attr.key || '').toLowerCase();
      const val = parseFloat(attr.value) || 0;
      if (!val) continue;

      if (key.includes('damage')) bonusDamage += val;
      if (key.includes('attack_speed')) bonusAttackSpeed += val;
      if (key.includes('bonus_strength') || key.includes('bonus_all_stats')) {
        bonusHealth += val * 22;
        bonusDamage += Math.round(val * 0.6);
      }
      if (key.includes('bonus_agility') || key.includes('bonus_all_stats')) {
        bonusAttackSpeed += val;
        bonusDamage += Math.round(val * 0.6);
      }
      if (key.includes('bonus_intellect') || key.includes('bonus_all_stats')) {
        bonusMana += val * 12;
        bonusDamage += Math.round(val * 0.5);
      }
      if (key.includes('bonus_health') && !key.includes('regen')) bonusHealth += val;
      if (key.includes('bonus_mana') && !key.includes('regen')) bonusMana += val;
      if (key.includes('spell_amp')) bonusSpellAmp += val;

      if (attr.display) {
        statLines.push(attr.display.replace('{value}', attr.value));
      } else if (attr.header && attr.value) {
        statLines.push(`${attr.header} ${attr.value}`);
      }
    }
  }

  const notes =
    statLines.slice(0, 3).join(', ') ||
    item.notes ||
    (Array.isArray(item.hint) ? item.hint[0] : 'Артефакт Dota 2.');

  return {
    bonusDamage: Math.round(bonusDamage),
    bonusAttackSpeed: Math.round(bonusAttackSpeed),
    bonusHealth: Math.round(bonusHealth),
    bonusMana: Math.round(bonusMana),
    bonusSpellAmp: Math.round(bonusSpellAmp),
    notes
  };
}

function isCurrentShopItem(key, item) {
  const lowerKey = key.toLowerCase();
  if (REMOVED_ITEMS.has(lowerKey)) return false;
  if (!item || !item.dname || !item.cost || item.cost < 200) return false;
  if (item.tier !== undefined && item.tier !== null) return false; // Exclude jungle neutral items
  if (lowerKey.startsWith('recipe_') || lowerKey.startsWith('river_painter') || lowerKey.includes('mutator')) {
    return false;
  }

  // Залишаємо тільки актуальні предмети магазину.
  if (item.qual && !VALID_SHOP_QUALS.has(item.qual)) return false;

  const lowerName = item.dname.toLowerCase();
  if (REMOVED_ITEMS.has(lowerName)) return false;

  const hintText = Array.isArray(item.hint) ? item.hint.join(' ').toLowerCase() : '';
  if (hintText.includes('removed') || hintText.includes('no longer available')) return false;

  return true;
}

export async function fetchHeroesFromApi(externalSignal) {
  const { signal, cleanup } = createTimeoutController(externalSignal);
  try {
    const response = await fetch(`${BASE_URL}/heroStats`, { signal });
    if (!response.ok) {
      throw new Error(`Помилка сервера OpenDota (HTTP ${response.status})`);
    }
    const data = await response.json();
    if (!Array.isArray(data) || data.length === 0) {
      throw new Error('Отримано порожній список героїв від OpenDota API.');
    }
    return data
      .map(mapHeroFromApi)
      .sort((a, b) => a.localizedName.localeCompare(b.localizedName));
  } finally {
    cleanup();
  }
}

export async function fetchItemsFromApi(externalSignal) {
  const { signal, cleanup } = createTimeoutController(externalSignal);
  try {
    const response = await fetch(`${BASE_URL}/constants/items`, { signal });
    if (!response.ok) {
      throw new Error(`Помилка завантаження предметів (HTTP ${response.status})`);
    }
    const data = await response.json();
    const seenNames = new Set();

    const mergedItems = PATCH_742_ITEMS.map((item) => {
      seenNames.add(item.name.toLowerCase());
      seenNames.add(item.key.toLowerCase());
      return item;
    });

    Object.entries(data).forEach(([key, item]) => {
      if (!isCurrentShopItem(key, item)) return;

      const lowerKey = key.toLowerCase();
      const lowerName = item.dname.toLowerCase();
      if (seenNames.has(lowerName) || seenNames.has(lowerKey)) return;

      seenNames.add(lowerName);
      seenNames.add(lowerKey);

      const isAutoBuff =
        lowerKey.includes('ultimate_scepter_2') ||
        lowerKey.includes('ultimate_scepter_roshan') ||
        lowerName.includes('blessing') ||
        (lowerKey.includes('shard') && lowerName.includes('aghanim')) ||
        lowerName.includes("aghanim's shard");

      const isMoonShard = lowerKey === 'moon_shard' || lowerName === 'moon shard';
      const bonuses = extractItemBonuses(item);

      if (lowerKey === 'skadi') {
        bonuses.notes = '+32 до всіх атрибутів, +220 HP, +250 Мани (7.42a)';
      }

      mergedItems.push({
        id: item.id || key,
        key,
        name: item.dname,
        cost: item.cost,
        qual: item.qual || 'component',
        isAutoBuff,
        isMoonShard,
        img: item.img ? `${CDN_BASE}${item.img}` : `${CDN_BASE}/apps/dota2/images/dota_react/items/branches.png`,
        ...bonuses
      });
    });

    return mergedItems.sort((a, b) => b.cost - a.cost);
  } finally {
    cleanup();
  }
}

// Отримуємо нещодавні професійні матчі та збираємо з них білди.
export async function fetchLiveMatchBuilds(externalSignal) {
  const { signal, cleanup } = createTimeoutController(externalSignal);
  try {
    const [proRes, heroesRes, itemsRes] = await Promise.all([
      fetch(`${BASE_URL}/proMatches`, { signal }),
      fetch(`${BASE_URL}/heroStats`, { signal }),
      fetch(`${BASE_URL}/constants/items`, { signal })
    ]);

    if (!proRes.ok || !heroesRes.ok || !itemsRes.ok) {
      throw new Error('Не вдалося отримати дані останніх матчів із OpenDota API.');
    }

    const [proMatches, heroesData, itemsData] = await Promise.all([
      proRes.json(),
      heroesRes.json(),
      itemsRes.json()
    ]);

    const heroById = new Map(heroesData.map((h) => [h.id, h.localized_name]));
    const itemById = new Map();
    Object.values(itemsData).forEach((item) => {
      if (item && item.id && item.dname) {
        itemById.set(item.id, { name: item.dname, cost: item.cost || 0 });
      }
    });

    const recentMatches = (Array.isArray(proMatches) ? proMatches : []).slice(0, 2);
    const matchDetailsList = await Promise.all(
      recentMatches.map((m) =>
        fetch(`${BASE_URL}/matches/${m.match_id}`, { signal }).then((r) => (r.ok ? r.json() : null))
      )
    );

    const extractedBuilds = [];
    for (const match of matchDetailsList) {
      if (!match || !Array.isArray(match.players)) continue;
      // Беремо двох основних гравців із найбільшим net worth.
      const topCores = match.players
        .slice()
        .sort((a, b) => (b.net_worth || 0) - (a.net_worth || 0))
        .slice(0, 2);

      for (const p of topCores) {
        const slotIds = [p.item_0, p.item_1, p.item_2, p.item_3, p.item_4, p.item_5].filter(
          (id) => id && itemById.has(id)
        );
        const itemObjs = slotIds.map((id) => itemById.get(id));
        if (itemObjs.length < 3) continue;

        const totalGold = itemObjs.reduce((acc, it) => acc + it.cost, 0);
        const heroName = heroById.get(p.hero_id) || `Hero #${p.hero_id}`;
        const playerNick = p.name || p.personaname || 'Pro Player';

        extractedBuilds.push({
          hero: heroName,
          title: `Live Pro Build (${playerNick})`,
          damageType: 'Актуальний патч (OpenDota)',
          items: itemObjs.map((it) => it.name),
          dpsText: `KDA ${p.kills}/${p.deaths}/${p.assists}`,
          cost: `${totalGold.toLocaleString('uk-UA')} g`,
          replay: `match_${match.match_id}.dem`
        });
      }
    }

    if (extractedBuilds.length === 0) {
      throw new Error('У свіжих матчах ще не сформовані фінальні слоти.');
    }

    return extractedBuilds;
  } finally {
    cleanup();
  }
}

export function getFallbackHeroes() {
  return FALLBACK_HEROES;
}

export function getFallbackItems() {
  return FALLBACK_ITEMS;
}
