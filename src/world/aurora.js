// Northern lights over the arctic: three soft curtains of light, one behind
// the other. Each is a strip of vertices (Phaser Rope) that bends slowly, while
// brighter patches wander along it. Screen-fixed and visual only; how strong
// they are comes from auroraStrength() (skyLife.js).

import { hashRandom } from './scenery.js';

export const AURORA_TEX = [1024, 256];
const POINTS = 72;
const LEFT = -760; // covers the view at the lowest zoom, with room to sway
const SPACING = 2800 / (POINTS - 1);

// base: height of the lower edge on the screen, wave: how far it swings,
// tall: length of the rays, tint: colour on top of the texture, shift: so that
// the three never move alike.
const CURTAINS = [
  { base: 215, wave: 34, tall: 250, alpha: 0.45, speed: 0.6, tint: 0xd8b0ff, shift: 4.1 },
  { base: 285, wave: 42, tall: 270, alpha: 0.6, speed: 0.85, tint: 0xc0f4ff, shift: 1.7 },
  { base: 345, wave: 48, tall: 250, alpha: 0.95, speed: 1, tint: 0xffffff, shift: 0 },
];

// Colour along a ray: 0 = lower edge, 1 = top.
const COLORS = [[0, 130, 255, 170], [0.12, 40, 255, 120], [0.35, 30, 235, 165], [0.6, 110, 110, 255], [1, 215, 70, 235]];

function colorAt(t) {
  const i = Math.max(1, COLORS.findIndex((c) => t <= c[0]));
  const a = COLORS[i - 1];
  const b = COLORS[i];
  const f = (t - a[0]) / (b[0] - a[0]);
  return [1, 2, 3].map((k) => a[k] + (b[k] - a[k]) * f);
}

// Smooth noise 0..1 with one random value every `step` pixels.
function noise(x, step, seed) {
  const i = Math.floor(x / step);
  const f = x / step - i;
  const s = f * f * (3 - 2 * f);
  return hashRandom(i + seed) * (1 - s) + hashRandom(i + 1 + seed) * s;
}

// RGBA pixels of one curtain: a soft lower edge, rays of different length and
// brightness, green at the bottom, violet at the top.
export function auroraPixels(w, h) {
  const px = new Uint8ClampedArray(w * h * 4);
  for (let x = 0; x < w; x += 1) {
    const ray = 0.5 * noise(x, 38, 100) + 0.32 * noise(x, 13, 900) + 0.18 * noise(x, 5, 3000);
    const length = h * (0.5 + 0.48 * noise(x, 24, 7000));
    for (let y = 0; y < h; y += 1) {
      const up = h - 1 - y;
      const t = up / length;
      if (t >= 1) continue;
      const edge = Math.min(1, up / 20);
      const light = edge * edge * (3 - 2 * edge) * Math.exp(-0.9 * t) * (1 - t) * (0.3 + 1.1 * ray);
      const i = (y * w + x) * 4;
      const [r, g, b] = colorAt(t);
      px[i] = r;
      px[i + 1] = g;
      px[i + 2] = b;
      px[i + 3] = 255 * light;
    }
  }
  return px;
}

// Called once from BootScene.
export function buildAuroraTexture(scene) {
  const [w, h] = AURORA_TEX;
  const texture = scene.textures.createCanvas('aurora', w, h);
  const image = texture.context.createImageData(w, h);
  image.data.set(auroraPixels(w, h));
  texture.context.putImageData(image, 0, 0);
  texture.refresh();
}

// Shape of a curtain at time t (seconds): for point i the lower edge (x, y),
// the upper end (topX, topY) and the brightness 0..1.
export function curtainAt(c, i, t) {
  const u = i * SPACING;
  const s = t * c.speed;
  const k = c.shift;
  // sideways folds: where they bunch up, the curtain looks brighter
  const fold = 34 * Math.sin(u / 95 + s * 0.35 + k) + 22 * Math.sin(u / 61 - s * 0.27 + 2 * k);
  const bunch = (34 / 95) * Math.cos(u / 95 + s * 0.35 + k) + (22 / 61) * Math.cos(u / 61 - s * 0.27 + 2 * k);
  const x = LEFT + u + fold;
  const y = c.base + c.wave * Math.sin(u / 310 + s * 0.22 + k) + c.wave * 0.4 * Math.sin(u / 128 - s * 0.41 + 3 * k);
  const tall = c.tall * (0.85 + 0.2 * Math.sin(u / 205 + s * 0.5 + 5 * k));
  // patches of light run along the curtain, at two speeds
  const run = 0.5 + 0.3 * Math.sin(u / 260 - s * 0.55 + k) + 0.2 * Math.sin(u / 117 + s * 0.9 + 2 * k);
  const glow = Math.min(1, Math.max(0, (0.22 + 0.9 * run) * (1 - 0.45 * bunch)));
  return { x, y, topX: x + 26 * Math.sin(u / 420 + s * 0.3 + k), topY: y - tall, glow };
}

export class Aurora {
  constructor(scene, depth) {
    const points = () => Array.from({ length: POINTS }, (_, i) => ({ x: LEFT + i * SPACING, y: 0 }));
    this.curtains = CURTAINS.map((c) => ({
      c,
      rope: scene.add
        .rope(0, 0, 'aurora', null, points(), true, [c.tint])
        .setScrollFactor(0, 0)
        .setDepth(depth)
        .setBlendMode(Phaser.BlendModes.ADD)
        .setVisible(false),
    }));
  }

  // strength 0..1
  update(time, strength) {
    const t = time / 1000;
    for (const { c, rope } of this.curtains) {
      rope.setVisible(strength > 0);
      if (strength <= 0) continue;
      rope.setAlpha(strength * c.alpha);
      // written directly, so that the rays stay upright (setPoints would turn
      // them with the curve)
      for (let i = 0; i < POINTS; i += 1) {
        const p = curtainAt(c, i, t);
        rope.vertices[i * 4] = p.topX;
        rope.vertices[i * 4 + 1] = p.topY;
        rope.vertices[i * 4 + 2] = p.x;
        rope.vertices[i * 4 + 3] = p.y;
        rope.alphas[i * 2] = p.glow;
        rope.alphas[i * 2 + 1] = p.glow;
      }
    }
  }

  destroy() {
    for (const { rope } of this.curtains) rope.destroy();
    this.curtains = [];
  }
}
