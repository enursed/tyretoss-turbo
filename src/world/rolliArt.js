// rolliArt.js: comic-style artwork for Rolli (the tyre character), his faces,
// the gloss highlight and the new launcher parts. Pure drawing functions for a
// Phaser.Graphics - no Phaser is imported, so the tests can run them against a
// fake recording Graphics (same pattern as src/world/objectArt.js).
//
// Comic style: bold outline OUTLINE with width OUT_W, flat colours with one
// lighter and one darker shade. Launcher parts are drawn at 3x (S) and shown
// at 1/3 scale, like the track objects.

const OUTLINE = 0x1a1a1a; // the bold comic outline colour
const S = 3; // textures are drawn at 3x and displayed at 1/3 scale
const OUT_W = 3 * S; // 3 px dark stroke on screen

// Colour helpers: f in 0..1 (same as objectArt.js).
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

// Polyline along an arc (squash-aware), started with moveTo. Using lineTo
// segments instead of Graphics.arc keeps the path inside squashed shapes and
// inside the texture bounds.
function arcPoints(g, cx, cy, r, a0, a1, squash = 1, steps = 10) {
  for (let i = 0; i <= steps; i += 1) {
    const a = a0 + ((a1 - a0) * i) / steps;
    const px = cx + Math.cos(a) * r;
    const py = cy + Math.sin(a) * r * squash;
    if (i === 0) g.moveTo(px, py);
    else g.lineTo(px, py);
  }
}

// ---------------------------------------------------------------- the tyre

// The tyre: dark rubber with a tread band, sidewall with "white letters",
// silver/coloured rim with 5 tapered spokes, lug nuts and a hub cap.
// squash < 1 squashes everything vertically (flat comic look / flat tyre).
// rimColor tints the rim (one colour per retread star, CONFIG.PRESTIGE_RIM_COLORS).
export function drawTyre(g, w, h, squash, rimColor = 0xc9ccd4) {
  const cx = w / 2;
  const cy = h / 2;
  const rOut = w / 2 - OUT_W; // outer radius, outline stays inside the texture
  const rTread = rOut * 0.82; // outer ~18 % of the radius is the tread band
  const rRim = rOut * 0.52;
  const px = (r, a) => cx + Math.cos(a) * r;
  const py = (r, a) => cy + Math.sin(a) * r * squash;

  // rubber disc: sidewall colour, then the darker tread band on top
  g.fillStyle(0x26262a, 1);
  g.fillEllipse(cx, cy, rOut * 2, rOut * 2 * squash);
  g.fillStyle(0x161618, 1);
  g.fillEllipse(cx, cy, rTread * 2, rTread * 2 * squash);

  // tread notches: 16 radial cuts into the outer edge, alternating long/short
  // so the rotation is easy to see
  g.lineStyle(2.4 * S, 0x070708, 1);
  for (let i = 0; i < 16; i += 1) {
    const a = (i / 16) * Math.PI * 2;
    const len = i % 2 === 0 ? rOut * 0.16 : rOut * 0.09;
    g.lineBetween(px(rOut, a), py(rOut, a), px(rOut - len, a), py(rOut - len, a));
  }

  // "white letters": two short white arcs on the sidewall, opposite each other
  // (~40 degrees each). They are drawn at fixed angles, so they turn with the
  // tyre when it rotates.
  const rLetter = (rTread + rRim) / 2;
  const letterSpan = (40 * Math.PI) / 180;
  g.lineStyle(3 * S, 0xe8e8e8, 1);
  for (const base of [Math.PI * 0.25, Math.PI * 1.25]) {
    g.beginPath();
    arcPoints(g, cx, cy, rLetter, base, base + letterSpan, squash, 6);
    g.strokePath();
  }

  // rim
  g.fillStyle(rimColor, 1);
  g.fillEllipse(cx, cy, rRim * 2, rRim * 2 * squash);
  // darker inner ring near the rim edge
  g.lineStyle(rRim * 0.16, darken(rimColor, 0.3), 1);
  g.strokeEllipse(cx, cy, rRim * 1.7, rRim * 1.7 * squash);

  // 5 tapered spokes as polygons (narrow at the hub, wide at the rim)
  const rHub = rRim * 0.24;
  const rSpoke = rRim * 0.78;
  for (let i = 0; i < 5; i += 1) {
    const a = (i / 5) * Math.PI * 2 - Math.PI / 2;
    const nx = -Math.sin(a);
    const ny = Math.cos(a) * squash; // perpendicular direction (squashed)
    const wHub = rRim * 0.09;
    const wTip = rRim * 0.2;
    const pts = [
      { x: px(rHub, a) + nx * wHub, y: py(rHub, a) + ny * wHub },
      { x: px(rSpoke, a) + nx * wTip, y: py(rSpoke, a) + ny * wTip },
      { x: px(rSpoke, a) - nx * wTip, y: py(rSpoke, a) - ny * wTip },
      { x: px(rHub, a) - nx * wHub, y: py(rHub, a) - ny * wHub },
    ];
    g.fillStyle(lighten(rimColor, 0.25), 1);
    g.fillPoints(pts, true);
    g.lineStyle(1.6, darken(rimColor, 0.45), 1); // dark edge
    g.strokePoints(pts, true);
  }

  // 5 lug nuts between the spokes, near the hub
  for (let i = 0; i < 5; i += 1) {
    const a = ((i + 0.5) / 5) * Math.PI * 2 - Math.PI / 2;
    g.fillStyle(0x4a505a, 1);
    g.fillCircle(px(rRim * 0.45, a), py(rRim * 0.45, a), rRim * 0.08);
  }

  // hub cap with a small highlight
  g.fillStyle(lighten(rimColor, 0.15), 1);
  g.fillCircle(cx, cy, rRim * 0.22);
  g.lineStyle(1.6, OUTLINE, 1);
  g.strokeCircle(cx, cy, rRim * 0.22);
  g.fillStyle(lighten(rimColor, 0.55), 1);
  g.fillCircle(cx - rRim * 0.07, cy - rRim * 0.08 * squash, rRim * 0.07);

  // rim outline, then the bold outer outline
  g.lineStyle(OUT_W * 0.5, OUTLINE, 1);
  g.strokeEllipse(cx, cy, rRim * 2, rRim * 2 * squash);
  g.lineStyle(OUT_W, OUTLINE, 1);
  g.strokeEllipse(cx, cy, rOut * 2, rOut * 2 * squash);
}

