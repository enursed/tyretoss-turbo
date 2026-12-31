// roadsideArt.js: comic artwork for the roadside props that stand on the green
// verge strip, one set per landscape zone. Pure drawing functions for a
// Phaser.Graphics (same shape as src/world/objectArt.js) - no Phaser import,
// so the tests can run them against a fake recording Graphics.
//
// Rules:
// - Same comic style as objectArt.js (flat colours, one lighter and one darker
//   shade, OUTLINE 0x1a1a1a) but a THINNER outline: 2 px on screen
//   (OUT_W = 2 * S with S = 3). Everything is drawn at 3x, shown at 1/3.
// - Each prop stands on the bottom edge of its texture: feet/base touch
//   y = h - OUT_W/2, centred horizontally, so part 2 can place it with
//   origin (0.5, 1). A small soft ground shadow (black, alpha 0.18) may sit
//   under the base.
// - draw(g, w, h) receives the texture size (already at 3x).

const OUTLINE = 0x1a1a1a; // the comic outline colour
const S = 3; // textures are drawn at 3x and shown at 1/3 scale
const OUT_W = 2 * S; // thinner outline than objectArt: 2 px on screen

// Colour helpers: f in 0..1.
function lighten(color, f) {
  const r = (color >> 16) & 255;
  const g = (color >> 8) & 255;
  const b = color & 255;
  const mix = (v) => Math.round(v + (255 - v) * f);
  return (mix(r) << 16) | (mix(g) << 8) | mix(b);
}
function darken(color, f) {
  const r = (color >> 16) & 255;
  const g = (color >> 8) & 255;
  const b = color & 255;
  const mix = (v) => Math.round(v * (1 - f));
  return (mix(r) << 16) | (mix(g) << 8) | mix(b);
}

// Soft ground shadow: a flat black ellipse under the prop's base.
function shadow(g, w, h, width) {
  g.fillStyle(0x000000, 0.18);
  g.fillEllipse(w / 2, h - 3, width, 8);
}

