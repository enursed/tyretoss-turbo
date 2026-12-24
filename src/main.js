// TyreToss Turbo - Phaser.Game config (1280x720, Scale.FIT, CENTER_BOTH).
// URL parameters: ?seed=123 overrides the config seed (always), ?debug enables
// the debug overlay (GameScene/debug.js) and window.tyretoss (main.js, once -
// it stays available on every screen), ?season=xmas|eve|trees|newyear|off shows
// the winter decoration on any day (visual only).

import { CONFIG } from './config.js';
import BootScene from './scenes/BootScene.js';
import MenuScene from './scenes/MenuScene.js';
import GameScene from './scenes/GameScene.js';
import HudScene from './scenes/HudScene.js';
import ResultScene from './scenes/ResultScene.js';
import ShopScene from './scenes/ShopScene.js';
import LeaderboardScene from './scenes/LeaderboardScene.js';
import { createDebugGlobals } from './debug.js';
import { forceSeason } from './world/season.js';

const params = new URLSearchParams(window.location.search);

// ?seed=123 overrides CONFIG.SEED - also without ?debug. Invalid values are
// ignored and fall back to CONFIG.SEED.
const seedText = params.get('seed');
const seedNumber = seedText !== null ? Number(seedText) : NaN;
const SEED = seedText !== null && seedText.trim() !== '' && Number.isFinite(seedNumber)
  ? seedNumber
  : CONFIG.SEED;

forceSeason(params.get('season'));

const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  width: 1280,
  height: 720,
  backgroundColor: '#a8dcf5',
  powerPreference: 'high-performance',
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
    // Fullscreen takes the whole page, not only the game canvas: the name
    // input and About overlays are HTML next to #game and would otherwise
    // stay hidden behind the fullscreen canvas (the player got stuck).
    fullscreenTarget: document.documentElement,
  },
  scene: [BootScene, MenuScene, GameScene, HudScene, ResultScene, ShopScene, LeaderboardScene],
});

// Scenes start asynchronously, so setting the registry right after the
// constructor is safe. GameScene reads both values.
game.registry.set('ttSeed', SEED);
game.registry.set('ttDebug', params.has('debug'));

// ?debug: window.tyretoss is created exactly once here and never removed, so
// simulateThrow works on the menu, result, workshop and leaderboard screens.
if (params.has('debug')) createDebugGlobals(game);
