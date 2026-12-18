// How big Rolli is drawn and how far the sprite is lifted - visual only, the
// physics radius (cfg.TYRE_RADIUS) stays as it is.
//
// The tyre is drawn TYRE_VISUAL_SCALE times its physics size. When the camera
// zooms out for a high throw, the sprite is scaled up further so it never gets
// smaller than TYRE_MIN_SCREEN_PX on screen. Because the drawn tyre is bigger
// than the physics one, the sprite centre is lifted so the drawn tyre still
// touches the road exactly when the physics tyre does.
// Pure logic - no Phaser - so it is unit-testable.

import { CONFIG } from '../config.js';

export const TYRE_TEX = 120; // tyre textures are 120 x 120
export const TYRE_SQUASH = 0.94; // the round tyre texture is drawn slightly squashed
export const FLAT_SQUASH = 0.7; // the flat tyre texture
// texture px from the centre to the outer edge of the outline (rolliArt:
// outer radius 60 - 9 plus half the 9 px outline)
export const TEX_EDGE = 55.5;

// zoom: current camera zoom (1 on the ground); flat: flat tyre texture.
// Returns { scale, lift, radius }: sprite scale, how many px the sprite centre
// sits above the physics centre, and the drawn radius in world px.
export function tyreView(zoom = 1, flat = false, cfg = CONFIG) {
  const pxm = cfg.PX_PER_METER;
  const base = cfg.TYRE_RADIUS * 2 * pxm * cfg.TYRE_VISUAL_SCALE; // diameter at zoom 1
  const z = zoom > 0 ? zoom : 1;
  const comp = Math.max(1, cfg.TYRE_MIN_SCREEN_PX / (base * z));
  const scale = (base * comp) / TYRE_TEX;
  const radius = scale * TEX_EDGE;
  const lift = radius * (flat ? FLAT_SQUASH : TYRE_SQUASH) - cfg.TYRE_RADIUS * pxm;
  return { scale, lift, radius };
}
