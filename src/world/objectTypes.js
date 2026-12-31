// One table: type -> { key, kind, widthM, heightM, apply }.
// apply(tyre, cfg) ONLY changes tyre state and returns an event name that the
// scene turns into visuals/sound later. Each object triggers once (the caller
// marks it). Object x is the LEFT edge; the box spans [x, x + widthM] and
// [0, heightM] (objects sit on the road).

import { CONFIG } from '../config.js';
import { effectiveRestitution, finishLeak } from '../objects/Tyre.js';

// The MATRIX_* and OILCOMBO_* values are 0 without the two star-9 items, and
// then every object behaves exactly (bit for bit) as if the rules below did
// not exist - older throw records must replay unchanged.

// Matrix 2.0: the upward speed Rolli brings along - his own when he rises, or
// what a normal bounce would give him when he falls. Read it BEFORE the object
// changes anything.
function ownMomentum(tyre, cfg) {
  if (!(cfg.MATRIX_UP > 0)) return 0;
  return cfg.MATRIX_UP * Math.max(0, tyre.vy, -tyre.vy * effectiveRestitution(tyre, cfg));
}

// Matrix 2.0: helpers in a row without an obstacle hit give forward speed,
// from the second one on and more with every link.
function linkChain(tyre, cfg) {
  tyre.chain += 1;
  if (cfg.MATRIX_CHAIN_VX > 0 && tyre.chain > 1) {
    tyre.vx += cfg.MATRIX_CHAIN_VX * Math.min(cfg.MATRIX_CHAIN_MAX, tyre.chain - 1);
  }
}

// Oil combo: is the oil from an earlier slick still on the tread?
export function isSlick(tyre) {
  return tyre.oilTimer >= 0;
}

export const OBJECT_TYPES = {
  clamp: {
    key: 'clamp',
    kind: 'obstacle',
    widthM: CONFIG.OBJ_CLAMP_WIDTH_M,
    heightM: CONFIG.OBJ_CLAMP_HEIGHT_M,
    apply(tyre, cfg) {
      tyre.vx *= cfg.CLAMP_VX_FACTOR;
      tyre.vy = cfg.CLAMP_VY;
      tyre.chain = 0;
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
      let factor = cfg.POTHOLE_BUMP_VX_FACTOR;
      if (cfg.MATRIX_POTHOLE > 0) {
        // Matrix 2.0: the faster, the less the hole takes
        factor += (1 - factor) * cfg.MATRIX_POTHOLE * Math.min(1, Math.abs(tyre.vx) / cfg.MATRIX_POTHOLE_VX);
      }
      tyre.vx *= factor;
      tyre.vy = cfg.POTHOLE_BUMP_VY;
      tyre.chain = 0;
      return 'pothole-bump';
    },
  },

  ramp: {
    key: 'ramp',
    kind: 'obstacle',
    widthM: CONFIG.OBJ_RAMP_WIDTH_M,
    heightM: CONFIG.OBJ_RAMP_HEIGHT_M,
    apply(tyre, cfg) {
      const own = ownMomentum(tyre, cfg);
      let factor = cfg.RAMP_VX_FACTOR;
      if (cfg.OILCOMBO_RAMP > 0 && isSlick(tyre)) factor += (1 - factor) * Math.min(1, cfg.OILCOMBO_RAMP);
      tyre.vx *= factor;
      tyre.vy = cfg.RAMP_VY_FACTOR * Math.abs(tyre.vx) + own;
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
      tyre.chain = 0;
      if (cfg.MATRIX_LEAK_S > 0) {
        if (tyre.leakLeft > 0) finishLeak(tyre, cfg); // the old leak ends first
        tyre.leakLeft = cfg.MATRIX_LEAK_S;
        tyre.flat = true;
        return 'nails';
      }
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
      const own = ownMomentum(tyre, cfg);
      tyre.vx += cfg.COMPRESSOR_VX_BONUS;
      tyre.vy = cfg.COMPRESSOR_VY + own;
      tyre.energy = cfg.ENERGY_MAX;
      tyre.flat = false;
      tyre.leakLeft = 0;
      tyre.restitution = cfg.RESTITUTION;
      linkChain(tyre, cfg);
      return 'compressor';
    },
  },

  skijump: {
    key: 'skijump',
    kind: 'helper',
    widthM: CONFIG.OBJ_SKI_JUMP_WIDTH_M,
    heightM: CONFIG.OBJ_SKI_JUMP_HEIGHT_M,
    apply(tyre, cfg) {
      const own = ownMomentum(tyre, cfg);
      if (cfg.OILCOMBO_SKI_VX > 0 && isSlick(tyre)) tyre.vx += cfg.OILCOMBO_SKI_VX;
      tyre.vy = cfg.SKI_JUMP_VY_FACTOR * Math.abs(tyre.vx) + own; // no braking
      linkChain(tyre, cfg);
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
      linkChain(tyre, cfg);
      return 'oil';
    },
  },

  lift: {
    key: 'lift',
    kind: 'helper',
    widthM: CONFIG.OBJ_LIFT_WIDTH_M,
    heightM: CONFIG.OBJ_LIFT_HEIGHT_M,
    apply(tyre, cfg) {
      tyre.vy = cfg.LIFT_VY + ownMomentum(tyre, cfg);
      tyre.restitution = cfg.RESTITUTION;
      if (!(tyre.leakLeft > 0)) tyre.flat = false; // looks only: he bounces normally again
      tyre.trickTimer = cfg.TRICK_WINDOW_S; // trick window opens
      linkChain(tyre, cfg);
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

// Matrix 2.0: a close jump over an obstacle gives forward speed. The game,
// simulate.js and replay.js all call this for every object Rolli has not
// touched, in every step after the hits. Returns true in the step in which he
// has got past the obstacle and earned the bonus (once per obstacle). A bounce
// that happens to carry him over does not count: he must have jumped since the
// last ground contact and BEFORE he got to the obstacle, a jump above or right
// behind it is too late.
const DODGE_TYPES = ['clamp', 'pothole', 'nails'];

export function dodgeObstacle(tyre, object, cfg) {
  if (!(cfg.MATRIX_DODGE_VX > 0) || object.passed || !DODGE_TYPES.includes(object.type)) return false;
  const def = OBJECT_TYPES[object.type];
  const r = cfg.TYRE_RADIUS;
  if (tyre.x < object.x - r) return false; // not there yet
  if (tyre.x <= object.x + def.widthM + r) {
    // above the obstacle: remember the closest point, and from the first step
    // here whether he came with a jump
    const gap = tyre.y - r - def.heightM;
    if (object.gap === undefined) object.jumpedOver = tyre.jumped;
    if (object.gap === undefined || gap < object.gap) object.gap = gap;
    return false;
  }
  object.passed = true;
  if (!object.jumpedOver || object.gap >= cfg.MATRIX_DODGE_GAP_M) return false;
  tyre.vx += cfg.MATRIX_DODGE_VX;
  return true;
}
