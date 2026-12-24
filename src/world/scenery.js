// Scenery zones and time of day - PURE logic, no Phaser import, no use of
// the track's random stream (replays must stay exact). Everything is driven
// by the scenery numbers in CONFIG (ZONE_*, DAY_*, SUN_*, MOON_*, SKY_*).
//
// The Game scene calls zoneAt()/dayAt() once per frame and hands the results
// to the ZoneLayer sprites; the unit tests (tests/scenery.test.js) cover the
// boundaries without any rendering.

import { mulberry32 } from '../random.js';

// Clamp t to 0..1.
function clamp01(t) {
  return t < 0 ? 0 : t > 1 ? 1 : t;
}

// Per-channel linear blend of two 0xRRGGBB colours. t is clamped to 0..1,
// each channel is computed independently (no channel bleeding), the result
// is an integer.
export function lerpColor(a, b, t) {
  const k = clamp01(t);
  const r = Math.round(((a >> 16) & 0xff) + (((b >> 16) & 0xff) - ((a >> 16) & 0xff)) * k);
  const g = Math.round(((a >> 8) & 0xff) + (((b >> 8) & 0xff) - ((a >> 8) & 0xff)) * k);
  const bl = Math.round((a & 0xff) + ((b & 0xff) - (a & 0xff)) * k);
  return (r << 16) | (g << 8) | bl;
}

// smoothstep: 0..1 -> 0..1, 3t^2 - 2t^3, t clamped.
export function smoothstep(t) {
  const x = clamp01(t);
  return x * x * (3 - 2 * x);
}

// Zone key for a zone index: the order repeats (index 0 = first zone).
export function zoneKey(index, cfg) {
  const order = cfg.ZONE_ORDER;
  return order[((index % order.length) + order.length) % order.length];
}

// Start distance of zone `index` (metres): 0 for 0, then the sum of the
// individual ZONE_LENGTHS_M; after those every zone has ZONE_REPEAT_LENGTH_M.
// (Defaults: 0, 250, 600, ... 3000 for 6, 3750 for 7.)
export function zoneStartM(index, cfg) {
  const lengths = cfg.ZONE_LENGTHS_M;
  if (index <= 0) return 0;
  let sum = 0;
  const own = Math.min(index, lengths.length);
  for (let i = 0; i < own; i++) sum += lengths[i];
  return sum + Math.max(0, index - lengths.length) * cfg.ZONE_REPEAT_LENGTH_M;
}

// Which zone is `distanceM` in, and how far the last ZONE_BLEND_M metres
// before the next boundary have progressed. distanceM < 0 counts as 0. Only
// the individual lengths are looped over; beyond them plain arithmetic keeps
// huge distances fast.
// Returns { index, key, nextKey, blend }:
//   index   - counts zones from 0 (0 = first zone, ZONE_ORDER repeats)
//   key     - zoneKey(index)
//   nextKey - the following zone's key
//   blend   - smoothstep of how far distanceM is into the last ZONE_BLEND_M
//             metres of the current zone (0 elsewhere, -> 1 at the boundary)
export function zoneAt(distanceM, cfg) {
  const d = distanceM < 0 ? 0 : distanceM;
  const lengths = cfg.ZONE_LENGTHS_M;
  const repeatStart = zoneStartM(lengths.length, cfg);
  let index;
  if (d < repeatStart) {
    index = 0;
    let start = 0;
    while (index < lengths.length - 1 && d >= start + lengths[index]) {
      start += lengths[index];
      index += 1;
    }
  } else {
    index = lengths.length + Math.floor((d - repeatStart) / cfg.ZONE_REPEAT_LENGTH_M);
  }
  return {
    index,
    key: zoneKey(index, cfg),
    nextKey: zoneKey(index + 1, cfg),
    blend: blendIntoZone(d, zoneStartM(index, cfg), zoneStartM(index + 1, cfg), cfg),
  };
}

// Where a scenery layer switches zones on screen. The layer moves edgeFactor
// times as fast as the camera, so a zone boundary B enters at the right edge,
// crosses the screen centre exactly when the camera centre reaches B, and
// leaves on the left: far layers change slowly, near layers quickly - the
// landscape changes one layer after the other instead of all at once.
// centreM = camera centre in metres, zoom = camera zoom. Screen x is in
// unzoomed screen pixels (0..1280 at zoom 1; the zoom scales around 640).
// Returns { leftKey, rightKey, edgeX }: edgeX is the boundary's screen x, or
// null when no boundary is visible (then leftKey is the whole layer).
// Keep 2 * 640 / (ZOOM_MIN * edgeFactor) / PX_PER_METER below the shortest
// zone, so at most one boundary is ever visible (ZONE_EDGE_MIN_FACTOR).
export function zoneEdgeOnScreen(centreM, edgeFactor, zoom, cfg) {
  const z = zoneAt(centreM, cfg);
  const half = 640 / zoom + cfg.ZONE_EDGE_MARGIN_PX;
  const pxm = cfg.PX_PER_METER;
  const toScreen = (bM) => 640 + (bM - centreM) * pxm * edgeFactor;
  const next = toScreen(zoneStartM(z.index + 1, cfg));
  if (next < 640 + half) {
    return { leftKey: z.key, rightKey: z.nextKey, edgeX: next };
  }
  if (z.index > 0) {
    const prev = toScreen(zoneStartM(z.index, cfg));
    if (prev > 640 - half) {
      return { leftKey: zoneKey(z.index - 1, cfg), rightKey: z.key, edgeX: prev };
    }
  }
  return { leftKey: z.key, rightKey: null, edgeX: null };
}

