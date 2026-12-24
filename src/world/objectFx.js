// objectFx: visual-only idle animations and hit reactions for the track
// objects. This module NEVER touches physics, object state or the track - it
// only adds/animates/destroys Phaser sprites on top of the scene (depth 6,
// above the tyre at depth 4). All timings come from the "objects (visual)"
// block in config.js. Randomness here is visual jitter only (Math.random is
// fine); the track's seeded random stream is never used.
//
// Usage from GameScene:
//   startIdle(scene, obj, baseX, baseY)  after the object sprite is created
//   updateIdle(obj, time)                every frame (also while aiming)
//   stopIdle(obj)                        before the sprite is destroyed
//   hitFx(scene, obj, event, x, y)       at the end of onObjectEvent()

import { CONFIG } from '../config.js';
import { tyreView } from './tyreView.js';
import { OBJECT_TYPES } from './objectTypes.js';
import { objectVariant, SKIJUMP_FLAG_COLORS } from './objectArt.js';

const FX_DEPTH = 6; // above the tyre (4), below labels (7)
const PXM = CONFIG.PX_PER_METER;
const DRIVE_Y = CONFIG.ROAD_TOP_Y + CONFIG.DRIVE_LINE_OFFSET_PX; // drive line (world y)
const TEX_SCALE = 1 / 3; // textures are drawn at 3x, shown at 1/3

// Types that get an idle animation. clamp and ramp stand still on purpose.
const IDLE_TYPES = new Set(['compressor', 'lift', 'skijump']);

// --------------------------------------------------------------- idle FX

// Create the idle helpers for one object and store them on obj.fx together
// with the sprite's base position (the FX always positions itself relative
// to baseX/baseY so hit reactions and idle never fight over the origin).
export function startIdle(scene, obj, baseX, baseY) {
  if (obj.fx || !IDLE_TYPES.has(obj.type) || !obj.sprite) return;
  const fx = { baseX, baseY, timers: [], sprites: [], shakeUntil: 0 };
  obj.fx = fx;

  if (obj.type === 'compressor') {
    // The motor never really rests: steam puffs come out every 1.6-2.4 s.
    // (The tremble itself happens in updateIdle every frame.)
    schedulePuff(scene, obj);
  } else if (obj.type === 'lift') {
    // Amber warning lamp blinking on the platform's top corner.
    const w = OBJECT_TYPES.lift.widthM * PXM;
    const h = OBJECT_TYPES.lift.heightM * PXM;
    const lamp = scene.add
      .image(baseX + w - 14, baseY - h + 10, 'liftLamp')
      .setScale(TEX_SCALE)
      .setDepth(FX_DEPTH);
    fx.sprites.push(lamp);
    const blink = () => {
      if (!obj.fx) return;
      lamp.alpha = lamp.alpha > 0.5 ? 0.25 : 1;
      fx.timers.push(scene.time.delayedCall(CONFIG.OBJ_FX_LAMP_BLINK_MS, blink));
    };
    fx.timers.push(scene.time.delayedCall(CONFIG.OBJ_FX_LAMP_BLINK_MS, blink));
  } else if (obj.type === 'skijump') {
    // Triangular pennant on a pole at the top-right corner, flapping between
    // two frames; tinted after the jump's colour variant.
    const w = OBJECT_TYPES.skijump.widthM * PXM;
    const h = OBJECT_TYPES.skijump.heightM * PXM;
    const flag = scene.add
      .image(baseX + w - 30, baseY - h, 'flag0')
      .setOrigin(0, 1)
      .setScale(TEX_SCALE)
      .setDepth(FX_DEPTH)
      .setTint(SKIJUMP_FLAG_COLORS[objectVariant(obj)]);
    fx.sprites.push(flag);
    const flap = () => {
      if (!obj.fx) return;
      flag.setTexture(flag.texture.key === 'flag0' ? 'flag1' : 'flag0');
      fx.timers.push(scene.time.delayedCall(CONFIG.OBJ_FX_FLAG_MS, flap));
    };
    fx.timers.push(scene.time.delayedCall(CONFIG.OBJ_FX_FLAG_MS, flap));
  }
}