// The gloss: a soft white highlight at the upper left of the tyre, drawn into
// its own texture 'tyreGloss' that does NOT rotate (light always from the
// upper left).
export function drawGloss(g, w, h) {
  const cx = w / 2;
  const cy = h / 2;
  const r = (w / 2 - OUT_W) * 0.82;
  // crescent: a thick soft white arc in the upper-left quadrant
  g.lineStyle(w * 0.085, 0xffffff, 0.28);
  g.beginPath();
  arcPoints(g, cx, cy, r, Math.PI * 1.02, Math.PI * 1.42, 1, 10);
  g.strokePath();
  // smaller, brighter spot
  g.fillStyle(0xffffff, 0.45);
  g.fillCircle(cx - r * 0.62, cy - r * 0.52, w * 0.05);
}

// ---------------------------------------------------------------- the face

export const FACE_MOODS = [
  'happy',
  'blink',
  'excited',
  'focused',
  'joy',
  'scared',
  'sad',
  'dizzy',
];

// Placement for a 120 px tyre (centre 60/60, outer radius ~54). The face
// textures are 120 x 120 and transparent except for eyes and mouth; bold and
// simple so they stay readable at 48 px on screen.
// Exported so tests/shadesArt.test.js can check that the sunglasses cover
// the eyes and stay above the mouth.
export const EYE_Y = 50;
export const EYE_L = 45; // 60 - 15
export const EYE_R = 75; // 60 + 15
export const MOUTH_Y = 74;
const DARK = 0x14141c; // "dark inside" for open mouths / pupils

function eyeWhite(g, x, rx, ry) {
  g.fillStyle(0xffffff, 1);
  g.fillEllipse(x, EYE_Y, rx * 2, ry * 2);
  g.lineStyle(3, OUTLINE, 1);
  g.strokeEllipse(x, EYE_Y, rx * 2, ry * 2);
}

