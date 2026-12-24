// Rolli's face and the launcher as Phaser objects. The textures come from
// src/world/rolliArt.js (built in BootScene); GameScene and MenuScene only
// create these classes and call them every frame.

import { CONFIG } from '../config.js';
import { tyreView } from './tyreView.js';
import { CRADLE_TIP_L, CRADLE_TIP_R } from './rolliArt.js';
import { bandPoints } from './slingshot.js';

const TEX_SCALE = 1 / 3; // launcher parts are drawn at 3x
const CRADLE_FIT_R = 23; // tyre radius (px) the cradle was drawn for
const FRAME_K = 1.3; // base plate and mast grow less than the cradle
const BAND_W = 7; // rubber band thickness at rest (px)
const BAND_MIN_W = 3; // thinnest when fully stretched
const BAND_COLOR = 0x3a2a22; // dark brown-black rubber
const BAND_OUTLINE = 0x1a1a1a; // the comic outline colour
const POUCH_COLOR = 0x7a4a2a; // leather pouch

// Gloss + face on top of the tyre sprite: they follow its position and scale
// but never its rotation, so the light stays upper-left and the face upright.
export class RolliFace {
  constructor(scene, depth) {
    this.scene = scene;
    this.gloss = scene.add.image(0, 0, 'tyreGloss').setDepth(depth + 0.1);
    this.face = scene.add.image(0, 0, 'face-happy').setDepth(depth + 0.2);
    // Sunglasses (workshop item "shades"): stacked over the face, only shown
    // when setShades(true) has been called (upgrade level >= 1).
    this.shades = scene.add.image(0, 0, 'rolli-shades').setDepth(depth + 0.25).setVisible(false);
    this.shadesOn = false;
    this.nextBlink = 0;
    this.blinkUntil = 0;
  }

  // True once the player has bought at least one level of "shades".
  setShades(on) {
    this.shadesOn = !!on;
    this.shades.setVisible(this.shadesOn && this.face.visible);
  }

  update(time, tyreSprite, mood, flat = false) {
    const visible = !!tyreSprite && tyreSprite.visible;
    this.setVisible(visible);
    if (!visible) return;
    const sx = tyreSprite.scaleX;
    const sy = tyreSprite.scaleY * (flat ? 0.8 : 1);
    const y = tyreSprite.y + (flat ? 7 * sx : 0); // the squashed tyre's middle sits a bit lower
    for (const img of [this.gloss, this.face, this.shades]) img.setPosition(tyreSprite.x, y).setScale(sx, sy);

    let key = mood;
    if (mood === 'happy') {
      if (this.nextBlink === 0) this.nextBlink = time + this.blinkGap();
      if (time >= this.nextBlink) {
        this.blinkUntil = time + 120;
        this.nextBlink = time + this.blinkGap();
      }
      if (time < this.blinkUntil) key = 'blink';
    }
    const tex = `face-${key}`;
    if (this.face.texture.key !== tex) this.face.setTexture(tex);
  }

  blinkGap() {
    return CONFIG.ROLLI_BLINK_MIN_MS + Math.random() * (CONFIG.ROLLI_BLINK_MAX_MS - CONFIG.ROLLI_BLINK_MIN_MS);
  }

  setVisible(v) {
    this.gloss.setVisible(v);
    this.face.setVisible(v);
    this.shades.setVisible(v && this.shadesOn);
  }

  destroy() {
    this.gloss.destroy();
    this.face.destroy();
    this.shades.destroy();
  }
}

// The slingshot launcher: base plate on the road, a mast that repeats
// vertically (a higher LAUNCH_HEIGHT only makes it longer), the U cradle the
// tyre rests in and two rubber bands tied to the cradle's arm tips. While
// aiming GameScene pulls Rolli back (a DRAWN offset only, src/world/
// slingshot.js) and the bands follow him to the pouch on his back. Both
// bands run BEHIND Rolli: a band across his face looked like a gag.
export class Launcher {
  constructor(scene, x, groundY, depth) {
    this.scene = scene;
    this.x = x;
    this.groundY = groundY;
    // Rolli is drawn bigger than the physics radius: the cradle grows with
    // him so he still fits in the U.
    const r = tyreView(1).radius;
    const k = r / CRADLE_FIT_R;
    this.r = r;
    this.topScale = TEX_SCALE * k;
    this.base = scene.add.image(x, groundY, 'launcherBase').setOrigin(0.5, 1).setScale(TEX_SCALE * FRAME_K).setDepth(depth);
    const mastTex = scene.textures.get('launcherMast').getSourceImage();
    this.mast = scene.add
      .tileSprite(x, groundY - this.base.displayHeight + 1, mastTex.width, 1, 'launcherMast')
      .setOrigin(0.5, 1)
      .setScale(TEX_SCALE * FRAME_K)
      .setDepth(depth - 0.01);
    this.top = scene.add.image(x, 0, 'launcherTop').setOrigin(0.5, 0.5).setScale(this.topScale).setDepth(depth + 0.01);
    // left band (left tip -> pouch) and right band (right tip -> pouch),
    // both behind Rolli
    this.bandBack = scene.add.graphics().setDepth(depth + 0.02);
    this.bandFront = scene.add.graphics().setDepth(depth + 0.03);
    this.rest = { x, y: 0 }; // Rolli's rest centre, set by setTyreY
    this.firing = false;
  }

