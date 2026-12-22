// Phase 2 logic: coins, upgrade prices, upgrade application, progress and
// leaderboard. Pure functions, NO Phaser, no window access - everything comes
// in as parameters. Scenes only call these and draw the result.

import { CONFIG } from './config.js';

// ---------- progress shape ----------

export function defaultProgress() {
  return {
    coins: 0,
    best: 0, // best distance in metres (0 = none yet)
    upgrades: {
      power: 0,
      tank: 0,
      quality: 0,
      ramp: 0,
      turbo: 0,
      shock: 0,
      spring: 0,
      radar: 0,
      racing: 0,
      shades: 0,
      ai: 0,
      weights: 0,
      matrix: 0,
      oilcombo: 0,
    },
    prestige: 0, // retread stars earned (0..CONFIG.PRESTIGE_MAX)
  };
}

export function defaultLeaderboard() {
  return [];
}

// ---------- prestige ----------

// clampPrestige(v): Number(v) floored and clamped to 0..CONFIG.PRESTIGE_MAX.
// Anything non-finite (missing, NaN, strings that are not numbers) counts as 0.
export function clampPrestige(v) {
  const n = Math.floor(Number(v));
  if (!Number.isFinite(n)) return 0;
  return Math.min(CONFIG.PRESTIGE_MAX, Math.max(0, n));
}

// ---------- upgrade unlocks ----------

// unlockedUpgradeKeys(prestige): the upgrade keys the player may buy and that
// canRetread/retread care about - the four base keys plus the prestige items
// unlocked by the retread stars (CONFIG.PRESTIGE_UPGRADE_STARS). The list is
// sorted: base keys first, then the items in the order of
// CONFIG.PRESTIGE_UPGRADE_KEYS.
export function unlockedUpgradeKeys(prestige) {
  const stars = clampPrestige(prestige);
  return [
    ...CONFIG.UPGRADE_KEYS,
    ...CONFIG.PRESTIGE_UPGRADE_KEYS.filter((key) => CONFIG.PRESTIGE_UPGRADE_STARS[key] <= stars),
  ];
}

// unlockStars(key): how many retread stars are needed to unlock `key` - 0 for
// the base keys (always unlocked), 1..PRESTIGE_MAX for the prestige items, null when the
// key is unknown.
export function unlockStars(key) {
  if (CONFIG.UPGRADE_KEYS.includes(key)) return 0;
  return CONFIG.PRESTIGE_UPGRADE_KEYS.includes(key) ? CONFIG.PRESTIGE_UPGRADE_STARS[key] : null;
}

// ---------- coins ----------

// coinsForThrow(distance, helpersHit, prestige = 0): floor(distance) *
// COIN_PER_METER + helpersHit * COIN_PER_HELPER, then +25 % per prestige star
// (PRESTIGE_COIN_BONUS), floored. Only helper objects count (the caller
// passes the number of helper hits). With prestige 0 the result is exactly
// the plain sum (the bonus factor is 1 and the sum is an integer).
export function coinsForThrow(distance, helpersHit, prestige = 0) {
  const d = Math.max(0, Number(distance) || 0);
  const n = Math.max(0, Number(helpersHit) || 0);
  const base = Math.floor(d) * CONFIG.COIN_PER_METER + n * CONFIG.COIN_PER_HELPER;
  const bonus = 1 + CONFIG.PRESTIGE_COIN_BONUS * clampPrestige(prestige);
  return Math.floor(base * bonus);
}

// ---------- prices ----------

// upgradePrice(key, level): price of the upgrade that takes you FROM level
// (levels are 0..UPGRADE_LEVEL_MAX-1, i.e. this buys level+1).
export function upgradePrice(key, level) {
  const base = CONFIG.UPGRADE_BASES[key];
  if (base === undefined) return Infinity;
  return Math.round(base * Math.pow(CONFIG.UPGRADE_PRICE_GROWTH, level));
}

// ---------- buy ----------

// buyUpgrade(progress, key): returns { progress, coins } with a NEW progress
// object (coins debited, level raised) or { error: 'maxed' | 'locked' |
// 'too-expensive' }. Prestige items the player has not unlocked yet (not
// enough retread stars) give 'locked'; keys in neither list give
// 'too-expensive'. The input progress is never modified.
export function buyUpgrade(progress, key) {
  const known =
    CONFIG.UPGRADE_KEYS.includes(key) ||
    CONFIG.PRESTIGE_UPGRADE_KEYS.includes(key);
  if (!known) return { error: 'too-expensive' };
  const stars = unlockStars(key);
  if (stars > clampPrestige(progress.prestige)) return { error: 'locked' };
  const level = progress.upgrades[key] || 0;
  if (level >= CONFIG.UPGRADE_LEVEL_MAX) return { error: 'maxed' };
  const price = upgradePrice(key, level);
  if (progress.coins < price) return { error: 'too-expensive' };
  return {
    progress: {
      ...progress,
      coins: progress.coins - price,
      upgrades: { ...progress.upgrades, [key]: level + 1 },
    },
  };
}

