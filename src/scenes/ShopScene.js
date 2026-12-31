// ShopScene ("Werkstatt"/"Workshop"): buy the twelve upgrades with coins, shown
// as a grid of cards that grows downwards and scrolls (mouse wheel, arrow
// keys, draggable scrollbar, finger drag on touch) once the rows no longer
// fit the viewport. The
// four base upgrades are always available; the eight prestige items are greyed
// out with the retread-star count that unlocks them until the player
// retreads. All money/level/unlock logic comes from src/progress.js
// (buyUpgrade, upgradePrice, unlockedUpgradeKeys, unlockStars) and
// src/systems/Storage.js - this scene only draws and calls them.

import { centredTexture } from '../world/textures.js';
import { CONFIG } from '../config.js';
import {
  defaultProgress,
  upgradePrice,
  buyUpgrade,
  canRetread,
  retread,
  unlockedUpgradeKeys,
  unlockStars,
} from '../progress.js';
import { storage } from '../systems/Storage.js';
import { sound } from '../systems/Sound.js';
import { t, formatCoins } from '../i18n.js';
import { coinLabel } from '../systems/coinLabel.js';
import { starPill } from '../systems/starPill.js';

const OUTLINE = 0x1a1a1a;
const S = 3; // icons are drawn at 3x and displayed at 1/3 scale (BootScene pattern)
const OUT_W = 3 * S; // 3 px dark stroke on screen

// Icon textures: 48x48 screen px, drawn at S times.
const ICON_SIZE = 48;

// Card viewport and scrolling: the card grid is clipped to the rect between
// the title and the bottom buttons; a slim scrollbar sits to its right.
const VIEW_TOP = 118; // the title (y 70, 52 px) ends well above this
const VIEW_BOTTOM = 612; // the bottom buttons (y 668) start below this
const VIEW_X1 = 1256; // right edge of the clipped area, left of the scrollbar
const ROW_PITCH = 165;
const FIRST_ROW_Y = 200;
const SCROLLBAR_X = 1262;
const SCROLLBAR_W = 8;
const WHEEL_STEP = 60; // px per mouse wheel notch (deltaY ~100)
const WHEEL_LINE_PX = 33; // px per line when the wheel reports lines (deltaMode 1)
const DRAG_SLOP = 10; // px a finger must move before a touch becomes a list drag

