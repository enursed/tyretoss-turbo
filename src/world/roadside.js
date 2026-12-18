// Roadside props on the green verge (pure, no Phaser): which prop - if any -
// stands in slot n of the road. The road is cut into ROADSIDE_SLOT_M slots;
// each slot rolls its own hashRandom numbers from the slot number alone, so
// the props are the same on every throw and never touch the track's random
// stream (physics and replays stay exact). The zone comes from the tour
// order (zoneCfg) - the verge layer switches zones at the world position of
// the boundary, so a prop always matches the grass it stands on; inside the
// crossfade the next zone's props mix in more and more.

import { CONFIG } from '../config.js';
import { zoneAt, hashRandom } from './scenery.js';
import { ROADSIDE_TYPES } from './roadsideArt.js';

const SALT = 7919; // keeps these rolls apart from the other hashRandom users

// slot: integer >= 0. Returns null or { slot, x (metres), zone, type, flip, jitter }.
export function roadsideAt(slot, zoneCfg = CONFIG, cfg = CONFIG) {
  const slotM = cfg.ROADSIDE_SLOT_M;
  const roll = (k) => hashRandom(slot * 977 + k * 131 + SALT);
  if (roll(0) >= cfg.ROADSIDE_CHANCE) return null;
  const x = slot * slotM + slotM * (0.15 + 0.7 * roll(1)); // never on a slot edge
  if (x < cfg.ROADSIDE_START_M) return null; // keep the launcher area clear
  const z = zoneAt(x, zoneCfg);
  const zone = roll(2) < z.blend ? z.nextKey : z.key;
  const types = ROADSIDE_TYPES[zone];
  if (!types || types.length === 0) return null;
  const type = types[Math.min(types.length - 1, Math.floor(roll(3) * types.length))];
  return { slot, x, zone, type, flip: roll(4) < 0.5, jitter: roll(5) };
}
