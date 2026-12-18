// objectArt.js: comic-prop artwork for the track objects, with three colour
// variants each. Pure drawing functions for a Phaser.Graphics (the same shape
// as the old OBJECT_DRAW/DECO_DRAW tables in BootScene) - no Phaser class is
// imported, so the tests can run them against a fake recording Graphics.
//
// Rules:
// - Silhouettes match the hit boxes of src/world/objectTypes.js (ramp/skijump
//   slope bottom-left -> top-right, lift platform on top, clamp/compressor
//   fill their box).
// - Comic style: flat colours, one lighter shade top/left, one darker shade
//   bottom/right, bold outline OUTLINE with width OUT_W (= 3 px at 1x).
// - The colour variant is chosen with hashRandom() (decoration only) - NEVER
//   with the track random stream, so physics/track generation stay untouched.

import { mulberry32 } from '../random.js';
import { hashRandom } from './scenery.js';
import { OBJECT_TYPES } from './objectTypes.js';

export const OBJECT_VARIANTS = 3;

// Position of each type in Object.keys(OBJECT_TYPES): clamp 0, pothole 1,
// ramp 2, nails 3, compressor 4, skijump 5, oil 6, lift 7.
const TYPE_INDEX = {};
Object.keys(OBJECT_TYPES).forEach((type, i) => {
  TYPE_INDEX[type] = i;
});

// Deterministic 0..2 colour variant for a track object. Same object -> same
// variant on every load; neighbouring objects differ because their x differs.
export function objectVariant(obj) {
  return Math.floor(
    hashRandom(Math.round(obj.x * 1000) * 31 + TYPE_INDEX[obj.type]) * OBJECT_VARIANTS
  );
}

const OUTLINE = 0x1a1a1a;
const S = 3; // textures are drawn at 3x and shown at 1/3 scale
const OUT_W = 3 * S; // bold outline width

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

// A thick curved "claw" built from overlapping filled circles along an arc:
// first a slightly bigger black pass (the outline), then the colour, then a
// thin lighter pass on the inner-top edge (the highlight).
function arcClaw(g, cx, cy, r, a0, a1, width, color) {
  const steps = 8;
  const rc = width / 2;
  const at = (i) => {
    const a = a0 + ((a1 - a0) * i) / steps;
    return [cx + Math.cos(a) * r, cy + Math.sin(a) * r];
  };
  g.fillStyle(OUTLINE, 1);
  for (let i = 0; i <= steps; i += 1) {
    const [x, y] = at(i);
    g.fillCircle(x, y, rc + OUT_W / 2);
  }
  g.fillStyle(color, 1);
  for (let i = 0; i <= steps; i += 1) {
    const [x, y] = at(i);
    g.fillCircle(x, y, rc);
  }
  g.fillStyle(lighten(color, 0.35), 1);
  for (let i = 0; i <= steps; i += 1) {
    const a = a0 + ((a1 - a0) * i) / steps;
    g.fillCircle(
      cx + Math.cos(a) * (r - rc * 0.35),
      cy + Math.sin(a) * (r - rc * 0.35) - 1.5,
      rc * 0.32
    );
  }
}