function pupil(g, x, y, r = 4.5) {
  g.fillStyle(0x14141c, 1);
  g.fillCircle(x, y, r);
  g.fillStyle(0xffffff, 1); // tiny catchlight
  g.fillCircle(x - r * 0.35, y - r * 0.4, r * 0.3);
}

// Mouth lines sit where rim and dark rubber meet: stroke them twice, a light
// halo first, so they read on both.
const LIP = 0xf2efe8;
function lipLine(g, width, path) {
  g.lineStyle(width + 3, LIP, 1);
  g.beginPath();
  path();
  g.strokePath();
  g.lineStyle(width, OUTLINE, 1);
  g.beginPath();
  path();
  g.strokePath();
}

function smileMouth(g) {
  lipLine(g, 4, () => arcPoints(g, 60, MOUTH_Y - 4, 9, Math.PI * 0.15, Math.PI * 0.85, 1, 8));
  g.fillStyle(0xe87a8a, 1); // small pink tongue
  g.fillEllipse(60, MOUTH_Y + 4, 9, 5);
}

function wavyMouth(g, x0, x1, yBase, amp, phase, steps = 12) {
  lipLine(g, 3.5, () => {
    for (let i = 0; i <= steps; i += 1) {
      const x = x0 + ((x1 - x0) * i) / steps;
      const y = yBase + Math.sin(phase + (i / steps) * Math.PI * 2.5) * amp;
      if (i === 0) g.moveTo(x, y);
      else g.lineTo(x, y);
    }
  });
}

// The face is drawn in a 120 px layout around (60, 56) and blown up by
// FACE_SCALE so it stays readable on the 48 px tyre (eyes ~10 px on screen).
export const FACE_SCALE = 1.4;
export const FACE_CX = 60;
export const FACE_CY = 56;

// Graphics proxy that scales every coordinate and size around the face centre.
function scaledFace(g, k) {
  const X = (x) => FACE_CX + (x - FACE_CX) * k;
  const Y = (y) => FACE_CY + (y - FACE_CY) * k;
  const R = (r) => (typeof r === 'number' ? r * k : Object.fromEntries(Object.entries(r).map(([n, v]) => [n, v * k])));
  return {
    fillStyle: (c, a) => g.fillStyle(c, a),
    lineStyle: (wd, c, a) => g.lineStyle(wd * k, c, a),
    beginPath: () => g.beginPath(),
    strokePath: () => g.strokePath(),
    fillPath: () => g.fillPath(),
    moveTo: (x, y) => g.moveTo(X(x), Y(y)),
    lineTo: (x, y) => g.lineTo(X(x), Y(y)),
    fillCircle: (x, y, r) => g.fillCircle(X(x), Y(y), r * k),
    strokeCircle: (x, y, r) => g.strokeCircle(X(x), Y(y), r * k),
    fillEllipse: (x, y, ew, eh) => g.fillEllipse(X(x), Y(y), ew * k, eh * k),
    strokeEllipse: (x, y, ew, eh) => g.strokeEllipse(X(x), Y(y), ew * k, eh * k),
    lineBetween: (x1, y1, x2, y2) => g.lineBetween(X(x1), Y(y1), X(x2), Y(y2)),
    fillRoundedRect: (x, y, rw, rh, r) => g.fillRoundedRect(X(x), Y(y), rw * k, rh * k, R(r)),
    strokeRoundedRect: (x, y, rw, rh, r) => g.strokeRoundedRect(X(x), Y(y), rw * k, rh * k, R(r)),
  };
}

