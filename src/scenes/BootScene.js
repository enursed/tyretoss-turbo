// BootScene: generates every texture with Graphics (no image files), loads
// the saved settings (language), then starts the menu.

import { CONFIG } from '../config.js';
import { OBJECT_TYPES } from '../world/objectTypes.js';
import { storage } from '../systems/Storage.js';
import { sound } from '../systems/Sound.js';
import { setLanguage, detectLanguage } from '../i18n.js';
import { mulberry32 } from '../random.js';
import { ZONE_DRAW } from '../world/zones/index.js';
import { buildSkyTextures } from '../world/skyArt.js';
import { OBJECT_ART, DECAL_ART, OBJECT_VARIANTS } from '../world/objectArt.js';
import { ROADSIDE_ART, roadsideTextureKey } from '../world/roadsideArt.js';
import {
  drawTyre,
  drawGloss,
  drawFace,
  drawShades,
  FACE_MOODS,
  drawLauncherBase,
  drawLauncherMast,
  drawLauncherTop,
} from '../world/rolliArt.js';
import { TYRE_SQUASH, FLAT_SQUASH } from '../world/tyreView.js';
import { drawShadowTexture } from '../world/shadow.js';
import { canWatch } from '../replayWatch.js';

const OUTLINE = 0x1a1a1a; // the bold comic outline colour
const S = 3; // textures are drawn at 3x and displayed at 1/3 scale
const OUT_W = 3 * S; // 3 px dark stroke on screen

// Helper: draw with Graphics, bake into a texture, throw the Graphics away.
function makeTexture(scene, key, w, h, draw) {
  const g = scene.add.graphics();
  draw(g, w, h);
  g.generateTexture(key, w, h);
  g.destroy();
}

// Parallax layer textures are 4 px taller than their content: the extra 4
// rows at the BOTTOM stay fully transparent. A TileSprite repeats its texture
// vertically, so when the camera zooms out the GPU samples between pixels and
// the top row would pick up colour from the bottom row (e.g. the feet of the
// buildings in mid-city) - a dashed line at the top edge of the layer. The
// transparent band stops that. The draw callback still receives the ORIGINAL
// h, so the visible content is drawn exactly as before and does not move;
// GameScene gives the TileSprites the new height (+4), the extra band hangs
// below the layer hidden behind the verge / road. The top row of every layer
// texture is transparent as well (all content is drawn away from the top).
function makeParallaxTexture(scene, key, w, h, draw) {
  makeTexture(scene, key, w, h + 4, (g) => draw(g, w, h));
}

// Object textures use the sizes from objectTypes.js * PX_PER_METER * S.
// Each side-on type has OBJECT_VARIANTS colour variants (obj-<type>-<v>);
// the draw functions come from src/world/objectArt.js.
function objectTexture(scene, type, variant) {
  const def = OBJECT_TYPES[type];
  const w = Math.max(2, Math.round(def.widthM * CONFIG.PX_PER_METER * S));
  const h = Math.max(2, Math.round(def.heightM * CONFIG.PX_PER_METER * S));
  makeTexture(scene, `obj-${type}-${variant}`, w, h, (g, tw, th) =>
    OBJECT_ART[type](g, tw, th, variant)
  );
}

// The tyre, gloss, faces and launcher parts are drawn by src/world/rolliArt.js
// (pure Graphics functions, tested in tests/rolli.test.js).

// Road decals: flat things lying ON the road (oil, pothole, nail strip, the
// clamp's chain) are drawn top-down across the WHOLE road height instead of
// side-on. GameScene places them at ROAD_TOP_Y with origin (0, 0) at 1/3
// scale, so on screen a decal is widthM wide and ROAD_H tall.
const ROAD_H = 160; // road strip height in px (GameScene.roadTile)

function decoTexture(scene, type) {
  const def = OBJECT_TYPES[type];
  const w = Math.max(2, Math.round(def.widthM * CONFIG.PX_PER_METER * S));
  const h = ROAD_H * S;
  makeTexture(scene, `deco-${type}`, w, h, (g, tw, th) => DECAL_ART[type](g, tw, th));
}

