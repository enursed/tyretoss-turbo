// Can a recorded throw be watched again? Pure logic - no Phaser.
//
// A throw is only shown when the current game code reproduces it: the record
// is replayed with replayThrow() (the same functions the game and the audit
// page use) and the result must land on the distance the entry claims. A
// throw from a version with different physics would play out differently, so
// it is refused instead of being shown wrong. Checking the result instead of
// the version string keeps throws from releases that did not touch the
// physics watchable.

import { replayThrow } from './sim/replay.js';

export const WATCH_TOLERANCE_M = 0.15; // same tolerance as the audit page

export function canWatch(record, claimedDistance) {
  if (!record || typeof record !== 'object' || typeof claimedDistance !== 'number') return false;
  try {
    return Math.abs(replayThrow(record).distance - claimedDistance) <= WATCH_TOLERANCE_M;
  } catch {
    return false;
  }
}
