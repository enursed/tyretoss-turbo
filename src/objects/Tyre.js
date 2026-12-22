// Tyre state and OWN physics (not Arcade, not Matter). Units: metres and
// metres/second, y is the height of the tyre CENTRE above the road, y-up is
// positive. Advanced in fixed steps (cfg.FIXED_DT) by stepTyre().
//
// Space input: tryJump() does a "trick jump" while trickTimer > 0 (opened by
// skijump, ramp and lift) and falls back to the normal jump() otherwise.

import { CONFIG } from '../config.js';

export function createTyre(cfg, { angleDeg, power, launchHeight }) {
  // The launch ramp boost does not depend on how far the player drags.
  const speed = cfg.MAX_LAUNCH_SPEED * power + cfg.LAUNCH_BOOST;
  const rad = (angleDeg * Math.PI) / 180;
  return {
    x: 0,
    y: launchHeight,
    vx: speed * Math.cos(rad),
    vy: speed * Math.sin(rad),
    rotation: 0, // radians, for drawing
    phase: 'flying', // "flying" | "rolling" | "stopped"
    energy: cfg.ENERGY_MAX,
    restitution: cfg.RESTITUTION,
    frictionFactor: 1, // multiplied into ROLL_FRICTION (oil etc.)
    flat: false, // nails deflate the tyre
    bounces: 0,
    stillTime: 0, // s the tyre has been below STOP_SPEED while rolling
    oilTimer: -1, // -1 = no oil effect running
    trickTimer: 0, // s left in the trick window (0 = closed)
    trickQuality: 0, // last trick jump: 1 = pressed at once, 0 = at the last moment
    jumped: false, // Space was used since the last ground contact (Matrix 2.0: dodge)
    chain: 0, // helpers hit in a row without an obstacle hit (Matrix 2.0)
    leakLeft: 0, // s left of a slow leak (Matrix 2.0), 0 = none
  };
}

// Matrix 2.0: nails let the air out over cfg.MATRIX_LEAK_S seconds instead of
// at once; the weaker bounce starts when the leak is over. Ends the leak now
// with whatever is left of it.
export function finishLeak(tyre, cfg) {
  tyre.energy = Math.max(0, tyre.energy - (cfg.NAILS_ENERGY_COST * tyre.leakLeft) / cfg.MATRIX_LEAK_S);
  tyre.restitution *= cfg.NAILS_RESTITUTION_FACTOR;
  tyre.leakLeft = 0;
}

// Air pressure (the energy value) changes how hard the tyre bounces: at
// PRESSURE_REFERENCE the restitution is unchanged, every 100 pressure above
// or below adds/removes PRESSURE_RESTITUTION, capped at RESTITUTION_MAX and
// floored at 0. tyre.restitution itself stays the "material" value that nails
// and tyre quality change.
export function effectiveRestitution(tyre, cfg) {
  const value =
    tyre.restitution + (cfg.PRESSURE_RESTITUTION * (tyre.energy - cfg.PRESSURE_REFERENCE)) / 100;
  return Math.min(cfg.RESTITUTION_MAX, Math.max(0, value));
}