// One steam puff: 3 small white particles rising from the tank top.
function puffOnce(scene, obj) {
  const fx = obj.fx;
  const w = OBJECT_TYPES[obj.type].widthM * PXM;
  const h = OBJECT_TYPES[obj.type].heightM * PXM;
  const x = fx.baseX + w * (0.2 + Math.random() * 0.25);
  const y = fx.baseY - h;
  const emitter = scene.add.particles(x, y, 'particle', {
    speed: { min: 20, max: 60 },
    angle: { min: 250, max: 290 },
    lifespan: 600,
    scale: { min: 0.4, max: 0.7 },
    tint: 0xffffff,
    alpha: { start: 0.9, end: 0 },
    emitting: false,
  });
  emitter.setDepth(FX_DEPTH);
  emitter.explode(3); // at the emitter position (x/y would be emitter-local)
  scene.time.delayedCall(700, () => emitter.destroy());
}

// Schedule the next puff at a random interval between PUFF_MIN and PUFF_MAX.
function schedulePuff(scene, obj) {
  const fx = obj.fx;
  const delay =
    CONFIG.OBJ_FX_PUFF_MIN_MS +
    Math.random() * (CONFIG.OBJ_FX_PUFF_MAX_MS - CONFIG.OBJ_FX_PUFF_MIN_MS);
  fx.timers.push(
    scene.time.delayedCall(delay, () => {
      if (!obj.fx) return; // stopped in the meantime
      puffOnce(scene, obj);
      schedulePuff(scene, obj);
    })
  );
}

// Per-frame idle update, called from GameScene.update() with the scene time.
// Only the compressor moves (tremble); the lamp/flag run on their own timers.
export function updateIdle(obj, time) {
  const fx = obj.fx;
  if (!fx || obj.type !== 'compressor' || !obj.sprite) return;
  if (time < fx.shakeUntil) return; // the hit shake drives the sprite for now
  obj.sprite.x = fx.baseX + Math.sin(time / 25) * 0.6;
  obj.sprite.y = fx.baseY + Math.sin(time / 31) * 0.4;
}

// Remove all idle helpers and timers; call BEFORE destroying the sprite.
export function stopIdle(obj) {
  const fx = obj.fx;
  if (!fx) return;
  for (const timer of fx.timers) timer.remove(false);
  for (const sprite of fx.sprites) sprite.destroy();
  if (obj.sprite && obj.type === 'compressor') {
    obj.sprite.x = fx.baseX;
    obj.sprite.y = fx.baseY;
  }
  obj.fx = null;
}

// -------------------------------------------------------------- hit FX

// Generic one-shot particle burst; the emitter destroys itself afterwards.
function burst(scene, x, y, o) {
  const lifeMin = Array.isArray(o.lifespan) ? o.lifespan[0] : o.lifespan;
  const lifeMax = Array.isArray(o.lifespan) ? o.lifespan[1] : o.lifespan;
  const config = {
    speed: { min: o.speed[0], max: o.speed[1] },
    angle: { min: o.angle[0], max: o.angle[1] },
    lifespan: { min: lifeMin, max: lifeMax },
    scale: { min: o.scale[0], max: o.scale[1] },
    gravityY: o.gravityY || 0,
    alpha: o.alpha || { start: 1, end: 0.2 },
    emitting: false,
  };
  if (o.tint !== undefined) config.tint = o.tint; // untinted textures (chip) keep their colours
  if (o.rotate) config.rotate = { start: 0, end: 540 }; // chips tumble while they fly
  const emitter = scene.add.particles(x, y, o.texture || 'particle', config);
  emitter.setDepth(FX_DEPTH);
  emitter.explode(o.count); // at the emitter position (explode x/y are emitter-local in Phaser 3.60+)
  scene.time.delayedCall(lifeMax + 200, () => emitter.destroy());
}