const ICONS = {
  // lightning bolt: more launch speed
  power: (g, u) => {
    const p = [
      [27, 3], [11, 27], [21, 27], [17, 45], [37, 19], [26, 19],
    ];
    g.fillStyle(0xffd23f, 1);
    g.fillPoints(p.map(([x, y]) => ({ x: x * u, y: y * u })), true);
    g.lineStyle(OUT_W, OUTLINE, 1);
    g.strokePoints(p.map(([x, y]) => ({ x: x * u, y: y * u })), true);
  },
  // air canister: more energy
  tank: (g, u) => {
    g.fillStyle(0x4a90d9, 1);
    g.fillRoundedRect(13 * u, 15 * u, 22 * u, 30 * u, 5 * u);
    g.fillRect(20 * u, 6 * u, 8 * u, 10 * u); // valve neck
    g.fillStyle(0xc0c0c0, 1);
    g.fillCircle(24 * u, 30 * u, 6 * u); // gauge
    g.lineStyle(OUT_W, OUTLINE, 1);
    g.strokeRoundedRect(13 * u, 15 * u, 22 * u, 30 * u, 5 * u);
    g.strokeRect(20 * u, 6 * u, 8 * u, 10 * u);
    g.strokeCircle(24 * u, 30 * u, 6 * u);
  },
  // tyre with rim: better tyre quality
  quality: (g, u) => {
    g.fillStyle(0x2b2b2b, 1);
    g.fillCircle(24 * u, 24 * u, 20 * u);
    g.fillStyle(0xc9c9c9, 1);
    g.fillCircle(24 * u, 24 * u, 10 * u);
    g.fillStyle(0x8a8a8a, 1);
    g.fillCircle(24 * u, 24 * u, 4 * u);
    g.lineStyle(OUT_W, OUTLINE, 1);
    g.strokeCircle(24 * u, 24 * u, 20 * u);
    g.strokeCircle(24 * u, 24 * u, 10 * u);
  },
  // wedge: higher launch ramp
  ramp: (g, u) => {
    // Phaser's fillPoints/strokePoints need {x, y} objects, not [x, y] pairs.
    const p = [
      { x: 4 * u, y: 44 * u }, { x: 44 * u, y: 44 * u }, { x: 44 * u, y: 12 * u },
    ];
    g.fillStyle(0xe8842c, 1);
    g.fillPoints(p, true);
    g.lineStyle(OUT_W, OUTLINE, 1);
    g.strokePoints(p, true);
    g.lineStyle(2 * S, OUTLINE, 1); // ramp stripes
    g.lineBetween(20 * u, 44 * u, 32 * u, 32 * u);
    g.lineBetween(30 * u, 44 * u, 40 * u, 34 * u);
  },
  // squat compressor box with a white arrow: turbo boost
  turbo: (g, u) => {
    g.fillStyle(0xd9534f, 1);
    g.fillRoundedRect(8 * u, 18 * u, 32 * u, 22 * u, 4 * u);
    g.lineStyle(OUT_W, OUTLINE, 1);
    g.strokeRoundedRect(8 * u, 18 * u, 32 * u, 22 * u, 4 * u);
    // white arrow pointing right
    const a = [
      [14, 25], [24, 25], [24, 21], [33, 29], [24, 37], [24, 33], [14, 33],
    ].map(([x, y]) => ({ x: x * u, y: y * u }));
    g.fillStyle(0xffffff, 1);
    g.fillPoints(a, true);
    g.lineStyle(2 * S, OUTLINE, 1);
    g.strokePoints(a, true);
  },
  // coil spring between two plates: shock absorbers
  shock: (g, u) => {
    g.fillStyle(0x5a5a5a, 1);
    g.fillRect(10 * u, 6 * u, 28 * u, 6 * u); // top plate
    g.fillRect(10 * u, 36 * u, 28 * u, 6 * u); // bottom plate
    g.lineStyle(OUT_W, OUTLINE, 1);
    g.strokeRect(10 * u, 6 * u, 28 * u, 6 * u);
    g.strokeRect(10 * u, 36 * u, 28 * u, 6 * u);
    // yellow zig-zag coil
    const coil = [
      [24, 12], [15, 16], [33, 20], [15, 24], [33, 28], [15, 32], [24, 36],
    ].map(([x, y]) => ({ x: x * u, y: y * u }));
    g.lineStyle(3 * S, 0xffd23f, 1);
    g.strokePoints(coil, false);
  },
  // short green coil with an upward arrow: jump spring
  spring: (g, u) => {
    const arrow = [
      [24, 3], [13, 15], [20, 15], [20, 26], [28, 26], [28, 15], [35, 15],
    ].map(([x, y]) => ({ x: x * u, y: y * u }));
    g.fillStyle(0x3fae4e, 1);
    g.fillPoints(arrow, true);
    g.lineStyle(OUT_W, OUTLINE, 1);
    g.strokePoints(arrow, true);
    const coil = [
      [24, 31], [15, 35], [33, 39], [24, 43],
    ].map(([x, y]) => ({ x: x * u, y: y * u }));
    g.lineStyle(3 * S, 0x3fae4e, 1);
    g.strokePoints(coil, false);
  },
  // radar circle with a green sweep: helper radar
  radar: (g, u) => {
    g.fillStyle(0xa9dcf5, 1);
    g.fillCircle(24 * u, 24 * u, 18 * u);
    g.lineStyle(OUT_W, OUTLINE, 1);
    g.strokeCircle(24 * u, 24 * u, 18 * u);
    g.lineStyle(2 * S, OUTLINE, 1);
    g.strokeCircle(24 * u, 24 * u, 10 * u); // inner ring
    g.lineStyle(3 * S, 0x3fae4e, 1); // sweep line from the centre
    g.lineBetween(24 * u, 24 * u, 36 * u, 12 * u);
  },
  // black tyre with grey rim and a checkered flag corner: racing tyres
  racing: (g, u) => {
    g.fillStyle(0x2b2b2b, 1);
    g.fillCircle(21 * u, 27 * u, 17 * u);
    g.fillStyle(0xc9c9c9, 1);
    g.fillCircle(21 * u, 27 * u, 8 * u);
    g.lineStyle(OUT_W, OUTLINE, 1);
    g.strokeCircle(21 * u, 27 * u, 17 * u);
    g.strokeCircle(21 * u, 27 * u, 8 * u);
    // checkered flag corner (2x2 black/white squares) at the top right
    for (let r = 0; r < 2; r += 1) {
      for (let c = 0; c < 2; c += 1) {
        g.fillStyle((r + c) % 2 === 0 ? 0xffffff : 0x1a1a1a, 1);
        g.fillRect((31 + c * 6) * u, (3 + r * 6) * u, 6 * u, 6 * u);
      }
    }
    g.lineStyle(2 * S, OUTLINE, 1);
    g.strokeRect(31 * u, 3 * u, 12 * u, 12 * u);
  },
  // wraparound sunglasses, front view: two dark trapezoid lenses, a short
  // bridge, thin temples and a white diagonal glint per lens
  shades: (g, u) => {
    const left = [
      { x: 4 * u, y: 16 * u }, { x: 21 * u, y: 16 * u },
      { x: 19 * u, y: 32 * u }, { x: 7 * u, y: 32 * u },
    ];
    const right = [
      { x: 27 * u, y: 16 * u }, { x: 44 * u, y: 16 * u },
      { x: 41 * u, y: 32 * u }, { x: 29 * u, y: 32 * u },
    ];
    g.fillStyle(0x2b2b2b, 1);
    g.fillPoints(left, true);
    g.fillPoints(right, true);
    g.lineStyle(OUT_W, OUTLINE, 1);
    g.strokePoints(left, true);
    g.strokePoints(right, true);
    // short bridge between the lenses
    g.lineStyle(3 * S, OUTLINE, 1);
    g.lineBetween(21 * u, 19 * u, 27 * u, 19 * u);
    // thin temples folding back at the outer top corners
    g.lineStyle(2 * S, OUTLINE, 1);
    g.lineBetween(4 * u, 17 * u, 2 * u, 20 * u);
    g.lineBetween(44 * u, 17 * u, 46 * u, 20 * u);
    // white diagonal glint per lens
    g.lineStyle(2 * S, 0xffffff, 1);
    g.lineBetween(9 * u, 29 * u, 15 * u, 19 * u);
    g.lineBetween(32 * u, 29 * u, 38 * u, 19 * u);
  },
  // microchip: rounded dark-blue square with light-grey pins on all four
  // sides, thin circuit lines and a neon-pink core (KI-Tuning)
  ai: (g, u) => {
    // pins first (they stick out of the body and touch its edges): 3 per side
    // with a dark outline, light grey alone vanishes on the cream card
    g.fillStyle(0xd8dde6, 1);
    g.lineStyle(2 * S, OUTLINE, 1);
    for (const off of [14, 22, 30]) {
      for (const [x, y, w, h] of [
        [off - 2, 4, 4, 8], // top (y 4..12)
        [off - 2, 36, 4, 8], // bottom (y 36..44)
        [4, off - 2, 8, 4], // left (x 4..12)
        [36, off - 2, 8, 4], // right (x 36..44)
      ]) {
        g.fillRect(x * u, y * u, w * u, h * u);
        g.strokeRect(x * u, y * u, w * u, h * u);
      }
    }
    // body: rounded dark-blue square, ~24x24 centred on 24x24
    g.fillStyle(0x1d2a55, 1);
    g.fillRoundedRect(12 * u, 12 * u, 24 * u, 24 * u, 4 * u);
    g.lineStyle(OUT_W, OUTLINE, 1);
    g.strokeRoundedRect(12 * u, 12 * u, 24 * u, 24 * u, 4 * u);
    // thin circuit lines from the core towards the pins
    g.lineStyle(2 * S, 0x8fa0d8, 1);
    g.lineBetween(18 * u, 24 * u, 12 * u, 24 * u);
    g.lineBetween(30 * u, 24 * u, 36 * u, 24 * u);
    g.lineBetween(24 * u, 18 * u, 24 * u, 12 * u);
    g.lineBetween(24 * u, 30 * u, 24 * u, 36 * u);
    // neon-pink core
    g.fillStyle(0xff4fa3, 1);
    g.fillRect(20 * u, 20 * u, 8 * u, 8 * u);
    g.lineStyle(2 * S, OUTLINE, 1);
    g.strokeRect(20 * u, 20 * u, 8 * u, 8 * u);
  },
  // stick-on wheel-balancing weight strip: four zinc-grey segments with thin
  // gaps on a slightly wider red adhesive tape whose right end peels up
  weights: (g, u) => {
    // peeled tape corner first: it lifts from behind the tape's right end
    const flap = [
      { x: 35 * u, y: 24 * u }, { x: 43 * u, y: 14 * u }, { x: 46 * u, y: 17 * u }, { x: 38 * u, y: 31 * u },
    ];
    g.fillStyle(0xd8433a, 1);
    g.fillPoints(flap, true);
    g.lineStyle(2 * S, OUTLINE, 1);
    g.strokePoints(flap, true);
    // red adhesive tape, slightly wider than the 30 u weight strip; its lower
    // part shows below the segments. Tape and flap are centred in the 48 u icon.
    g.fillStyle(0xd8433a, 1);
    g.fillRect(3 * u, 22 * u, 34 * u, 14 * u);
    g.lineStyle(OUT_W, OUTLINE, 1);
    g.strokeRect(3 * u, 22 * u, 34 * u, 14 * u);
    // four zinc-grey segments (6 u wide, 2 u gaps), each with a dark outline
    // and a light top highlight
    for (let i = 0; i < 4; i += 1) {
      const x = 5 + i * 8;
      g.fillStyle(0xb8bec6, 1);
      g.fillRect(x * u, 10 * u, 6 * u, 19 * u);
      g.lineStyle(2 * S, OUTLINE, 1);
      g.strokeRect(x * u, 10 * u, 6 * u, 19 * u);
      g.lineStyle(2 * S, 0xe8ecf1, 1);
      g.lineBetween((x + 1) * u, 12 * u, (x + 5) * u, 12 * u);
    }
  },
  // dark screen with green code raining down: better physics
  matrix: (g, u) => {
    g.fillStyle(0x07140a, 1);
    g.fillRoundedRect(4 * u, 4 * u, 40 * u, 40 * u, 6 * u);
    // per column: x, y of the bright head, signs above it (fading upwards)
    const columns = [[8, 24, 3], [15, 36, 5], [22, 18, 2], [29, 32, 4], [36, 38, 4]];
    for (const [x, head, tail] of columns) {
      for (let i = 0; i <= tail; i += 1) {
        g.fillStyle(i === 0 ? 0xe4ffd0 : 0x39d353, i === 0 ? 1 : 1 - i * 0.17);
        // every sign a little different: full, left or right half
        const wide = (x + i) % 3 === 0;
        g.fillRect((x + ((x + i) % 3 === 1 ? 2 : 0)) * u, (head - i * 6) * u, (wide ? 5 : 3) * u, 4 * u);
      }
    }
    g.lineStyle(OUT_W, OUTLINE, 1);
    g.strokeRoundedRect(4 * u, 4 * u, 40 * u, 40 * u, 6 * u);
  },
  // an oil drop in front of a ramp: slick onto the jump
  oilcombo: (g, u) => {
    const ramp = [{ x: 14 * u, y: 42 * u }, { x: 45 * u, y: 42 * u }, { x: 45 * u, y: 16 * u }];
    g.fillStyle(0xe8842c, 1);
    g.fillPoints(ramp, true);
    g.lineStyle(OUT_W, OUTLINE, 1);
    g.strokePoints(ramp, true);
    // the drop: a circle with a point on top, blue sheen
    const drop = [];
    for (let i = 0; i <= 20; i += 1) {
      const a = (-35 + (250 * i) / 20) * (Math.PI / 180);
      drop.push({ x: (16 + 10 * Math.cos(a)) * u, y: (28 + 10 * Math.sin(a)) * u });
    }
    drop.push({ x: 16 * u, y: 5 * u });
    g.fillStyle(0x14141a, 1);
    g.fillPoints(drop, true);
    g.lineStyle(2 * S, 0x5a8ae0, 1);
    g.strokePoints(drop, true);
    g.fillStyle(0x9fc0ff, 1);
    g.fillEllipse(12.5 * u, 29 * u, 3.5 * u, 7 * u);
  },
};

