// One table: type -> { key, kind, widthM, heightM, apply }.
// apply(tyre, cfg) ONLY changes tyre state and returns an event name that the
// scene turns into visuals/sound later. Each object triggers once (the caller
// marks it). Object x is the LEFT edge; the box spans [x, x + widthM] and
// [0, heightM] (objects sit on the road).

import { CONFIG } from '../config.js';

export const OBJECT_TYPES = {
  clamp: {
    key: 'clamp',
    kind: 'obstacle',
    widthM: CONFIG.OBJ_CLAMP_WIDTH_M,
    heightM: CONFIG.OBJ_CLAMP_HEIGHT_M,
    apply(tyre, cfg) {
      tyre.vx *= cfg.CLAMP_VX_FACTOR;
      tyre.vy = cfg.CLAMP_VY;
      return 'clamp';
    },
  },

  pothole: {
    key: 'pothole',
    kind: 'obstacle',
    widthM: CONFIG.OBJ_POTHOLE_WIDTH_M,
    heightM: CONFIG.OBJ_POTHOLE_HEIGHT_M,
    apply(tyre, cfg) {
      const speed = Math.hypot(tyre.vx, tyre.vy);
      if (speed < cfg.POTHOLE_SPEED_LIMIT) {
        tyre.phase = 'stopped'; // the tyre falls into the hole
        return 'pothole-end';
      }
      tyre.vx *= cfg.POTHOLE_BUMP_VX_FACTOR;
      tyre.vy = cfg.POTHOLE_BUMP_VY;
      return 'pothole-bump';
    },
  },

  ramp: {
    key: 'ramp',
    kind: 'obstacle',
    widthM: CONFIG.OBJ_RAMP_WIDTH_M,
    heightM: CONFIG.OBJ_RAMP_HEIGHT_M,
    apply(tyre, cfg) {
      tyre.vx *= cfg.RAMP_VX_FACTOR;
      tyre.vy = cfg.RAMP_VY_FACTOR * Math.abs(tyre.vx);
      tyre.trickTimer = cfg.TRICK_WINDOW_S; // trick window opens
      return 'ramp';
    },
  },

  nails: {
    key: 'nails',
    kind: 'obstacle',
    widthM: CONFIG.OBJ_NAILS_WIDTH_M,
    heightM: CONFIG.OBJ_NAILS_HEIGHT_M,
    apply(tyre, cfg) {
      // Runflat tyres (quality level 4+): the nails have no effect at all.
      // cfg.NAILS_ENERGY_COST / NAILS_RESTITUTION_FACTOR already carry the
      // -25 %/level damage reduction applied by applyUpgrades().
      if (cfg.RUNFLAT) return 'runflat';
      tyre.energy = Math.max(0, tyre.energy - cfg.NAILS_ENERGY_COST);
      tyre.restitution *= cfg.NAILS_RESTITUTION_FACTOR;
      tyre.flat = true;
      return 'nails';
    },
  },

  compressor: {
    key: 'compressor',
    kind: 'helper',
    widthM: CONFIG.OBJ_COMPRESSOR_WIDTH_M,
    heightM: CONFIG.OBJ_COMPRESSOR_HEIGHT_M,
    apply(tyre, cfg) {
      tyre.vx += cfg.COMPRESSOR_VX_BONUS;
      tyre.vy = cfg.COMPRESSOR_VY;
      tyre.energy = cfg.ENERGY_MAX;
      tyre.flat = false;
      tyre.restitution = cfg.RESTITUTION;
      return 'compressor';
    },
  },

  skijump: {
    key: 'skijump',
    kind: 'helper',
    widthM: CONFIG.OBJ_SKI_JUMP_WIDTH_M,
    heightM: CONFIG.OBJ_SKI_JUMP_HEIGHT_M,
    apply(tyre, cfg) {
      tyre.vy = cfg.SKI_JUMP_VY_FACTOR * Math.abs(tyre.vx); // no braking
      tyre.trickTimer = cfg.TRICK_WINDOW_S; // trick window opens
      return 'skijump';
    },
  },

  oil: {
    key: 'oil',
    kind: 'helper',
    widthM: CONFIG.OBJ_OIL_WIDTH_M,
    heightM: CONFIG.OBJ_OIL_HEIGHT_M,
    apply(tyre, cfg) {
      // frictionFactor 0 while touching, then residual for OIL_TIME s, then 1
      // (the timeline runs in stepTyre via oilTimer).
      tyre.frictionFactor = 0;
      tyre.oilTimer = 0;
      return 'oil';
    },
  },

  lift: {
    key: 'lift',
    kind: 'helper',
    widthM: CONFIG.OBJ_LIFT_WIDTH_M,
    heightM: CONFIG.OBJ_LIFT_HEIGHT_M,
    apply(tyre, cfg) {
      tyre.vy = cfg.LIFT_VY;
      tyre.restitution = cfg.RESTITUTION;
      tyre.trickTimer = cfg.TRICK_WINDOW_S; // trick window opens
      return 'lift';
    },
  },
};

// Circle (tyre) vs box (object sitting on the road) overlap test.
// object is a placed object { type, x } as produced by TrackGenerator.
export function overlaps(tyre, object, cfg) {
  const def = OBJECT_TYPES[object.type];
  if (!def) return false;
  const r = cfg.TYRE_RADIUS;
  // closest point of the box [x, x+widthM] x [0, heightM] to the tyre centre
  const px = Math.min(Math.max(tyre.x, object.x), object.x + def.widthM);
  const py = Math.min(Math.max(tyre.y, 0), def.heightM);
  const dx = tyre.x - px;
  const dy = tyre.y - py;
  return dx * dx + dy * dy < r * r;
}
