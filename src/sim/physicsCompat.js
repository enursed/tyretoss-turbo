// Physics rules of older versions, so recorded throws from them can still be
// replayed exactly (watching, audit page). Pure logic - no Phaser.
//
// A throw record carries the game version it was thrown with. When a release
// changes the physics, the old rules stay here as config overrides for the
// records from before; the current game never reads them (CONFIG has none of
// the switches, so the live physics are unchanged).
//
// Records exist since 1.11.0.

import { CONFIG } from '../config.js';

// Oldest version that still uses the current physics, with the overrides that
// rebuild the rules from before it. Newest first.
const PHYSICS_ERAS = [
  {
    // 1.12.0: the oil clock pauses in the air and runs 3 s instead of 2 s.
    since: '1.12.0',
    before: { OIL_TIME: 2, OIL_CLOCK_IN_AIR: true },
  },
];

// -1 / 0 / 1 for dotted version strings ("1.11.0" < "1.12.0").
export function compareVersions(a, b) {
  const pa = String(a).split('.').map((n) => parseInt(n, 10) || 0);
  const pb = String(b).split('.').map((n) => parseInt(n, 10) || 0);
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    const d = (pa[i] || 0) - (pb[i] || 0);
    if (d !== 0) return d < 0 ? -1 : 1;
  }
  return 0;
}

const RECORDS_SINCE = '1.11.0'; // first version that saved throw records

// Can this code replay a record of that version exactly? Yes from the first
// recorded version up to the current one; a newer version (code not updated
// yet) or a broken version string cannot be checked.
export function replayableVersion(version, base = CONFIG) {
  if (typeof version !== 'string' || !/^\d+(\.\d+)*$/.test(version)) return false;
  return compareVersions(version, RECORDS_SINCE) >= 0 && compareVersions(version, base.VERSION) <= 0;
}

// The base config a record was thrown with: the current one, plus the
// overrides of every physics change made after the record's version.
// Records without a version are treated as current.
export function physicsBase(record, base = CONFIG) {
  const version = record && typeof record.version === 'string' ? record.version : null;
  if (!version) return base;
  let cfg = base;
  for (const era of PHYSICS_ERAS) {
    if (compareVersions(version, era.since) < 0) cfg = { ...cfg, ...era.before };
  }
  return cfg;
}
