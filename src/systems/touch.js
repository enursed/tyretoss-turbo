// Touch support helpers (no Phaser import): touch detection and the icon
// buttons that replace keyboard shortcuts on tablets (restart = R, menu =
// Esc, fullscreen). The buttons use the same 54x36 rounded style as the
// speaker and note buttons in src/systems/mute.js.

const OUTLINE = 0x1a1a1a;

// True on a device whose main pointer is a finger (tablet, phone). A
// touchscreen laptop with a mouse reports a fine pointer and keeps the
// keyboard hints; the touch input itself works everywhere anyway.
export function isTouchDevice() {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false;
  return window.matchMedia('(pointer: coarse)').matches;
}

// The control hint key for the bottom of the screen: the touch variant on a
// touch device (e.g. 'hud.controls' -> 'hud.controlsTouch').
export function hintKey(key, touch = isTouchDevice()) {
  return touch ? `${key}Touch` : key;
}

// Hit area of every icon button, a bit larger than the 54x36 drawing so a
// child's finger does not miss it.
export const BUTTON_HIT = { x: -34, y: -26, w: 68, h: 52 };

function background(g) {
  g.clear();
  g.fillStyle(0xe8e8e8, 1);
  g.fillRoundedRect(-27, -18, 54, 36, 9);
  g.lineStyle(3, OUTLINE, 1);
  g.strokeRoundedRect(-27, -18, 54, 36, 9);
}

// Circular arrow (restart), centred on (0, 0).
export function drawRestartButton(g) {
  background(g);
  g.lineStyle(3.5, OUTLINE, 1);
  g.beginPath();
  g.arc(0, 1, 10, -Math.PI * 0.35, Math.PI * 1.45);
  g.strokePath();
  // arrow head at the open end (upper right), pointing clockwise
  const a = -Math.PI * 0.35;
  const hx = Math.cos(a) * 10;
  const hy = 1 + Math.sin(a) * 10;
  g.fillStyle(OUTLINE, 1);
  g.fillTriangle(hx - 6, hy - 4, hx + 5, hy - 5, hx + 1, hy + 6);
}

// Three bars (menu), centred on (0, 0).
export function drawMenuButton(g) {
  background(g);
  g.fillStyle(OUTLINE, 1);
  for (const y of [-9, -1.5, 6]) g.fillRoundedRect(-12, y, 24, 4, 2);
}

// Four corner brackets: corners outside with arms pointing in = enter
// fullscreen; corners inside with arms pointing out = leave fullscreen.
export function drawFullscreenButton(g, isFull) {
  background(g);
  g.lineStyle(3, OUTLINE, 1);
  const ox = 12; // corner position (half width / half height)
  const oy = 9;
  const l = 6; // arm length
  for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
    if (isFull) {
      const ix = sx * (ox - l);
      const iy = sy * (oy - l + 2);
      g.lineBetween(ix, iy, ix + sx * l, iy);
      g.lineBetween(ix, iy, ix, iy + sy * l);
    } else {
      const cx = sx * ox;
      const cy = sy * oy;
      g.lineBetween(cx, cy, cx - sx * l, cy);
      g.lineBetween(cx, cy, cx, cy - sy * l);
    }
  }
}