function makeIconTexture(scene, key, draw) {
  const g = scene.add.graphics();
  draw(g, S);
  g.generateTexture(key, ICON_SIZE * S, ICON_SIZE * S);
  g.destroy();
}

export default class ShopScene extends Phaser.Scene {
  constructor() {
    super({ key: 'Shop' });
  }

  create() {
    this.progress = defaultProgress();
    this.confirmLayer = null;
    sound.setMusicMood('calm'); // workshop music: calm and quiet
    sound.setMusicIntensity(0.3);

    // every upgrade: the four base keys plus the prestige items
    for (const key of [...CONFIG.UPGRADE_KEYS, ...CONFIG.PRESTIGE_UPGRADE_KEYS]) {
      makeIconTexture(this, `up-${key}`, ICONS[key]);
    }

    this.buildBackground();
    this.buildTitle();
    // coin balance: coin icon replaces the word "Coins"
    this.coinsText = coinLabel(this, 1256, 44, {
      value: formatCoins(0),
      size: 28,
      style: {
        fontFamily: '"Arial Black", Arial, sans-serif',
        fontSize: '26px',
        fontStyle: 'bold',
        color: '#ffd23f',
        stroke: '#1a1a1a',
        strokeThickness: 6,
      },
      align: 'right',
      depth: 10,
    });
    this.cardsLayer = this.add.container(0, 0).setDepth(5);
    // Scroll state lives on the scene, not inside cardsLayer: refresh()
    // rebuilds every card (removeAll) and must keep the scroll position.
    this.scrollY = 0; // reset to the top each time the scene starts
    this.maxScroll = 0;
    this.contentH = 0;
    this.scrollbarDragging = false;
    // Touch: a finger on the card area drags the list like a native scroll
    // box. moved = the finger travelled more than DRAG_SLOP, so its release
    // is not a tap on a card or button (reset on the next touch).
    this.dragScroll = { active: false, moved: false, startY: 0, startScroll: 0 };
    this.buildViewport();
    this.buildScrollbar();
    this.buildScrollInput();
    this.buildPrestigeText();
    this.buildResetButton();
    this.buildRetreadButton();
    this.buildBackButton();
    this.refresh();

    storage.loadProgress().then((progress) => {
      if (!this.scene.isActive()) return; // scene left while loading
      this.progress = progress;
      this.refresh();
    });

    this.input.keyboard.on('keydown-ESC', () => {
      if (this.confirmLayer) this.hideConfirm();
      else this.goBack();
    });
  }

