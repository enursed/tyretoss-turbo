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
// rows at the BOTTOM stay fully transparent. When the camera zooms out the GPU
// samples between pixels, and in a texture that repeats the top row would pick
// up colour from the bottom row (e.g. the feet of the buildings in mid-city) -
// a dashed line at the top edge of the layer. The transparent band stops that. The draw callback still receives the ORIGINAL
// h, so the visible content is drawn exactly as before and does not move;
// the layers are drawn with the new height (+4), the extra band hangs
// below the layer hidden behind the verge / road. The top row of every layer
// texture is transparent as well (all content is drawn away from the top).
export function makeParallaxTexture(scene, key, w, h, draw) {
  makeTexture(scene, key, w, h + 4, (g) => draw(g, w, h));
}

// Paint a texture again (or for the first time). For things that change now
// and then: a Graphics object is rebuilt from its commands in every frame.
export function repaintTexture(scene, key, w, h, draw) {
  if (scene.textures.exists(key)) scene.textures.get(key).getSourceImage().getContext('2d').clearRect(0, 0, w, h);
  makeTexture(scene, key, w, h, draw);
}

// Texture for a draw function that paints around (0, 0), like the button icons
// in systems/mute.js and systems/touch.js. Made once, returns the key. Show it
// as an image with the default origin.
export function centredTexture(scene, name, draw, w = 62, h = 44) {
  const key = `ui-${name}`;
  if (!scene.textures.exists(key)) {
    makeTexture(scene, key, w, h, (g) => {
      g.translateCanvas(w / 2, h / 2);
      g.clear = () => g; // the draw functions start with clear(): keep the shift
      draw(g);
    });
  }
  return key;
}
