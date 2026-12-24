// One parallax scenery layer that changes zones with a soft wipe.
// Used by GameScene for the far/mid/near/verge layers. BootScene draws every
// `far-*`, `mid-*`, `near-*`, `verge-*` texture (plus `-lights` for mid/near).
//
// Where the zone boundary is on screen comes from zoneEdgeOnScreen() (pure,
// tested). Left of the edge the layer shows the old zone, right of it the new
// one; in a band of ZONE_EDGE_WIDTH_PX around the edge both fade against each
// other in ZONE_EDGE_SLICES alpha steps. All strips sample the texture at the
// same layer coordinate, so the pictures stay aligned across the slices.

import { CONFIG } from '../config.js';
import { zoneEdgeOnScreen } from './scenery.js';
import { zoneTextureKey } from './seasonArt.js';
import { TileStrip, visibleRange } from './tileStrip.js';

export class ZoneLayer {
  // opts: { prefix, y, height, tileWidth, depth, hasLights, parallax,
  //         edgeWidth, edgeFactor }
  // edgeFactor: how fast the zone edge crosses the screen (default: parallax).
  constructor(scene, opts) {
    this.prefix = opts.prefix;
    this.tileWidth = opts.tileWidth;
    this.parallax = opts.parallax;
    this.edgeFactor = Math.max(opts.edgeFactor || opts.parallax, CONFIG.ZONE_EDGE_MIN_FACTOR);
    this.slices = CONFIG.ZONE_EDGE_SLICES;
    this.sliceWidth = Math.ceil(opts.edgeWidth / this.slices);
    this.look = null; // season.look: which winter textures to use

    const { y, height, depth } = opts;
    this.base = new TileStrip(scene, { y, height, depth, scrollFactorY: 1 });
    this.lights = opts.hasLights
      ? new TileStrip(scene, { y, height, depth: depth + 0.01, scrollFactorY: 1, blendMode: Phaser.BlendModes.ADD })
      : null;
  }

  // Per frame: centreM = camera centre in metres, tint = landscape tint (base only), night = glow of the
  // lights 0..1.
  update(centreM, camera, tint, night, cfg = CONFIG) {
    const { zoom } = camera;
    // the texture position was always counted from the left end of the layer
    const scroll = camera.scrollX * this.parallax + 640;
    const [left, right] = visibleRange(zoom);
    const lit = this.lights && night > 0;
    this.base.begin(camera);
    if (this.lights) this.lights.begin(camera);

    const show = (key, x0, x1, alpha) => {
      const from = Math.max(left, x0);
      const to = Math.min(right, x1);
      if (to <= from) return;
      const texture = zoneTextureKey(this.prefix, key, this.look);
      this.base.add(texture, this.tileWidth, from, to, scroll, alpha, tint);
      if (lit) this.lights.add(`${texture}-lights`, this.tileWidth, from, to, scroll, alpha * night);
    };

    const edge = zoneEdgeOnScreen(centreM, this.edgeFactor, zoom, cfg);
    if (edge.edgeX === null) {
      show(edge.leftKey, left, right, 1);
    } else {
      // Band of slices centred on the edge, the full pictures on both sides.
      const bandStart = Math.round(edge.edgeX - (this.slices * this.sliceWidth) / 2);
      const bandEnd = bandStart + this.slices * this.sliceWidth;
      show(edge.leftKey, left, bandStart, 1);
      show(edge.rightKey, bandEnd, right, 1);
      for (let i = 0; i < this.slices; i += 1) {
        const x = bandStart + i * this.sliceWidth;
        const a = (i + 1) / (this.slices + 1); // share of the new zone
        // The new zone is drawn over the old one. Old at 1 - a^2 (not 1 - a):
        // where both are opaque the sky shines through at most ~15 %, and old
        // things in front of the new zone's sky still fade out.
        show(edge.leftKey, x, x + this.sliceWidth, 1 - a * a);
        show(edge.rightKey, x, x + this.sliceWidth, a);
      }
    }

    this.base.end();
    if (this.lights) this.lights.end();
  }

  destroy() {
    this.base.destroy();
    if (this.lights) this.lights.destroy();
  }
}