  refresh() {
    this.coinsText.setValue(formatCoins(this.progress.coins));
    this.refreshPrestige();
    this.renderCards();
  }

  // ------------------------------------------------------------- prestige

  // Per-star bonuses come from CONFIG (never hard-coded): 0.25 -> 25 %,
  // 0.05 -> 5 %. The workshop shows the CURRENT total (stars so far).
  // Two lines (star pill, then the bonus) so it stays clear of the title.
  buildPrestigeText() {
    this.prestigePill = null; // the scene object survives a restart, the pill does not
    this.prestigeText = this.add
      .text(24, 63, '', {
        fontFamily: '"Arial Black", Arial, sans-serif',
        fontSize: '19px',
        fontStyle: 'bold',
        color: '#ffd23f',
        stroke: '#1a1a1a',
        strokeThickness: 5,
      })
      .setOrigin(0, 0.5)
      .setDepth(10)
      .setVisible(false);
  }

  refreshPrestige() {
    const n = this.progress.prestige || 0;
    if (this.prestigePill) this.prestigePill.destroy();
    this.prestigePill = n > 0 ? starPill(this, 24, 30, n).setDepth(10) : null;
    if (n <= 0) {
      this.prestigeText.setVisible(false);
    } else {
      const coinsPct = Math.round(n * CONFIG.PRESTIGE_COIN_BONUS * 100);
      const powerPct = Math.round(n * CONFIG.PRESTIGE_POWER_BONUS * 100);
      this.prestigeText
        .setText(t('shop.prestigeBonus', { coins: coinsPct, power: powerPct }))
        .setVisible(true);
    }
    // The retread button only appears while every upgrade is maxed.
    this.retreadButton.setVisible(canRetread(this.progress));
  }

  buildBackground() {
    const sky = this.add.graphics().setDepth(-10);
    sky.fillGradientStyle(0x7ec8f0, 0x7ec8f0, 0xcfeeff, 0xcfeeff, 1);
    sky.fillRect(0, 0, 1280, 720);
  }

  buildTitle() {
    this.add
      .text(640, 70, t('shop.title'), {
        fontFamily: '"Arial Black", Arial, sans-serif',
        fontSize: '52px',
        fontStyle: 'bold',
        color: '#ffffff',
        stroke: '#1a1a1a',
        strokeThickness: 10,
      })
      .setOrigin(0.5)
      .setDepth(10);
  }

  // ---------------------------------------------------------------- cards