// The coin icon shown next to every coin amount: a round golden coin with a
// Bitcoin-style B. Coordinates are for a 64 px coin; everything is scaled by
// size/64 so the same function draws the 24 px small variant too.
function drawCoin(g, size) {
  const s = size / 64;
  // rim, body, inner ring
  g.fillStyle(0xb07a12);
  g.fillCircle(32 * s, 32 * s, 31 * s);
  g.fillStyle(0xf5c242);
  g.fillCircle(32 * s, 32 * s, 27 * s);
  g.lineStyle(2 * s, 0xd99a1e);
  g.strokeCircle(32 * s, 32 * s, 22 * s);
  // soft highlight, upper left
  g.fillStyle(0xfff0b0, 0.7);
  g.fillEllipse(24 * s, 21 * s, 18 * s, 9 * s);
  // The B is drawn twice: a dark shadow layer offset (+1.5, +1.5), then the
  // white layer. After each layer the two bowl holes are punched out in the
  // body colour so the B keeps its counters.
  const drawB = (col, dx, dy) => {
    g.fillStyle(col);
    // stem + two bowls (flat left edge, rounded right)
    g.fillRect((23 + dx) * s, (17 + dy) * s, 7 * s, 30 * s);
    g.fillRoundedRect((23 + dx) * s, (17 + dy) * s, 18 * s, 15 * s, {
      tl: 0, tr: 7 * s, br: 7 * s, bl: 0,
    });
    g.fillRoundedRect((23 + dx) * s, (31 + dy) * s, 20 * s, 16 * s, {
      tl: 0, tr: 8 * s, br: 8 * s, bl: 0,
    });
    // the four little strokes sticking out above and below (Bitcoin style)
    g.fillRect((26 + dx) * s, (12 + dy) * s, 3 * s, 6 * s);
    g.fillRect((32 + dx) * s, (12 + dy) * s, 3 * s, 6 * s);
    g.fillRect((26 + dx) * s, (46 + dy) * s, 3 * s, 6 * s);
    g.fillRect((32 + dx) * s, (46 + dy) * s, 3 * s, 6 * s);
    // bowl holes in the body colour
    g.fillStyle(0xf5c242);
    g.fillRoundedRect((30 + dx) * s, (21 + dy) * s, 6 * s, 7 * s, {
      tl: 0, tr: 3 * s, br: 3 * s, bl: 0,
    });
    g.fillRoundedRect((30 + dx) * s, (35 + dy) * s, 8 * s, 8 * s, {
      tl: 0, tr: 4 * s, br: 4 * s, bl: 0,
    });
  };
  drawB(0x8a5a0a, 1.5, 1.5); // shadow layer
  drawB(0xffffff, 0, 0); // white layer
}

