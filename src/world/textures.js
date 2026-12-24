// Helpers for textures drawn at runtime with Phaser Graphics (the game has no
// image files). Used by BootScene and by the winter textures.

// Draw with Graphics, bake into a texture, throw the Graphics away.
export function makeTexture(scene, key, w, h, draw) {
  const g = scene.add.graphics();
  draw(g, w, h);
  g.generateTexture(key, w, h);
  g.destroy();
}

// Parallax layer textures are 4 px taller than their content: the extra 4
// rows at the BOTTOM stay fully transparent. A TileSprite repeats its texture
// vertically, so when the camera zooms out the GPU samples between pixels and
// the top row would pick up colour from the bottom row (e.g. the feet of the
// buildings in mid-city) - a dashed line at the top edge of the layer. The
// transparent band stops that. The draw callback still receives the ORIGINAL
// h, so the visible content is drawn exactly as before and does not move;
// GameScene gives the TileSprites the new height (+4), the extra band hangs
// below the layer hidden behind the verge / road. The top row of every layer
// texture is transparent as well (all content is drawn away from the top).
export function makeParallaxTexture(scene, key, w, h, draw) {
  makeTexture(scene, key, w, h + 4, (g) => draw(g, w, h));
}