// smoothstep-based crossfade over the last ZONE_BLEND_M metres of [start,
// end): 0 at end - ZONE_BLEND_M, approaching 1 at end.
function blendIntoZone(d, start, end, cfg) {
  const fadeStart = end - cfg.ZONE_BLEND_M;
  if (d <= fadeStart) return 0;
  return smoothstep((d - fadeStart) / cfg.ZONE_BLEND_M);
}

// Time of day + zone-independent sky values at a distance and a camera
// altitude. Returns:
//   { top, bottom, tint, night,
//     sun:  { x, y, alpha, color },
//     moon: { x, y, alpha } }
// x/y of sun and moon are screen fractions (x: 0..1 of width, y: 0 = horizon,
// 1 = highest point). night is 0..1 (stars, lit windows).
export function dayAt(distanceM, altitudeM, cfg) {
  // d = distance inside the day cycle, always non-negative. DAY_OFFSET_M lets
  // a throw start later in the day (winter season: at dusk).
  const cycle = cfg.DAY_CYCLE_M;
  let d = (distanceM + (cfg.DAY_OFFSET_M || 0)) % cycle;
  if (d < 0) d += cycle;

  // Keyframes around d: blend colours with lerpColor, night linearly, using
  // smoothstep on the local t for a softer change.
  const kf = cfg.DAY_KEYFRAMES;
  let a = kf[0];
  let b = kf[kf.length - 1];
  for (let i = 0; i < kf.length - 1; i++) {
    if (d >= kf[i].m && d <= kf[i + 1].m) {
      a = kf[i];
      b = kf[i + 1];
      break;
    }
  }
  const span = b.m - a.m;
  const local = span > 0 ? (d - a.m) / span : 0;
  const t = smoothstep(local);
  let top = lerpColor(a.top, b.top, t);
  const bottom = lerpColor(a.bottom, b.bottom, t);
  const tint = lerpColor(a.tint, b.tint, t);
  let night = a.night + (b.night - a.night) * local;

  // Altitude: a high camera sees a deeper blue sky (top only).
  const alt = altitudeM > 0 ? altitudeM : 0;
  const dark = cfg.SKY_ALTITUDE_DARKEN * clamp01(alt / cfg.SKY_ALTITUDE_FULL_M);
  top = lerpColor(top, cfg.SKY_SPACE_COLOR, dark);

  // Sun: a high arc from the lower left; visible while 0 <= p <= 1.
  const p = d / cfg.SUN_SET_M;
  let sun;
  if (p >= 0 && p <= 1) {
    // Alpha fades to 0 within the last 8 % of p.
    const fadeStart = 0.92;
    const alpha = p < fadeStart ? 1 : 1 - (p - fadeStart) / 0.08;
    sun = {
      x: 0.12 + 0.76 * p,
      y: Math.sin(Math.PI * p),
      alpha,
      color: lerpColor(0xfff3b0, 0xff7a3a, smoothstep((p - 0.6) / 0.4)),
    };
  } else {
    sun = { x: 0.12, y: 0, alpha: 0, color: 0xfff3b0 };
  }

  // Moon: the same arc between MOON_RISE_M and MOON_SET_M, alpha fades in
  // and out over the first/last 10 %.
  const mp = (d - cfg.MOON_RISE_M) / (cfg.MOON_SET_M - cfg.MOON_RISE_M);
  let moon;
  if (mp >= 0 && mp <= 1) {
    let alpha = 1;
    if (mp < 0.1) alpha = mp / 0.1;
    else if (mp > 0.9) alpha = (1 - mp) / 0.1;
    moon = { x: 0.12 + 0.76 * mp, y: Math.sin(Math.PI * mp), alpha };
  } else {
    moon = { x: 0.12, y: 0, alpha: 0 };
  }

  return { top, bottom, tint, night, sun, moon };
}

// Deterministic 0..1 value for an integer n (mulberry32 seeded with n, first
// value). NOT the track random stream - for decoration only.
export function hashRandom(n) {
  return mulberry32(n | 0)();
}