// Squash-and-stretch: the sprite is briefly wider and flatter (origin is
// bottom-left, so it squashes onto the ground) and springs back with Back.Out.
function squash(scene, obj) {
  if (!obj.sprite) return;
  obj.sprite.scaleX = TEX_SCALE * 1.06;
  obj.sprite.scaleY = TEX_SCALE * 0.82;
  scene.tweens.add({
    targets: obj.sprite,
    scaleX: TEX_SCALE,
    scaleY: TEX_SCALE,
    duration: CONFIG.OBJ_FX_SQUASH_MS,
    ease: 'Back.Out',
  });
}

// Short, hard positional shake of the object sprite (compressor hit). The
// idle tremble is paused while shakeUntil is in the future.
function hardShake(scene, obj, ms) {
  const fx = obj.fx;
  fx.shakeUntil = scene.time.now + ms;
  const dummy = { k: 1 };
  scene.tweens.add({
    targets: dummy,
    k: 0,
    duration: ms,
    onUpdate: () => {
      if (!obj.sprite || !obj.sprite.active) return; // stopped/destroyed
      obj.sprite.x = fx.baseX + (Math.random() - 0.5) * 6;
      obj.sprite.y = fx.baseY + (Math.random() - 0.5) * 6;
    },
    onComplete: () => {
      if (!obj.sprite || !obj.sprite.active) return;
      obj.sprite.x = fx.baseX;
      obj.sprite.y = fx.baseY;
    },
  });
}

// Hit reactions, dispatched by the object event name. (x, y) is the world
// position the burst spawns at - GameScene passes the object centre, or the
// tyre position for pothole chips. nails and runflat get nothing extra.
export function hitFx(scene, obj, event, x, y) {
  switch (event) {
    case 'ramp':
    case 'skijump':
    case 'lift':
      squash(scene, obj);
      if (event === 'lift' && obj.sprite) {
        // The platform also hops up a little when it kicks the tyre.
        scene.tweens.add({
          targets: obj.sprite,
          y: obj.sprite.y - 8,
          duration: 120,
          yoyo: true,
          ease: 'Quad.Out',
        });
      }
      break;
    case 'compressor':
      burst(scene, x, y, {
        count: 18,
        tint: 0xffffff,
        angle: [240, 330],
        speed: [120, 260],
        lifespan: 500,
        scale: [0.5, 0.8],
      });
      if (obj.sprite && obj.fx) hardShake(scene, obj, 250);
      break;
    case 'clamp':
      if (obj.sprite) {
        // The claw jaws squeeze together and spring back.
        scene.tweens.add({
          targets: obj.sprite,
          scaleX: TEX_SCALE * 0.85,
          duration: 140,
          yoyo: true,
          ease: 'Quad.Out',
        });
      }
      burst(scene, x, y, {
        count: 10,
        tint: 0xffd23f,
        angle: [200, 340],
        speed: [150, 300],
        lifespan: [200, 340],
        scale: [0.4, 0.7],
      });
      break;
    case 'pothole-bump':
    case 'pothole-end':
      // a light dust cloud first (behind), then real asphalt chips flying up
      burst(scene, x, y - 4, {
        count: 7,
        tint: 0xcfc6b4,
        angle: [200, 340],
        speed: [25, 70],
        lifespan: 750,
        scale: [1.6, 2.8],
        alpha: { start: 0.75, end: 0 },
      });
      burst(scene, x, y - 4, {
        texture: 'chip',
        count: 16,
        angle: [235, 305],
        speed: [170, 340],
        lifespan: 900,
        scale: [0.9, 1.5],
        gravityY: 900,
        rotate: true,
        alpha: { start: 1, end: 0.6 },
      });
      break;
    case 'oil':
      burst(scene, x, y, {
        count: 8,
        tint: 0x14141c,
        angle: [190, 250],
        speed: [80, 180],
        lifespan: 550,
        scale: [0.4, 0.8],
        gravityY: 500,
      });
      break;
    default:
      break; // nails, runflat: no extra FX
  }
}

