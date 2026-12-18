// Places objects ahead of the tyre, lazily and deterministically:
// - the first TRACK_EMPTY_START_M metres are empty;
// - consecutive objects are TRACK_GAP_MIN_M..TRACK_GAP_MAX_M metres apart;
// - the type is picked by SPAWN_WEIGHTS; obstacle weights get
//   +TRACK_OBSTACLE_BOOST per TRACK_BOOST_INTERVAL_M metres of distance;
// - asking for the same range twice returns the same objects (the random
//   stream only ever moves forward).

import { mulberry32 } from '../random.js';
import { OBJECT_TYPES } from './objectTypes.js';

export class TrackGenerator {
  constructor(cfg, seed) {
    this.cfg = cfg;
    this.rand = mulberry32(seed);
    this.objects = []; // generated so far, sorted by x
    this.nextX = null; // x of the next object to place
  }

  gap() {
    const { TRACK_GAP_MIN_M: min, TRACK_GAP_MAX_M: max } = this.cfg;
    return min + this.rand() * (max - min);
  }

  pickType(xM) {
    const boost =
      1 + this.cfg.TRACK_OBSTACLE_BOOST * Math.floor(xM / this.cfg.TRACK_BOOST_INTERVAL_M);
    const keys = Object.keys(this.cfg.SPAWN_WEIGHTS);
    let total = 0;
    for (const key of keys) {
      const base = this.cfg.SPAWN_WEIGHTS[key];
      total += OBJECT_TYPES[key].kind === 'obstacle' ? base * boost : base;
    }
    let r = this.rand() * total;
    for (const key of keys) {
      const base = this.cfg.SPAWN_WEIGHTS[key];
      r -= OBJECT_TYPES[key].kind === 'obstacle' ? base * boost : base;
      if (r < 0) return key;
    }
    return keys[keys.length - 1]; // floating-point safety net
  }

  // Objects with fromM <= x <= toM, sorted by x. Generates as needed.
  objectsBetween(fromM, toM) {
    while (this.nextX === null || this.nextX <= toM) {
      if (this.nextX === null) {
        this.nextX = this.cfg.TRACK_EMPTY_START_M + this.gap();
      } else {
        this.nextX += this.gap();
      }
      const x = this.nextX;
      this.objects.push({ type: this.pickType(x), x });
    }
    return this.objects.filter((o) => o.x >= fromM && o.x <= toM);
  }
}