// Internal table: one draw function per zone/type. The exported
// ROADSIDE_ART pairs each with its size from SIZES below.
const PROPS = {
  city: {
    // Green wooden park bench with iron legs.
    bench(g, w, h) {
      const base = h - OUT_W / 2;
      const wood = 0x3fae4e;
      const leg = 0x2c313a;
      shadow(g, w, h, 116);
      // iron legs
      for (const lx of [16, w - 24]) {
        g.fillStyle(leg, 1);
        g.fillRect(lx, base - 34, 8, 34);
        g.lineStyle(OUT_W, OUTLINE, 1);
        g.strokeRect(lx, base - 34, 8, 34);
      }
      // back posts
      for (const lx of [20, w - 27]) {
        g.fillStyle(darken(leg, 0.2), 1);
        g.fillRect(lx, 10, 7, 22);
      }
      // back planks
      g.fillStyle(wood, 1);
      g.fillRect(10, 10, w - 20, 9);
      g.fillRect(10, 26, w - 20, 9);
      g.fillStyle(lighten(wood, 0.3), 1);
      g.fillRect(10, 10, w - 20, 3);
      g.fillRect(10, 26, w - 20, 3);
      g.lineStyle(OUT_W, OUTLINE, 1);
      g.strokeRect(10, 10, w - 20, 9);
      g.strokeRect(10, 26, w - 20, 9);
      // seat
      g.fillStyle(wood, 1);
      g.fillRect(6, base - 38, w - 12, 11);
      g.fillStyle(lighten(wood, 0.3), 1);
      g.fillRect(6, base - 38, w - 12, 4);
      g.fillStyle(darken(wood, 0.3), 1);
      g.fillRect(6, base - 30, w - 12, 3);
      g.lineStyle(OUT_W, OUTLINE, 1);
      g.strokeRect(6, base - 38, w - 12, 11);
    },

    // Round grey litter bin with a lid and a dark opening.
    bin(g, w, h) {
      const base = h - OUT_W / 2;
      const metal = 0x8a9099;
      shadow(g, w, h, 44);
      // body
      g.fillStyle(metal, 1);
      g.fillRoundedRect(8, 28, w - 16, base - 28, 6);
      g.fillStyle(lighten(metal, 0.3), 1);
      g.fillRect(12, 32, 5, base - 40);
      g.fillStyle(darken(metal, 0.3), 1);
      g.fillRect(w - 17, 32, 5, base - 40);
      g.lineStyle(OUT_W, OUTLINE, 1);
      g.strokeRoundedRect(8, 28, w - 16, base - 28, 6);
      // lid, dark opening, knob
      g.fillStyle(darken(metal, 0.2), 1);
      g.fillRoundedRect(4, 16, w - 8, 13, 5);
      g.lineStyle(OUT_W, OUTLINE, 1);
      g.strokeRoundedRect(4, 16, w - 8, 13, 5);
      g.fillStyle(0x14141c, 1);
      g.fillEllipse(w / 2, 22, 20, 7);
      g.fillStyle(metal, 1);
      g.fillCircle(w / 2, 12, 4);
      g.lineStyle(OUT_W, OUTLINE, 1);
      g.strokeCircle(w / 2, 12, 4);
    },

    // Red fire hydrant with a chain and a cap.
    hydrant(g, w, h) {
      const base = h - OUT_W / 2;
      const red = 0xd93a2b;
      shadow(g, w, h, 38);
      // base flange
      g.fillStyle(darken(red, 0.35), 1);
      g.fillRect(8, base - 8, w - 16, 8);
      g.lineStyle(OUT_W, OUTLINE, 1);
      g.strokeRect(8, base - 8, w - 16, 8);
      // body
      g.fillStyle(red, 1);
      g.fillRoundedRect(12, 30, w - 24, base - 38, 6);
      g.fillStyle(lighten(red, 0.3), 1);
      g.fillRect(16, 34, 5, base - 46);
      g.lineStyle(OUT_W, OUTLINE, 1);
      g.strokeRoundedRect(12, 30, w - 24, base - 38, 6);
      // side nozzle (left)
      g.fillStyle(red, 1);
      g.fillCircle(9, 46, 6);
      g.lineStyle(OUT_W, OUTLINE, 1);
      g.strokeCircle(9, 46, 6);
      // chain from the nozzle to the body
      g.lineStyle(2, 0x9aa0aa, 1);
      g.beginPath();
      g.moveTo(12, 50);
      g.lineTo(17, 55);
      g.lineTo(12, 58);
      g.strokePath();
      // dome + cap
      g.fillStyle(red, 1);
      g.fillCircle(w / 2, 30, 13);
      g.fillStyle(lighten(red, 0.3), 1);
      g.fillCircle(w / 2 - 4, 26, 4);
      g.lineStyle(OUT_W, OUTLINE, 1);
      g.strokeCircle(w / 2, 30, 13);
      g.fillStyle(darken(red, 0.35), 1);
      g.fillRoundedRect(w / 2 - 6, 12, 12, 8, 3);
      g.lineStyle(OUT_W, OUTLINE, 1);
      g.strokeRoundedRect(w / 2 - 6, 12, 12, 8, 3);
    },
  },

  tulips: {
    // Low row of red, yellow and pink tulips on green stems in dark soil.
    tulipBed(g, w, h) {
      const base = h - OUT_W / 2;
      const soil = 0x4a3524;
      // soil bed
      g.fillStyle(soil, 1);
      g.fillRoundedRect(4, base - 14, w - 8, 14, 4);
      g.fillStyle(darken(soil, 0.3), 1);
      g.fillRect(8, base - 5, w - 16, 3);
      g.lineStyle(OUT_W, OUTLINE, 1);
      g.strokeRoundedRect(4, base - 14, w - 8, 14, 4);
      // tulips: [x, head colour], slightly different heights
      const tulips = [
        [22, 0xd93a2b], [48, 0xf2c12e], [75, 0xe86aa6], [102, 0xd93a2b], [128, 0xf2c12e],
      ];
      for (let i = 0; i < tulips.length; i += 1) {
        const [x, col] = tulips[i];
        const top = base - 30 - (i % 3) * 5;
        // stem + leaf
        g.lineStyle(4, 0x3f8f3d, 1);
        g.lineBetween(x, base - 12, x, top + 6);
        g.fillStyle(0x3f8f3d, 1);
        g.fillTriangle(x, base - 16, x - 8, base - 26, x - 2, base - 24);
        // head: rounded tulip cup with shading
        g.fillStyle(col, 1);
        g.fillEllipse(x, top, 12, 16);
        g.fillStyle(darken(col, 0.25), 1);
        g.fillEllipse(x + 3, top + 2, 5, 10);
        g.fillStyle(lighten(col, 0.3), 1);
        g.fillEllipse(x - 3, top - 2, 4, 8);
        g.lineStyle(OUT_W * 0.6, OUTLINE, 1);
        g.strokeEllipse(x, top, 12, 16);
      }
    },

    // A pair of yellow wooden clogs.
    clogs(g, w, h) {
      const base = h - OUT_W / 2;
      const yellow = 0xe8b83a;
      shadow(g, w, h, 70);
      const clog = (x, yTop, fw) => {
        // sole
        g.fillStyle(darken(yellow, 0.4), 1);
        g.fillRoundedRect(x, base - 7, fw, 7, 3);
        // body
        g.fillStyle(yellow, 1);
        g.fillRoundedRect(x, yTop, fw, base - 5 - yTop, 6);
        g.fillStyle(lighten(yellow, 0.3), 1);
        g.fillRect(x + 4, yTop + 3, fw - 8, 4);
        // foot opening
        g.fillStyle(0x14141c, 0.85);
        g.fillEllipse(x + fw * 0.68, yTop + 6, fw * 0.42, 8);
        g.lineStyle(OUT_W, OUTLINE, 1);
        g.strokeRoundedRect(x, yTop, fw, base - 5 - yTop, 6);
        g.strokeRoundedRect(x, base - 7, fw, 7, 3);
      };
      clog(6, base - 20, 32); // front clog
      clog(44, base - 24, 34); // back clog, slightly higher
    },

    // Black Dutch bicycle with a basket, side view.
    bicycle(g, w, h) {
      const base = h - OUT_W / 2;
      const frame = 0x26262c;
      shadow(g, w, h, 130);
      const r = 26;
      const cy = base - r;
      // wheels: dark tyre, grey rim, hub
      for (const wx of [30, 126]) {
        g.fillStyle(frame, 1);
        g.fillCircle(wx, cy, r);
        g.fillStyle(0x5a5f66, 1);
        g.fillCircle(wx, cy, r - 7);
        g.fillStyle(0x8a9099, 1);
        g.fillCircle(wx, cy, 4);
        g.lineStyle(OUT_W, OUTLINE, 1);
        g.strokeCircle(wx, cy, r);
      }
      // frame
      g.lineStyle(5, frame, 1);
      g.beginPath();
      g.moveTo(30, cy); // rear axle
      g.lineTo(70, 34); // seat top
      g.lineTo(80, base - 10); // pedal
      g.lineTo(30, cy);
      g.strokePath();
      g.beginPath();
      g.moveTo(80, base - 10); // pedal
      g.lineTo(120, 36); // head
      g.lineTo(126, cy); // front axle
      g.strokePath();
      g.beginPath();
      g.moveTo(70, 34);
      g.lineTo(120, 36); // top tube
      g.strokePath();
      // handlebar
      g.lineStyle(4, frame, 1);
      g.beginPath();
      g.moveTo(120, 36);
      g.lineTo(114, 22);
      g.lineTo(126, 18);
      g.strokePath();
      // saddle + pedal crank
      g.fillStyle(frame, 1);
      g.fillEllipse(68, 30, 18, 7);
      g.fillStyle(0x9aa0aa, 1);
      g.fillCircle(80, base - 10, 5);
      // basket in front of the handlebar
      g.fillStyle(0xb08a52, 1);
      g.fillRoundedRect(126, 26, 26, 20, 4);
      g.lineStyle(2.4, darken(0xb08a52, 0.35), 1);
      g.lineBetween(126, 33, 152, 33);
      g.lineBetween(126, 40, 152, 40);
      g.lineStyle(OUT_W, OUTLINE, 1);
      g.strokeRoundedRect(126, 26, 26, 20, 4);
    },
  },
  harbour: {
    // Short wooden mooring bollard with a rope ring.
    bollard(g, w, h) {
      const base = h - OUT_W / 2;
      const wood = 0x6e5233;
      shadow(g, w, h, 44);
      // body
      g.fillStyle(wood, 1);
      g.fillRoundedRect(18, 24, w - 36, base - 24, 5);
      g.fillStyle(lighten(wood, 0.3), 1);
      g.fillRect(22, 28, 5, base - 34);
      g.fillStyle(darken(wood, 0.3), 1);
      g.fillRect(w - 27, 28, 5, base - 34);
      g.lineStyle(OUT_W, OUTLINE, 1);
      g.strokeRoundedRect(18, 24, w - 36, base - 24, 5);
      // rounded head
      g.fillStyle(wood, 1);
      g.fillRoundedRect(12, 12, w - 24, 16, 8);
      g.fillStyle(lighten(wood, 0.3), 1);
      g.fillRect(18, 15, w - 36, 4);
      g.lineStyle(OUT_W, OUTLINE, 1);
      g.strokeRoundedRect(12, 12, w - 24, 16, 8);
      // rope band
      g.fillStyle(darken(wood, 0.4), 1);
      g.fillRect(18, 40, w - 36, 6);
    },

    // A stack of three wooden crates.
    crates(g, w, h) {
      const base = h - OUT_W / 2;
      const wood = 0xb08a52;
      shadow(g, w, h, 108);
      const crate = (x, y, cw, ch, col) => {
        g.fillStyle(col, 1);
        g.fillRect(x, y, cw, ch);
        g.fillStyle(lighten(col, 0.3), 1);
        g.fillRect(x, y, cw, 5);
        g.fillStyle(darken(col, 0.3), 1);
        g.fillRect(x, y + ch - 5, cw, 5);
        // diagonal cross planks
        g.lineStyle(4, darken(col, 0.25), 1);
        g.beginPath();
        g.moveTo(x + 4, y + 4);
        g.lineTo(x + cw - 4, y + ch - 4);
        g.moveTo(x + cw - 4, y + 4);
        g.lineTo(x + 4, y + ch - 4);
        g.strokePath();
        g.lineStyle(OUT_W, OUTLINE, 1);
        g.strokeRect(x, y, cw, ch);
      };
      crate(6, base - 46, 52, 46, wood); // bottom left
      crate(62, base - 46, 52, 46, lighten(wood, 0.15)); // bottom right
      crate(34, base - 92, 52, 46, darken(wood, 0.1)); // top
    },

    // White-and-red lifebuoy on a stand.
    lifebuoy(g, w, h) {
      const base = h - OUT_W / 2;
      const white = 0xf2f2ee;
      const red = 0xd93a2b;
      shadow(g, w, h, 40);
      // stand
      g.fillStyle(0x5a5f66, 1);
      g.fillRect(w / 2 - 4, 40, 8, base - 44);
      g.fillRect(w / 2 - 16, base - 6, 32, 6);
      g.lineStyle(OUT_W, OUTLINE, 1);
      g.strokeRect(w / 2 - 4, 40, 8, base - 44);
      g.strokeRect(w / 2 - 16, base - 6, 32, 6);
      // ring
      const cx = w / 2;
      const cy = 42;
      const R = 26;
      g.fillStyle(white, 1);
      g.fillCircle(cx, cy, R);
      // four red segments with white between them
      g.fillStyle(red, 1);
      for (let i = 0; i < 4; i += 1) {
        const a0 = (i * Math.PI) / 2 + Math.PI / 8;
        g.beginPath();
        g.moveTo(cx, cy);
        g.arc(cx, cy, R, a0, a0 + Math.PI / 4, false);
        g.closePath();
        g.fillPath();
      }
      // white centre disc so the red forms a ring
      g.fillStyle(white, 1);
      g.fillCircle(cx, cy, R * 0.45);
      g.lineStyle(OUT_W, OUTLINE, 1);
      g.strokeCircle(cx, cy, R);
      g.strokeCircle(cx, cy, R * 0.45);
    },
  },

  mountains: {
    // Grey boulder with a lighter top facet.
    rock(g, w, h) {
      const base = h - OUT_W / 2;
      const grey = 0x7d838c;
      shadow(g, w, h, 96);
      g.fillStyle(grey, 1);
      g.beginPath();
      g.moveTo(8, base);
      g.lineTo(24, 18);
      g.lineTo(w - 30, 10);
      g.lineTo(w - 8, base);
      g.closePath();
      g.fillPath();
      // lighter top facet
      g.fillStyle(lighten(grey, 0.3), 1);
      g.fillTriangle(24, 18, w - 30, 10, w / 2, base * 0.5);
      // darker side facet
      g.fillStyle(darken(grey, 0.3), 1);
      g.fillTriangle(w - 30, 10, w - 8, base, w / 2 + 10, base);
      g.lineStyle(OUT_W, OUTLINE, 1);
      g.beginPath();
      g.moveTo(8, base);
      g.lineTo(24, 18);
      g.lineTo(w - 30, 10);
      g.lineTo(w - 8, base);
      g.closePath();
      g.strokePath();
    },

    // Thin alpine sapling: bare trunk with a few green needle clumps.
    sapling(g, w, h) {
      const base = h - OUT_W / 2;
      const trunk = 0x6e5233;
      const needle = 0x3f7a44;
      shadow(g, w, h, 40);
      // trunk
      g.fillStyle(trunk, 1);
      g.fillRect(w / 2 - 4, 30, 8, base - 30);
      g.lineStyle(OUT_W, OUTLINE, 1);
      g.strokeRect(w / 2 - 4, 30, 8, base - 30);
      // needle clumps
      const clump = (x, y, r) => {
        g.fillStyle(needle, 1);
        g.fillTriangle(x - r, y + r * 0.7, x + r, y + r * 0.7, x, y - r);
        g.fillStyle(lighten(needle, 0.3), 1);
        g.fillTriangle(x - r * 0.5, y + r * 0.3, x + r * 0.2, y + r * 0.3, x - r * 0.1, y - r * 0.4);
        g.lineStyle(OUT_W, OUTLINE, 1);
        g.strokeTriangle(x - r, y + r * 0.7, x + r, y + r * 0.7, x, y - r);
      };
      clump(w / 2, 24, 18);
      clump(w / 2 - 14, 54, 14);
      clump(w / 2 + 14, 54, 14);
      clump(w / 2, 82, 13);
    },

    // Wooden trail sign on a post with an arrow and an arrowhead.
    trailSign(g, w, h) {
      const base = h - OUT_W / 2;
      const wood = 0x8a6a3f;
      shadow(g, w, h, 34);
      // post
      g.fillStyle(darken(wood, 0.2), 1);
      g.fillRect(w / 2 - 5, 20, 10, base - 20);
      g.lineStyle(OUT_W, OUTLINE, 1);
      g.strokeRect(w / 2 - 5, 20, 10, base - 20);
      // board
      g.fillStyle(wood, 1);
      g.fillRect(6, 12, w - 24, 26);
      g.fillStyle(lighten(wood, 0.3), 1);
      g.fillRect(6, 12, w - 24, 4);
      // arrowhead on the right end
      g.fillStyle(wood, 1);
      g.fillTriangle(w - 24, 12, w - 4, 25, w - 24, 38);
      g.lineStyle(OUT_W, OUTLINE, 1);
      g.strokeRect(6, 12, w - 24, 26);
      g.strokeTriangle(w - 24, 12, w - 4, 25, w - 24, 38);
      // painted arrow on the board
      g.lineStyle(3, 0xf2f2ee, 1);
      g.beginPath();
      g.moveTo(12, 25);
      g.lineTo(w - 18, 25);
      g.moveTo(w - 24, 20);
      g.lineTo(w - 18, 25);
      g.lineTo(w - 24, 30);
      g.strokePath();
    },
  },

  sahara: {
    // Animal skull half-buried in sand.
    skull(g, w, h) {
      const base = h - OUT_W / 2;
      const bone = 0xe8e0cc;
      shadow(g, w, h, 60);
      // sand mound
      g.fillStyle(0xd9b46a, 1);
      g.fillEllipse(w / 2, base - 4, w - 16, 14);
      // cranium
      g.fillStyle(bone, 1);
      g.fillRoundedRect(w / 2 - 18, 8, 36, 22, 9);
      // snout
      g.fillRoundedRect(w / 2 - 8, 26, 16, base - 32, 4);
      g.fillStyle(darken(bone, 0.15), 1);
      g.fillRect(w / 2 - 5, 30, 10, base - 40);
      g.lineStyle(OUT_W, OUTLINE, 1);
      g.strokeRoundedRect(w / 2 - 18, 8, 36, 22, 9);
      g.strokeRoundedRect(w / 2 - 8, 26, 16, base - 32, 4);
      // horns
      g.lineStyle(5, bone, 1);
      g.beginPath();
      g.moveTo(w / 2 - 18, 14);
      g.arc(w / 2 - 22, 18, 8, Math.PI * 0.2, Math.PI * 1.2, false);
      g.strokePath();
      g.beginPath();
      g.moveTo(w / 2 + 18, 14);
      g.arc(w / 2 + 22, 18, 8, Math.PI * 1.8, Math.PI * 0.8, true);
      g.strokePath();
      // eye sockets + nostrils
      g.fillStyle(0x14141c, 1);
      g.fillCircle(w / 2 - 8, 17, 4.5);
      g.fillCircle(w / 2 + 8, 17, 4.5);
      g.fillEllipse(w / 2 - 3, base - 12, 3, 5);
      g.fillEllipse(w / 2 + 3, base - 12, 3, 5);
    },

    // Terracotta amphora standing on the sand.
    amphora(g, w, h) {
      const base = h - OUT_W / 2;
      const terra = 0xc0703f;
      shadow(g, w, h, 40);
      // body
      g.fillStyle(terra, 1);
      g.beginPath();
      g.moveTo(w / 2 - 16, base);
      g.lineTo(w / 2 - 14, 44);
      g.lineTo(w / 2 + 14, 44);
      g.lineTo(w / 2 + 16, base);
      g.closePath();
      g.fillPath();
      // neck + mouth
      g.fillRect(w / 2 - 8, 22, 16, 24);
      g.fillRoundedRect(w / 2 - 12, 14, 24, 9, 3);
      // shading + band
      g.fillStyle(lighten(terra, 0.3), 1);
      g.fillRect(w / 2 - 12, 48, 6, base - 54);
      g.fillStyle(darken(terra, 0.3), 1);
      g.fillRect(w / 2 - 16, 56, 32, 6);
      // handles
      g.lineStyle(4, darken(terra, 0.2), 1);
      g.beginPath();
      g.moveTo(w / 2 - 8, 26);
      g.arc(w / 2 - 14, 32, 8, Math.PI * 1.5, Math.PI * 0.5, true);
      g.strokePath();
      g.beginPath();
      g.moveTo(w / 2 + 8, 26);
      g.arc(w / 2 + 14, 32, 8, Math.PI * 1.5, Math.PI * 0.5, false);
      g.strokePath();
      g.lineStyle(OUT_W, OUTLINE, 1);
      g.beginPath();
      g.moveTo(w / 2 - 16, base);
      g.lineTo(w / 2 - 14, 44);
      g.lineTo(w / 2 + 14, 44);
      g.lineTo(w / 2 + 16, base);
      g.closePath();
      g.strokePath();
      g.strokeRect(w / 2 - 8, 22, 16, 24);
      g.strokeRoundedRect(w / 2 - 12, 14, 24, 9, 3);
    },

    // Dry desert bush: a fan of twigs.
    dryBush(g, w, h) {
      const base = h - OUT_W / 2;
      const twig = 0x9a7a45;
      shadow(g, w, h, 70);
      g.lineStyle(3, twig, 1);
      // fan of twigs from the base, deterministic angles
      const twigs = [
        [0, -1], [-0.4, -0.92], [0.4, -0.92], [-0.75, -0.66], [0.75, -0.66],
        [-0.2, -0.98], [0.2, -0.98], [-0.9, -0.44], [0.9, -0.44],
      ];
      for (const [dx, dy] of twigs) {
        const ex = w / 2 + dx * (w / 2 - 6);
        const ey = base + dy * (h - 14);
        g.beginPath();
        g.moveTo(w / 2, base - 2);
        g.lineTo(ex, Math.max(6, ey));
        g.strokePath();
        // small side branch
        g.beginPath();
        g.moveTo((w / 2 + ex) / 2, (base + ey) / 2);
        g.lineTo((w / 2 + ex) / 2 + dy * 6, (base + ey) / 2 + dx * 6);
        g.strokePath();
      }
      // root clump
      g.fillStyle(darken(twig, 0.35), 1);
      g.fillEllipse(w / 2, base - 3, 16, 7);
    },
  },

  savanna: {
    // Tall ochre termite mound with ridges.
    termiteMound(g, w, h) {
      const base = h - OUT_W / 2;
      const clay = 0xb5713a;
      shadow(g, w, h, 60);
      // mound body
      g.fillStyle(clay, 1);
      g.beginPath();
      g.moveTo(8, base);
      g.lineTo(w / 2 - 12, 16);
      g.lineTo(w / 2 + 12, 16);
      g.lineTo(w - 8, base);
      g.closePath();
      g.fillPath();
      // lighter left face
      g.fillStyle(lighten(clay, 0.3), 1);
      g.fillTriangle(8, base, w / 2 - 12, 16, w / 2 - 2, base);
      // darker right face
      g.fillStyle(darken(clay, 0.3), 1);
      g.fillTriangle(w - 8, base, w / 2 + 12, 16, w / 2 + 4, base);
      // ridges
      g.lineStyle(3, darken(clay, 0.25), 1);
      for (const y of [40, 62, 84, 106]) {
        g.beginPath();
        g.moveTo(14, y);
        g.lineTo(w - 14, y + 4);
        g.strokePath();
      }
      g.lineStyle(OUT_W, OUTLINE, 1);
      g.beginPath();
      g.moveTo(8, base);
      g.lineTo(w / 2 - 12, 16);
      g.lineTo(w / 2 + 12, 16);
      g.lineTo(w - 8, base);
      g.closePath();
      g.strokePath();
    },

    // Flat-topped thorn bush: brown trunk, wide green canopy.
    thornBush(g, w, h) {
      const base = h - OUT_W / 2;
      const trunk = 0x6e5233;
      const leaf = 0x5c8a3a;
      shadow(g, w, h, 80);
      // forked trunk
      g.lineStyle(6, trunk, 1);
      g.beginPath();
      g.moveTo(w / 2, base);
      g.lineTo(w / 2, base - 22);
      g.moveTo(w / 2, base - 22);
      g.lineTo(w / 2 - 20, base - 36);
      g.moveTo(w / 2, base - 22);
      g.lineTo(w / 2 + 20, base - 36);
      g.strokePath();
      g.lineStyle(OUT_W, OUTLINE, 1);
      g.strokeRect(w / 2 - 4, base - 22, 8, 22);
      // flat canopy
      g.fillStyle(leaf, 1);
      g.fillEllipse(w / 2, 26, w - 12, 34);
      g.fillStyle(lighten(leaf, 0.3), 1);
      g.fillEllipse(w / 2 - 14, 20, 40, 14);
      g.fillStyle(darken(leaf, 0.25), 1);
      g.fillEllipse(w / 2 + 16, 34, 44, 12);
      g.lineStyle(OUT_W, OUTLINE, 1);
      g.strokeEllipse(w / 2, 26, w - 12, 34);
      // thorns
      g.lineStyle(2.4, darken(trunk, 0.2), 1);
      g.lineBetween(w / 2 - 4, base - 12, w / 2 - 12, base - 18);
      g.lineBetween(w / 2 + 4, base - 12, w / 2 + 12, base - 18);
    },

    // Safari sign: warning triangle on a post.
    safariSign(g, w, h) {
      const base = h - OUT_W / 2;
      const post = 0x8a6a3f;
      shadow(g, w, h, 34);
      // post
      g.fillStyle(darken(post, 0.2), 1);
      g.fillRect(w / 2 - 5, 40, 10, base - 40);
      g.lineStyle(OUT_W, OUTLINE, 1);
      g.strokeRect(w / 2 - 5, 40, 10, base - 40);
      // triangle plate
      g.fillStyle(0xf2c12e, 1);
      g.fillTriangle(w / 2, 8, 6, 62, w - 6, 62);
      g.fillStyle(lighten(0xf2c12e, 0.3), 1);
      g.fillTriangle(w / 2, 8, w / 2 - 16, 36, w / 2 + 16, 36);
      g.lineStyle(OUT_W, OUTLINE, 1);
      g.strokeTriangle(w / 2, 8, 6, 62, w - 6, 62);
      // black animal silhouette hint: a simple beast blob
      g.fillStyle(0x14141c, 1);
      g.fillEllipse(w / 2, 48, 30, 13);
      g.fillCircle(w / 2 + 13, 42, 5);
      g.fillRect(w / 2 - 12, 52, 4, 8);
      g.fillRect(w / 2 + 6, 52, 4, 8);
    },
  },

  arctic: {
    // Snowman with a carrot nose and a stick arm.
    snowman(g, w, h) {
      const base = h - OUT_W / 2;
      const snow = 0xf2f6fa;
      shadow(g, w, h, 46);
      // body balls
      const ball = (x, y, r) => {
        g.fillStyle(snow, 1);
        g.fillCircle(x, y, r);
        g.fillStyle(darken(snow, 0.12), 1);
        g.fillCircle(x + r * 0.3, y + r * 0.3, r * 0.55);
        g.lineStyle(OUT_W, OUTLINE, 1);
        g.strokeCircle(x, y, r);
      };
      ball(w / 2, base - 24, 24);
      ball(w / 2, base - 62, 18);
      ball(w / 2, base - 90, 13);
      // stick arm
      g.lineStyle(3, 0x6e5233, 1);
      g.beginPath();
      g.moveTo(w / 2 + 14, base - 62);
      g.lineTo(w - 6, base - 74);
      g.strokePath();
      // carrot nose
      g.fillStyle(0xe0782e, 1);
      g.fillTriangle(w / 2, base - 90, w / 2 + 14, base - 87, w / 2, base - 85);
      g.lineStyle(2, OUTLINE, 1);
      g.strokeTriangle(w / 2, base - 90, w / 2 + 14, base - 87, w / 2, base - 85);
      // eyes + buttons
      g.fillStyle(0x14141c, 1);
      g.fillCircle(w / 2 - 5, base - 94, 2);
      g.fillCircle(w / 2 + 3, base - 94, 2);
      g.fillCircle(w / 2, base - 58, 2.4);
      g.fillCircle(w / 2, base - 68, 2.4);
    },

    // Upright penguin with an orange beak and feet.
    penguin(g, w, h) {
      const base = h - OUT_W / 2;
      const black = 0x23252c;
      const white = 0xf2f2ee;
      const orange = 0xe0782e;
      shadow(g, w, h, 40);
      // feet
      g.fillStyle(orange, 1);
      g.fillEllipse(w / 2 - 8, base - 2, 14, 6);
      g.fillEllipse(w / 2 + 8, base - 2, 14, 6);
      // body
      g.fillStyle(black, 1);
      g.fillEllipse(w / 2, base - 38, 40, 66);
      g.fillStyle(lighten(black, 0.25), 1);
      g.fillEllipse(w / 2 - 10, base - 52, 12, 26);
      // white belly + face
      g.fillStyle(white, 1);
      g.fillEllipse(w / 2, base - 32, 26, 44);
      g.fillEllipse(w / 2, base - 62, 22, 18);
      g.lineStyle(OUT_W, OUTLINE, 1);
      g.strokeEllipse(w / 2, base - 38, 40, 66);
      // flippers
      g.fillStyle(black, 1);
      g.fillEllipse(w / 2 - 20, base - 40, 9, 26);
      g.fillEllipse(w / 2 + 20, base - 40, 9, 26);
      // eyes + beak
      g.fillStyle(0x14141c, 1);
      g.fillCircle(w / 2 - 6, base - 64, 2.2);
      g.fillCircle(w / 2 + 6, base - 64, 2.2);
      g.fillStyle(orange, 1);
      g.fillTriangle(w / 2 - 4, base - 58, w / 2 + 4, base - 58, w / 2, base - 52);
    },

    // Angular chunk of ice with facet highlights.
    iceChunk(g, w, h) {
      const base = h - OUT_W / 2;
      const ice = 0xa8d8e8;
      shadow(g, w, h, 80);
      g.fillStyle(ice, 1);
      g.beginPath();
      g.moveTo(6, base);
      g.lineTo(18, 22);
      g.lineTo(w / 2, 8);
      g.lineTo(w - 16, 26);
      g.lineTo(w - 6, base);
      g.closePath();
      g.fillPath();
      // lighter facets
      g.fillStyle(lighten(ice, 0.35), 1);
      g.fillTriangle(18, 22, w / 2, 8, w / 2 - 8, base);
      g.fillTriangle(w / 2, 8, w - 16, 26, w / 2 + 14, base * 0.55);
      // darker facet
      g.fillStyle(darken(ice, 0.2), 1);
      g.fillTriangle(w - 16, 26, w - 6, base, w / 2 + 14, base);
      g.lineStyle(OUT_W, OUTLINE, 1);
      g.beginPath();
      g.moveTo(6, base);
      g.lineTo(18, 22);
      g.lineTo(w / 2, 8);
      g.lineTo(w - 16, 26);
      g.lineTo(w - 6, base);
      g.closePath();
      g.strokePath();
    },
  },

  japan: {
    // Red vending machine with a glowing window and buttons.
    vending(g, w, h) {
      const base = h - OUT_W / 2;
      const red = 0xc23b34;
      shadow(g, w, h, 60);
      // body
      g.fillStyle(red, 1);
      g.fillRoundedRect(6, 6, w - 12, base - 6, 5);
      g.fillStyle(lighten(red, 0.3), 1);
      g.fillRect(10, 10, 6, base - 16);
      g.lineStyle(OUT_W, OUTLINE, 1);
      g.strokeRoundedRect(6, 6, w - 12, base - 6, 5);
      // display window with drink rows
      g.fillStyle(0x1c2733, 1);
      g.fillRect(14, 16, w - 28, 60);
      g.lineStyle(2.4, 0x9fd8e8, 1);
      g.lineBetween(14, 36, w - 14, 36);
      g.lineBetween(14, 56, w - 14, 56);
      const cans = [0xf2c12e, 0x4fa3d1, 0x6abf5e, 0xe86aa6];
      for (let i = 0; i < cans.length; i += 1) {
        g.fillStyle(cans[i], 1);
        g.fillRect(18 + i * 13, 20, 9, 13);
        g.fillRect(18 + i * 13, 40, 9, 13);
      }
      // button panel
      g.fillStyle(lighten(red, 0.45), 1);
      g.fillRect(14, 84, w - 28, 12);
      g.fillStyle(0x14141c, 1);
      for (let i = 0; i < 4; i += 1) {
        g.fillCircle(22 + i * 12, 90, 3);
      }
      // coin slot + delivery flap
      g.fillStyle(0x14141c, 1);
      g.fillRect(w - 26, 102, 5, 10);
      g.fillStyle(darken(red, 0.35), 1);
      g.fillRoundedRect(16, base - 26, w - 44, 16, 3);
      g.lineStyle(OUT_W, OUTLINE, 1);
      g.strokeRoundedRect(16, base - 26, w - 44, 16, 3);
    },

    // Stone Jizo statue with a red bib and a staff.
    jizo(g, w, h) {
      const base = h - OUT_W / 2;
      const stone = 0x9aa0aa;
      shadow(g, w, h, 40);
      // pedestal
      g.fillStyle(darken(stone, 0.25), 1);
      g.fillRect(8, base - 10, w - 16, 10);
      g.lineStyle(OUT_W, OUTLINE, 1);
      g.strokeRect(8, base - 10, w - 16, 10);
      // body (robed)
      g.fillStyle(stone, 1);
      g.fillRoundedRect(12, base - 52, w - 24, 42, 10);
      g.fillStyle(lighten(stone, 0.3), 1);
      g.fillRect(16, base - 48, 5, 32);
      g.lineStyle(OUT_W, OUTLINE, 1);
      g.strokeRoundedRect(12, base - 52, w - 24, 42, 10);
      // head
      g.fillStyle(stone, 1);
      g.fillCircle(w / 2, base - 62, 12);
      g.fillStyle(lighten(stone, 0.3), 1);
      g.fillCircle(w / 2 - 4, base - 66, 4);
      g.lineStyle(OUT_W, OUTLINE, 1);
      g.strokeCircle(w / 2, base - 62, 12);
      // face dots
      g.fillStyle(0x14141c, 1);
      g.fillCircle(w / 2 - 4, base - 63, 1.6);
      g.fillCircle(w / 2 + 4, base - 63, 1.6);
      // red bib
      g.fillStyle(0xd93a2b, 1);
      g.fillTriangle(w / 2 - 8, base - 52, w / 2 + 8, base - 52, w / 2, base - 42);
      // staff on the side
      g.lineStyle(3.6, 0x6e5233, 1);
      g.lineBetween(w - 10, base - 10, w - 10, base - 72);
      g.fillStyle(0x6e5233, 1);
      g.fillCircle(w - 10, base - 74, 4);
    },

    // Three green bamboo stalks with leaves.
    bamboo(g, w, h) {
      const base = h - OUT_W / 2;
      const green = 0x5c9a44;
      const leaf = 0x4a8a38;
      shadow(g, w, h, 40);
      const stalks = [
        [16, 14],
        [w / 2, 10],
        [w - 16, 16],
      ];
      for (const [x, top] of stalks) {
        // stalk
        g.fillStyle(green, 1);
        g.fillRect(x - 5, top, 10, base - top);
        g.fillStyle(lighten(green, 0.3), 1);
        g.fillRect(x - 4, top, 3, base - top);
        // segment rings
        g.fillStyle(darken(green, 0.3), 1);
        for (let y = top + 16; y < base - 6; y += 26) {
          g.fillRect(x - 5, y, 10, 3);
        }
        g.lineStyle(OUT_W, OUTLINE, 1);
        g.strokeRect(x - 5, top, 10, base - top);
        // leaves near the top (offsets kept inside the texture)
        g.fillStyle(leaf, 1);
        g.fillTriangle(x + 5, top + 8, x + 14, top + 2, x + 8, top + 16);
        g.fillTriangle(x - 5, top + 20, x - 14, top + 14, x - 8, top + 28);
      }
    },
  },

  jungle: {
    // Giant Rafflesia-like flower: red star petals with dark spots.
    giantFlower(g, w, h) {
      // rafflesia lying on the ground, seen slightly from the side: five
      // round red petals with white warts around a lighter rim and a dark well
      const base = h - OUT_W / 2;
      const red = 0xc0392b;
      shadow(g, w, h, w - 16);
      const cx = w / 2;
      const cy = base - 22;
      const rx = 38;
      const ry = 13; // squashed: lying flat
      const petal = (a, front) => {
        const px = cx + Math.cos(a) * rx * 0.62;
        const py = cy + Math.sin(a) * ry * 0.62;
        g.fillStyle(front ? red : darken(red, 0.18), 1);
        g.fillEllipse(px, py, 34, 20);
        g.lineStyle(OUT_W, OUTLINE, 1);
        g.strokeEllipse(px, py, 34, 20);
        g.fillStyle(0xf4e6da, 1);
        g.fillCircle(px - 6, py - 2, 2.6);
        g.fillCircle(px + 5, py + 1, 2.2);
        g.fillCircle(px, py - 5, 1.8);
      };
      const angles = [0, 1, 2, 3, 4].map((i) => -Math.PI / 2 + (i * Math.PI * 2) / 5);
      // back petals first (upper half), then the front ones
      angles.filter((a) => Math.sin(a) < 0).forEach((a) => petal(a, false));
      // centre: lighter rim with a dark well
      g.fillStyle(0xe0603a, 1);
      g.fillEllipse(cx, cy - 2, 36, 16);
      g.lineStyle(OUT_W, OUTLINE, 1);
      g.strokeEllipse(cx, cy - 2, 36, 16);
      g.fillStyle(0x4a1612, 1);
      g.fillEllipse(cx, cy - 3, 22, 8);
      angles.filter((a) => Math.sin(a) >= 0).forEach((a) => petal(a, true));
    },

    // Stone covered in green moss patches.
    mossyStone(g, w, h) {
      const base = h - OUT_W / 2;
      const stone = 0x6f7a6a;
      const moss = 0x4f8a3c;
      shadow(g, w, h, 84);
      // stone body
      g.fillStyle(stone, 1);
      g.beginPath();
      g.moveTo(6, base);
      g.lineTo(14, 26);
      g.lineTo(w / 2 - 6, 12);
      g.lineTo(w - 18, 22);
      g.lineTo(w - 6, base);
      g.closePath();
      g.fillPath();
      g.fillStyle(lighten(stone, 0.3), 1);
      g.fillTriangle(14, 26, w / 2 - 6, 12, w / 2 - 2, base * 0.5);
      g.lineStyle(OUT_W, OUTLINE, 1);
      g.beginPath();
      g.moveTo(6, base);
      g.lineTo(14, 26);
      g.lineTo(w / 2 - 6, 12);
      g.lineTo(w - 18, 22);
      g.lineTo(w - 6, base);
      g.closePath();
      g.strokePath();
      // moss patches along the top
      g.fillStyle(moss, 1);
      g.fillEllipse(w / 2 - 14, 20, 26, 12);
      g.fillEllipse(w / 2 + 14, 26, 22, 10);
      g.fillEllipse(w / 2 - 2, 34, 18, 9);
      g.fillStyle(lighten(moss, 0.3), 1);
      g.fillEllipse(w / 2 - 16, 17, 12, 5);
    },

    // Tree stump with rings and a small mushroom.
    stump(g, w, h) {
      const base = h - OUT_W / 2;
      const wood = 0x7a5a35;
      shadow(g, w, h, 60);
      // trunk
      g.fillStyle(wood, 1);
      g.fillRect(10, 30, w - 20, base - 30);
      g.fillStyle(lighten(wood, 0.3), 1);
      g.fillRect(14, 34, 6, base - 40);
      g.fillStyle(darken(wood, 0.3), 1);
      g.fillRect(w - 20, 34, 6, base - 40);
      // roots
      g.fillStyle(darken(wood, 0.2), 1);
      g.fillEllipse(14, base - 3, 22, 8);
      g.fillEllipse(w - 14, base - 3, 22, 8);
      // cut top with rings
      g.fillStyle(lighten(wood, 0.45), 1);
      g.fillEllipse(w / 2, 30, w - 20, 20);
      g.fillStyle(darken(wood, 0.15), 1);
      g.fillEllipse(w / 2, 30, (w - 20) * 0.6, 12);
      g.fillStyle(lighten(wood, 0.45), 1);
      g.fillEllipse(w / 2, 30, (w - 20) * 0.3, 6);
      g.lineStyle(OUT_W, OUTLINE, 1);
      g.strokeEllipse(w / 2, 30, w - 20, 20);
      // little mushroom
      g.fillStyle(0xf2e8d8, 1);
      g.fillRect(w - 26, base - 12, 5, 12);
      g.fillStyle(0xd93a2b, 1);
      g.fillEllipse(w - 23.5, base - 12, 16, 9);
      g.lineStyle(2, OUTLINE, 1);
      g.strokeEllipse(w - 23.5, base - 12, 16, 9);
    },
  },

  outback: {
    // Yellow kangaroo warning sign.
    roadSign(g, w, h) {
      // yellow diamond warning sign with a black kangaroo, on a grey post
      const base = h - OUT_W / 2;
      const yellow = 0xf2c12e;
      shadow(g, w, h, 30);
      g.fillStyle(0x7d828c, 1);
      g.fillRect(w / 2 - 4, 60, 8, base - 60);
      g.lineStyle(OUT_W, OUTLINE, 1);
      g.strokeRect(w / 2 - 4, 60, 8, base - 60);
      const cx = w / 2;
      const cy = 40;
      const r = 33;
      const diamond = [
        { x: cx, y: cy - r },
        { x: cx + r, y: cy },
        { x: cx, y: cy + r },
        { x: cx - r, y: cy },
      ];
      g.fillStyle(yellow, 1);
      g.fillPoints(diamond, true);
      g.fillStyle(lighten(yellow, 0.3), 1);
      g.fillTriangle(cx, cy - r + 6, cx - r + 10, cy, cx, cy - 4);
      g.lineStyle(OUT_W, OUTLINE, 1);
      g.strokePoints(diamond, true);
      g.lineStyle(2, OUTLINE, 1);
      g.strokePoints(diamond.map((p) => ({ x: cx + (p.x - cx) * 0.82, y: cy + (p.y - cy) * 0.82 })), true);
      // kangaroo silhouette, hopping to the left
      g.fillStyle(0x14141c, 1);
      g.fillEllipse(cx + 2, cy + 4, 20, 13); // body
      g.fillEllipse(cx - 8, cy - 6, 9, 7); // head
      g.fillTriangle(cx - 7, cy - 10, cx - 4, cy - 17, cx - 2, cy - 9); // ear
      g.fillTriangle(cx + 9, cy + 6, cx + 22, cy + 16, cx + 10, cy + 10); // tail
      g.fillTriangle(cx - 2, cy + 8, cx - 12, cy + 16, cx + 2, cy + 12); // legs
      g.lineStyle(2.4, 0x14141c, 1);
      g.lineBetween(cx - 5, cy + 1, cx - 11, cy + 4); // arm
    },

    // Spinifex grass: a spiky ball of straw.
    spinifex(g, w, h) {
      const base = h - OUT_W / 2;
      const straw = 0xc9a24a;
      shadow(g, w, h, 80);
      const cx = w / 2;
      const cy = base - 16;
      // spiky blades fanning out, deterministic angles
      g.lineStyle(2.6, straw, 1);
      for (let i = 0; i < 11; i += 1) {
        const a = Math.PI + (i * Math.PI) / 10; // fan from left to right, upward
        const len = 30 + (i % 3) * 6;
        g.beginPath();
        g.moveTo(cx, base - 4);
        g.lineTo(cx + Math.cos(a) * len * 0.6, base - 4 + Math.sin(a) * len);
        g.strokePath();
      }
      // lighter inner blades
      g.lineStyle(2, lighten(straw, 0.35), 1);
      for (let i = 0; i < 7; i += 1) {
        const a = Math.PI * 1.15 + (i * Math.PI * 0.7) / 6;
        g.beginPath();
        g.moveTo(cx, base - 4);
        g.lineTo(cx + Math.cos(a) * 16, base - 4 + Math.sin(a) * 24);
        g.strokePath();
      }
      // base clump
      g.fillStyle(darken(straw, 0.3), 1);
      g.fillEllipse(cx, base - 3, 26, 8);
    },

    // Yellow cylindrical tin mail box on a short leg.
    drumMailbox(g, w, h) {
      const base = h - OUT_W / 2;
      const yellow = 0xf2c12e;
      shadow(g, w, h, 44);
      // leg
      g.fillStyle(0x5a5f66, 1);
      g.fillRect(w / 2 - 4, base - 26, 8, 26);
      g.lineStyle(OUT_W, OUTLINE, 1);
      g.strokeRect(w / 2 - 4, base - 26, 8, 26);
      // drum body
      g.fillStyle(yellow, 1);
      g.fillRoundedRect(10, 16, w - 20, base - 40, 6);
      g.fillStyle(lighten(yellow, 0.3), 1);
      g.fillRect(14, 20, 6, base - 48);
      g.fillStyle(darken(yellow, 0.25), 1);
      g.fillRect(w - 20, 20, 6, base - 48);
      // lid rim
      g.fillStyle(darken(yellow, 0.2), 1);
      g.fillRoundedRect(8, 12, w - 16, 9, 4);
      g.lineStyle(OUT_W, OUTLINE, 1);
      g.strokeRoundedRect(8, 12, w - 16, 9, 4);
      g.strokeRoundedRect(10, 16, w - 20, base - 40, 6);
      // slot + red flag
      g.fillStyle(0x14141c, 1);
      g.fillRect(18, 34, w - 36, 6);
      g.fillStyle(0xd93a2b, 1);
      g.fillRect(w - 20, 44, 6, 12);
      g.lineStyle(2, OUTLINE, 1);
      g.strokeRect(w - 20, 44, 6, 12);
    },
  },

  coast: {
    // Surfboard planted in the sand.
    surfboard(g, w, h) {
      // surfboard planted upright in the sand: round nose, stripe, fin
      const base = h - OUT_W / 2;
      const board = 0x4fa3d1;
      shadow(g, w, h, 34);
      const cx = w / 2;
      const top = 6;
      const bottom = base - 6;
      const half = (w - 14) / 2;
      const pts = [];
      const N = 18;
      for (let i = 0; i <= N; i += 1) {
        const t = i / N; // 0 = nose, 1 = tail
        const y = top + (bottom - top) * t;
        const hw = half * Math.pow(Math.sin(Math.PI * Math.min(0.92, t * 0.55 + 0.04)), 0.8);
        pts.push({ x: cx + hw, y });
      }
      const outline = pts.concat(pts.slice().reverse().map((p) => ({ x: 2 * cx - p.x, y: p.y })));
      g.fillStyle(board, 1);
      g.fillPoints(outline, true);
      g.fillStyle(lighten(board, 0.3), 1);
      g.fillPoints(pts.map((p) => ({ x: 2 * cx - p.x, y: p.y })).concat([{ x: cx, y: bottom }, { x: cx, y: top }]), true);
      g.fillStyle(0xf2f2ee, 1);
      g.fillRect(cx - 3, top + 12, 6, bottom - top - 18);
      g.fillStyle(0xf2a33a, 1);
      g.fillRect(cx - 3, top + 40, 6, 10);
      g.lineStyle(OUT_W, OUTLINE, 1);
      g.strokePoints(outline, true);
      // sand mound over the tail
      g.fillStyle(0xe8d5a0, 1);
      g.fillEllipse(cx, base - 5, w - 6, 14);
      g.fillStyle(darken(0xe8d5a0, 0.15), 1);
      g.fillEllipse(cx + 6, base - 3, w * 0.5, 6);
    },

    // Sandcastle with two towers and a flag.
    sandcastle(g, w, h) {
      const base = h - OUT_W / 2;
      const sand = 0xe0c584;
      shadow(g, w, h, 92);
      // main wall
      g.fillStyle(sand, 1);
      g.fillRect(18, base - 34, w - 36, 34);
      g.fillStyle(lighten(sand, 0.3), 1);
      g.fillRect(18, base - 34, w - 36, 5);
      g.fillStyle(darken(sand, 0.2), 1);
      g.fillRect(18, base - 6, w - 36, 6);
      // crenellations on the wall
      g.fillStyle(sand, 1);
      for (let i = 0; i < 4; i += 1) {
        g.fillRect(24 + i * 17, base - 42, 10, 8);
      }
      // towers
      const tower = (x) => {
        g.fillStyle(sand, 1);
        g.fillRect(x, base - 54, 20, 54);
        g.fillStyle(lighten(sand, 0.3), 1);
        g.fillRect(x, base - 54, 5, 54);
        g.fillStyle(darken(sand, 0.2), 1);
        g.fillRect(x + 15, base - 54, 5, 54);
        // tower cap
        g.fillStyle(darken(sand, 0.15), 1);
        g.fillRect(x - 3, base - 60, 26, 7);
        g.lineStyle(OUT_W, OUTLINE, 1);
        g.strokeRect(x, base - 54, 20, 54);
        g.strokeRect(x - 3, base - 60, 26, 7);
      };
      tower(6);
      tower(w - 26);
      g.lineStyle(OUT_W, OUTLINE, 1);
      g.strokeRect(18, base - 34, w - 36, 34);
      // door
      g.fillStyle(0x8a6a3f, 1);
      g.fillRoundedRect(w / 2 - 8, base - 20, 16, 20, 6);
      g.lineStyle(2.4, OUTLINE, 1);
      g.strokeRoundedRect(w / 2 - 8, base - 20, 16, 20, 6);
      // flag on the left tower
      g.lineStyle(2.4, 0x6e5233, 1);
      g.lineBetween(16, base - 60, 16, base - 68);
      g.fillStyle(0xd93a2b, 1);
      g.fillTriangle(16, base - 68, 34, base - 63, 16, base - 58);
    },

    // Lifeguard flag on a tall pole, waving.
    lifeguardFlag(g, w, h) {
      const base = h - OUT_W / 2;
      const pole = 0xf2f2ee;
      shadow(g, w, h, 28);
      // sand base
      g.fillStyle(0xe8d5a0, 1);
      g.fillEllipse(w / 2, base - 3, 34, 9);
      // pole
      g.fillStyle(pole, 1);
      g.fillRect(w / 2 - 3, 8, 6, base - 12);
      g.fillStyle(darken(pole, 0.2), 1);
      g.fillRect(w / 2 + 1, 8, 2, base - 12);
      g.lineStyle(OUT_W, OUTLINE, 1);
      g.strokeRect(w / 2 - 3, 8, 6, base - 12);
      // waving flag with a notch at the fly end
      g.fillStyle(0xd93a2b, 1);
      g.beginPath();
      g.moveTo(w / 2 + 3, 12);
      g.lineTo(w - 6, 18);
      g.lineTo(w - 12, 26);
      g.lineTo(w - 6, 34);
      g.lineTo(w / 2 + 3, 40);
      g.closePath();
      g.fillPath();
      // lighter wave highlight
      g.fillStyle(lighten(0xd93a2b, 0.3), 1);
      g.fillTriangle(w / 2 + 3, 12, w - 6, 18, w / 2 + 3, 24);
      g.lineStyle(OUT_W, OUTLINE, 1);
      g.beginPath();
      g.moveTo(w / 2 + 3, 12);
      g.lineTo(w - 6, 18);
      g.lineTo(w - 12, 26);
      g.lineTo(w - 6, 34);
      g.lineTo(w / 2 + 3, 40);
      g.closePath();
      g.strokePath();
      // white cross on the flag
      g.fillStyle(0xf2f2ee, 1);
      g.fillRect(w / 2 + 10, 22, 16, 5);
      g.fillRect(w / 2 + 15.5, 17, 5, 15);
    },
  },
};