  // Cards in a growing grid: base keys first, then the prestige items, in
  // row-major order. Column x / row y come from the card index (col = i % 3,
  // row = floor(i / 3)); rows = ceil(keys / 3). The grid sits between the
  // title (y 70) and the three bottom buttons (y 668) and is clipped to the
  // viewport rect; it scrolls when the rows no longer fit.
  renderCards() {
    this.cardsLayer.removeAll(true);
    const keys = [...CONFIG.UPGRADE_KEYS, ...CONFIG.PRESTIGE_UPGRADE_KEYS];
    const cols = [220, 640, 1060];
    const rows = Math.ceil(keys.length / 3);
    // content extent: top of the first card to the bottom of the last one.
    // maxScroll is measured from the content bottom to the viewport bottom,
    // so the last row becomes fully visible when scrolled all the way down.
    const contentTop = FIRST_ROW_Y - 75;
    const contentBottom = FIRST_ROW_Y + ROW_PITCH * (rows - 1) + 75;
    this.contentH = contentBottom - contentTop;
    this.maxScroll = Math.max(0, contentBottom - VIEW_BOTTOM);
    this.scrollY = Phaser.Math.Clamp(this.scrollY, 0, this.maxScroll);
    keys.forEach((key, i) => {
      this.cardsLayer.add(
        this.buildCard(key, cols[i % 3], FIRST_ROW_Y + ROW_PITCH * Math.floor(i / 3)),
      );
    });
    this.applyScroll();
  }

  // ---------------------------------------------------------------- scroll

  buildViewport() {
    // Geometry mask clips the cards to the viewport rect. Phaser masks do
    // NOT block input - the buy/locked handlers check inViewport() instead.
    const g = this.add.graphics().setVisible(false);
    g.fillStyle(0xffffff, 1);
    g.fillRect(0, VIEW_TOP, VIEW_X1, VIEW_BOTTOM - VIEW_TOP);
    this.cardsLayer.setMask(g.createGeometryMask());
  }

  inViewport(pointer) {
    return (
      pointer.x >= 0 && pointer.x <= VIEW_X1 &&
      pointer.y >= VIEW_TOP && pointer.y <= VIEW_BOTTOM
    );
  }

  buildScrollbar() {
    const trackH = VIEW_BOTTOM - VIEW_TOP;
    this.scrollbarTrack = this.add.graphics().setDepth(10).setVisible(false);
    this.scrollbarTrack.fillStyle(0x1a1a1a, 0.18);
    this.scrollbarTrack.fillRoundedRect(
      SCROLLBAR_X, VIEW_TOP, SCROLLBAR_W, trackH, SCROLLBAR_W / 2,
    );
    // clickable/draggable area: a little wider than the visible track
    this.scrollbarTrack.setInteractive(
      new Phaser.Geom.Rectangle(
        SCROLLBAR_X - 6, VIEW_TOP, SCROLLBAR_W + 12, trackH,
      ),
      Phaser.Geom.Rectangle.Contains,
    );
    this.scrollbarThumb = this.add.graphics().setDepth(11).setVisible(false);
  }

  buildScrollInput() {
    // Proportional like a native scroll box: a mouse notch (deltaY ~100 px)
    // moves about WHEEL_STEP, a trackpad's many small deltas scroll smoothly.
    // deltaMode 1 (lines, Firefox) is converted to pixels first.
    this.input.on('wheel', (pointer, over, deltaX, deltaY) => {
      if (this.confirmLayer || this.maxScroll <= 0) return;
      const lines = pointer.event && pointer.event.deltaMode === 1;
      const px = lines ? deltaY * WHEEL_LINE_PX : deltaY;
      this.scrollBy(Phaser.Math.Clamp(px * (WHEEL_STEP / 100), -ROW_PITCH, ROW_PITCH));
    });
    // arrow keys scroll by exactly one row pitch
    this.input.keyboard.on('keydown-UP', () => {
      if (this.confirmLayer || this.maxScroll <= 0) return;
      this.scrollBy(-ROW_PITCH);
    });
    this.input.keyboard.on('keydown-DOWN', () => {
      if (this.confirmLayer || this.maxScroll <= 0) return;
      this.scrollBy(ROW_PITCH);
    });
    // scrollbar: click anywhere on the track to jump, then drag the thumb
    this.scrollbarTrack.on('pointerdown', (pointer) => {
      this.scrollbarDragging = true;
      this.scrollToPointer(pointer.y);
    });
    // touch: drag the card list itself (a mouse keeps wheel and scrollbar)
    this.input.on('pointerdown', (pointer) => {
      if (!pointer.wasTouch) return;
      this.dragScroll.moved = false;
      this.dragScroll.active = this.inViewport(pointer);
      this.dragScroll.startY = pointer.y;
      this.dragScroll.startScroll = this.scrollY;
    });
    this.input.on('pointermove', (pointer) => {
      if (this.scrollbarDragging) this.scrollToPointer(pointer.y);
      const d = this.dragScroll;
      if (!d.active || !pointer.isDown) return;
      const dy = pointer.y - d.startY;
      if (!d.moved && Math.abs(dy) > DRAG_SLOP) d.moved = true;
      if (d.moved) {
        this.scrollY = Phaser.Math.Clamp(d.startScroll - dy, 0, this.maxScroll);
        this.applyScroll();
      }
    });
    const release = () => {
      this.scrollbarDragging = false;
      this.dragScroll.active = false;
    };
    this.input.on('pointerup', release);
    this.input.on('pointerupoutside', release); // mouse let go beside the game
  }

  // A tap on a card or a buy button. A mouse acts on press (as before); a
  // finger acts on release, and only if it did not drag the list, so
  // scrolling never buys anything by accident.
  onTap(obj, fn) {
    obj.on('pointerdown', (pointer) => {
      if (pointer.wasTouch || !this.inViewport(pointer)) return;
      fn();
    });
    obj.on('pointerup', (pointer) => {
      if (!pointer.wasTouch || this.dragScroll.moved || !this.inViewport(pointer)) return;
      fn();
    });
  }