export function drawFace(graphics, w, h, mood) {
  const g = scaledFace(graphics, FACE_SCALE);
  switch (mood) {
    case 'happy':
      eyeWhite(g, EYE_L, 9, 11);
      eyeWhite(g, EYE_R, 9, 11);
      pupil(g, EYE_L, EYE_Y);
      pupil(g, EYE_R, EYE_Y);
      smileMouth(g);
      break;

    case 'blink':
      // eyes as two curved closed lines
      for (const ex of [EYE_L, EYE_R]) {
        lipLine(g, 3.5, () => arcPoints(g, ex, EYE_Y - 2, 7, Math.PI * 0.1, Math.PI * 0.9, 1, 8));
      }
      smileMouth(g);
      break;

    case 'excited':
      eyeWhite(g, EYE_L, 11, 13); // bigger eyes
      eyeWhite(g, EYE_R, 11, 13);
      pupil(g, EYE_L + 3, EYE_Y - 3.5); // looking up-right
      pupil(g, EYE_R + 3, EYE_Y - 3.5);
      // open "O" mouth with dark inside
      g.fillStyle(LIP, 1);
      g.fillEllipse(60, MOUTH_Y + 2, 19, 23);
      g.fillStyle(DARK, 1);
      g.fillEllipse(60, MOUTH_Y + 2, 13, 17);
      g.lineStyle(3, OUTLINE, 1);
      g.strokeEllipse(60, MOUTH_Y + 2, 13, 17);
      break;

    case 'focused':
      eyeWhite(g, EYE_L, 9, 11);
      eyeWhite(g, EYE_R, 9, 11);
      pupil(g, EYE_L + 4, EYE_Y); // pupils to the right
      pupil(g, EYE_R + 4, EYE_Y);
      // flat top lid line (slightly narrowed eyes)
      g.lineStyle(3, OUTLINE, 1);
      g.lineBetween(EYE_L - 9, EYE_Y - 4, EYE_L + 9, EYE_Y - 4);
      g.lineBetween(EYE_R - 9, EYE_Y - 4, EYE_R + 9, EYE_Y - 4);
      // small straight mouth
      lipLine(g, 3.5, () => {
        g.moveTo(52, MOUTH_Y + 2);
        g.lineTo(68, MOUTH_Y + 2);
      });
      break;

    case 'joy':
      // eyes as happy upside-down arcs (^ ^)
      for (const ex of [EYE_L, EYE_R]) {
        lipLine(g, 3.5, () => arcPoints(g, ex, EYE_Y + 4, 8, Math.PI * 1.1, Math.PI * 1.9, 1, 8));
      }
      // big open laughing mouth (D shape, dark inside, pink tongue)
      g.fillStyle(LIP, 1);
      g.fillRoundedRect(43, MOUTH_Y - 9, 34, 24, { tl: 2, tr: 2, bl: 16, br: 16 });
      g.fillStyle(DARK, 1);
      g.fillRoundedRect(46, MOUTH_Y - 6, 28, 18, { tl: 0, tr: 0, bl: 13, br: 13 });
      g.lineStyle(3, OUTLINE, 1);
      g.strokeRoundedRect(46, MOUTH_Y - 6, 28, 18, { tl: 0, tr: 0, bl: 13, br: 13 });
      g.fillStyle(0xe87a8a, 1);
      g.fillEllipse(60, MOUTH_Y + 9, 14, 7);
      break;

    case 'scared':
      eyeWhite(g, EYE_L, 10, 12); // big eyes ...
      eyeWhite(g, EYE_R, 10, 12);
      pupil(g, EYE_L, EYE_Y + 1, 3); // ... with small pupils
      pupil(g, EYE_R, EYE_Y + 1, 3);
      // raised slanted eyebrows (worried: inner ends up)
      g.lineStyle(3.5, OUTLINE, 1);
      g.lineBetween(36, 39, 52, 33);
      g.lineBetween(84, 39, 68, 33);
      // wavy open mouth
      wavyMouth(g, 48, 72, MOUTH_Y + 2, 3, 0);
      break;

    case 'sad':
      eyeWhite(g, EYE_L, 9, 11);
      eyeWhite(g, EYE_R, 9, 11);
      pupil(g, EYE_L, EYE_Y + 3.5); // pupils down
      pupil(g, EYE_R, EYE_Y + 3.5);
      // half-closed eyes: drooping lid, angled down towards the outside
      g.lineStyle(3, OUTLINE, 1);
      g.lineBetween(EYE_L - 9, EYE_Y - 3, EYE_L + 9, EYE_Y - 1);
      g.lineBetween(EYE_R + 9, EYE_Y - 3, EYE_R - 9, EYE_Y - 1);
      // frown arc
      lipLine(g, 4, () => arcPoints(g, 60, MOUTH_Y + 12, 10, Math.PI * 1.15, Math.PI * 1.85, 1, 8));
      // one small blue tear under the left eye
      g.fillStyle(0x5ab4ff, 1);
      g.fillEllipse(EYE_L, EYE_Y + 17, 5, 7);
      break;

    case 'dizzy':
      // eyes as two dark "x x" on white, so they read on the dark rubber
      for (const ex of [EYE_L, EYE_R]) eyeWhite(g, ex, 9, 10);
      g.lineStyle(3.5, 0x26262c, 1);
      for (const ex of [EYE_L, EYE_R]) {
        g.lineBetween(ex - 6, EYE_Y - 6, ex + 6, EYE_Y + 6);
        g.lineBetween(ex + 6, EYE_Y - 6, ex - 6, EYE_Y + 6);
      }
      // wobbly sine mouth
      wavyMouth(g, 47, 73, MOUTH_Y, 3.5, 1.3);
      break;

    default:
      break; // unknown moods draw nothing (transparent texture)
  }
}

