// Winter season (pure, no Phaser): which decoration belongs to a date. Only
// month and day count, in the local time of the device, so it comes back every
// year without a change. Visual only - physics, track and records never read
// it. Plan and reasons: docs/prompts/winter-events.md.

import { CONFIG } from '../config.js';
import { dayAt, hashRandom } from './scenery.js';

// trees: decorated trees; gifts: presents; santa; fireworks; banner: text key
// behind the plane (null = the game's name); dayOffsetM: the throw starts this
// much later in the day; look: which winter textures the landscape uses.
const make = (over) => {
  const season = { trees: false, gifts: false, santa: false, fireworks: false, banner: null, dayOffsetM: 0, ...over };
  return Object.freeze({ ...season, look: season.gifts ? 'gifts' : season.trees ? 'trees' : null });
};

const evening = { dayOffsetM: CONFIG.WINTER_EVENING_OFFSET_M };
const christmas = { trees: true, gifts: true, santa: true, banner: 'banner.christmas' };
export const SEASONS = {
  off: make({}),
  xmas: make(christmas),
  eve: make({ ...christmas, ...evening }), // 24 December: starts at dusk
  trees: make({ trees: true }),
  newyear: make({ trees: true, fireworks: true, banner: 'banner.newYear', ...evening }),
};

// [first month, day, last month, day, season], both days included. A period
// over the turn of the year is written as two rows.
const CALENDAR = [
  [12, 1, 12, 23, 'xmas'],
  [12, 24, 12, 24, 'eve'],
  [12, 25, 12, 26, 'xmas'],
  [12, 27, 12, 30, 'trees'],
  [12, 31, 12, 31, 'newyear'],
  [1, 1, 1, 1, 'newyear'],
  [1, 2, 1, 6, 'trees'],
];

export function seasonNameAt(date) {
  const day = (date.getMonth() + 1) * 100 + date.getDate();
  const row = CALENDAR.find(([m1, d1, m2, d2]) => day >= m1 * 100 + d1 && day <= m2 * 100 + d2);
  return row ? row[4] : 'off';
}

// index.html?season=xmas|eve|trees|newyear|off shows a season on any day.
let forced = null;
export function forceSeason(name) {
  forced = Object.keys(SEASONS).includes(name) ? name : null;
}

export function currentSeason(date = new Date()) {
  return SEASONS[forced || seasonNameAt(date)];
}

// ------------------------------------------------------------------- Santa

// The night inside the day cycle in metres [from, to], without any offset.
let nightCache = null;
export function nightWindow(cfg) {
  if (nightCache && nightCache.of === cfg.DAY_KEYFRAMES) return nightCache.window;
  const plain = { ...cfg, DAY_OFFSET_M: 0 };
  const dark = (m) => dayAt(m, 0, plain).night > 0.5;
  let from = 0;
  while (from < cfg.DAY_CYCLE_M && !dark(from)) from += 1;
  let to = from;
  while (to < cfg.DAY_CYCLE_M && dark(to)) to += 1;
  nightCache = { of: cfg.DAY_KEYFRAMES, window: [from, to] };
  return nightCache.window;
}

// Distances (metres) in (fromM, toM] at which Santa appears: once at the start
// of every night (or of the throw, when it starts at dusk), then one slot
// every SANTA_SLOT_M with SANTA_CHANCE. Never so late that he flies into dawn.
export function santaVisits(fromM, toM, cfg) {
  const [nightFrom, nightTo] = nightWindow(cfg);
  const offset = cfg.DAY_OFFSET_M || 0;
  const out = [];
  const firstNight = Math.max(0, Math.floor((fromM + offset - nightTo) / cfg.DAY_CYCLE_M));
  for (let n = firstNight; n * cfg.DAY_CYCLE_M + nightFrom - offset <= toM; n += 1) {
    const start = Math.max(0, n * cfg.DAY_CYCLE_M + nightFrom - offset);
    const end = n * cfg.DAY_CYCLE_M + nightTo - offset - cfg.SANTA_BEFORE_DAWN_M;
    for (let slot = 0; ; slot += 1) {
      const roll = (k) => hashRandom(n * 7919 + slot * 131 + k * 17 + 2412);
      const at = start + cfg.SANTA_FIRST_M + slot * cfg.SANTA_SLOT_M + (slot > 0 ? roll(1) * 100 : 0);
      if (at > end || at > toM) break;
      if (at > fromM && (slot === 0 || roll(2) < cfg.SANTA_CHANCE)) out.push(at);
    }
  }
  return out;
}

// --------------------------------------------------------------- fireworks

// Pause before launch n (milliseconds), r = 0..1. Four single rockets, a
// longer pause, then a group of three. Never below FIREWORK_MIN_GAP_MS, so
// there are at most two bursts per second.
export function fireworkDelayMs(n, r, cfg) {
  const step = n % 7;
  if (step >= 5) return cfg.FIREWORK_MIN_GAP_MS;
  if (step === 4) return 1500 + r * 700;
  return 700 + r * 600;
}
