// Living sky logic (pure, no Phaser): deterministic sky-life slots and the
// northern-light strength. NEVER uses the track's random stream - every
// position comes from hashRandom() (src/world/scenery.js), so the same slot
// always produces the same object regardless of the throw seed.

import { dayAt, hashRandom, smoothstep, zoneAt, zoneStartM } from './scenery.js';

// Config key holding the altitude range [min, max] (metres) per sky-life
// type. Shooting stars are a screen effect: altM is always 0.
const ALT_KEY = {
  birds: 'SKY_BIRD_ALT_M',
  balloon: 'SKY_BALLOON_ALT_M',
  plane: 'SKY_PLANE_ALT_M',
  zeppelin: 'SKY_ZEPPELIN_ALT_M',
  shootingStar: null,
};

// Pick a key from a { key: weight } table with a 0..1 roll.
function pickWeighted(weights, r) {
  const keys = Object.keys(weights);
  let total = 0;
  for (const k of keys) total += weights[k];
  let acc = r * total;
  for (const k of keys) {
    acc -= weights[k];
    if (acc < 0) return k;
  }
  return keys[keys.length - 1];
}

// Every sky-life slot in [fromM, toM]: slot i covers i * SKY_SLOT_M, and i
// starts at 1 so slot 0 (the launch area) stays empty and calm. A slot is
// filled when hashRandom(i * 7919 + 1) < SKY_LIFE_CHANCE; the type is rolled
// from the night weights when it is night at the slot centre, else the day
// weights. xM sits inside the slot, altM inside the type's altitude range,
// variant 0..3 (colour scheme), count = birds only: 3..7, else 1. Result is
// sorted by xM; same input -> same output.
export function skyLifeBetween(fromM, toM, cfg) {
  const slotM = cfg.SKY_SLOT_M;
  const first = Math.max(1, Math.ceil(fromM / slotM));
  const last = Math.floor(toM / slotM);
  const out = [];
  for (let i = first; i <= last; i++) {
    if (hashRandom(i * 7919 + 1) >= cfg.SKY_LIFE_CHANCE) continue;
    const slotCentre = i * slotM + slotM / 2;
    const night = dayAt(slotCentre, 0, cfg).night > 0.5;
    const type = pickWeighted(night ? cfg.SKY_NIGHT_WEIGHTS : cfg.SKY_LIFE_WEIGHTS, hashRandom(i * 7919 + 2));
    const xM = (i + hashRandom(i * 7919 + 3)) * slotM;
    let altM = 0;
    if (ALT_KEY[type]) {
      const [lo, hi] = cfg[ALT_KEY[type]];
      altM = lo + hashRandom(i * 7919 + 4) * (hi - lo);
    }
    const variant = Math.floor(hashRandom(i * 7919 + 5) * 4);
    const count = type === 'birds' ? 3 + Math.floor(hashRandom(i * 7919 + 6) * 5) : 1;
    out.push({ slot: i, type, xM, altM, variant, count });
  }
  out.sort((a, b) => a.xM - b.xM);
  return out;
}

// Northern-light strength 0..1. 0 outside the aurora zone; inside it ramps up
// over the first AURORA_FADE_M metres and down over the last AURORA_FADE_M
// metres (smoothstep), multiplied by night.
export function auroraStrength(distanceM, night, cfg) {
  const z = zoneAt(distanceM, cfg);
  if (z.key !== cfg.AURORA_ZONE) return 0;
  const start = zoneStartM(z.index, cfg);
  const end = zoneStartM(z.index + 1, cfg);
  const fade = cfg.AURORA_FADE_M;
  const inZone = distanceM - start;
  const s = smoothstep(inZone / fade) * smoothstep((end - distanceM) / fade);
  return s * night;
}