// ---------- retread (prestige, "Runderneuerung") ----------

// canRetread(progress): true when every unlocked upgrade key (base + prestige
// items unlocked by the retread stars) is at UPGRADE_LEVEL_MAX and the
// prestige is still below PRESTIGE_MAX. The input is never modified.
export function canRetread(progress) {
  const upgrades = progress.upgrades || {};
  for (const key of unlockedUpgradeKeys(progress.prestige)) {
    if ((Number(upgrades[key]) || 0) < CONFIG.UPGRADE_LEVEL_MAX) return false;
  }
  return clampPrestige(progress.prestige) < CONFIG.PRESTIGE_MAX;
}

// retread(progress): the prestige reset. Returns { error: 'not-maxed' } when
// an unlocked upgrade is below the max, { error: 'max-prestige' } when
// prestige is already at PRESTIGE_MAX, otherwise { progress } with a NEW
// object: coins 0, ALL upgrade keys 0 (including locked prestige items),
// best unchanged, prestige + 1. The input is never modified (same style as
// buyUpgrade).
export function retread(progress) {
  const upgrades = progress.upgrades || {};
  for (const key of unlockedUpgradeKeys(progress.prestige)) {
    if ((Number(upgrades[key]) || 0) < CONFIG.UPGRADE_LEVEL_MAX) return { error: 'not-maxed' };
  }
  const stars = clampPrestige(progress.prestige);
  if (stars >= CONFIG.PRESTIGE_MAX) return { error: 'max-prestige' };
  const zeroed = {};
  for (const key of Object.keys(defaultProgress().upgrades)) zeroed[key] = 0;
  return {
    progress: {
      ...progress,
      coins: 0,
      upgrades: zeroed,
      prestige: stars + 1,
    },
  };
}

// ---------- applyUpgrades ----------