  scrollBy(dy) {
    this.scrollY = Phaser.Math.Clamp(this.scrollY + dy, 0, this.maxScroll);
    this.applyScroll();
  }

  // Maps a pointer y onto the scrollbar track so the thumb centre follows
  // the pointer exactly (same mapping applyScroll uses to draw the thumb).
  scrollToPointer(y) {
    const trackH = VIEW_BOTTOM - VIEW_TOP;
    const thumbH = (trackH * trackH) / this.contentH;
    const fraction = Phaser.Math.Clamp(
      (y - VIEW_TOP - thumbH / 2) / (trackH - thumbH),
      0,
      1,
    );
    this.scrollY = fraction * this.maxScroll;
    this.applyScroll();
  }

  // Moves the cards and redraws the scrollbar thumb. Called after every
  // scroll change and after renderCards() rebuilt the cards.
  applyScroll() {
    this.cardsLayer.y = -this.scrollY;
    // cards outside the clipped area are not even drawn
    for (const card of this.cardsLayer.list) {
      const y = card.y - this.scrollY;
      card.setVisible(y + 80 > VIEW_TOP && y - 80 < VIEW_BOTTOM);
    }
    const scrollable = this.maxScroll > 0;
    this.scrollbarTrack.setVisible(scrollable);
    this.scrollbarThumb.setVisible(scrollable);
    if (!scrollable) return;
    const trackH = VIEW_BOTTOM - VIEW_TOP;
    // thumb height = visible share of the content
    const thumbH = (trackH * (VIEW_BOTTOM - VIEW_TOP)) / this.contentH;
    const thumbY =
      VIEW_TOP + (this.scrollY / this.maxScroll) * (trackH - thumbH);
    this.scrollbarThumb.clear();
    this.scrollbarThumb.fillStyle(0x1a1a1a, 0.45);
    this.scrollbarThumb.fillRoundedRect(
      SCROLLBAR_X, thumbY, SCROLLBAR_W, thumbH, SCROLLBAR_W / 2,
    );
  }

  // An image of something painted around (0, 0).
  painted(name, w, h, draw) {
    return this.add.image(0, 0, centredTexture(this, `shop-${name}`, draw, w, h));
  }

  // Smaller card, 390 x 150, centred on (x, y) - offsets span -195..195 and
  // -75..75. Locked items (not enough retread stars) are greyed out: grey
  // background, faded icon, grey texts, no pips and no buy button, only the
  // star count that unlocks them.
  buildCard(key, x, y) {
    const unlocked = unlockedUpgradeKeys(this.progress.prestige).includes(key);
    const level = this.progress.upgrades[key] || 0;
    const maxed = level >= CONFIG.UPGRADE_LEVEL_MAX;
    const price = upgradePrice(key, level);
    const affordable = !maxed && this.progress.coins >= price;

    const card = this.add.container(x, y);

    // Backgrounds, pips and buttons are images: some twenty cards made of
    // Graphics were rebuilt in every frame, which stutters on tablets.
    card.add(this.painted(`card-${unlocked}`, 396, 156, (g) => {
      g.fillStyle(unlocked ? 0xfff6e0 : 0xd8d8d8, 1);
      g.fillRoundedRect(-195, -75, 390, 150, 14);
      g.lineStyle(4, OUTLINE, 1);
      g.strokeRoundedRect(-195, -75, 390, 150, 14);
    }));

    // icon
    const icon = this.add.image(-150, -8, `up-${key}`).setScale(1 / 3);
    if (!unlocked) icon.setAlpha(0.35);
    card.add(icon);

    // name + description
    card.add(
      this.add
        .text(-108, -50, t(`shop.${key}.name`), {
          fontFamily: '"Arial Black", Arial, sans-serif',
          fontSize: '20px',
          fontStyle: 'bold',
          color: unlocked ? '#1a1a1a' : '#7a7a7a',
        })
        .setOrigin(0, 0.5),
    );
    card.add(
      this.add
        .text(-108, -34, t(`shop.${key}.desc`), {
          fontFamily: 'Arial, sans-serif',
          fontSize: '14px',
          fontStyle: 'bold',
          color: unlocked ? '#4a4a4a' : '#7a7a7a',
          wordWrap: { width: 290, maxLines: 2 },
        })
        .setOrigin(0, 0),
    );

    if (!unlocked) {
      // where the buy button would be: the star count that unlocks the item,
      // right-aligned to the button's right edge (its x + half its width).
      const pill = starPill(this, 112 + 75, 45, unlockStars(key), { align: 'right' });
      card.add(pill);
      card.add(
        this.add
          .text(pill.x - pill.width / 2 - 8, 45, t('shop.unlockAt'), {
            fontFamily: '"Arial Black", Arial, sans-serif',
            fontSize: '16px',
            fontStyle: 'bold',
            color: '#7a7a7a',
          })
          .setOrigin(1, 0.5),
      );
      // Clicking a locked card answers with a soft "no" (grey card, no hover).
      card.setInteractive(
        new Phaser.Geom.Rectangle(-195, -75, 390, 150),
        Phaser.Geom.Rectangle.Contains,
      );
      this.onTap(card, () => {
        sound.unlock();
        sound.denied();
      });
      return card; // no pips, no buy button: only the denied sound
    }

    // level pips: one per purchasable level
    for (let i = 0; i < CONFIG.UPGRADE_LEVEL_MAX; i += 1) {
      const filled = i < level;
      card.add(this.painted(`pip-${filled}`, 20, 20, (g) => {
        g.fillStyle(filled ? 0xffd23f : 0xd8d8d8, 1);
        g.fillCircle(0, 0, 7);
        g.lineStyle(3, OUTLINE, 1);
        g.strokeCircle(0, 0, 7);
      }).setPosition(-100 + i * 22, 30));
    }

    // buy button (shows the price, grey when too expensive or maxed)
    card.add(this.buildBuyButton(key, 112, 45, maxed, affordable, price));

    return card;
  }