// Side-on props: OBJECT_ART[type](g, w, h, variant). w/h are the texture
// sizes (already at 3x), same as the old objectTexture().
export const OBJECT_ART = {
  // Metal wheel clamp: steel base bar with bolts, two curved claw jaws in the
  // variant colour curling towards the middle, steel padlock with keyhole.
  // Variant colours: yellow / red / orange, steel stays 0x4a505a.
  clamp(g, w, h, variant) {
    const body = [0xf2c12e, 0xd93a2b, 0xf2882e][variant];
    const steel = 0x4a505a;
    // jaws (behind the padlock): left C opens right, right C opens left
    arcClaw(g, 26, 32, 13, Math.PI * 0.45, Math.PI * 1.55, 12, body);
    arcClaw(g, 46, 32, 13, Math.PI * 1.45, Math.PI * 2.55, 12, body);
    // base bar
    g.fillStyle(steel, 1);
    g.fillRect(OUT_W / 2, h - 17, w - OUT_W, 12);
    g.fillStyle(lighten(steel, 0.3), 1); // lighter top edge
    g.fillRect(OUT_W / 2, h - 17, w - OUT_W, 3);
    g.fillStyle(darken(steel, 0.35), 1); // darker bottom edge
    g.fillRect(OUT_W / 2, h - 8, w - OUT_W, 3);
    g.lineStyle(OUT_W, OUTLINE, 1);
    g.strokeRect(OUT_W / 2, h - 17, w - OUT_W, 12);
    // bolts on the base
    for (const bx of [10, w - 10]) {
      g.fillStyle(0x2c313a, 1);
      g.fillCircle(bx, h - 11, 3);
      g.fillStyle(0x9aa0aa, 1);
      g.fillCircle(bx - 0.8, h - 11.8, 1.2);
    }
    // padlock: shackle, body, keyhole
    g.lineStyle(5, 0x9aa0aa, 1);
    g.beginPath();
    g.arc(w / 2, 27, 6, Math.PI, Math.PI * 2);
    g.strokePath();
    g.fillStyle(0x6a707a, 1);
    g.fillRoundedRect(w / 2 - 10, 27, 20, 17, 3);
    g.fillStyle(lighten(0x6a707a, 0.3), 1);
    g.fillRoundedRect(w / 2 - 8, 29, 16, 4, 2);
    g.lineStyle(OUT_W * 0.6, OUTLINE, 1);
    g.strokeRoundedRect(w / 2 - 10, 27, 20, 17, 3);
    g.fillStyle(0x14141c, 1); // keyhole
    g.fillCircle(w / 2, 34, 2.6);
    g.fillRect(w / 2 - 1.3, 34, 2.6, 6);
  },

  // Wooden ramp: a solid wedge (bottom-left -> top-right). The side panel is
  // darker wood with horizontal boards and a corner post, the riding surface
  // is a lighter plank band along the slope with seams and nail heads.
  // Variant colours: pine / oak / grey.
  ramp(g, w, h, variant) {
    const wood = [0xc8955a, 0x9a6a3a, 0x8c8a80][variant];
    const side = darken(wood, 0.22);
    const dark = darken(wood, 0.5);
    const i = OUT_W / 2;
    const A = { x: i, y: h - i }; // bottom-left
    const B = { x: w - i, y: h - i }; // bottom-right
    const C = { x: w - i, y: i }; // top-right
    const slopeX = (y) => i + ((h - i - y) / (h - 2 * i)) * (w - 2 * i); // x on the slope at height y
    // side panel
    g.fillStyle(side, 1);
    g.fillTriangle(A.x, A.y, B.x, B.y, C.x, C.y);
    // horizontal boards on the side panel
    g.lineStyle(3, dark, 1);
    for (let y = h - i - 22; y > i + 16; y -= 22) g.lineBetween(slopeX(y) + 6, y, w - i, y);
    // corner post at the high end
    g.fillStyle(darken(wood, 0.35), 1);
    g.fillRect(w - i - 18, i + 10, 18, h - 2 * i - 10);
    g.fillStyle(lighten(side, 0.15), 1);
    g.fillRect(w - i - 18, i + 10, 4, h - 2 * i - 10);
    // riding surface: plank band below the slope line
    const t = 16; // band thickness (vertical)
    const bandLow = slopeX(h - i - t); // where the band's lower edge meets the ground
    g.fillStyle(wood, 1);
    g.fillPoints([A, C, { x: C.x, y: C.y + t }, { x: bandLow, y: h - i }], true);
    g.lineStyle(4, lighten(wood, 0.4), 1); // sunlit top edge
    g.lineBetween(A.x + 6, A.y - 3, C.x - 2, C.y + 3);
    // plank seams and nail heads along the band
    for (const f of [0.22, 0.42, 0.62, 0.82]) {
      const x = i + f * (w - 2 * i);
      const yTop = h - i - f * (h - 2 * i);
      g.lineStyle(3, dark, 1);
      g.lineBetween(x, yTop + 2, x, Math.min(h - i, yTop + t));
      g.fillStyle(0x3a3a42, 1);
      g.fillCircle(x - 7, yTop + t * 0.55, 2.2);
      g.fillCircle(x + 7, yTop + t * 0.55 - 2.6, 2.2);
    }
    // outline
    g.lineStyle(OUT_W, OUTLINE, 1);
    g.strokeTriangle(A.x, A.y, B.x, B.y, C.x, C.y);
  },

  // Air compressor: horizontal tank (variant colour) on two wheels with a
  // chassis bar, motor block with fins on top, gauge with red needle, coiled
  // black hose, small "AIR" plate and a light highlight stripe.
  // Variant colours: blue / red / green.
  compressor(g, w, h, variant) {
    const body = [0x2f6fd6, 0xd93a2b, 0x3fae4e][variant];
    const steel = 0x4a505a;
    // chassis + wheels
    g.fillStyle(steel, 1);
    g.fillRect(18, 82, w - 36, 10);
    for (const wx of [34, 86]) {
      g.fillStyle(0x26262c, 1);
      g.fillCircle(wx, 101, 11);
      g.lineStyle(5, OUTLINE, 1);
      g.strokeCircle(wx, 101, 11);
      g.fillStyle(0x9aa0aa, 1);
      g.fillCircle(wx, 101, 4);
    }
    // tank
    g.fillStyle(body, 1);
    g.fillRoundedRect(10, 40, 100, 48, 18);
    g.fillStyle(lighten(body, 0.4), 1); // highlight stripe
    g.fillRoundedRect(16, 46, 88, 10, 5);
    g.fillStyle(darken(body, 0.3), 1); // shaded bottom
    g.fillRoundedRect(16, 74, 88, 9, 4);
    g.lineStyle(OUT_W, OUTLINE, 1);
    g.strokeRoundedRect(12, 42, 96, 44, 16);
    // motor block with fins + exhaust stub
    g.fillStyle(steel, 1);
    g.fillRect(44, 22, 32, 20);
    g.fillStyle(lighten(steel, 0.3), 1);
    g.fillRect(44, 22, 32, 4);
    g.lineStyle(2.4, 0x2c313a, 1);
    for (const fx of [52, 60, 68]) g.lineBetween(fx, 26, fx, 38);
    g.lineStyle(OUT_W * 0.6, OUTLINE, 1);
    g.strokeRect(44, 22, 32, 20);
    g.fillStyle(steel, 1);
    g.fillRect(78, 14, 7, 10);
    // gauge: white face, ticks, red needle
    g.fillStyle(0xf2f2f2, 1);
    g.fillCircle(30, 62, 11);
    g.lineStyle(5, OUTLINE, 1);
    g.strokeCircle(30, 62, 11);
    g.lineStyle(2, 0x26262c, 1);
    for (const a of [Math.PI * 0.75, Math.PI, Math.PI * 1.25, Math.PI * 1.5]) {
      g.lineBetween(
        30 + Math.cos(a) * 7, 62 + Math.sin(a) * 7,
        30 + Math.cos(a) * 9.5, 62 + Math.sin(a) * 9.5
      );
    }
    g.lineStyle(2.6, 0xd93a2b, 1);
    g.lineBetween(30, 62, 36, 54);
    g.fillStyle(0x26262c, 1);
    g.fillCircle(30, 62, 2.2);
    // "AIR" plate (three letter-ish strokes)
    g.fillStyle(0xf2f2f2, 1);
    g.fillRect(72, 54, 28, 15);
    g.lineStyle(3, OUTLINE, 1);
    g.strokeRect(72, 54, 28, 15);
    g.lineStyle(2.2, 0x26262c, 1);
    g.lineBetween(77, 58, 77, 65);
    g.lineBetween(77, 58, 82, 58);
    g.lineBetween(86, 65, 88.5, 58);
    g.lineBetween(91, 65, 93.5, 58);
    g.lineBetween(87, 62, 92.5, 62);
    // coiled black hose in the top-right corner
    g.lineStyle(4, 0x26262c, 1);
    for (const r of [5, 9]) {
      g.beginPath();
      g.arc(97, 26, r, 0, Math.PI * 2);
      g.strokePath();
    }
  },

  // Ski jump: a concave kicker - the slope starts flat at the bottom-left and
  // curves up to a take-off of about 35 degrees at the top-right, three
  // stripes, a white top lip, a dark side rail and a big white arrow.
  // Variant colours: red / blue / green.
  skijump(g, w, h, variant) {
    const body = [0xd93a2b, 0x2f6fd6, 0x3fae4e][variant];
    const white = 0xf5f5f5;
    const m = OUT_W / 2 + 1;
    // u = 0 -> (m, h-m) bottom-left, u = PI/2 -> (w-m, m) top-right. The
    // height grows with t^1.8: flat in-run, take-off at about 35 degrees.
    const tOf = (u) => u / (Math.PI / 2);
    const cx = (u) => m + (w - 2 * m) * tOf(u);
    const cy = (u) => h - m - (h - 2 * m) * Math.pow(tOf(u), 1.8);
    const steps = 18;
    const curve = [];
    for (let i = 0; i <= steps; i += 1) {
      const u = (i / steps) * (Math.PI / 2);
      curve.push({ x: cx(u), y: cy(u) });
    }
    // a point d px inside the body: from the curve towards the bottom-right
    // corner (the solid part of a concave kicker), clamped to the texture
    const inner = (u, d) => {
      const dx = w - m - cx(u);
      const dy = h - m - cy(u);
      const len = Math.hypot(dx, dy) || 1;
      const k = Math.min(d, len) / len;
      return { x: cx(u) + dx * k, y: cy(u) + dy * k };
    };
    g.fillStyle(body, 1);
    g.fillPoints([...curve, { x: w - m, y: h - m }], true);
    // lighter band along the riding surface
    const band = [];
    for (let i = 0; i <= steps; i += 1) band.push(inner((i / steps) * (Math.PI / 2), 22));
    g.fillStyle(lighten(body, 0.3), 1);
    g.fillPoints([...curve, ...band.reverse()], true);
    // darker back wall under the steep end
    const backX = w - m - 16;
    const backU = ((backX - m) / (w - 2 * m)) * (Math.PI / 2);
    g.fillStyle(darken(body, 0.25), 1);
    g.fillPoints(
      [
        { x: backX, y: cy(backU) + 24 },
        { x: w - m, y: m + 24 + 6 },
        { x: w - m, y: h - m },
        { x: backX, y: h - m },
      ],
      true
    );
    // three stripes across the surface
    g.lineStyle(9, white, 0.95);
    for (const u of [0.55, 0.9, 1.2]) {
      const p0 = inner(u, 3);
      const p1 = inner(u, 20);
      g.lineBetween(p0.x, p0.y, p1.x, p1.y);
    }
    // white top lip at the take-off edge
    g.lineStyle(11, white, 1);
    const lip = inner(1.42, 4);
    g.lineBetween(lip.x, lip.y, cx(Math.PI / 2) - 4, cy(Math.PI / 2) + 4);
    // dark side rail along the curve
    g.lineStyle(5, 0x26262c, 1);
    g.beginPath();
    g.moveTo(curve[0].x, curve[0].y);
    for (const p of curve) g.lineTo(p.x, p.y);
    g.strokePath();
    // big white arrow following the curve, inside the body
    const a0 = inner(0.75, 44);
    const a1 = inner(1.05, 44);
    const tip = inner(1.2, 44);
    g.lineStyle(8, white, 1);
    g.lineBetween(a0.x, a0.y, a1.x, a1.y);
    const dx = tip.x - a1.x;
    const dy = tip.y - a1.y;
    const len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len;
    const ny = dx / len;
    g.fillStyle(white, 1);
    g.fillTriangle(tip.x + (dx / len) * 6, tip.y + (dy / len) * 6, a1.x + nx * 11, a1.y + ny * 11, a1.x - nx * 11, a1.y - ny * 11);
    // outline of the whole body
    g.lineStyle(OUT_W, OUTLINE, 1);
    g.strokePoints([...curve, { x: w - m, y: h - m }], true);
  },

  // Lift: steel platform on top with yellow/black hazard stripes on the front
  // edge, two crossed scissor arms (variant colour) with a pivot bolt, and a
  // base plate. The platform colour is always steel 0x8a9099.
  // Variant arm colours: yellow / blue / red.
  lift(g, w, h, variant) {
    const arm = [0xf2c12e, 0x2f6fd6, 0xd93a2b][variant];
    const steel = 0x8a9099;
    // crossed scissor arms (behind the platform edge)
    g.lineStyle(9, arm, 1);
    g.lineBetween(30, h - 9, w - 30, 26);
    g.lineBetween(w - 30, h - 9, 30, 26);
    g.lineStyle(3, lighten(arm, 0.35), 1);
    g.lineBetween(30, h - 11, w - 30, 24);
    // pivot bolt in the middle
    g.fillStyle(steel, 1);
    g.fillCircle(w / 2, (h + 17) / 2, 4.5);
    g.lineStyle(3, OUTLINE, 1);
    g.strokeCircle(w / 2, (h + 17) / 2, 4.5);
    g.fillStyle(0x2c313a, 1);
    g.fillCircle(w / 2, (h + 17) / 2, 1.6);
    // base plate
    g.fillStyle(darken(steel, 0.3), 1);
    g.fillRect(8, h - 9, w - 16, 6);
    g.lineStyle(OUT_W * 0.6, OUTLINE, 1);
    g.strokeRect(8, h - 9, w - 16, 6);
    // platform
    g.fillStyle(steel, 1);
    g.fillRect(6, 5, w - 12, 14);
    g.fillStyle(lighten(steel, 0.3), 1); // lighter top edge
    g.fillRect(6, 5, w - 12, 4);
    // hazard stripes on the front (bottom) edge of the platform
    g.fillStyle(0xf2c12e, 1);
    g.fillRect(6, 19, w - 12, 9);
    g.fillStyle(0x26262c, 1);
    for (let x = 6; x + 14 <= w - 6; x += 26) {
      g.fillPoints(
        [
          { x, y: 28 },
          { x: x + 8, y: 19 },
          { x: x + 16, y: 19 },
          { x: x + 8, y: 28 },
        ],
        true
      );
    }
    g.lineStyle(OUT_W, OUTLINE, 1);
    g.strokeRect(6, 5, w - 12, 23);
  },
};

