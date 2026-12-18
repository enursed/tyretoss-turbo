// Mouse/touch drag -> throw parameters. Slingshot style: the throw direction
// is OPPOSITE to the drag (drag left-down = throw right-up). Screen y grows
// downwards; physics y grows upwards.

// dxPx/dyPx: drag vector in screen pixels (from press point to current point).
// Returns { angleDeg, power, valid }.
export function dragToThrow(dxPx, dyPx, cfg) {
  // Physics throw vector = -(drag vector in physics coords).
  // Physics coords: x right, y up. Screen drag (dx, dy) is physics (dx, -dy),
  // so the throw is (-dx, +dy) in physics coords.
  const throwX = -dxPx;
  const throwY = dyPx;

  const length = Math.hypot(dxPx, dyPx);
  let power = length / cfg.MAX_DRAG_PX;
  power = Math.min(1, Math.max(0, power));

  let angleDeg = (Math.atan2(throwY, throwX) * 180) / Math.PI;
  angleDeg = Math.min(cfg.ANGLE_MAX, Math.max(cfg.ANGLE_MIN, angleDeg));

  return { angleDeg, power, valid: power >= cfg.MIN_POWER };
}