  buildBuyButton(key, x, y, maxed, affordable, price) {
    const w = 150; // wide enough for "22.551 Münzen"
    const h = 40;
    const container = this.add.container(x, y);
    const color = maxed || !affordable ? 0x9a9a9a : 0x3fae4e;
    container.add(this.painted(`buy-${color}`, w + 6, h + 6, (g) => {
      g.fillStyle(color, 1);
      g.fillRoundedRect(-w / 2, -h / 2, w, h, 12);
      g.lineStyle(3, OUTLINE, 1);
      g.strokeRoundedRect(-w / 2, -h / 2, w, h, 12);
    }));

    const labelStyle = {
      fontFamily: '"Arial Black", Arial, sans-serif',
      fontSize: '16px',
      fontStyle: 'bold',
      color: maxed || !affordable ? '#e8e8e8' : '#ffffff',
      stroke: '#1a1a1a',
      strokeThickness: 4,
    };
    if (maxed) {
      container.add(this.add.text(0, 0, t('shop.owned'), labelStyle).setOrigin(0.5));
    } else {
      // price with a coin icon instead of the word "coins", centred in the button
      container.add(
        coinLabel(this, 0, 0, {
          value: formatCoins(price),
          size: 18,
          style: labelStyle,
          align: 'center',
        }),
      );
    }

    if (!maxed && affordable) {
      container.setInteractive(
        new Phaser.Geom.Rectangle(-w / 2, -h / 2, w, h),
        Phaser.Geom.Rectangle.Contains,
      );
      container.on('pointerover', (pointer) => {
        if (this.inViewport(pointer)) {
          this.tweens.add({ targets: container, scale: 1.07, duration: 120 });
        }
      });
      container.on('pointerout', () => this.tweens.add({ targets: container, scale: 1, duration: 120 }));
      this.onTap(container, () => {
        sound.unlock();
        this.buy(key);
      });
    } else if (!maxed) {
      // Too expensive: the click answers with a soft "no" (no hover scale).
      container.setInteractive(
        new Phaser.Geom.Rectangle(-w / 2, -h / 2, w, h),
        Phaser.Geom.Rectangle.Contains,
      );
      this.onTap(container, () => {
        sound.unlock();
        sound.denied();
      });
    }
    return container;
  }

  buy(key) {
    const result = buyUpgrade(this.progress, key);
    if (result.error) return; // greyed-out buttons never fire; safety only
    this.progress = result.progress;
    storage.saveProgress(this.progress);
    sound.buyChime();
    this.refresh();
  }

  // ---------------------------------------------------------------- reset

  buildResetButton() {
    const w = 250;
    const h = 44;
    const container = this.add.container(150, 668).setDepth(10);
    const gfx = this.add.graphics();
    gfx.fillStyle(0xd9534f, 1);
    gfx.fillRoundedRect(-w / 2, -h / 2, w, h, 12);
    gfx.lineStyle(3, OUTLINE, 1);
    gfx.strokeRoundedRect(-w / 2, -h / 2, w, h, 12);
    container.add(gfx);
    container.add(
      this.add
        .text(0, 0, t('shop.reset'), {
          fontFamily: 'Arial, sans-serif',
          fontSize: '18px',
          fontStyle: 'bold',
          color: '#ffffff',
          stroke: '#1a1a1a',
          strokeThickness: 4,
        })
        .setOrigin(0.5),
    );
    container.setInteractive(
      new Phaser.Geom.Rectangle(-w / 2, -h / 2, w, h),
      Phaser.Geom.Rectangle.Contains,
    );
    container.on('pointerdown', () => {
      sound.unlock();
      sound.click();
      this.showConfirm(
        t('shop.resetConfirm'),
        t('shop.resetYes'),
        0xd9534f,
        () => this.doReset(),
      );
    });
    this.resetButton = container;
  }

  // ---------------------------------------------------------------- retread

  buildRetreadButton() {
    // Same shape and size as the reset button, gold instead of red; the
    // label has no stroke so the dark text stays readable on gold.
    const w = 250;
    const h = 44;
    const container = this.add.container(1130, 668).setDepth(10);
    const gfx = this.add.graphics();
    gfx.fillStyle(0xffd23f, 1);
    gfx.fillRoundedRect(-w / 2, -h / 2, w, h, 12);
    gfx.lineStyle(3, OUTLINE, 1);
    gfx.strokeRoundedRect(-w / 2, -h / 2, w, h, 12);
    container.add(gfx);
    container.add(
      this.add
        .text(0, 0, t('shop.retread'), {
          fontFamily: 'Arial, sans-serif',
          fontSize: '18px',
          fontStyle: 'bold',
          color: '#1a1a1a',
        })
        .setOrigin(0.5),
    );
    container.setInteractive(
      new Phaser.Geom.Rectangle(-w / 2, -h / 2, w, h),
      Phaser.Geom.Rectangle.Contains,
    );
    container.on('pointerdown', () => {
      sound.unlock();
      sound.click();
      // The dialog quotes the bonus AFTER the retread (one more star).
      const n = (this.progress.prestige || 0) + 1;
      const coinsPct = Math.round(n * CONFIG.PRESTIGE_COIN_BONUS * 100);
      const powerPct = Math.round(n * CONFIG.PRESTIGE_POWER_BONUS * 100);
      this.showConfirm(
        t('shop.retreadConfirm', { coins: coinsPct, power: powerPct }),
        t('shop.retreadYes'),
        0xffd23f,
        () => this.doRetread(),
      );
    });
    this.retreadButton = container;
  }

