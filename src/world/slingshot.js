// Slingshot pull math (visual only, NO Phaser): while aiming, Rolli (the
// tyre) sits in a leather pouch on two rubber bands and is pulled back
// against the throw direction. The pull only moves the DRAWN sprite - the
// physics throw uses angleDeg/power exactly as before. Pure functions with
// all inputs as parameters (no Math.random, no clock reads), so tests and
// the scene can use the same numbers.
//
// Screen coordinates: x right, y DOWN (Phaser convention). A throw at
// angleDeg (physics y-up) therefore pulls the pouch to x = -cos(a) * d and
// y = +sin(a) * d.

export const SLING_PULL_MAX = 1.5; // full pull = 1.5 drawn radii
export const SLING_SNAP_MS = 80; // the bands snap back in this many ms
export const SLING_SETTLE_MS = 150; // an aborted pull eases back in this many ms

// offset in screen px for a drawn radius r while pulling: exactly opposite
// to the throw direction (so the bands line up with the aim line), length
// power * SLING_PULL_MAX * r (power clamped 0..1). A steep pull moves Rolli
// down onto the road in front of the stand - the road is far wider than the
// pull. power 0 gives exactly {0, 0}.
export function pullOffset(angleDeg, power, r) {
  const p = Math.min(1, Math.max(0, power || 0));
  if (p <= 0 || !(r > 0)) return { x: 0, y: 0 };
  const d = p * SLING_PULL_MAX * r;
  const rad = (angleDeg * Math.PI) / 180;
  // screen y grows down: a throw up pulls down (+y)
  return { x: -Math.cos(rad) * d, y: Math.sin(rad) * d };
}

// Drawn offset tMs after the release: easeOutQuad shrink towards { 0, 0 },
// exactly { x: 0, y: 0 } once tMs >= durationMs (SLING_SNAP_MS for the
// launch, SLING_SETTLE_MS when an aborted pull eases back).
export function snapOffset(offset, tMs, durationMs = SLING_SNAP_MS) {
  if (tMs >= durationMs) return { x: 0, y: 0 };
  const f = Math.max(0, tMs) / durationMs;
  const k = (1 - f) * (1 - f); // easeOutQuad: fast start, soft landing
  return { x: offset.x * k, y: offset.y * k };
}

// The two band segments and the pouch for a pull: pouch = centre +
// pullDir * r (pullDir points AWAY from the throw, a unit vector), each
// segment runs from one cradle tip to the pouch.
export function bandPoints(tipBack, tipFront, centre, r, pullDir) {
  const pouch = { x: centre.x + pullDir.x * r, y: centre.y + pullDir.y * r };
  return {
    pouch,
    back: [tipBack, pouch],
    front: [tipFront, pouch],
  };
}