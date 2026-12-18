// Debug helpers, active only with index.html?debug. Provides object hitboxes +
// tyre circle outlines (here) and the overlay text content via buildDebugText
// (drawn by HudScene, whose camera is never zoomed), plus
// window.tyretoss = { config, simulateThrow, game }.
// main.js calls createDebugGlobals(game) once while ?debug is set, so
// window.tyretoss stays available on every screen. GameScene calls
// setupDebug()/updateDebug()/destroyDebug() unconditionally; the overlay
// functions are no-ops when debug is off.

import { CONFIG } from './config.js';
import { simulateThrow } from './sim/simulate.js';
import { OBJECT_TYPES } from './world/objectTypes.js';
import { effectiveRestitution } from './objects/Tyre.js';

const HITBOX_COLOR = 0x00c8ff;
const TYRE_COLOR = 0xff2e88;

export function isDebugOn(game) {
  return Boolean(game.registry.get('ttDebug'));
}

// Called once from main.js while ?debug is set. window.tyretoss must survive
// scene changes, so it is NOT created/removed by the game scene.
export function createDebugGlobals(game) {
  window.tyretoss = {
    config: CONFIG,
    simulateThrow,
    game,
  };
}

export function setupDebug(gameScene, game) {
  gameScene.debug = null;
  if (!isDebugOn(game)) return;

  // Only the hitbox graphics stay here. The overlay TEXT lives in HudScene
  // (that scene's camera is never zoomed, so the text stays readable at any
  // GameScene zoom); HudScene reads it via buildDebugText().
  gameScene.debug = {
    gfx: gameScene.add.graphics().setDepth(49),
  };
}

// Removes only this scene's overlay graphics; window.tyretoss (created
// once in main.js) stays available on every screen while ?debug is set.
export function destroyDebug(gameScene) {
  if (!gameScene.debug) return;
  gameScene.debug.gfx.destroy();
  gameScene.debug = null;
}

// Builds the debug overlay text for the Game scene. Called from HudScene,
// whose camera is not zoomed, so the text is readable at any zoom level.
export function buildDebugText(gameScene) {
  const tyre = gameScene.tyre;
  const state = tyre ? tyre.phase : gameScene.state;

  // Active effects derived from tyre state (no magic strings duplicated in
  // the physics modules, so this is presentation-only).
  const effects = [];
  if (tyre) {
    if (tyre.flat) effects.push('flat');
    if (tyre.oilTimer >= 0) effects.push('oil');
    if (tyre.frictionFactor !== 1) effects.push(`friction x${tyre.frictionFactor}`);
  }

  return [
    `FPS ${Math.round(gameScene.game.loop.actualFps)}`,
    `x ${tyre ? tyre.x.toFixed(2) : '-'} m  y ${tyre ? tyre.y.toFixed(2) : '-'} m`,
    `vx ${tyre ? tyre.vx.toFixed(2) : '-'}  vy ${tyre ? tyre.vy.toFixed(2) : '-'}`,
    `state ${state}`,
    `energy ${tyre ? tyre.energy.toFixed(0) : '-'}`,
    // effective value: material restitution adjusted by the air pressure
    `restitution ${tyre ? effectiveRestitution(tyre, gameScene.cfg || CONFIG).toFixed(2) : '-'}`,
    `effects ${effects.length ? effects.join(', ') : 'none'}`,
    `seed ${gameScene.seed}`,
  ].join('\n');
}

// Called from GameScene.update() every frame (no-op without ?debug).
export function updateDebug(gameScene) {
  const debug = gameScene.debug;
  if (!debug) return;

  const tyre = gameScene.tyre;

  // Hitboxes and the tyre circle as outlines.
  const g = debug.gfx;
  g.clear();
  // Must match GameScene's DRIVE_Y: objects and the tyre drive on the far
  // lane, so their outlines sit on the drive line, not the road top edge.
  const driveY = CONFIG.ROAD_TOP_Y + CONFIG.DRIVE_LINE_OFFSET_PX;
  const pxm = CONFIG.PX_PER_METER;

  for (const obj of gameScene.track.objects) {
    const def = OBJECT_TYPES[obj.type];
    const x = obj.x * pxm;
    const w = def.widthM * pxm;
    const h = def.heightM * pxm;
    g.lineStyle(2, HITBOX_COLOR, 0.9);
    g.strokeRect(x, driveY - h, w, h);
  }

  if (tyre) {
    const cx = tyre.x * pxm;
    const cy = driveY - tyre.y * pxm;
    const r = CONFIG.TYRE_RADIUS * pxm;
    g.lineStyle(2, TYRE_COLOR, 0.95);
    g.strokeCircle(cx, cy, r);
    // A radius line makes the rotation visible in debug mode.
    g.lineBetween(cx, cy, cx + Math.cos(tyre.rotation) * r, cy - Math.sin(tyre.rotation) * r);
  }
}