// Matrix 2.0: green afterimages behind the tyre after a close dodge. Visual
// only; they stay where they are and fade while Rolli flies on.
export function dodgeFx(scene, sprite) {
  for (let i = 1; i <= 4; i += 1) {
    const ghost = scene.add
      .image(sprite.x - i * 38, sprite.y, sprite.texture.key)
      .setScale(sprite.scaleX, sprite.scaleY)
      .setRotation(sprite.rotation)
      .setTintFill(0x39ff14)
      .setAlpha(0.5 - i * 0.09)
      .setDepth(sprite.depth - 0.01);
    scene.tweens.add({ targets: ghost, alpha: 0, duration: 260 + i * 60, onComplete: () => ghost.destroy() });
  }
}

// ------------------------------------------------------------ oily tyre
// While the oil works (tyre.oilTimer >= 0) the tyre glints and, when it
// rolls, leaves dark marks on the road that fade out. Purely visual: reads
// the tyre, never writes it. State lives on scene.slickFx.
export function updateSlick(scene, tyre, time) {
  const fx = scene.slickFx || (scene.slickFx = { lastX: null, nextGlint: 0, items: [] });
  if (!tyre || tyre.oilTimer < 0) {
    fx.lastX = null;
    return;
  }
  const view = tyreView(scene.cameras.main.zoom, tyre.flat, scene.cfg || CONFIG);
  const r = view.radius;
  const drawn = scene.view || tyre; // between two physics steps
  const tx = drawn.x * PXM;
  const ty = DRIVE_Y - drawn.y * PXM - view.lift; // centre of the drawn tyre
  if (tyre.phase === 'rolling') {
    if (fx.lastX === null) fx.lastX = tyre.x;
    while (tyre.x - fx.lastX >= CONFIG.OIL_TRAIL_STEP_M) {
      fx.lastX += CONFIG.OIL_TRAIL_STEP_M;
      // a black streak (overlapping ones make a continuous trail) with a thin
      // blue sheen on top, both fading out after a moment
      const mark = scene.add
        .image(fx.lastX * PXM, DRIVE_Y - 1, 'particle')
        .setTint(0x050508)
        .setScale(3.4, 0.8)
        .setAlpha(0.9)
        .setDepth(0.25); // on the road, above the decals (0.2), below objects
      const sheen = scene.add
        .image(fx.lastX * PXM, DRIVE_Y - 2, 'particle')
        .setTint(0x5a8ae0)
        .setScale(2, 0.22)
        .setAlpha(0.7)
        .setDepth(0.26);
      for (const item of [mark, sheen]) {
        fx.items.push(item);
        scene.tweens.add({ targets: item, alpha: 0, delay: 900, duration: 1600, onComplete: () => destroyItem(fx, item) });
      }
    }
  } else {
    fx.lastX = null; // in the air: the trail continues where it lands
  }
  if (time >= fx.nextGlint) {
    fx.nextGlint = time + CONFIG.OIL_SPARKLE_MS;
    const a = Math.random() * Math.PI * 2;
    const glint = scene.add
      .image(tx + Math.cos(a) * r * 0.8, ty + Math.sin(a) * r * 0.8, 'particle')
      .setTint(0xffffff)
      .setScale(0.5)
      .setDepth(FX_DEPTH);
    fx.items.push(glint);
    scene.tweens.add({ targets: glint, alpha: 0, scale: 0.1, duration: 320, onComplete: () => destroyItem(fx, glint) });
  }
}

function destroyItem(fx, item) {
  const i = fx.items.indexOf(item);
  if (i >= 0) fx.items.splice(i, 1);
  item.destroy();
}

// resetThrow: remove every glint and trail mark at once.
export function clearSlick(scene) {
  const fx = scene.slickFx;
  if (!fx) return;
  for (const item of fx.items) {
    scene.tweens.killTweensOf(item);
    item.destroy();
  }
  fx.items = [];
  fx.lastX = null;
}
