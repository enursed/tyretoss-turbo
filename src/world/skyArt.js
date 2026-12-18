// Sky textures (all drawn with Phaser Graphics, no image files): the three
// cloud layers, birds, hot-air balloons, plane + banner, zeppelin, shooting
// star and the aurora curtains. Called once from BootScene.buildTextures()
// with BootScene's makeTexture / makeParallaxTexture helpers, so this module
// never imports Phaser or the scene.

import { mulberry32 } from '../random.js';

const OUTLINE = 0x1a1a1a; // the bold comic outline colour

// ------------------------------------------------------------------- clouds

// One cloud: a flat-bottomed body (stadium shape), fluffy circles on top, a
// light blue-grey shade on the lower third and a brighter highlight on top.
// The layout is generated first so a cloud drawn twice (seamless tiling)
// looks identical.
function makeCloudLayout(rnd, w, hFactor) {
  const h = w * hFactor;
  const n = 3 + Math.floor(rnd() * 3); // 3-5 puffs
  const puffs = [];
  for (let i = 0; i < n; i++) {
    const t = n === 1 ? 0.5 : i / (n - 1);
    puffs.push({ dx: -w * 0.32 + t * w * 0.64, r: h * (0.3 + rnd() * 0.35) });
  }
  return { h, puffs };
}

function drawCloud(g, cx, cy, w, layout) {
  const h = layout.h;
  // Shade first, offset downwards: peeks out as a band on the lower third.
  g.fillStyle(0xdfe8f0, 1);
  g.fillRoundedRect(cx - w / 2, cy - h / 2 + h * 0.3, w, h, h / 2);
  // White body (straight top and bottom edges, rounded ends).
  g.fillStyle(0xf7fafc, 1);
  g.fillRoundedRect(cx - w / 2, cy - h / 2, w, h, h / 2);
  // Fluffy top.
  for (const p of layout.puffs) {
    g.fillStyle(0xf7fafc, 1);
    g.fillCircle(cx + p.dx, cy - h * 0.28 - p.r * 0.35, p.r);
  }
  // Highlight.
  g.fillStyle(0xffffff, 1);
  g.fillCircle(cx - w * 0.1, cy - h * 0.55, h * 0.3);
}

// Draw a cloud, plus a wrapped copy when it crosses a tile edge, so the
// texture tiles seamlessly horizontally.
function cloudWrapped(g, cx, cy, w, tileW, layout) {
  drawCloud(g, cx, cy, w, layout);
  const reach = w / 2 + w * 0.15; // puffs stay inside the body width
  if (cx - reach < 0) drawCloud(g, cx + tileW, cy, w, layout);
  if (cx + reach > tileW) drawCloud(g, cx - tileW, cy, w, layout);
}

// Vertical extent of a cloud around its centre (worst case over the puff
// sizes): puffs on top, the shade band at the bottom.
function cloudReach(layout) {
  let maxR = 0;
  for (const p of layout.puffs) maxR = Math.max(maxR, p.r);
  return { top: layout.h * 0.28 + maxR * 1.35, bottom: layout.h * 0.8 };
}

// One cloud layer: n clouds of the given width range, kept inside the tile
// vertically (away from the transparent top row and the bottom bleed band).
function cloudLayer(makeParallaxTexture, scene, key, w, h, n, wMin, wMax, hFactor, yMin, yMax, seed) {
  const rnd = mulberry32(seed);
  makeParallaxTexture(scene, key, w, h, (g, tw, th) => {
    for (let i = 0; i < n; i++) {
      const cw = wMin + rnd() * (wMax - wMin);
      const layout = makeCloudLayout(rnd, cw, hFactor);
      const reach = cloudReach(layout);
      const cx = rnd() * w;
      // Keep the whole cloud (puffs and shade) inside the tile: the random
      // height comes from yMin..yMax, the tile edges always win.
      const lo = reach.top + 6;
      const hi = th - reach.bottom - 6;
      const cy = Math.min(Math.max(rnd() * (yMax - yMin) + yMin, lo), hi);
      cloudWrapped(g, cx, cy, cw, tw, layout);
    }
  });
}

// ------------------------------------------------------------------- birds