// Road decals (top-down, full road height): DECAL_ART[type](g, w, h).
export const DECAL_ART = {
  // oil: the big irregular dark puddle (overlapping ellipses) as before, now
  // with rainbow sheen bands (blue/violet/green/yellow, low alpha) and a few
  // separate drops next to the puddle.
  oil(g, w, h) {
    const puddle = [
      [w * 0.5, h * 0.5, w * 0.9, h * 0.9],
      [w * 0.3, h * 0.32, w * 0.46, h * 0.38],
      [w * 0.7, h * 0.66, w * 0.5, h * 0.42],
      [w * 0.62, h * 0.24, w * 0.34, h * 0.26],
    ]; // [cx, cy, width, height]
    // comic style: a slightly bigger black outline pass, then the dark fill
    g.fillStyle(0x000000, 1);
    for (const [cx, cy, ew, eh] of puddle) g.fillEllipse(cx, cy, ew + OUT_W, eh + OUT_W);
    g.fillStyle(0x14141c, 1);
    for (const [cx, cy, ew, eh] of puddle) g.fillEllipse(cx, cy, ew, eh);
    // rainbow sheen: long thin bands, low alpha
    const sheen = [
      [0x3f6fbf, w * 0.38, h * 0.4, w * 0.3, h * 0.05],
      [0x7a4fbf, w * 0.58, h * 0.56, w * 0.26, h * 0.045],
      [0x3fae4e, w * 0.44, h * 0.68, w * 0.22, h * 0.04],
      [0xf2c12e, w * 0.66, h * 0.34, w * 0.18, h * 0.035],
    ];
    for (const [color, cx, cy, ew, eh] of sheen) {
      g.fillStyle(color, 0.3);
      g.fillEllipse(cx, cy, ew, eh);
    }
    // separate drops beside the puddle
    const drops = [
      [w * 0.1, h * 0.12, 11],
      [w * 0.9, h * 0.86, 13],
      [w * 0.13, h * 0.88, 9],
      [w * 0.88, h * 0.14, 8],
    ];
    for (const [cx, cy, r] of drops) {
      g.fillStyle(0x000000, 1);
      g.fillEllipse(cx, cy, r * 2 + OUT_W * 0.6, r * 1.4 + OUT_W * 0.6);
      g.fillStyle(0x14141c, 1);
      g.fillEllipse(cx, cy, r * 2, r * 1.4);
      g.fillStyle(0x3f6fbf, 0.5);
      g.fillEllipse(cx - r * 0.3, cy - r * 0.2, r * 0.7, r * 0.4);
    }
  },

  // pothole: a ragged dark hole band across the road - three irregular dark
  // holes in a row from top to bottom, each with a lighter broken-asphalt
  // rim, together covering the road height. UNCHANGED artwork (moved verbatim
  // from BootScene, same seeds -> same picture).
  pothole(g, w, h) {
    const holes = [
      [w * 0.5, h * 0.18, w * 0.7, h * 0.3],
      [w * 0.42, h * 0.52, w * 0.64, h * 0.3],
      [w * 0.56, h * 0.85, w * 0.68, h * 0.28],
    ]; // [cx, cy, width, height]
    const holeSeeds = [101, 202, 303]; // fixed per hole: same picture every load
    for (let hi = 0; hi < holes.length; hi += 1) {
      const [cx, cy, ew, eh] = holes[hi];
      // lighter broken-asphalt rim (overlapping chunks = ragged edge)
      g.fillStyle(0x4a505a, 1);
      g.fillEllipse(cx, cy, ew + OUT_W * 1.6, eh + OUT_W * 1.6);
      g.fillEllipse(cx - ew * 0.34, cy - eh * 0.16, ew * 0.42, eh * 0.44);
      g.fillEllipse(cx + ew * 0.36, cy + eh * 0.2, ew * 0.38, eh * 0.38);
      // the hole itself: dark broken-asphalt grey
      g.fillStyle(0x2a2d33, 1);
      g.fillEllipse(cx, cy, ew, eh);

      // Cracks: jagged black polylines radiating from near the centre towards
      // the edge, like cracked asphalt / cracked glass. Seeded per hole so the
      // texture is deterministic; every point is kept inside the hole ellipse
      // (squared radius <= 0.85) so nothing spills over the rim.
      const rnd = mulberry32(holeSeeds[hi]);
      const a = ew * 0.5;
      const b = eh * 0.5;
      const inside = (x, y) => {
        const dx = (x - cx) / a;
        const dy = (y - cy) / b;
        return dx * dx + dy * dy <= 0.85;
      };
      const drawCrack = (pts, width) => {
        if (pts.length < 2) return;
        g.lineStyle(width, 0x050507, 1);
        g.beginPath();
        g.moveTo(pts[0].x, pts[0].y);
        for (let i = 1; i < pts.length; i += 1) g.lineTo(pts[i].x, pts[i].y);
        g.strokePath();
      };
      const nMain = 4 + Math.floor(rnd() * 2); // 4 or 5 main cracks per hole
      const baseAngle = hi * 0.9 + rnd() * 0.6; // holes crack in different directions
      for (let m = 0; m < nMain; m += 1) {
        // main crack: zig-zag outwards; each segment a slightly different
        // direction. Length is fitted to reach the ellipse edge in this
        // direction, then cut short by the inside() check when it wanders.
        let angle = baseAngle + (m / nMain) * Math.PI * 2 + (rnd() - 0.5) * 0.8;
        const reach =
          1 / Math.sqrt((Math.cos(angle) / a) ** 2 + (Math.sin(angle) / b) ** 2);
        const segs = 4 + Math.floor(rnd() * 3); // 4-6 segments
        const segLen = (reach * (0.75 + rnd() * 0.15)) / segs;
        let x = cx + (rnd() - 0.5) * a * 0.2; // start near the centre
        let y = cy + (rnd() - 0.5) * b * 0.2;
        const pts = [{ x, y }];
        for (let s = 0; s < segs; s += 1) {
          angle += (rnd() - 0.5) * 0.9; // zig-zag
          let nx = x + Math.cos(angle) * segLen;
          let ny = y + Math.sin(angle) * segLen;
          if (!inside(nx, ny)) {
            // too close to the edge: try a half step once, then stop
            nx = x + Math.cos(angle) * segLen * 0.5;
            ny = y + Math.sin(angle) * segLen * 0.5;
            if (!inside(nx, ny)) break;
          }
          x = nx;
          y = ny;
          pts.push({ x, y });
        }
        const mid = Math.floor(pts.length / 2);
        drawCrack(pts.slice(0, mid + 1), 2.2 * S); // thick inner half ...
        drawCrack(pts.slice(mid), 1.2 * S); // ... thin outer half
        // side branches: 2-4 short jagged splits off the main crack
        if (pts.length >= 2) {
          const nBranch = 3 + Math.floor(rnd() * 3);
          for (let br = 0; br < nBranch; br += 1) {
            const from = pts[1 + Math.floor(rnd() * (pts.length - 1))];
            let bAngle = angle + (rnd() < 0.5 ? -1 : 1) * (0.6 + rnd() * 0.7);
            let bx = from.x;
            let by = from.y;
            const bPts = [{ x: bx, y: by }];
            const bSegs = 2 + Math.floor(rnd() * 3);
            const bLen = segLen * (0.5 + rnd() * 0.4);
            for (let s = 0; s < bSegs; s += 1) {
              bAngle += (rnd() - 0.5) * 0.8;
              const nx = bx + Math.cos(bAngle) * bLen;
              const ny = by + Math.sin(bAngle) * bLen;
              if (!inside(nx, ny)) break;
              bx = nx;
              by = ny;
              bPts.push({ x: bx, y: ny });
            }
            drawCrack(bPts, 0.9 * S);
          }
        }
      }
    }
  },

  // nails: a spike strip lying across the road - dark rubber band with
  // yellow/black hazard-striped edges and two rows of shiny spikes, each with
  // a white highlight on its left face.
  nails(g, w, h) {
    const edge = 16; // hazard stripe band width
    g.fillStyle(0x26262c, 1); // rubber band
    g.fillRect(0, 0, w, h);
    // hazard stripes on both edges
    for (const x0 of [0, w - edge]) {
      g.fillStyle(0xf2c12e, 1);
      g.fillRect(x0, 0, edge, h);
      g.fillStyle(0x26262c, 1);
      for (let y = 0; y + 22 <= h; y += 32) {
        g.fillPoints(
          [
            { x: x0, y: y + 8 },
            { x: x0 + edge, y },
            { x: x0 + edge, y: y + 14 },
            { x: x0, y: y + 22 },
          ],
          true
        );
      }
    }
    g.lineStyle(OUT_W, OUTLINE, 1);
    g.strokeRect(OUT_W / 2, OUT_W / 2, w - OUT_W, h - OUT_W);
    // rows of shiny spikes (triangles), staggered per column
    const cols = [w * 0.36, w * 0.64];
    const rows = Math.max(4, Math.round(h / (18 * S)));
    const s = 4 * S; // spike size
    const span = h - 2.4 * s;
    for (let c = 0; c < cols.length; c += 1) {
      const x = cols[c];
      for (let r = 0; r < rows; r += 1) {
        const y = 1.2 * s + ((r + (c % 2) * 0.5) / (rows - 0.5)) * span;
        g.fillStyle(0xdfe3ea, 1);
        g.fillTriangle(x - s, y + s, x + s, y + s, x, y - s);
        g.lineStyle(OUT_W * 0.5, OUTLINE, 1);
        g.strokeTriangle(x - s, y + s, x + s, y + s, x, y - s);
        // white highlight on the left face
        g.fillStyle(0xffffff, 0.9);
        g.fillTriangle(x - s * 0.5, y + s * 0.4, x, y - s * 0.6, x, y + s * 0.4);
      }
    }
  },

  // clamp: a heavy chain lying across the road from top to bottom -
  // alternating oval links in steel grey with dark outlines, centred in the
  // texture width, each link with a lighter highlight arc on its top-left.
  clamp(g, w, h) {
    const cx = w / 2;
    const links = 11;
    const pitch = (h * 0.9) / links;
    for (let i = 0; i <= links; i += 1) {
      const cy = h * 0.05 + i * pitch;
      // even links look wide (lying flat), odd links narrow (seen edge-on)
      const ew = i % 2 === 0 ? w * 0.68 : w * 0.3;
      const eh = i % 2 === 0 ? pitch * 1.2 : pitch * 0.75;
      g.lineStyle(OUT_W, OUTLINE, 1);
      g.strokeEllipse(cx, cy, ew, eh);
      g.lineStyle(OUT_W * 0.55, 0x9aa0aa, 1);
      g.strokeEllipse(cx, cy, ew - OUT_W * 0.5, eh - OUT_W * 0.5);
      // lighter highlight arc on the top-left of the link
      g.fillStyle(0xdfe3ea, 0.85);
      const hr = Math.min(ew, eh) / 2 - OUT_W * 0.4;
      for (let k = 0; k < 4; k += 1) {
        const a = Math.PI * (1.05 + k * 0.16);
        g.fillCircle(cx + Math.cos(a) * (ew / 2 - OUT_W * 0.5), cy + Math.sin(a) * Math.max(2, hr * 0.6), 2.2);
      }
    }
  },
};

// Flag pennant colours per skijump variant (the flag textures are drawn white
// and tinted at runtime - per-variant colour, NOT a time-of-day tint).
export const SKIJUMP_FLAG_COLORS = [0xd93a2b, 0x2f6fd6, 0x3fae4e];