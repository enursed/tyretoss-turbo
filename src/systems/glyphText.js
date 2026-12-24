// Numbers that change in every frame (distance, speed, height), made of small
// images. A Phaser Text paints its canvas again and uploads it on every change,
// which is slow on phones (Safari above all). Here every character is painted
// once per style; afterwards only images move.

const CHARS = '0123456789.,-mkh/\u2191'; // everything formatDistance/Speed/Meters give

// Cumulative x position of every character. widths: advance per character.
export function layoutGlyphs(text, widths) {
  const out = [];
  let x = 0;
  for (const char of text) {
    if (char.trim() !== '') out.push({ char, x: Math.round(x) });
    x += widths[char] ?? widths[' '];
  }
  return { glyphs: out, width: x };
}

// Paints all characters of a style twice into one texture: outline only (o…)
// and letter only (f…), so that no outline covers the letter next to it.
function buildAtlas(scene, key, style) {
  const paint = (char, over) => scene.make.text({ x: 0, y: 0, text: char, style: { ...style, ...over }, add: false });
  const cells = [];
  const widths = {};
  let x = 0;
  let height = 0;
  for (const char of `${CHARS} `) {
    const outline = paint(char, { color: style.stroke });
    const letter = paint(char, { stroke: 'rgba(0,0,0,0)' });
    outline.style.syncFont(outline.canvas, outline.context);
    widths[char] = outline.context.measureText(char).width;
    for (const [prefix, text] of [['o', outline], ['f', letter]]) {
      cells.push({ name: prefix + char, text, x });
      x += text.width + 2;
      height = Math.max(height, text.height);
    }
  }
  const texture = scene.textures.createCanvas(key, Math.ceil(x), Math.ceil(height));
  for (const { name, text, x: cx } of cells) {
    texture.context.drawImage(text.canvas, cx, 0);
    texture.add(name, 0, cx, 0, text.width, text.height);
    text.destroy();
  }
  texture.refresh();
  texture.customData = { widths, stroke: style.strokeThickness };
}

export class GlyphText {
  // originX: 0 = x is the left end, 0.5 = the middle. style: Phaser text style
  // with fontFamily, fontSize, fontStyle, color, stroke, strokeThickness.
  constructor(scene, key, x, y, originX, style) {
    if (!scene.textures.exists(key)) buildAtlas(scene, key, style);
    this.key = key;
    this.scene = scene;
    this.data = scene.textures.get(key).customData;
    this.originX = originX;
    this.x = x;
    this.back = scene.add.container(x, y);
    this.front = scene.add.container(x, y);
    this.text = null;
    this.alpha = 1;
  }

  setText(text) {
    if (text === this.text) return this;
    this.text = text;
    const { glyphs, width } = layoutGlyphs(text, this.data.widths);
    const left = Math.round(this.x - (width + this.data.stroke) * this.originX);
    for (const [box, prefix] of [[this.back, 'o'], [this.front, 'f']]) {
      box.x = left;
      while (box.list.length < glyphs.length) box.add(this.scene.make.image({ x: 0, y: 0, key: this.key, add: false }).setOrigin(0, 0));
      box.list.forEach((image, i) => {
        const glyph = glyphs[i];
        image.setVisible(Boolean(glyph));
        if (glyph) image.setFrame(prefix + glyph.char).setX(glyph.x).setOrigin(0, 0);
      });
    }
    return this;
  }

  setAlpha(alpha) {
    this.alpha = alpha;
    this.back.setAlpha(alpha).setVisible(alpha > 0);
    this.front.setAlpha(alpha).setVisible(alpha > 0);
    return this;
  }
}