// applyUpgrades(baseConfig, levels = {}, prestige = 0): returns a NEW config
// object with the upgrade effects applied. The base config is never modified.
// `levels` is { power, tank, quality, ramp, turbo, shock, spring, radar,
// racing, shades, ai, weights, matrix, oilcombo } (missing entries count as 0); this function does NOT
// check whether a prestige item is unlocked. `prestige` are retread stars:
// MAX_LAUNCH_SPEED gets an extra +PRESTIGE_POWER_BONUS per star, on top of
// the power upgrade. Every level of `ai` (KI-Tuning) makes the effect of every
// OTHER upgrade +UPGRADE_AI_BOOST stronger (the fx() wrapper below). With
// prestige 0 and all item levels 0 the result is exactly what it was without
// the prestige arguments.
export function applyUpgrades(baseConfig, levels = {}, prestige = 0) {
  const lvl = (key) => {
    const v = Number(levels[key]) || 0;
    return Math.min(CONFIG.UPGRADE_LEVEL_MAX, Math.max(0, Math.floor(v)));
  };
  const power = lvl('power');
  const tank = lvl('tank');
  const quality = lvl('quality');
  const ramp = lvl('ramp');
  const turbo = lvl('turbo');
  const shock = lvl('shock');
  const spring = lvl('spring');
  const radar = lvl('radar');
  const racing = lvl('racing');
  const shades = lvl('shades');
  const ai = lvl('ai');
  const weights = lvl('weights');
  const matrix = lvl('matrix');
  const oilcombo = lvl('oilcombo');

  // KI-Tuning: every ai level strengthens the effect of every OTHER upgrade
  // by +UPGRADE_AI_BOOST (2 %). fx() scales a per-level CONFIG effect value;
  // it never touches base config constants (MAX_LAUNCH_SPEED, the RUNFLAT
  // threshold, ...) or the prestige bonuses. At ai 0 the factor is exactly 1,
  // so the result is bit-for-bit identical to before.
  const aiK = 1 + CONFIG.UPGRADE_AI_BOOST * ai;
  const fx = (v) => v * aiK;

  // Shades make obstacles kinder: the remaining speed loss (1 - factor) of the
  // clamp, pothole bump and ramp shrinks by UPGRADE_SHADES_OBSTACLE per level,
  // applied to the value computed above (after quality / shock and their caps).
  // Written additively so that shades 0 returns f EXACTLY (not 1 - (1 - f),
  // which can drift in floating point). AI scales the per-level constant.
  const lessLoss = (f) => f + fx(CONFIG.UPGRADE_SHADES_OBSTACLE) * shades * (1 - f);

  // radar raises the spawn weight of the helper types; new object, the base
  // config's SPAWN_WEIGHTS is never modified.
  const spawnWeights = { ...baseConfig.SPAWN_WEIGHTS };
  for (const type of CONFIG.RADAR_HELPER_TYPES) {
    if (spawnWeights[type] !== undefined) {
      spawnWeights[type] = spawnWeights[type] * (1 + fx(CONFIG.UPGRADE_RADAR_HELPERS) * radar);
    }
  }

  return {
    ...baseConfig,
    // power: +10 % launch speed per level; prestige: +5 % per retread star
    MAX_LAUNCH_SPEED:
      baseConfig.MAX_LAUNCH_SPEED *
      (1 + fx(CONFIG.UPGRADE_POWER_SPEED) * power) *
      (1 + CONFIG.PRESTIGE_POWER_BONUS * clampPrestige(prestige)),
    // tank: +air pressure (= energy max) per level
    ENERGY_MAX: baseConfig.ENERGY_MAX + fx(CONFIG.UPGRADE_TANK_ENERGY) * tank,
    // quality: bouncier tyre, less rolling friction, weaker clamp braking,
    // less nail damage; from UPGRADE_QUALITY_RUNFLAT nails do nothing.
    // racing multiplies the remaining friction by another -10 % per level,
    // weights (balancing weights) by another -5 % per level.
    RESTITUTION: baseConfig.RESTITUTION + fx(CONFIG.UPGRADE_QUALITY_RESTITUTION) * quality,
    ROLL_FRICTION:
      baseConfig.ROLL_FRICTION *
      (1 - fx(CONFIG.UPGRADE_QUALITY_FRICTION) * quality) *
      (1 - fx(CONFIG.UPGRADE_RACING_FRICTION) * racing) *
      (1 - fx(CONFIG.UPGRADE_WEIGHTS_FRICTION) * weights),
    CLAMP_VX_FACTOR: lessLoss(
      Math.min(
        1,
        baseConfig.CLAMP_VX_FACTOR * (1 + fx(CONFIG.UPGRADE_QUALITY_CLAMP) * quality)
      )
    ),
    NAILS_ENERGY_COST:
      baseConfig.NAILS_ENERGY_COST * (1 - fx(CONFIG.UPGRADE_QUALITY_NAILS) * quality),
    NAILS_RESTITUTION_FACTOR: Math.min(
      1,
      baseConfig.NAILS_RESTITUTION_FACTOR * (1 + fx(CONFIG.UPGRADE_QUALITY_NAILS) * quality)
    ),
    RUNFLAT: quality >= CONFIG.UPGRADE_QUALITY_RUNFLAT,
    // shades: less air drag, so the tyre keeps more of its speed in the air;
    // weights shrink the remaining drag by another -3 % per level
    AIR_DRAG:
      baseConfig.AIR_DRAG *
      (1 - fx(CONFIG.UPGRADE_SHADES_DRAG) * shades) *
      (1 - fx(CONFIG.UPGRADE_WEIGHTS_DRAG) * weights),
    // ramp: launch ramp is taller (+0.6 m per level) and launches faster.
    // Every level of every prestige item (including ai itself) adds
    // +0.2 m/s launch boost.
    LAUNCH_HEIGHT: baseConfig.LAUNCH_HEIGHT + fx(CONFIG.UPGRADE_RAMP_HEIGHT) * ramp,
    LAUNCH_BOOST:
      baseConfig.LAUNCH_BOOST +
      fx(CONFIG.UPGRADE_RAMP_BOOST) * ramp +
      fx(CONFIG.UPGRADE_ITEM_BOOST) * (turbo + shock + spring + radar + racing + shades + ai + weights + matrix + oilcombo),
    // turbo: compressor helpers push harder
    COMPRESSOR_VX_BONUS:
      baseConfig.COMPRESSOR_VX_BONUS + fx(CONFIG.UPGRADE_TURBO_COMPRESSOR) * turbo,
    // shock: smaller speed loss at potholes and ramps (shades shrinks the
    // remaining loss further)
    POTHOLE_BUMP_VX_FACTOR: lessLoss(
      Math.min(
        1,
        baseConfig.POTHOLE_BUMP_VX_FACTOR + fx(CONFIG.UPGRADE_SHOCK_POTHOLE_VX) * shock
      )
    ),
    RAMP_VX_FACTOR: lessLoss(
      Math.min(
        1,
        baseConfig.RAMP_VX_FACTOR + fx(CONFIG.UPGRADE_SHOCK_RAMP_VX) * shock
      )
    ),
    POTHOLE_SPEED_LIMIT:
      baseConfig.POTHOLE_SPEED_LIMIT - fx(CONFIG.UPGRADE_SHOCK_POTHOLE_LIMIT) * shock,
    // spring: jumps fly higher (and cost less energy)
    JUMP_SPEED: baseConfig.JUMP_SPEED + fx(CONFIG.UPGRADE_SPRING_JUMP) * spring,
    JUMP_COST: baseConfig.JUMP_COST - fx(CONFIG.UPGRADE_SPRING_COST) * spring,
    // radar: more helper objects spawn (see spawnWeights above)
    SPAWN_WEIGHTS: spawnWeights,
    // matrix: switches its rules on (0 = off). The leak time is no strength,
    // so ai does not change it.
    MATRIX_UP: fx(CONFIG.UPGRADE_MATRIX_UP) * matrix,
    MATRIX_DODGE_VX: fx(CONFIG.UPGRADE_MATRIX_DODGE_VX) * matrix,
    MATRIX_POTHOLE: fx(CONFIG.UPGRADE_MATRIX_POTHOLE) * matrix,
    MATRIX_LEAK_S: CONFIG.UPGRADE_MATRIX_LEAK_S * matrix,
    MATRIX_TRICK_UP: fx(CONFIG.UPGRADE_MATRIX_TRICK_UP) * matrix,
    MATRIX_TRICK_VX: fx(CONFIG.UPGRADE_MATRIX_TRICK_VX) * matrix,
    MATRIX_CHAIN_VX: fx(CONFIG.UPGRADE_MATRIX_CHAIN_VX) * matrix,
    // oilcombo: the oil lasts longer, ramp and ski jump give more while slick
    OIL_TIME: baseConfig.OIL_TIME + fx(CONFIG.UPGRADE_OILCOMBO_TIME) * oilcombo,
    OILCOMBO_RAMP: fx(CONFIG.UPGRADE_OILCOMBO_RAMP) * oilcombo,
    OILCOMBO_SKI_VX: fx(CONFIG.UPGRADE_OILCOMBO_SKI_VX) * oilcombo,
  };
}

