// A horizontally repeating picture made of plain images.
//
// Phaser's TileSprite is not used for the landscape: every TileSprite keeps
// two canvases and a texture of its own and fills and uploads them again on
// every texture change. For our layers that was 436 MB and up to 130 MB in a
// single frame - phones and tablets stutter, Safari limits canvas memory.
// Plain images share the one texture that BootScene made.

// Cuts the strip [x0, x1) into the pieces of a texture `width` px wide.
// scroll: texture position at screen x = 0. Returns [{ x, from, to }]: x = left
// edge of the (whole) texture on the screen, from/to = visible texture columns.
export function tilePieces(x0, x1, scroll, width) {
  const pieces = [];
  if (!(width > 0) || !(x1 > x0)) return pieces;
  for (let n = Math.floor((x0 + scroll) / width); n * width - scroll < x1; n += 1) {
    const x = n * width - scroll;
    const from = Math.max(0, x0 - x);
    const to = Math.min(width, x1 - x);
    if (to - from > 0.001) pieces.push({ x, from, to });
  }
  return pieces;
}

// Per frame: begin(camera), any number of add(), end(). Images are reused; those
// that are not needed this frame are hidden.
export class TileStrip {
  // opts: { y, height, depth, scrollFactorY, blendMode }
  constructor(scene, opts) {
    this.scene = scene;
    this.opts = opts;
    this.images = [];
    this.used = 0;
  }

  // camera: during a high flight the landscape is far below the view and is
  // not drawn at all.
  begin(camera) {
    this.used = 0;
    const { y, height, scrollFactorY } = this.opts;
    this.inView = onScreenY(y, height, scrollFactorY, camera);
  }

  // Shows the strip [x0, x1) of a texture (width px wide), see tilePieces().
  add(texture, width, x0, x1, scroll, alpha = 1, tint = 0xffffff) {
    if (!this.inView) return;
    for (const piece of tilePieces(x0, x1, scroll, width)) {
      const image = this.next(texture);
      if (image.stripTexture !== texture) {
        image.stripTexture = texture;
        image.setTexture(texture);
      }
      if (piece.from === 0 && piece.to === width) {
        if (image.isCropped) image.setCrop();
      } else {
        image.setCrop(piece.from, 0, piece.to - piece.from, this.opts.height);
      }
      image.setPosition(piece.x, this.opts.y).setAlpha(alpha).setTint(tint).setVisible(true);
    }
  }

  next(texture) {
    if (this.used === this.images.length) {
      const { y, depth, scrollFactorY, blendMode } = this.opts;
      const image = this.scene.add.image(0, y, texture).setOrigin(0, 0).setDepth(depth).setScrollFactor(0, scrollFactorY);
      if (blendMode !== undefined) image.setBlendMode(blendMode);
      image.stripTexture = texture;
      this.images.push(image);
    }
    this.used += 1;
    return this.images[this.used - 1];
  }

  end() {
    for (let i = this.used; i < this.images.length; i += 1) this.images[i].setVisible(false);
  }

  destroy() {
    for (const image of this.images) image.destroy();
    this.images = [];
    this.used = 0;
  }
}

// Is a picture from y to y + height (world pixels) inside the 720 px high view?
export function onScreenY(y, height, scrollFactorY, camera) {
  const screen = (worldY) => 360 + (worldY - camera.scrollY * scrollFactorY - 360) * camera.zoom;
  return screen(y + height) > 0 && screen(y) < 720;
}

// The part of the screen (scrollFactor 0 coordinates) the camera shows.
export function visibleRange(zoom) {
  const half = 640 / zoom + 2;
  return [640 - half, 640 + half];
}
