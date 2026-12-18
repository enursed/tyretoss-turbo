// Roadside props as Phaser sprites: created for the slots around the camera
// view, destroyed once they are far outside it. Which prop stands where comes
// from roadsideAt() (pure); the textures from roadsideArt.js (BootScene).

import { CONFIG } from '../config.js';
import { roadsideAt } from './roadside.js';
import { roadsideTextureKey } from './roadsideArt.js';

const PXM = CONFIG.PX_PER_METER;

export class RoadsideLayer {
  constructor(scene) {
    this.scene = scene;
    this.slots = new Map(); // slot -> sprite, or null for an empty slot
    this.zoneCfg = null;
    this.tint = null;
  }

  // camera: the game camera; tint: landscape day tint; zoneCfg: tour order.
  update(camera, tint, zoneCfg) {
    if (zoneCfg !== this.zoneCfg) {
      this.clear(); // the tour travelled on: other zones, other props
      this.zoneCfg = zoneCfg;
    }
    const slotPx = CONFIG.ROADSIDE_SLOT_M * PXM;
    const view = camera.worldView;
    const first = Math.max(0, Math.floor(view.x / slotPx) - 1);
    const last = Math.ceil(view.right / slotPx) + 1;

    for (const [slot, sprite] of this.slots) {
      if (slot < first - 2 || slot > last + 2) {
        if (sprite) sprite.destroy();
        this.slots.delete(slot);
      }
    }
    for (let slot = first; slot <= last; slot += 1) {
      if (this.slots.has(slot)) continue;
      const prop = roadsideAt(slot, zoneCfg);
      if (!prop) {
        this.slots.set(slot, null);
        continue;
      }
      const sprite = this.scene.add
        .image(prop.x * PXM, CONFIG.ROAD_TOP_Y - CONFIG.ROADSIDE_BASE_OFFSET_PX, roadsideTextureKey(prop.zone, prop.type))
        .setOrigin(0.5, 1)
        .setScale(CONFIG.ROADSIDE_SCALE / 3) // drawn at 3x
        .setFlipX(prop.flip)
        .setDepth(CONFIG.ROADSIDE_DEPTH + prop.jitter * 0.01);
      if (this.tint !== null) sprite.setTint(this.tint);
      this.slots.set(slot, sprite);
    }

    if (tint !== this.tint) {
      this.tint = tint;
      for (const sprite of this.slots.values()) if (sprite) sprite.setTint(tint);
    }
  }

  clear() {
    for (const sprite of this.slots.values()) if (sprite) sprite.destroy();
    this.slots.clear();
  }

  destroy() {
    this.clear();
  }
}