  showConfirm(text, yesLabel, yesColor, onYes) {
    if (this.confirmLayer) return;
    this.confirmLayer = this.add.container(0, 0).setDepth(50);

    const dim = this.add.graphics();
    dim.fillStyle(0x000000, 0.55);
    dim.fillRect(0, 0, 1280, 720);
    dim.setInteractive(
      new Phaser.Geom.Rectangle(0, 0, 1280, 720),
      Phaser.Geom.Rectangle.Contains,
    ); // swallow clicks while the dialog is open
    this.confirmLayer.add(dim);

    const panel = this.add.graphics();
    panel.fillStyle(0xfff6e0, 1);
    panel.fillRoundedRect(320, 230, 640, 260, 18);
    panel.lineStyle(4, OUTLINE, 1);
    panel.strokeRoundedRect(320, 230, 640, 260, 18);
    this.confirmLayer.add(panel);

    this.confirmLayer.add(
      this.add
        .text(640, 300, text, {
          fontFamily: 'Arial, sans-serif',
          fontSize: '22px',
          fontStyle: 'bold',
          color: '#1a1a1a',
          align: 'center',
          wordWrap: { width: 560 },
        })
        .setOrigin(0.5),
    );

    this.confirmLayer.add(this.buildDialogButton(500, 420, yesLabel, yesColor, onYes));
    this.confirmLayer.add(this.buildDialogButton(780, 420, t('shop.cancel'), 0x9a9a9a, () => this.hideConfirm()));
  }

  buildDialogButton(x, y, label, color, action) {
    const w = 220;
    const h = 52;
    const container = this.add.container(x, y);
    const gfx = this.add.graphics();
    gfx.fillStyle(color, 1);
    gfx.fillRoundedRect(-w / 2, -h / 2, w, h, 12);
    gfx.lineStyle(3, OUTLINE, 1);
    gfx.strokeRoundedRect(-w / 2, -h / 2, w, h, 12);
    container.add(gfx);
    container.add(
      this.add
        .text(0, 0, label, {
          fontFamily: '"Arial Black", Arial, sans-serif',
          fontSize: '20px',
          fontStyle: 'bold',
          color: '#ffffff',
          stroke: '#1a1a1a',
          strokeThickness: 4,
        })
        .setOrigin(0.5),
    );
    container.setInteractive(
      new Phaser.Geom.Rectangle(-w / 2, -h / 2, w, h),
      Phaser.Geom.Rectangle.Contains,
    );
    container.on('pointerdown', () => {
      sound.unlock();
      sound.click();
      action();
    });
    return container;
  }

  hideConfirm() {
    if (this.confirmLayer) {
      this.confirmLayer.destroy();
      this.confirmLayer = null;
    }
  }

  doReset() {
    this.hideConfirm();
    this.progress = defaultProgress();
    storage.saveProgress(this.progress);
    // The HUD record is max(saved, session), and the last result belongs to
    // the old saved game: forget both ("Back" then leads to the menu).
    this.registry.set('ttSessionBest', 0);
    this.registry.remove('ttLastResult');
    this.refresh();
  }

  doRetread() {
    // retread() re-checks the conditions; on success coins and upgrades go
    // to 0, the best distance stays and prestige goes up by one star.
    const result = retread(this.progress);
    this.hideConfirm();
    if (result.error) return; // safety: the button only shows when possible
    this.progress = result.progress;
    storage.saveProgress(this.progress);
    sound.retreadChord(); // fresh tyres: warm chord
    this.refresh();
  }

  // ---------------------------------------------------------------- nav

  buildBackButton() {
    const w = 220;
    const h = 56;
    const container = this.add.container(640, 668).setDepth(10);
    const gfx = this.add.graphics();
    gfx.fillStyle(0x3fae4e, 1);
    gfx.fillRoundedRect(-w / 2, -h / 2, w, h, 16);
    gfx.lineStyle(4, OUTLINE, 1);
    gfx.strokeRoundedRect(-w / 2, -h / 2, w, h, 16);
    container.add(gfx);
    container.add(
      this.add
        .text(0, 0, t('shop.back'), {
          fontFamily: '"Arial Black", Arial, sans-serif',
          fontSize: '26px',
          fontStyle: 'bold',
          color: '#ffffff',
          stroke: '#1a1a1a',
          strokeThickness: 5,
        })
        .setOrigin(0.5),
    );
    container.setInteractive(
      new Phaser.Geom.Rectangle(-w / 2, -h / 2, w, h),
      Phaser.Geom.Rectangle.Contains,
    );
    container.on('pointerover', () => this.tweens.add({ targets: container, scale: 1.07, duration: 120 }));
    container.on('pointerout', () => this.tweens.add({ targets: container, scale: 1, duration: 120 }));
    container.on('pointerdown', () => {
      sound.unlock();
      sound.click();
      this.goBack();
    });
  }

  goBack() {
    // back to the scene that opened us (result screen or menu)
    this.hideConfirm();
    if (this.game.registry.get('ttShopFrom') === 'Result' && this.game.registry.get('ttLastResult')) {
      this.scene.start('Result');
    } else {
      this.scene.start('Menu');
    }
  }
}