// Gull-like silhouette flying left: a small body with long, bent wings,
// so it reads as a flying bird even at 40 px. wingPhase 0 = wings up (a
// wide "V"), 1 = wings down (a flat "^"); the two frames are the flap.
function drawBird(g, wingPhase) {
  const BODY = 0x2a2e36;
  const up = wingPhase === 0;
  // Wings: shoulder -> elbow -> tip and back, one per side. The front
  // (left) wing is slightly shorter than the back one.
  const wing = (pts) => g.fillPoints(pts.map(([x, y]) => ({ x, y })), true);
  g.fillStyle(BODY, 1);
  if (up) {
    wing([[17, 12], [11, 5], [3, 2], [10, 8], [15, 15]]);
    wing([[22, 12], [28, 4], [37, 1], [29, 8], [25, 15]]);
  } else {
    wing([[17, 14], [11, 19], [4, 22], [11, 16], [15, 13]]);
    wing([[22, 14], [28, 20], [37, 22], [29, 15], [25, 13]]);
  }
  g.fillEllipse(20, 14, 15, 6); // body
  g.fillCircle(12.5, 13, 3.2); // head
  g.fillTriangle(10, 12, 6, 13.5, 10, 14.5); // beak
  g.fillTriangle(26, 13, 32, 11.5, 32, 16); // tail
}

// ---------------------------------------------------------------- balloons

const BALLOON_COLORS = [
  [0xd93a2b, 0xf2c230], // red / yellow
  [0x4a90e2, 0xffffff], // blue / white
  [0x3aa655, 0xf28c28], // green / orange
  [0x9b59b6, 0xf48fb1], // purple / pink
];

function drawBalloon(g, variant) {
  const [colA, colB] = BALLOON_COLORS[variant % BALLOON_COLORS.length];
  // Envelope: an ellipse; vertical stripes stay inside its middle.
  g.fillStyle(colA, 1);
  g.fillEllipse(45, 46, 64, 82);
  g.fillStyle(colB, 1);
  g.fillRect(30, 14, 8, 62);
  g.fillRect(41, 12, 8, 66);
  g.fillRect(52, 14, 8, 62);
  g.lineStyle(2, OUTLINE, 1);
  g.strokeEllipse(45, 46, 64, 82);
  // Ropes and basket.
  g.lineStyle(2, 0x6b4a26, 1);
  g.lineBetween(33, 84, 38, 111);
  g.lineBetween(57, 84, 52, 111);
  g.fillStyle(0x8a5a2b, 1);
  g.fillRoundedRect(34, 110, 22, 18, 3);
  g.lineStyle(2, OUTLINE, 1);
  g.strokeRoundedRect(34, 110, 22, 18, 3);
}

// ------------------------------------------------------------------- entry