// The environment object { frictionFactor, windX, gravityFactor } is owned by
// the game/simulation and applied on every step (weather effects later).
export function stepTyre(tyre, dt, cfg, environment) {
  if (tyre.trickTimer > 0) tyre.trickTimer = Math.max(0, tyre.trickTimer - dt);

  if (tyre.phase === 'stopped') return;

  if (tyre.leakLeft > 0) {
    if (tyre.leakLeft <= dt) {
      finishLeak(tyre, cfg);
    } else {
      tyre.energy = Math.max(0, tyre.energy - (cfg.NAILS_ENERGY_COST * dt) / cfg.MATRIX_LEAK_S);
      tyre.leakLeft -= dt;
    }
  }

  // Oil timeline: frictionFactor 0 for the first OIL_TIME s, then
  // OIL_RESIDUAL_FRICTION for OIL_TIME s, then back to 1. The clock only runs
  // while the tyre rolls: friction only acts on the road, so the oil stays on
  // the tread through bounces instead of wearing off in the air.
  // (OIL_CLOCK_IN_AIR: the rule before 1.12.0, only set for replaying older
  // records - see sim/physicsCompat.js.)
  if (tyre.oilTimer >= 0 && (tyre.phase === 'rolling' || cfg.OIL_CLOCK_IN_AIR)) {
    tyre.oilTimer += dt;
    if (tyre.oilTimer >= cfg.OIL_TIME) {
      tyre.frictionFactor = cfg.OIL_RESIDUAL_FRICTION;
      if (tyre.oilTimer >= 2 * cfg.OIL_TIME) {
        tyre.frictionFactor = 1;
        tyre.oilTimer = -1;
      }
    }
  }

  if (tyre.phase === 'flying') {
    tyre.vy -= cfg.GRAVITY * environment.gravityFactor * dt;
    // Air drag: a fraction of the current speed per second.
    const drag = Math.max(0, 1 - cfg.AIR_DRAG * dt);
    tyre.vx *= drag;
    tyre.vy *= drag;
    tyre.vx += environment.windX * dt;

    tyre.x += tyre.vx * dt;
    tyre.y += tyre.vy * dt;
    tyre.rotation += (tyre.vx / cfg.TYRE_RADIUS) * dt; // keeps spinning in the air

    if (tyre.y <= cfg.TYRE_RADIUS) {
      tyre.y = cfg.TYRE_RADIUS;
      tyre.jumped = false;
      if (Math.abs(tyre.vy) > cfg.MIN_BOUNCE_SPEED) {
        tyre.vy = -tyre.vy * effectiveRestitution(tyre, cfg);
        tyre.bounces += 1;
      } else {
        tyre.vy = 0;
        tyre.phase = 'rolling';
      }
    }
    return;
  }

  // rolling
  if (tyre.vy > 0) {
    // A helper gave upward speed while rolling (skijump, lift, compressor,
    // ramp): leave the ground instead of staying pinned to the road.
    tyre.phase = 'flying';
    tyre.stillTime = 0;
  }
  const friction = cfg.ROLL_FRICTION * tyre.frictionFactor * environment.frictionFactor;
  const drop = friction * dt;
  if (tyre.vx > 0) tyre.vx = Math.max(0, tyre.vx - drop);
  else if (tyre.vx < 0) tyre.vx = Math.min(0, tyre.vx + drop);
  tyre.vx += environment.windX * dt;

  tyre.x += tyre.vx * dt;
  tyre.y = cfg.TYRE_RADIUS;
  tyre.rotation += (tyre.vx / cfg.TYRE_RADIUS) * dt;

  if (Math.abs(tyre.vx) < cfg.STOP_SPEED) {
    tyre.stillTime += dt;
    if (tyre.stillTime >= cfg.STOP_TIME) tyre.phase = 'stopped';
  } else {
    tyre.stillTime = 0;
  }
}

// Jump button: only near the ground and only with enough energy.
// Returns true if the jump happened.
export function jump(tyre, cfg) {
  if (tyre.phase === 'stopped') return false;
  if (tyre.y > cfg.TYRE_RADIUS + cfg.JUMP_GROUND_TOLERANCE) return false;
  if (tyre.energy < cfg.JUMP_COST) return false;
  tyre.vy = cfg.JUMP_SPEED;
  tyre.jumped = true;
  tyre.phase = 'flying';
  tyre.energy -= cfg.JUMP_COST;
  tyre.stillTime = 0;
  return true;
}

// Trick jump: within TRICK_WINDOW_S after touching a trick object (trickTimer
// > 0) Space adds a FULL jump on top of the current upward speed, anywhere in
// the air (no ground tolerance). Returns true if the trick happened.
// Matrix 2.0: the earlier in the window, the more height and forward speed.
export function trickJump(tyre, cfg) {
  if (tyre.phase === 'stopped') return false;
  if (tyre.trickTimer <= 0) return false;
  if (tyre.energy < cfg.JUMP_COST) return false;
  tyre.vy = Math.max(tyre.vy, 0) + cfg.JUMP_SPEED;
  tyre.jumped = true;
  tyre.trickQuality = tyre.trickTimer / cfg.TRICK_WINDOW_S;
  if (cfg.MATRIX_TRICK_VX > 0) {
    tyre.vy += cfg.MATRIX_TRICK_UP * cfg.JUMP_SPEED * tyre.trickQuality;
    tyre.vx += cfg.MATRIX_TRICK_VX * tyre.trickQuality;
  }
  tyre.phase = 'flying';
  tyre.energy -= cfg.JUMP_COST;
  tyre.stillTime = 0;
  tyre.trickTimer = 0;
  return true;
}

// Space press: 'trick' while the trick window is open, otherwise the normal
// ground jump ('jump'), otherwise false (e.g. high in the air).
export function tryJump(tyre, cfg) {
  if (trickJump(tyre, cfg)) return 'trick';
  if (jump(tyre, cfg)) return 'jump';
  return false;
}