function buildTextures(scene) {
  // tyre (slightly squashed) and flat tyre (more squashed)
  const tyreSize = 120;
  makeTexture(scene, 'tyre', tyreSize, tyreSize, (g, w, h) => drawTyre(g, w, h, TYRE_SQUASH));
  makeTexture(scene, 'tyre-flat', tyreSize, tyreSize, (g, w, h) => drawTyre(g, w, h, FLAT_SQUASH));
  // One extra texture pair per retread star, with the rim coloured after
  // CONFIG.PRESTIGE_RIM_COLORS[prestige] (index 0 = classic, already above).
  for (let p = 1; p <= CONFIG.PRESTIGE_MAX; p += 1) {
    const rim = CONFIG.PRESTIGE_RIM_COLORS[p];
    makeTexture(scene, `tyre-p${p}`, tyreSize, tyreSize, (g, w, h) => drawTyre(g, w, h, TYRE_SQUASH, rim));
    makeTexture(scene, `tyre-flat-p${p}`, tyreSize, tyreSize, (g, w, h) => drawTyre(g, w, h, FLAT_SQUASH, rim));
  }

  // Rolli's gloss highlight (own texture, drawn on top and NOT rotated with
  // the tyre) and his face textures (transparent except eyes/mouth, one per
  // mood in FACE_MOODS).
  makeTexture(scene, 'tyreGloss', tyreSize, tyreSize, (g, w, h) => drawGloss(g, w, h));
  for (const mood of FACE_MOODS) {
    makeTexture(scene, `face-${mood}`, tyreSize, tyreSize, (g, w, h) => drawFace(g, w, h, mood));
  }
  // The sunglasses Rolli wears once the "shades" upgrade is bought (level >= 1);
  // stacked on top of the face textures, same size and layout.
  makeTexture(scene, 'rolli-shades', tyreSize, tyreSize, (g, w, h) => drawShades(g, w, h));
  // Rolli for the About page: tyre + gloss + happy face in one texture.
  makeTexture(scene, 'tyre-about', tyreSize, tyreSize, (g, w, h) => {
    drawTyre(g, w, h, TYRE_SQUASH);
    drawGloss(g, w, h);
    drawFace(g, w, h, 'happy');
  });

  // New launcher parts (drawn at 3x, shown at 1/3 scale): base plate,
  // vertically repeating mast and cradle top (the slingshot bands are drawn
  // at runtime by src/world/rolli.js, not as a texture).
  makeTexture(scene, 'launcherBase', 66 * S, 18 * S, (g, w, h) => drawLauncherBase(g, w, h));
  makeTexture(scene, 'launcherMast', 18 * S, 24 * S, (g, w, h) => drawLauncherMast(g, w, h));
  makeTexture(scene, 'launcherTop', 60 * S, 24 * S, (g, w, h) => drawLauncherTop(g, w, h));

  // Side-on object sprites: OBJECT_VARIANTS colour variants per type
  // (obj-<type>-<v>), drawn by src/world/objectArt.js. oil, pothole and nails
  // are drawn as road decals (deco-* below) instead, so they get no side-on
  // texture. The old plain obj-<type> key stays as an alias of variant 0.
  for (const type of Object.keys(OBJECT_TYPES)) {
    if (type === 'oil' || type === 'pothole' || type === 'nails') continue;
    for (let v = 0; v < OBJECT_VARIANTS; v += 1) objectTexture(scene, type, v);
    const def = OBJECT_TYPES[type];
    const w = Math.max(2, Math.round(def.widthM * CONFIG.PX_PER_METER * S));
    const h = Math.max(2, Math.round(def.heightM * CONFIG.PX_PER_METER * S));
    makeTexture(scene, `obj-${type}`, w, h, (g, tw, th) => OBJECT_ART[type](g, tw, th, 0));
  }

  // Road decals: flat objects seen from above, full road height.
  for (const type of ['oil', 'pothole', 'nails', 'clamp']) decoTexture(scene, type);

  // Roadside props (road-<zone>-<type>), drawn by src/world/roadsideArt.js
  // at 3x, shown at 1/3 scale. Nothing places them yet (part 2 does).
  for (const zone of Object.keys(ROADSIDE_ART)) {
    for (const [type, prop] of Object.entries(ROADSIDE_ART[zone])) {
      makeTexture(scene, roadsideTextureKey(zone, type), prop.w, prop.h, (g, w, h) =>
        prop.draw(g, w, h)
      );
    }
  }

  // FX textures for src/world/objectFx.js (drawn at 3x, shown at 1/3 scale):
  // two flag frames for the skijump pennant (white; tinted per variant at
  // runtime) and the amber warning lamp on the lift platform.
  for (const [key, flap] of [['flag0', 0], ['flag1', 1]]) {
    makeTexture(scene, key, 30 * S, 54 * S, (g, w, h) => {
      // pole
      g.fillStyle(0xdfe3ea, 1);
      g.fillRect(w * 0.12, 0, w * 0.14, h);
      g.lineStyle(OUT_W * 0.5, OUTLINE, 1);
      g.strokeRect(w * 0.12, 0, w * 0.14, h);
      g.fillStyle(0x9aa0aa, 1); // pole cap
      g.fillCircle(w * 0.19, h * 0.04, w * 0.1);
      // pennant: triangle from the pole top; flap 0 points right and straight,
      // flap 1 dips down (the two frames that make it wave)
      const tipY = flap === 0 ? h * 0.3 : h * 0.42;
      g.fillStyle(0xffffff, 1);
      g.fillTriangle(w * 0.26, h * 0.06, w * 0.95, tipY, w * 0.26, h * 0.42);
      g.lineStyle(OUT_W * 0.5, OUTLINE, 1);
      g.strokeTriangle(w * 0.26, h * 0.06, w * 0.95, tipY, w * 0.26, h * 0.42);
    });
  }
  makeTexture(scene, 'liftLamp', 18 * S, 18 * S, (g, w, h) => {
    g.fillStyle(0x2c313a, 1); // dark housing
    g.fillCircle(w / 2, h / 2, w * 0.46);
    g.fillStyle(0xffb02e, 1); // amber lens
    g.fillCircle(w / 2, h / 2, w * 0.32);
    g.fillStyle(0xffe0a0, 1); // bright centre
    g.fillCircle(w * 0.42, h * 0.42, w * 0.12);
    g.lineStyle(OUT_W * 0.5, OUTLINE, 1);
    g.strokeCircle(w / 2, h / 2, w * 0.46);
  });

  // small white particle for hisses/dust
  makeTexture(scene, 'particle', 12, 12, (g) => {
    g.fillStyle(0xffffff, 1);
    g.fillCircle(6, 6, 5);
  });

  // asphalt chip (pothole hit): an irregular grey chunk with a light top
  // edge and a dark outline, so it reads on the dark road
  makeTexture(scene, 'chip', 16, 14, (g) => {
    const pts = [
      { x: 2, y: 6 }, { x: 6, y: 2 }, { x: 12, y: 3 }, { x: 14, y: 8 }, { x: 10, y: 12 }, { x: 3, y: 11 },
    ];
    g.fillStyle(0x1a1a1a, 1);
    g.fillPoints(pts.map((p) => ({ x: p.x + (p.x < 8 ? -1 : 1), y: p.y + (p.y < 7 ? -1 : 1) })), true);
    g.fillStyle(0x6e737c, 1);
    g.fillPoints(pts, true);
    g.fillStyle(0xa9aeb6, 1); // sunlit top face
    g.fillPoints([{ x: 3, y: 6 }, { x: 6, y: 3 }, { x: 12, y: 4 }, { x: 9, y: 7 }], true);
  });

  // coin icon: 64 px for large amounts, 24 px small variant for buttons and
  // the coin-flight animation (coinLabel picks the right one by size)
  makeTexture(scene, 'coin', 64, 64, (g) => drawCoin(g, 64));
  makeTexture(scene, 'coinSmall', 24, 24, (g) => drawCoin(g, 24));

  // road tile: grey asphalt with a dashed white centre line (seamless, 240 px)
  makeTexture(scene, 'roadTile', 240, 160, (g, w, h) => {
    g.fillStyle(0x5a5f66, 1);
    g.fillRect(0, 0, w, h);
    g.fillStyle(0x4c5158, 1); // subtle speckles
    g.fillRect(30, 30, 26, 8);
    g.fillRect(150, 110, 34, 8);
    g.fillRect(90, 130, 20, 6);
    g.fillStyle(0x3c4046, 1); // darker top edge
    g.fillRect(0, 0, w, 6);
    g.fillStyle(0xf2f2f2, 1); // dashes: 60 on, 60 off, seamless
    g.fillRect(0, h / 2 - 5, 60, 10);
    g.fillRect(120, h / 2 - 5, 60, 10);
  });

  // verge tile: green grass strip with tufts (seamless, 120 px)
  makeTexture(scene, 'vergeTile', 120, 48, (g, w, h) => {
    g.fillStyle(0x57b04f, 1);
    g.fillRect(0, 0, w, h);
    g.fillStyle(0x3f8f3d, 1);
    g.fillRect(14, 10, 8, 22);
    g.fillRect(52, 20, 8, 18);
    g.fillRect(92, 6, 8, 26);
    g.fillStyle(0x6cc463, 1);
    g.fillRect(34, 26, 6, 14);
    g.fillRect(76, 12, 6, 16);
  });

  // ---------------------------------------------------------- phase 3

  // Scenery zones: every zone gets a far silhouette, a mid layer with the
  // zone's character, a near roadside layer and a verge strip. mid and near
  // also get a "lights" texture drawn by the SAME function with the lights
  // flag: GameScene adds it on top at night (blend ADD) so windows, lamp
  // heads, crane lights, neon and the lighthouse glow. Tiles are 960 px wide
  // so the repetition is less visible; every tile tiles seamlessly (shapes
  // stay inside the tile or span the full width).
  for (const key of CONFIG.ZONE_ORDER) {
    const zd = ZONE_DRAW[key];
    makeParallaxTexture(scene, `far-${key}`, 960, 260, (g, w, h) => zd.far(g, w, h));
    makeParallaxTexture(scene, `mid-${key}`, 960, 300, (g, w, h) => zd.mid(g, w, h, false));
    makeParallaxTexture(scene, `mid-${key}-lights`, 960, 300, (g, w, h) => zd.mid(g, w, h, true));
    makeParallaxTexture(scene, `near-${key}`, 960, 160, (g, w, h) => zd.near(g, w, h, false));
    makeParallaxTexture(scene, `near-${key}-lights`, 960, 160, (g, w, h) => zd.near(g, w, h, true));
    makeTexture(scene, `verge-${key}`, 120, 48, (g, w, h) => zd.verge(g, w, h));
  }

  // Sky bodies: the sun is tinted at runtime (white -> orange at sunset),
  // the moon stays pale, the star field tiles over the whole night sky.
  makeTexture(scene, 'sun', 160, 160, (g) => {
    g.fillStyle(0xffffff, 0.08);
    g.fillCircle(80, 80, 76);
    g.fillStyle(0xffffff, 0.15);
    g.fillCircle(80, 80, 62);
    g.fillStyle(0xffffff, 0.25);
    g.fillCircle(80, 80, 50);
    g.fillStyle(0xffffff, 1);
    g.fillCircle(80, 80, 34);
  });
  makeTexture(scene, 'moon', 96, 96, (g) => {
    g.fillStyle(0xf2f0e0, 1);
    g.fillCircle(48, 48, 30);
    g.fillStyle(0xd9d6c2, 1); // craters
    g.fillCircle(38, 40, 6);
    g.fillCircle(56, 54, 5);
    g.fillCircle(46, 62, 3.5);
  });
  makeTexture(scene, 'starsTile', 512, 512, (g) => {
    const rnd = mulberry32(20261215); // fixed seed: the stars never move
    for (let i = 0; i < 90; i++) {
      const x = 4 + rnd() * 504; // 4 px edge margin
      const y = 4 + rnd() * 504;
      g.fillStyle(0xffffff, 0.5 + rnd() * 0.5);
      g.fillCircle(x, y, 1 + rnd() * 1.5);
    }
  });

  // Living sky: the three parallax cloud layers plus birds, balloons, plane,
  // banner, zeppelin, shooting star and aurora textures (src/world/skyArt.js).
  buildSkyTextures(scene, makeTexture, makeParallaxTexture);

  // roadside marker post (drawn at 3x, shown at 1/3 scale): wooden stake
  // with a white plate on top - the distance label is a Text above it.
  makeTexture(scene, 'markerPost', 12 * S, 54 * S, (g, w, h) => {
    g.fillStyle(0x8a6b45, 1);
    g.fillRect(w * 0.35, h * 0.1, w * 0.3, h * 0.9);
    g.lineStyle(OUT_W, OUTLINE, 1);
    g.strokeRect(w * 0.35, h * 0.1, w * 0.3, h * 0.9);
    g.fillStyle(0xf5f5f5, 1);
    g.fillRect(w * 0.1, 0, w * 0.8, h * 0.28);
    g.lineStyle(OUT_W, OUTLINE, 1);
    g.strokeRect(w * 0.1, 0, w * 0.8, h * 0.28);
  });

  // Soft contact shadow (src/world/shadow.js): one baked oval used under the
  // tyre, the launcher and the side-on track objects. The rings fake the soft
  // edge; the image alpha decides how dark a shadow is (never above
  // CONFIG.SHADOW_ALPHA).
  makeTexture(scene, 'shadow', CONFIG.SHADOW_TEX_W, CONFIG.SHADOW_TEX_H, (g, w, h) => {
    drawShadowTexture(g, w, h, CONFIG);
  });
}

