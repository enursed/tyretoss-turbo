// Contact shadows (visual only): soft semi-transparent ovals under Rolli
// (the tyre), the launcher and the side-on track objects. Pure logic - no
// Phaser - so the scene code only reads positions and the day values and
// draws the result. Shadows never touch physics, replay or track state.
//
// The shadow leans away from the light: the sun (or moon) low on the LEFT
// pushes the shadow to the RIGHT, and vice versa. Height above the road
// shrinks, fades and weakens the shift. At night the shadows get faint.

// Light of one frame: { lean, strength }.
// lean -1..1: +1 = light far left (shadow shifted right), -1 = far right.
// It is scaled by the light's own alpha, so it eases to 0 while the sun sets
// or the moon rises instead of snapping.
// strength 0..1 = how dark the shadows are: the sun's alpha, or the moon's
// alpha times SHADOW_MOON_FACTOR, never below SHADOW_NIGHT_FLOOR (a faint
// contact shadow always stays).
export function lightDir(day, cfg) {
  let src = null;
  let strength = 0;
  if (day.sun.alpha > 0) {
    src = day.sun;
    strength = day.sun.alpha;
  } else if (day.moon.alpha > 0) {
    src = day.moon;
    strength = day.moon.alpha * cfg.SHADOW_MOON_FACTOR;
  }
  let lean = 0;
  if (src) {
    lean = (cfg.SHADOW_LEAN_CENTRE - src.x) / cfg.SHADOW_LEAN_SPAN;
    lean = Math.max(-1, Math.min(1, lean)) * src.alpha;
  }
  return { lean, strength: Math.max(strength, cfg.SHADOW_NIGHT_FLOOR) };
}

// The shadow oval for one caster. heightM = gap between the caster's bottom
// and the road (0 while it stands on the road), widthPx = its drawn width.
// Returns { w, h, dx, alpha }; alpha 0 means "hide the shadow".
export function shadowFor(heightM, widthPx, day, cfg) {
  const { lean, strength } = lightDir(day, cfg);
  // k = 1 on the road, half at SHADOW_FADE_M height, fading towards 0.
  const k = 1 / (1 + Math.max(0, heightM) / cfg.SHADOW_FADE_M);
  // Size shrinks with height down to SHADOW_MIN_SCALE.
  const scale = cfg.SHADOW_MIN_SCALE + (1 - cfg.SHADOW_MIN_SCALE) * k;
  // Low light (|lean| near 1) stretches the shadow along the road (longer,
  // not taller).
  const stretch = 1 + cfg.SHADOW_STRETCH * Math.abs(lean);
  const w = widthPx * cfg.SHADOW_WIDTH_FACTOR * scale * stretch;
  const h = (w * cfg.SHADOW_FLATNESS) / stretch;
  const dx = lean * cfg.SHADOW_SHIFT_PX * scale;
  const alpha = cfg.SHADOW_ALPHA * strength * k;
  if (alpha < cfg.SHADOW_MIN_ALPHA) return { w: 0, h: 0, dx: 0, alpha: 0 };
  return { w, h, dx, alpha };
}

// Bakes the soft shadow texture into a Graphics (BootScene, once): concentric
// ellipses with a small alpha each fake a soft edge - the image alpha on top
// of them controls how dark a shadow is, so it can never get too dark.
// Rings shrink from the full size down to 35 %.
export function drawShadowTexture(g, w, h, cfg) {
  g.fillStyle(0x000000, cfg.SHADOW_TEX_RING_ALPHA);
  const n = cfg.SHADOW_TEX_RINGS;
  for (let i = 0; i < n; i++) {
    const f = 1 - (0.65 * i) / (n - 1); // outermost first, drawn over
    g.fillEllipse(w / 2, h / 2, w * f, h * f);
  }
}