export function buildSkyTextures(scene, makeTexture, makeParallaxTexture) {
  // Clouds: far = many small flat ones, mid = medium, near = big fluffy.
  // All content stays away from the top row (transparent) and the bottom
  // bleed band; clouds crossing a side edge are drawn twice (seamless).
  cloudLayer(makeParallaxTexture, scene, 'cloudsFar', 1024, 200, 8, 90, 150, 0.22, 40, 120, 101);
  cloudLayer(makeParallaxTexture, scene, 'cloudsMid', 1024, 260, 6, 160, 240, 0.3, 45, 170, 202);
  cloudLayer(makeParallaxTexture, scene, 'cloudsNear', 1024, 300, 4, 260, 380, 0.38, 60, 200, 303);

  // Birds: two flapping frames.
  makeTexture(scene, 'bird0', 40, 24, (g) => drawBird(g, 0));
  makeTexture(scene, 'bird1', 40, 24, (g) => drawBird(g, 1));

  // Hot-air balloons: four colour schemes.
  for (let v = 0; v < 4; v++) {
    makeTexture(scene, `balloon${v}`, 90, 140, (g) => drawBalloon(g, v));
  }

  // Plane (flies left: nose and propeller on the left) + banner cloth.
  makeTexture(scene, 'plane', 120, 50, (g) => {
    // Tail fin first (behind the body).
    g.fillStyle(0xd93a2b, 1);
    g.fillTriangle(96, 26, 112, 6, 116, 26);
    // Body, then the red nose cone.
    g.fillStyle(0xffffff, 1);
    g.fillEllipse(62, 28, 92, 24);
    g.fillStyle(0xd93a2b, 1);
    g.fillEllipse(24, 28, 30, 24);
    // Wing below the body, windows, propeller disc.
    g.fillStyle(0xc9ccd4, 1);
    g.fillEllipse(64, 38, 44, 10);
    g.fillStyle(0x4a90e2, 1);
    g.fillCircle(48, 24, 3.5);
    g.fillCircle(60, 24, 3.5);
    g.fillStyle(0x9aa0ac, 0.6);
    g.fillEllipse(7, 28, 6, 30);
    // Outlines.
    g.lineStyle(2, OUTLINE, 1);
    g.strokeEllipse(62, 28, 92, 24);
    g.strokeEllipse(24, 28, 30, 24);
    g.strokeTriangle(96, 26, 112, 6, 116, 26);
  });
  makeTexture(scene, 'banner', 260, 40, (g) => {
    g.fillStyle(0xffffff, 1);
    g.fillRect(2, 2, 256, 36);
    g.lineStyle(3, 0xd93a2b, 1);
    g.strokeRect(2, 2, 256, 36);
  });

  // Zeppelin (flies left: fins at the back, right side).
  makeTexture(scene, 'zeppelin', 300, 110, (g) => {
    // Fins first (behind the hull).
    g.fillStyle(0x8a8f9a, 1);
    g.fillTriangle(268, 44, 298, 22, 292, 48);
    g.fillTriangle(268, 56, 298, 78, 292, 52);
    // Dark belly ellipse, then the silver hull on top: the dark part shows
    // as the belly stripe.
    g.fillStyle(0x8a8f9a, 1);
    g.fillEllipse(150, 54, 272, 84);
    g.fillStyle(0xc9ccd4, 1);
    g.fillEllipse(150, 48, 272, 76);
    // Gondola and the tyre logo (black ring, grey rim).
    g.fillStyle(0x5a5f6a, 1);
    g.fillRoundedRect(132, 88, 38, 16, 4);
    g.fillStyle(0x1a1a1a, 1);
    g.fillCircle(150, 46, 20);
    g.fillStyle(0x9aa0ac, 1);
    g.fillCircle(150, 46, 11);
    // Outlines.
    g.lineStyle(2, OUTLINE, 1);
    g.strokeEllipse(150, 48, 272, 76);
    g.strokeRoundedRect(132, 88, 38, 16, 4);
  });

  // Shooting star: bright white head on the right, fading tail on the left.
  makeTexture(scene, 'shootingStar', 160, 8, (g) => {
    for (let i = 0; i < 8; i++) {
      g.fillStyle(0xffffff, 0.08 + i * 0.11);
      g.fillRect(i * 18, 3, 18, 2);
    }
    g.fillStyle(0xffffff, 1);
    g.fillCircle(152, 4, 3.5);
  });

  // Aurora: curtains of thin vertical strokes, bright at a wavy lower edge
  // (integer-period sines -> seamless), fading to transparent upwards.
  makeParallaxTexture(scene, 'aurora', 1024, 320, (g, w) => {
    const rnd = mulberry32(77);
    const baseY = (x) =>
      230 + 30 * Math.sin((2 * Math.PI * 2 * x) / w) + 14 * Math.sin((2 * Math.PI * 5 * x) / w + 1.3);
    const COLORS = [0x5cffb0, 0x5cffb0, 0x5cffb0, 0x40e0d0, 0x40e0d0, 0x9a7aff];
    for (let x = 0; x < w; x += 4) {
      const yBottom = baseY(x + 2);
      const len = 150 + rnd() * 60;
      const colour = COLORS[Math.floor(rnd() * COLORS.length)];
      const nSeg = 6 + Math.floor(rnd() * 3); // 6-8 stacked segments
      const segH = len / nSeg;
      const thick = rnd() < 0.5 ? 2 : 3;
      for (let k = 0; k < nSeg; k++) {
        const a = (0.55 + rnd() * 0.25) * (1 - k / nSeg); // brightest at the bottom
        g.fillStyle(colour, a);
        g.fillRect(x, yBottom - (k + 1) * segH, thick, segH + 0.5);
      }
    }
  });
}