// ---------- leaderboard ----------

// insertScore(leaderboard, entry): inserts entry (sorted by distance desc,
// ties keep insertion order after the existing entries), keeps the top
// CONFIG.LEADERBOARD_MAX and returns { leaderboard, rank }. rank is 1-based
// or null when the entry did not make the cut. Input is not modified.
export function insertScore(leaderboard, entry) {
  const list = [...(leaderboard || [])];
  let rank = null;
  // first index where the new distance beats the existing one (ties: the new
  // entry goes behind the existing ones with the same distance)
  let i = 0;
  while (i < list.length && list[i].distance >= entry.distance) i += 1;
  list.splice(i, 0, entry);
  const trimmed = list.slice(0, CONFIG.LEADERBOARD_MAX);
  if (i < CONFIG.LEADERBOARD_MAX) rank = i + 1;
  return { leaderboard: trimmed, rank };
}

// bestPerPlayer(list): keeps the FIRST entry per name, comparing names
// trimmed and lowercased (lists are already sorted best first). Pure, the
// input is not modified.
export function bestPerPlayer(list) {
  const seen = new Set();
  const out = [];
  for (const entry of list || []) {
    if (entry === null || typeof entry !== 'object') continue;
    const key = String(entry.name || '').trim().toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(entry);
  }
  return out;
}

// ---------- record a finished throw ----------

// recordThrow(progress, distance, coinsEarned): returns { progress, newBest }.
// New progress with coins added and best distance updated. The spread keeps
// every other field, including prestige.
export function recordThrow(progress, distance, coinsEarned) {
  const newBest = distance > (progress.best || 0);
  return {
    newBest,
    progress: {
      ...progress,
      coins: (progress.coins || 0) + coinsEarned,
      best: newBest ? distance : progress.best || 0,
    },
  };
}