// Texture sizes (w x h at 3x) per zone, in the documented order.
const SIZES = {
  city: { bench: [132, 72], bin: [54, 84], hydrant: [48, 84] },
  tulips: { tulipBed: [150, 60], clogs: [84, 42], bicycle: [156, 96] },
  harbour: { bollard: [60, 72], crates: [120, 96], lifebuoy: [66, 120] },
  mountains: { rock: [108, 60], sapling: [66, 120], trailSign: [72, 132] },
  sahara: { skull: [84, 48], amphora: [54, 90], dryBush: [96, 60] },
  savanna: { termiteMound: [84, 132], thornBush: [108, 72], safariSign: [84, 120] },
  arctic: { snowman: [72, 120], penguin: [54, 84], iceChunk: [96, 66] },
  japan: { vending: [84, 150], jizo: [54, 84], bamboo: [72, 150] },
  jungle: { giantFlower: [120, 60], mossyStone: [96, 66], stump: [84, 72] },
  outback: { roadSign: [84, 132], spinifex: [108, 54], drumMailbox: [66, 108] },
  coast: { surfboard: [54, 144], sandcastle: [108, 72], lifeguardFlag: [60, 132] },
};

// Exported art table: zone -> type -> { w, h, draw(g, w, h) }.
export const ROADSIDE_ART = Object.fromEntries(
  Object.entries(SIZES).map(([zone, types]) => [
    zone,
    Object.fromEntries(
      Object.entries(types).map(([type, [w, h]]) => [type, { w, h, draw: PROPS[zone][type] }])
    ),
  ])
);

export const ROADSIDE_TYPES = Object.fromEntries(
  Object.keys(ROADSIDE_ART).map((zone) => [zone, Object.keys(ROADSIDE_ART[zone])])
);

export function roadsideTextureKey(zone, type) {
  return `road-${zone}-${type}`;
}