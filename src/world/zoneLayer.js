// One parallax scenery layer that changes zones with a soft wipe.
// Used by GameScene for the far/mid/near/verge layers. BootScene draws every
// `far-*`, `mid-*`, `near-*`, `verge-*` texture (plus `-lights` for mid/near).
//
// Where the zone boundary is on screen comes from zoneEdgeOnScreen() (pure,
// tested). Left of the edge the layer shows the old zone, right of it the new
// one; in a band of ZONE_EDGE_WIDTH_PX around the edge both fade against each
// other in ZONE_EDGE_SLICES alpha steps. Every sprite keeps a fixed size -
// only x, alpha, visibility and tilePositionX change per frame - and all of
// them sample the texture at the same layer coordinate, so the pictures stay
// aligned across the slices.

import { CONFIG } from '../config.js';
import { zoneEdgeOnScreen } from './scenery.js';
import { zoneTextureKey } from './seasonArt.js';

// A "part" is one base TileSprite plus (optionally) its lights TileSprite.
export class ZoneLayer {
  // opts: { prefix, x, y, width, height, depth, scrollFactorY, hasLights,
  //         parallax, edgeWidth, edgeFactor }
  // edgeFactor: how fast the zone edge crosses the screen (default: parallax).
  // x/width describe the full layer (the zoom-safe 2560 px band at x -640).
  constructor(scene, opts) {
    this.prefix = opts.prefix;
    this.hasLights = !!opts.hasLights;
    this.baseX = opts.x;
    this.fullWidth = opts.width;
    this.parallax = opts.parallax;
    this.edgeFactor = Math.max(opts.edgeFactor || opts.parallax, CONFIG.ZONE_EDGE_MIN_FACTOR);
    this.slices = CONFIG.ZONE_EDGE_SLICES;
    this.sliceWidth = Math.ceil(opts.edgeWidth / this.slices);

    const make = (width) => this.makePart(scene, opts, width);
    // Solid parts cover the whole layer width; slices one step of the band.
    this.leftSolid = make(this.fullWidth);
    this.rightSolid = make(this.fullWidth);
    this.leftSlices = [];
    this.rightSlices = [];
    for (let i = 0; i < this.slices; i += 1) {
      this.leftSlices.push(make(this.sliceWidth));
      this.rightSlices.push(make(this.sliceWidth));
    }
    this.parts = [this.leftSolid, this.rightSolid, ...this.leftSlices, ...this.rightSlices];
    this.lights = 0;
    this.look = null; // season.look: which winter textures to use
  }

  makePart(scene, opts, width) {
    const tile = (texture, depth) =>
      scene.add
        .tileSprite(opts.x, opts.y, width, opts.height, texture)
        .setOrigin(0, 0)
        .setDepth(depth)
        .setScrollFactor(0, opts.scrollFactorY === undefined ? 1 : opts.scrollFactorY);
    const first = CONFIG.ZONE_ORDER[0];
    const part = { texture: `${opts.prefix}-${first}`, base: tile(`${opts.prefix}-${first}`, opts.depth), lights: null };
    if (this.hasLights) {
      part.lights = tile(`${opts.prefix}-${first}-lights`, opts.depth + 0.01);
      part.lights.setBlendMode(Phaser.BlendModes.ADD);
    }
    return part;
  }

  // Show `part` with zone `key` at screen x `x` with `alpha` (scroll = the
  // layer's tilePositionX at baseX). Textures change only when the zone or the
  // winter look does.
  place(part, key, x, alpha, scroll) {
    const texture = zoneTextureKey(this.prefix, key, this.look);
    if (part.texture !== texture) {
      part.texture = texture;
      part.base.setTexture(texture);
      if (part.lights) part.lights.setTexture(`${texture}-lights`);
    }
    const tilePos = scroll + (x - this.baseX);
    part.base.setVisible(true).setX(x).setAlpha(alpha);
    part.base.tilePositionX = tilePos;
    if (part.lights) {
      part.lights.setVisible(this.lights > 0).setX(x).setAlpha(alpha * this.lights);
      part.lights.tilePositionX = tilePos;
    }
  }

  hide(part) {
    part.base.setVisible(false);
    if (part.lights) part.lights.setVisible(false);
  }

  // Per frame: centreM = camera centre in metres, scrollX = camera scrollX,
  // zoom = camera zoom, tint = landscape tint (base sprites only), lights =
  // night glow 0..1 (lights sprites only).
  update(centreM, scrollX, zoom, tint, lights, cfg = CONFIG) {
    this.lights = lights;
    const scroll = scrollX * this.parallax;
    const edge = zoneEdgeOnScreen(centreM, this.edgeFactor, zoom, cfg);

    if (edge.edgeX === null) {
      this.place(this.leftSolid, edge.leftKey, this.baseX, 1, scroll);
      this.hide(this.rightSolid);
      for (const p of this.leftSlices) this.hide(p);
      for (const p of this.rightSlices) this.hide(p);
    } else {
      // Band of slices centred on the edge. The solids end/start at the band;
      // being fullWidth wide they always reach the far side of the view.
      const bandStart = Math.round(edge.edgeX - (this.slices * this.sliceWidth) / 2);
      const bandEnd = bandStart + this.slices * this.sliceWidth;
      this.place(this.leftSolid, edge.leftKey, bandStart - this.fullWidth, 1, scroll);
      this.place(this.rightSolid, edge.rightKey, bandEnd, 1, scroll);
      for (let i = 0; i < this.slices; i += 1) {
        const x = bandStart + i * this.sliceWidth;
        const a = (i + 1) / (this.slices + 1); // share of the new zone
        // The new zone is drawn over the old one. Old at 1 - a^2 (not 1 - a):
        // where both are opaque the sky shines through at most ~15 %, and old
        // things in front of the new zone's sky still fade out.
        this.place(this.leftSlices[i], edge.leftKey, x, 1 - a * a, scroll);
        this.place(this.rightSlices[i], edge.rightKey, x, a, scroll);
      }
    }

    for (const p of this.parts) p.base.setTint(tint);
  }

  destroy() {
    for (const p of this.parts) {
      p.base.destroy();
      if (p.lights) p.lights.destroy();
    }
  }
}
