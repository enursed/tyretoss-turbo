// simulateThrow(): a whole throw without graphics. Uses exactly the same
// functions as the game (createTyre, stepTyre, overlaps, apply,
// TrackGenerator) with a fixed step of cfg.FIXED_DT, so simulation and game
// cannot drift apart.

import { CONFIG } from '../config.js';
import { applyUpgrades } from '../progress.js';
import { createTyre, stepTyre } from '../objects/Tyre.js';
import { OBJECT_TYPES, dodgeObstacle, overlaps } from '../world/objectTypes.js';
import { TrackGenerator } from '../world/TrackGenerator.js';

export function simulateThrow({
  angleDeg,
  power,
  seed = CONFIG.SEED,
  objects = true,
  upgrades = {}, // upgrade LEVELS, e.g. { power: 5 } - not raw config values
  prestige = 0, // retread stars (0..PRESTIGE_MAX), passed to applyUpgrades
} = {}) {
  // `upgrades` are upgrade levels; applyUpgrades() turns them into the
  // effective config. This is exactly what the game scene does.
  const cfg = applyUpgrades(CONFIG, upgrades, prestige);
  const environment = { frictionFactor: 1, windX: 0, gravityFactor: 1 };
  const track = objects ? new TrackGenerator(cfg, seed) : null;
  const tyre = createTyre(cfg, { angleDeg, power, launchHeight: cfg.LAUNCH_HEIGHT });

  const objectsHit = [];
  let lastEvent = null;
  const dt = cfg.FIXED_DT;
  let elapsed = 0;

  while (elapsed < cfg.SIM_MAX_TIME_S && tyre.phase !== 'stopped') {
    stepTyre(tyre, dt, cfg, environment);
    elapsed += dt;

    if (track) {
      // Look well ahead so the tyre never misses an object between steps.
      const ahead = tyre.x + 2 * cfg.TRACK_GAP_MAX_M;
      for (const obj of track.objectsBetween(0, ahead)) {
        if (obj.triggered) continue;
        if (overlaps(tyre, obj, cfg)) {
          obj.triggered = true; // each object triggers once
          objectsHit.push(obj.type);
          lastEvent = OBJECT_TYPES[obj.type].apply(tyre, cfg);
        } else {
          dodgeObstacle(tyre, obj, cfg);
        }
      }
    }
  }

  let endReason;
  if (lastEvent === 'pothole-end') endReason = 'pothole';
  else if (tyre.phase === 'stopped') endReason = 'stopped';
  else endReason = 'timeout';

  return {
    distance: Math.round(tyre.x * 10) / 10,
    durationS: Math.round(elapsed * 100) / 100,
    endReason,
    bounces: tyre.bounces,
    objectsHit,
  };
}