// ------------------------------------------------------- launcher parts
// All drawn at 3x (w/h are the 3x texture sizes), shown at 1/3 scale.

// 'launcherBase' (66 x 18 at 1x): steel base plate with yellow/black hazard
// stripes on its front face, two bolts, darker bottom edge.
export function drawLauncherBase(g, w, h) {
  const steel = 0x8a9099;
  const i = OUT_W / 2; // keep the outline inside the texture
  const topY = 4;
  const stripeY = h - 18; // hazard stripe band on the front face
  // steel plate
  g.fillStyle(steel, 1);
  g.fillRect(i, topY, w - 2 * i, stripeY - topY);
  g.fillStyle(lighten(steel, 0.3), 1); // lighter top edge
  g.fillRect(i, topY, w - 2 * i, 5);
  // yellow/black hazard stripes
  g.fillStyle(0xf2c12e, 1);
  g.fillRect(i, stripeY, w - 2 * i, 9);
  g.fillStyle(0x26262c, 1);
  for (let sx = i; sx + 16 <= w - i; sx += 24) {
    g.fillPoints(
      [
        { x: sx, y: stripeY + 9 },
        { x: sx + 8, y: stripeY },
        { x: sx + 16, y: stripeY },
        { x: sx + 8, y: stripeY + 9 },
      ],
      true
    );
  }
  // darker bottom edge
  g.fillStyle(darken(steel, 0.35), 1);
  g.fillRect(i, stripeY + 9, w - 2 * i, h - i - (stripeY + 9));
  g.lineStyle(OUT_W, OUTLINE, 1);
  g.strokeRect(i, topY, w - 2 * i, h - i - topY);
  // two bolts
  for (const bx of [w * 0.25, w * 0.75]) {
    g.fillStyle(0x2c313a, 1);
    g.fillCircle(bx, topY + 8, 4);
    g.fillStyle(0x9aa0aa, 1);
    g.fillCircle(bx - 1, topY + 7, 1.4);
  }
}

// 'launcherMast' (18 x 24 at 1x): seamlessly repeating vertically - two steel
// rails with a lighter left edge and one diagonal cross brace per tile in red.
// The brace spans the FULL tile height (corner to corner), so its ends sit
// exactly on the tile edges and meet the next tile without a gap.
export function drawLauncherMast(g, w, h) {
  const rail = 0x6a707a;
  const railW = 12;
  const i = OUT_W / 2;
  for (const rx of [i, w - i - railW]) {
    g.fillStyle(rail, 1);
    g.fillRect(rx, 0, railW, h);
    g.fillStyle(lighten(rail, 0.3), 1); // lighter left edge
    g.fillRect(rx, 0, 3, h);
    g.lineStyle(OUT_W * 0.5, OUTLINE, 1);
    g.strokeRect(rx, 0, railW, h);
  }
  // diagonal cross brace
  const brace = 0xd93a2b;
  g.lineStyle(7, brace, 1);
  g.lineBetween(i + railW, 0, w - i - railW, h);
  g.lineStyle(2, darken(brace, 0.35), 1); // darker edge
  g.lineBetween(i + railW + 1.5, 0, w - i - railW + 1.5, h);
}