  // Place the cradle so a tyre centred at tyreCentreY rests in its U, and
  // put the bands into the rest pose.
  setTyreY(tyreCentreY, r = this.r) {
    this.r = r;
    const topH = this.top.displayHeight;
    // the U's bottom sits just under the tyre: cradle centre a bit below the
    // tyre centre, so the tyre's lower half is held by the arms
    const topY = tyreCentreY + r - topH * 0.35;
    this.top.setY(topY);
    const baseTop = this.groundY - this.base.displayHeight + 1;
    const gap = Math.max(0, baseTop - (topY + topH * 0.5) + 2);
    this.mast.setY(baseTop);
    this.mast.setSize(this.mast.width, Math.max(1, gap / (TEX_SCALE * FRAME_K))); // in texture pixels
    this.mast.setVisible(gap > 0);
    // arm tips in world coordinates (texture px -> screen px around the
    // image centre)
    const tex = this.top.texture.getSourceImage();
    const tip = (t) => ({
      x: this.x + (t.x - tex.width / 2) * this.topScale,
      y: topY + (t.y - tex.height / 2) * this.topScale,
    });
    this.tipL = tip(CRADLE_TIP_L);
    this.tipR = tip(CRADLE_TIP_R);
    this.rest = { x: this.x, y: tyreCentreY };
    this.restPouch = { x: this.x - r * 0.9, y: tyreCentreY + r * 0.2 };
    this.stopFiring();
    this.drawBands(this.restPouch);
  }

  // Graphics cost time in every frame, also far outside the view.
  setBandsVisible(visible) {
    this.bandBack.setVisible(visible);
    this.bandFront.setVisible(visible);
  }

  // offset: Rolli's drawn offset from the rest centre ({0, 0} = at rest).
  // The pouch sits on his back, on the side facing away from the throw.
  setPull(offset) {
    if (this.firing) return;
    const len = Math.hypot(offset.x, offset.y);
    if (len < 0.5) {
      this.drawBands(this.restPouch);
      return;
    }
    const centre = { x: this.rest.x + offset.x, y: this.rest.y + offset.y };
    const dir = { x: offset.x / len, y: offset.y / len };
    this.drawBands(bandPoints(this.tipL, this.tipR, centre, this.r, dir).pouch);
  }

  // Draws both bands from the arm tips to the pouch: dark rubber with the
  // comic outline, thinner the more it is stretched; a leather patch at the
  // pouch.
  drawBands(pouch) {
    const restLen = Math.max(1, Math.hypot(this.restPouch.x - this.tipL.x, this.restPouch.y - this.tipL.y));
    const band = (g, tip) => {
      const len = Math.hypot(pouch.x - tip.x, pouch.y - tip.y);
      const w = Math.max(BAND_MIN_W, BAND_W / Math.sqrt(Math.max(1, len / restLen)));
      g.lineStyle(w + 3, BAND_OUTLINE, 1);
      g.lineBetween(tip.x, tip.y, pouch.x, pouch.y);
      g.lineStyle(w, BAND_COLOR, 1);
      g.lineBetween(tip.x, tip.y, pouch.x, pouch.y);
    };
    this.bandBack.clear();
    this.bandFront.clear();
    band(this.bandBack, this.tipL);
    // leather pouch on the left band
    this.bandBack.fillStyle(POUCH_COLOR, 1);
    this.bandBack.fillCircle(pouch.x, pouch.y, this.r * 0.22);
    this.bandBack.lineStyle(2.5, BAND_OUTLINE, 1);
    this.bandBack.strokeCircle(pouch.x, pouch.y, this.r * 0.22);
    band(this.bandFront, this.tipR);
  }

  // Called once the drawn snap offset reached 0 after a launch: the empty
  // pouch shoots on past the arm tips, swings back and settles (damped).
  fire() {
    const scene = this.scene;
    this.stopFiring();
    this.firing = true;
    const amp = this.r * 1.3;
    this.fireTween = scene.tweens.addCounter({
      from: 0,
      to: 1,
      duration: 320,
      onUpdate: (tw) => {
        const t = tw.getValue();
        const dx = amp * Math.sin(t * Math.PI * 1.5) * (1 - t);
        this.drawBands({ x: this.restPouch.x + dx, y: this.restPouch.y - dx * 0.15 });
      },
      onComplete: () => {
        this.firing = false;
        this.fireTween = null;
        this.drawBands(this.restPouch);
      },
    });
    // small air puff from the pouch
    const emitter = scene.add.particles(this.restPouch.x, this.restPouch.y, 'particle', {
      speed: { min: 30, max: 90 },
      angle: { min: 120, max: 240 },
      lifespan: 380,
      scale: { start: 0.6, end: 0 },
      alpha: { start: 0.8, end: 0 },
      emitting: false,
    });
    emitter.setDepth(6);
    emitter.explode(6); // at the emitter position (explode x/y are emitter-local in Phaser 3.60+)
    scene.time.delayedCall(600, () => emitter.destroy());
  }

  stopFiring() {
    if (this.fireTween) this.fireTween.stop();
    this.fireTween = null;
    this.firing = false;
  }

  destroy() {
    this.stopFiring();
    for (const o of [this.base, this.mast, this.top, this.bandBack, this.bandFront]) o.destroy();
  }
}
