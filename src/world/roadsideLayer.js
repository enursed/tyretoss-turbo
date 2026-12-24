// Roadside props as Phaser sprites: created for the slots around the camera
// view, destroyed once they are far outside it. Which prop stands where comes
// from roadsideAt() (pure); the textures from roadsideArt.js (BootScene) and,
// in the winter season, from seasonArt.js.

import { CONFIG } from '../config.js';
import { roadsideAt } from './roadside.js';
import { roadsideTextureKey } from './roadsideArt.js';
import { onScreenY } from './tileStrip.js';

const PXM = CONFIG.PX_PER_METER;

export class RoadsideLayer {
  constructor(scene) {
    this.scene = scene;
    this.slots = new Map(); // slot -> { sprites, lights } or null for an empty slot
    this.zoneCfg = null;
    this.season = null;
    this.tint = null;
  }

  // camera: the game camera; day: dayAt() of this frame; zoneCfg: tour order;
  // season: season.js.
  update(camera, day, zoneCfg, season) {
    if (zoneCfg !== this.zoneCfg || season !== this.season) {
      this.clear(); // the tour travelled on or the date changed: other props
      this.zoneCfg = zoneCfg;
      this.season = season;
    }
    const slotPx = CONFIG.ROADSIDE_SLOT_M * PXM;
    const view = camera.worldView;
    const first = Math.max(0, Math.floor(view.x / slotPx) - 1);
    const last = Math.ceil(view.right / slotPx) + 1;

    for (const [slot, item] of this.slots) {
      if (slot < first - 2 || slot > last + 2) {
        this.remove(item);
        this.slots.delete(slot);
      }
    }
    for (let slot = first; slot <= last; slot += 1) {
      if (this.slots.has(slot)) continue;
      const prop = roadsideAt(slot, zoneCfg, CONFIG, season);
      this.slots.set(slot, prop ? this.build(prop) : null);
    }

    // not drawn while the road is far below the view
    const shown = onScreenY(CONFIG.ROAD_TOP_Y - 160, 160, 1, camera);
    const retint = day.tint !== this.tint;
    this.tint = day.tint;
    for (const item of this.slots.values()) {
      if (!item) continue;
      for (const sprite of item.sprites) sprite.setVisible(shown);
      if (retint) for (const sprite of item.sprites) sprite.setTint(day.tint);
      if (item.lights) item.lights.setVisible(shown && day.night > 0).setAlpha(day.night);
    }
  }

  build(prop) {
    const image = (key, dx, depth) =>
      this.scene.add
        .image(prop.x * PXM + dx, CONFIG.ROAD_TOP_Y - CONFIG.ROADSIDE_BASE_OFFSET_PX, key)
        .setOrigin(0.5, 1)
        .setScale(CONFIG.ROADSIDE_SCALE / 3) // drawn at 3x
        .setFlipX(prop.flip)
        .setDepth(CONFIG.ROADSIDE_DEPTH + prop.jitter * 0.01 + depth);
    const hat = this.season && this.season.trees && prop.zone === 'arctic' && prop.type === 'snowman';
    const key = prop.tree ? `winter-${prop.tree}` : hat ? 'winter-snowman' : roadsideTextureKey(prop.zone, prop.type);
    const item = { sprites: [image(key, 0, 0)], lights: null };
    if (prop.tree) {
      item.lights = image(`${key}-lights`, 0, 0.0001).setBlendMode(Phaser.BlendModes.ADD);
      // the presents lie in front of the tree, a little to one side
      if (prop.gifts) item.sprites.push(image(`winter-gifts-${prop.gifts}`, prop.flip ? -26 : 26, 0.0002));
    }
    if (this.tint !== null) for (const sprite of item.sprites) sprite.setTint(this.tint);
    return item;
  }

  remove(item) {
    if (!item) return;
    for (const sprite of item.sprites) sprite.destroy();
    if (item.lights) item.lights.destroy();
  }

  clear() {
    for (const item of this.slots.values()) this.remove(item);
    this.slots.clear();
  }

  destroy() {
    this.clear();
  }
}
