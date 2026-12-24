// Roadside props on the green verge (pure, no Phaser): which prop - if any -
// stands in slot n of the road. The road is cut into ROADSIDE_SLOT_M slots;
// each slot rolls its own hashRandom numbers from the slot number alone, so
// the props are the same on every throw and never touch the track's random
// stream (physics and replays stay exact). The zone comes from the tour
// order (zoneCfg) - the verge layer switches zones at the world position of
// the boundary. Only in the last ROADSIDE_BLEND_M metres before it a prop of
// the next zone may already stand there, so two countries hardly mix.

import { CONFIG } from '../config.js';
import { zoneAt, hashRandom } from './scenery.js';
import { ROADSIDE_TYPES } from './roadsideArt.js';
import { TREE_KIND } from './seasonArt.js';

const SALT = 7919; // keeps these rolls apart from the other hashRandom users

// slot: integer >= 0. Returns null or { slot, x (metres), zone, type, flip, jitter }.
// In the winter season (season.js) some props carry a decorated tree instead:
// { ..., tree: kind, gifts: 0-3 }. All other slots stay exactly the same.
export function roadsideAt(slot, zoneCfg = CONFIG, cfg = CONFIG, season = null) {
  const slotM = cfg.ROADSIDE_SLOT_M;
  const roll = (k) => hashRandom(slot * 977 + k * 131 + SALT);
  if (roll(0) >= cfg.ROADSIDE_CHANCE) return null;
  const x = slot * slotM + slotM * (0.15 + 0.7 * roll(1)); // never on a slot edge
  if (x < cfg.ROADSIDE_START_M) return null; // keep the launcher area clear
  const z = zoneAt(x, { ...zoneCfg, ZONE_BLEND_M: cfg.ROADSIDE_BLEND_M });
  const zone = roll(2) < z.blend ? z.nextKey : z.key;
  const types = ROADSIDE_TYPES[zone];
  if (!types || types.length === 0) return null;
  const type = types[Math.min(types.length - 1, Math.floor(roll(3) * types.length))];
  const prop = { slot, x, zone, type, flip: roll(4) < 0.5, jitter: roll(5) };
  if (season && season.trees && (type === 'sapling' || roll(6) < cfg.WINTER_TREE_SHARE)) {
    prop.tree = TREE_KIND[zone];
    prop.gifts = season.gifts && roll(7) < cfg.WINTER_GIFT_SHARE ? 1 + Math.floor(roll(8) * 3) : 0;
  }
  return prop;
}