// 'launcherTop' (60 x 24 at 1x): the cradle - a U-shaped steel holder whose
// inner curve fits the tyre bottom (tyre radius on screen 24 px, so the U's
// inner radius is ~25 px at 1x = 75 px at 3x), two black rubber pads, a small
// pressure gauge on the right arm, red paint on the arms, and the dark rubber
// band wraps where the slingshot bands are tied.

// Where the slingshot bands anchor on the cradle arms (texture pixels of the
// 180 x 72 'launcherTop' texture at 3x): the centre of each red arm stub.
// rolli.js converts these to screen px with its TEX_SCALE.
export const CRADLE_TIP_L = { x: 12, y: 11 };
export const CRADLE_TIP_R = { x: 168, y: 11 };

const BAND_RUBBER = 0x2a2a30; // dark rubber of the tied band wraps
export function drawLauncherTop(g, w, h) {
  const steel = 0x8a9099;
  const red = 0xd93a2b;
  const cx = w / 2;
  const cyU = -14; // U centre: slightly above the texture, arms reach the top
  const rIn = 75; // inner radius (~25 px on screen)
  const wall = 13;
  const rOut = rIn + wall;
  // The U is built from polylines (all points stay inside the texture): outer
  // arc left->right along the bottom, inner arc back, closed.
  const a0 = 0.17; // first/last angle: where the arms leave the top edge
  const outer = [];
  const inner = [];
  const steps = 16;
  for (let s = 0; s <= steps; s += 1) {
    const a = a0 + ((Math.PI - 2 * a0) * s) / steps;
    outer.push({ x: cx + Math.cos(a) * rOut, y: cyU + Math.sin(a) * rOut });
    inner.push({ x: cx + Math.cos(a) * rIn, y: cyU + Math.sin(a) * rIn });
  }
  // steel bowl
  g.fillStyle(steel, 1);
  g.fillPoints([...outer, ...inner.slice().reverse()], true);
  // lighter top edge along the inner curve (sun from the upper left)
  g.lineStyle(3, lighten(steel, 0.35), 1);
  g.beginPath();
  for (let s = 0; s < inner.length; s += 1) {
    if (s === 0) g.moveTo(inner[s].x, inner[s].y);
    else g.lineTo(inner[s].x, inner[s].y);
  }
  g.strokePath();
  // darker bottom edge
  g.lineStyle(3, darken(steel, 0.3), 1);
  g.beginPath();
  for (let s = 0; s < outer.length; s += 1) {
    if (s === 0) g.moveTo(outer[s].x, outer[s].y);
    else g.lineTo(outer[s].x, outer[s].y);
  }
  g.strokePath();
  // outline of the whole U
  g.lineStyle(OUT_W * 0.6, OUTLINE, 1);
  g.strokePoints([...outer, ...inner.slice().reverse()], true);
  // two black rubber pads on the U (at ~60 and ~120 degrees on the inner curve)
  for (const a of [Math.PI / 3, (2 * Math.PI) / 3]) {
    g.fillStyle(0x26262c, 1);
    g.fillEllipse(cx + Math.cos(a) * (rIn - 5), cyU + Math.sin(a) * (rIn - 5), 18, 10);
  }
  // red paint on the arms (short vertical stubs at the top corners), drawn
  // around the exported tip centres so the band anchors and the art cannot
  // drift apart
  for (const tip of [CRADLE_TIP_L, CRADLE_TIP_R]) {
    const ax = tip.x - 8;
    g.fillStyle(red, 1);
    g.fillRect(ax, tip.y - 11, 16, 22);
    g.fillStyle(lighten(red, 0.3), 1); // lighter left edge
    g.fillRect(ax, tip.y - 11, 3, 22);
    g.lineStyle(OUT_W * 0.5, OUTLINE, 1);
    g.strokeRect(ax, tip.y - 11, 16, 22);
  }
  // dark rubber band wraps tied around both arm stubs (the slingshot bands
  // are anchored here); drawn after the stubs but before the gauge so the
  // gauge stays visible
  for (const tip of [CRADLE_TIP_L, CRADLE_TIP_R]) {
    for (const wy of [tip.y - 8, tip.y + 2]) {
      g.fillStyle(BAND_RUBBER, 1);
      g.fillRoundedRect(tip.x - 10, wy, 20, 6, 2);
      g.lineStyle(OUT_W * 0.4, OUTLINE, 1);
      g.strokeRoundedRect(tip.x - 10, wy, 20, 6, 2);
    }
  }
  // small pressure gauge on the right arm: white face, red needle
  const gx = w - 26;
  const gy = 14;
  g.fillStyle(0xf2f2f2, 1);
  g.fillCircle(gx, gy, 11);
  g.lineStyle(4, OUTLINE, 1);
  g.strokeCircle(gx, gy, 11);
  g.lineStyle(2.4, red, 1);
  g.lineBetween(gx, gy, gx + 6, gy - 6);
  g.fillStyle(0x26262c, 1);
  g.fillCircle(gx, gy, 2);
}

