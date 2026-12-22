// TyreToss Turbo - camera zoom logic. No Phaser import: pure function,
// testable in tests/ (see tests/camera.test.js).

// Zoom factor for the camera while the tyre is at `heightM` metres above the
// road. Returns 1 for every height up to cfg.ZOOM_START_HEIGHT, then decreases
// linearly and reaches cfg.ZOOM_MIN at 2 * ZOOM_START_HEIGHT. It never returns
// less than cfg.ZOOM_MIN (and never more than 1).
//
// Target camera scrollY for the vertical follow. Normally the camera stays at
// scrollY = 0 and only follows the tyre once it rises above the top margin.
// When zoomed out, the visible area grows around the screen centre, so a high
// tyre could push the road below the bottom edge. In that case the target is
// clamped so `view.groundMargin` px of road stay visible - but only while the
// tyre centre still fits below the (clamped) top edge; otherwise the camera
// keeps following the tyre so it never leaves the screen.
//
// view: { height, groundY, topMargin, groundMargin } in screen pixels
// (height = camera view height, groundY = screen y of the road surface).
export function targetScrollYForView(tyreWorldY, zoom, view) {
  const follow = Math.min(0, tyreWorldY - view.topMargin);
  // Visible bottom edge at scrollY s: s + height/2 + height/(2*zoom).
  const clampedScrollY =
    view.groundY + view.groundMargin - view.height / 2 - view.height / (2 * zoom);
  if (clampedScrollY <= follow) return follow; // clamp never binds (e.g. zoom 1)
  // Visible top edge at the clamped position.
  const clampedTop = clampedScrollY + view.height / 2 - view.height / (2 * zoom);
  if (tyreWorldY < clampedTop) return follow; // tyre would leave the top: follow it
  return clampedScrollY;
}

// cfg is the CONFIG object (or anything with ZOOM_START_HEIGHT and ZOOM_MIN).
export function zoomForHeight(heightM, cfg) {
  const start = cfg.ZOOM_START_HEIGHT;
  const min = cfg.ZOOM_MIN;
  if (heightM <= start) return 1;
  const progress = (heightM - start) / start; // 0 at start, 1 at 2*start
  const zoom = 1 - progress * (1 - min);
  return Math.max(min, zoom);
}

// Is the height display in the HUD on? `shown` is its state so far.
export function heightShown(heightM, shown, cfg) {
  return heightM >= (shown ? cfg.HUD_HEIGHT_HIDE_M : cfg.HUD_HEIGHT_SHOW_M);
}