export default class BootScene extends Phaser.Scene {
  constructor() {
    super({ key: 'Boot' });
  }

  create() {
    buildTextures(this);
    storage.loadSettings().then((settings) => {
      if (!this.scene.isActive()) return; // scene left while loading
      setLanguage(detectLanguage(settings.language, navigator.language));
      sound.setMuted(settings.muted); // phase 3: restore the mute state
      sound.setMusicEnabled(settings.music !== false); // background music on by default
      sound.armAutoStart(); // music from the first click anywhere (or at once if allowed)
      this.startFirstScene();
    });
  }

  // index.html?replay=<entry id> (link from the audit page) opens straight
  // into watching that throw, then the menu. The parameter is removed from
  // the address bar so a reload starts the game normally. Anything that
  // cannot be watched simply opens the menu.
  startFirstScene() {
    const params = new URLSearchParams(window.location.search);
    const id = params.get('replay');
    if (!id) {
      this.scene.start('Menu');
      return;
    }
    params.delete('replay');
    const rest = params.toString();
    window.history.replaceState(null, '', `${window.location.pathname}${rest ? `?${rest}` : ''}`);
    storage.loadThrowRecord(id).then((found) => {
      if (!this.scene.isActive()) return;
      if (!found || !canWatch(found.record, found.distance)) {
        this.scene.start('Menu');
        return;
      }
      this.scene.start('Game', {
        replay: { record: found.record, name: found.name, distance: found.distance, returnTo: 'Menu' },
      });
    });
  }
}