// The sunglasses Rolli wears once the workshop item "shades" is bought
// (level >= 1). Transparent 120 x 120 like the face textures, drawn in the
// same face layout and scaled the same way, so src/world/rolli.js can stack
// it directly on top of the face. One wide black wraparound visor: covers
// even the biggest excited eyes (EYE_Y +/- 13) and stays clearly above the
// mouth (MOUTH_Y). The lower edge dips down at the outer ends, a small notch
// rises at the nose.
const SHADES_GLASS = 0x1c2433; // blue-black lens colour
export function drawShades(graphics, w, h) {
  const g = scaledFace(graphics, FACE_SCALE);
  const top = EYE_Y - 14; // covers the excited eyes (EYE_Y - 13) with margin
  const botMid = EYE_Y + 5; // bottom edge in the middle (above the nose notch)
  const botOut = EYE_Y + 14; // outer ends curve down (still above MOUTH_Y)
  // Wraparound visor outline, clockwise from the top-left corner. Face
  // coordinates, mirrored around x = 60.
  const pts = [
    [EYE_L - 14, top], // top-left
    [EYE_R + 14, top], // top-right
    [EYE_R + 16, EYE_Y - 5], // right temple flares out
    [EYE_R + 15, EYE_Y + 4],
    [EYE_R + 9, botOut - 2], // outer end curves down
    [EYE_R + 1, botOut],
    [EYE_R - 8, botMid + 3], // bottom edge rises towards the nose
    [64, botMid],
    [60, botMid - 4], // small nose notch pointing up
    [56, botMid],
    [EYE_L + 8, botMid + 3],
    [EYE_L - 1, botOut],
    [EYE_L - 9, botOut - 2], // left outer end curves down
    [EYE_L - 15, EYE_Y + 4],
    [EYE_L - 16, EYE_Y - 5],
  ];
  // Blue-black glass, so the visor reads as glass on the black rubber.
  g.fillStyle(SHADES_GLASS, 1);
  g.beginPath();
  pts.forEach(([x, y], i) => (i === 0 ? g.moveTo(x, y) : g.lineTo(x, y)));
  g.lineTo(pts[0][0], pts[0][1]); // close the outline (strokePath does not)
  g.fillPath();
  // Light halo first, then the dark outline - like the mouth lines (LIP), so
  // the black visor stands out against the black tyre.
  g.lineStyle(6, LIP, 1);
  g.strokePath();
  g.lineStyle(3, OUTLINE, 1);
  g.strokePath();
  // Two diagonal reflection stripes across the visor (steel blue).
  g.lineStyle(4, 0x5a6a80, 1);
  g.lineBetween(EYE_L - 8, EYE_Y + 1, EYE_L + 4, EYE_Y - 11);
  g.lineBetween(EYE_L - 2, EYE_Y + 3, EYE_L + 10, EYE_Y - 9);
  // Tiny white glint on the upper left of the left lens.
  g.fillStyle(0xffffff, 1);
  g.fillCircle(EYE_L - 9, EYE_Y - 11, 2);
}