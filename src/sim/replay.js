// replayThrow(): re-runs a recorded throw WITHOUT graphics, mirroring
// GameScene.physicsStep() step for step: recorded jumps are applied before
// the physics step whose number they carry, then stepTyre, then the object
// overlap loop, then the top-speed update. Same functions as the game
// (createTyre, stepTyre, tryJump, overlaps, apply, TrackGenerator), so a
// recorded throw replays to exactly the same distance the player threw.

import { applyUpgrades } from '../progress.js';
import { createTyre, stepTyre, tryJump } from '../objects/Tyre.js';
import { OBJECT_TYPES, dodgeObstacle, overlaps } from '../world/objectTypes.js';
import { TrackGenerator } from '../world/TrackGenerator.js';
import { physicsBase } from './physicsCompat.js';

// The slingshot cannot give more than power 1 or an angle outside 0..90
// degrees. A made-up record with a huge power would fly so far that building
// its track freezes the browser, so it is refused before the first step.
// api/leaderboard.php checks the same limits (validateRecord()).
function possibleThrow({ angleDeg, power }) {
  return angleDeg >= 0 && angleDeg <= 90 && power >= 0 && power <= 1;
}

// "base" defaults to the physics of the version the record was thrown with.
// Throws an Error for a record the game can never produce.
export function replayThrow(record, base = physicsBase(record)) {
  if (!possibleThrow(record)) throw new Error('impossible throw');
  // The record carries upgrade LEVELS and prestige; applyUpgrades() turns
  // them into the effective config, exactly like the game scene does.
  const cfg = applyUpgrades(base, record.upgrades, record.prestige);
  const environment = { frictionFactor: 1, windX: 0, gravityFactor: 1 };
  const track = new TrackGenerator(cfg, record.seed);
  const tyre = createTyre(cfg, {
    angleDeg: record.angleDeg,
    power: record.power,
    launchHeight: cfg.LAUNCH_HEIGHT,
  });

  const jumps = Array.isArray(record.jumps) ? record.jumps : [];
  let jumpIndex = 0; // jumps applied so far, in record order
  let steps = 0; // completed physics steps
  let tricks = 0; // Space presses that really turned into a trick jump
  let helpers = 0; // helper objects hit
  let topSpeed = 0; // fastest |speed| after any step, in m/s
  let lastEvent = null;

  const maxSteps = Math.ceil(base.REPLAY_MAX_TIME_S / cfg.FIXED_DT);
  while (tyre.phase !== 'stopped' && steps < maxSteps) {
    // (a) Jumps recorded for THIS step number, in record order. The result
    // decides the trick count: the letter in the record is only a hint.
    while (jumpIndex < jumps.length && jumps[jumpIndex][0] === steps) {
      const result = tryJump(tyre, cfg);
      if (result === 'trick') tricks += 1;
      jumpIndex += 1;
    }

    // (b) One physics step.
    stepTyre(tyre, cfg.FIXED_DT, cfg, environment);
    steps += 1;

    // (c) Object effects, looking well ahead so nothing is missed.
    const ahead = tyre.x + 2 * cfg.TRACK_GAP_MAX_M;
    for (const obj of track.objectsBetween(0, ahead)) {
      if (obj.triggered) continue;
      if (overlaps(tyre, obj, cfg)) {
        obj.triggered = true; // each object triggers once
        const def = OBJECT_TYPES[obj.type];
        lastEvent = def.apply(tyre, cfg);
        if (def.kind === 'helper') helpers += 1;
      } else {
        dodgeObstacle(tyre, obj, cfg);
      }
    }

    // (d) Top speed after the step.
    const speed = Math.hypot(tyre.vx, tyre.vy);
    if (speed > topSpeed) topSpeed = speed;
  }

  let endReason;
  if (lastEvent === 'pothole-end') endReason = 'pothole';
  else if (tyre.phase === 'stopped') endReason = 'stopped';
  else endReason = 'timeout';

  return {
    distance: Math.round(tyre.x * 10) / 10,
    stats: {
      steps,
      tricks,
      helpers,
      bounces: tyre.bounces,
      topSpeed: Math.round(topSpeed * 10) / 10,
      endReason,
    },
  };
}
