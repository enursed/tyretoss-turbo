// ResultScene: shown after every throw. Distance, coins counting up, total
// coins and personal best, plus the navigation buttons. When the throw makes
// the top 10, the HTML name-input overlay asks for a name and the score goes
// into the leaderboard (highlighted there).

import { storage } from '../systems/Storage.js';
import { sound } from '../systems/Sound.js';
import { CONFIG } from '../config.js';
import { insertScore, clampPrestige } from '../progress.js';
import { t, formatDistance, formatCoins } from '../i18n.js';
import { showNameOverlay, hideNameOverlay, isNameOverlayOpen } from '../systems/nameOverlay.js';
import { coinLabel } from '../systems/coinLabel.js';

const OUTLINE = 0x1a1a1a;

export default class ResultScene extends Phaser.Scene {
  constructor() {
    super({ key: 'Result' });
  }

  create() {
    const result = this.registry.get('ttLastResult');
    if (!result) {
      // Direct navigation without a throw - nothing to show.
      this.scene.start('Menu');
      return;
    }
    this.result = result;
    sound.setMusicMood('calm'); // result screen music: calm and quiet
    sound.setMusicIntensity(0.3);
    // A revisit (e.g. back from workshop/leaderboard) must not replay the
    // counting animations (and their coin sound). `shown` is set on the first
    // visit of every throw - not only top-10 throws, whose name question has
    // its own flag (nameHandled, checked in checkLeaderboardSlot).
    this.revisit = result.shown === true;
    result.shown = true;
    this.registry.set('ttLastResult', result);
    this.registry.set('ttHighlightId', undefined); // no stale highlight

    this.buildBackground();
    this.buildDistance(result);
    this.buildCoins(result);
    if (this.revisit) {
      // back from the workshop: coins may have been spent since the throw
      storage.loadProgress().then((progress) => {
        if (this.scene.isActive()) this.buildBestAndTotal(progress.coins, progress.best);
      });
    } else {
      this.buildBestAndTotal(result.totalCoins, result.best);
    }
    // navLocked: buttons and Esc do nothing while the leaderboard question is still
    // pending (async load + 1.4 s delay), so a click cannot leave the scene
    // before the name overlay appears. Unlocked again in checkLeaderboardSlot.
    this.navLocked = false;
    this.buildButtons();

    // The name overlay is HTML and survives scene changes: make sure it can
    // never leak into another screen if this scene is left while it is open.
    this.events.once('shutdown', () => hideNameOverlay());

    this.input.keyboard.on('keydown-ESC', () => {
      if (!this.navLocked && !isNameOverlayOpen()) this.scene.start('Menu');
    });

    this.checkLeaderboardSlot(result);
  }

  buildBackground() {
    const sky = this.add.graphics().setDepth(-10);
    sky.fillGradientStyle(0x7ec8f0, 0x7ec8f0, 0xcfeeff, 0xcfeeff, 1);
    sky.fillRect(0, 0, 1280, 720);
  }

  buildDistance(result) {
    this.add
      .text(640, 130, t('result.rolled'), {
        fontFamily: 'Arial, sans-serif',
        fontSize: '28px',
        fontStyle: 'bold',
        color: '#ffd23f',
        stroke: '#1a1a1a',
        strokeThickness: 6,
      })
      .setOrigin(0.5);

    const big = this.add
      .text(640, 220, formatDistance(result.distance), {
        fontFamily: '"Arial Black", Arial, sans-serif',
        fontSize: '92px',
        fontStyle: 'bold',
        color: '#ffffff',
        stroke: '#1a1a1a',
        strokeThickness: 14,
      })
      .setOrigin(0.5);
    if (!this.revisit) {
      this.tweens.add({ targets: big, scale: { from: 0.5, to: 1 }, duration: 350, ease: 'Back.easeOut' });
    }

    if (result.endReason === 'pothole') {
      this.add
        .text(640, 292, t('result.pothole'), {
          fontFamily: 'Arial, sans-serif',
          fontSize: '24px',
          fontStyle: 'bold',
          color: '#ff6b57',
          stroke: '#1a1a1a',
          strokeThickness: 5,
        })
        .setOrigin(0.5);
    }

    if (result.newBest) {
      const badge = this.add.container(950, 160);
      const gfx = this.add.graphics();
      gfx.fillStyle(0xffd23f, 1);
      gfx.fillRoundedRect(-150, -26, 300, 52, 14);
      gfx.lineStyle(4, OUTLINE, 1);
      gfx.strokeRoundedRect(-150, -26, 300, 52, 14);
      badge.add(gfx);
      badge.add(
        this.add
          .text(0, 0, t('result.newRecord'), {
            fontFamily: '"Arial Black", Arial, sans-serif',
            fontSize: '24px',
            fontStyle: 'bold',
            color: '#1a1a1a',
          })
          .setOrigin(0.5),
      );
      badge.setRotation((-6 * Math.PI) / 180);
      if (!this.revisit) {
        this.tweens.add({ targets: badge, scale: { from: 0, to: 1 }, duration: 400, delay: 250, ease: 'Back.easeOut' });
        // The fanfare lands with the badge.
        this.time.delayedCall(250, () => sound.fanfare());
      }
    }
  }

  buildCoins(result) {
    // On a revisit show the final amount right away; otherwise count up.
    const style = {
      fontFamily: '"Arial Black", Arial, sans-serif',
      fontSize: '34px',
      fontStyle: 'bold',
      color: '#ffd23f',
      stroke: '#1a1a1a',
      strokeThickness: 7,
    };
    // Coin icon instead of the word "coins"; the count-up drives setValue.
    this.coinsText = coinLabel(this, 640, 360, {
      value: '+' + formatCoins(this.revisit ? result.coinsEarned : 0),
      size: 38,
      style,
      align: 'center',
    });

    if (this.revisit) return;

    // At most CONFIG.COIN_TICKS_MAX ticks during the count-up, then a kaching.
    const tickEvery = Math.max(1, Math.ceil(result.coinsEarned / CONFIG.COIN_TICKS_MAX));
    const counter = { v: 0 };
    let lastTick = 0; // only tick when the shown tick group actually increases
    this.tweens.add({
      targets: counter,
      v: result.coinsEarned,
      duration: 900,
      delay: 300,
      ease: 'Cubic.easeOut',
      onUpdate: () => {
        const shown = Math.round(counter.v);
        this.coinsText.setValue('+' + formatCoins(shown));
        const tick = Math.floor(shown / tickEvery);
        if (tick > lastTick) {
          lastTick = tick;
          sound.coinTick();
        }
      },
      onComplete: () => {
        if (result.coinsEarned > 0) sound.kaching();
      },
    });

    this.flyCoinsToCounter(result);
  }

  flyCoinsToCounter(result) {
    // First visit only (and never with 0 coins): small coins fly from above
    // into the counter icon while the amount counts up. Revisits show the
    // final value at once and skip this.
    if (this.revisit || result.coinsEarned <= 0) return;
    const count = Math.min(8, result.coinsEarned);
    const icon = this.coinsText.icon;
    // The label container sits at (0, 0), so the icon's local position is
    // also its world position - safe target for the flight.
    const tx = icon.x;
    const ty = icon.y;
    const baseScale = icon.scaleX; // pops overlap: always pop from the rest size
    for (let i = 0; i < count; i += 1) {
      // first coin when the count-up starts (same 300 ms delay), 90 ms apart
      this.time.delayedCall(300 + i * 90, () => {
        if (!this.scene.isActive() || !icon.active) return;
        const coin = this.add
          .image(
            640 + (Math.random() * 2 - 1) * 90,
            220 + (Math.random() * 2 - 1) * 20,
            'coinSmall',
          )
          .setDisplaySize(22, 22)
          .setDepth(5); // above the texts
        this.tweens.add({
          targets: coin,
          x: { value: tx, ease: 'Sine.easeInOut' },
          y: { value: ty, ease: 'Back.easeIn' }, // small arc towards the icon
          scale: coin.scale * 0.7,
          duration: 450,
          onComplete: () => {
            // scene or objects may be gone if the player left mid-flight
            if (!this.scene.isActive() || !coin.active) return;
            coin.destroy();
            if (!icon.active) return;
            // the counter icon pops when a coin lands (restart from the rest
            // size, otherwise overlapping pops would let it grow)
            this.tweens.killTweensOf(icon);
            icon.setScale(baseScale);
            this.tweens.add({
              targets: icon,
              scaleX: baseScale * 1.18,
              scaleY: baseScale * 1.18,
              duration: 80,
              yoyo: true,
            });
          },
        });
      });
    }
  }

  buildBestAndTotal(totalCoins, best) {
    // total coins: "Total" label, coin icon and amount, centred
    coinLabel(this, 640, 420, {
      value: formatCoins(totalCoins),
      prefix: t('result.totalLabel'),
      size: 24,
      style: {
        fontFamily: 'Arial, sans-serif',
        fontSize: '24px',
        fontStyle: 'bold',
        color: '#ffffff',
        stroke: '#1a1a1a',
        strokeThickness: 5,
      },
      align: 'center',
    });

    this.add
      .text(640, 458, `${t('result.best')}: ${formatDistance(best)}`, {
        fontFamily: 'Arial, sans-serif',
        fontSize: '24px',
        fontStyle: 'bold',
        color: '#ffffff',
        stroke: '#1a1a1a',
        strokeThickness: 5,
      })
      .setOrigin(0.5);
  }

  // ---------------------------------------------------------------- buttons

  buildButtons() {
    const y = 560;
    this.makeButton(230, y, 250, t('result.again'), 0x3fae4e, () => this.scene.start('Game'));
    this.makeButton(500, y, 230, t('menu.workshop'), 0xe8842c, () => this.openShop());
    this.makeButton(790, y, 280, t('menu.leaderboard'), 0x4a90d9, () => this.openLeaderboard());
    this.makeButton(1060, y, 170, t('result.menu'), 0x9a9a9a, () => this.scene.start('Menu'));
  }

  openShop() {
    this.registry.set('ttShopFrom', 'Result');
    this.scene.start('Shop');
  }

  makeButton(x, y, w, label, color, action) {
    const h = 56;
    const container = this.add.container(x, y);
    const gfx = this.add.graphics();
    gfx.fillStyle(color, 1);
    gfx.fillRoundedRect(-w / 2, -h / 2, w, h, 16);
    gfx.lineStyle(4, OUTLINE, 1);
    gfx.strokeRoundedRect(-w / 2, -h / 2, w, h, 16);
    container.add(gfx);
    container.add(
      this.add
        .text(0, 0, label, {
          fontFamily: '"Arial Black", Arial, sans-serif',
          fontSize: '22px',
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
      if (this.navLocked) return; // leaderboard question pending: ignore clicks
      sound.unlock();
      sound.click();
      action();
    });
    return container;
  }

  openLeaderboard() {
    this.registry.set('ttLeaderboardFrom', 'Result');
    this.scene.start('Leaderboard');
  }

  // ---------------------------------------------------------------- leaderboard

  // A throw that would land in the top 10 opens the name overlay. The rank is
  // computed with the pure insertScore() first, so nothing is saved until the
  // player actually submits a name ("skip" records nothing). On a revisit the
  // question was already handled (submitted or skipped) - never ask again.
  async checkLeaderboardSlot(result) {
    if (result.nameHandled === true) return;
    // Lock the navigation buttons until the question is answered or ruled out.
    this.navLocked = true;
    // Retread stars at the time of the throw (shown behind the name).
    const progress = await storage.loadProgress();
    if (!this.scene.isActive()) return; // scene left while loading
    const entry = {
      id: `${Date.now()}-${Math.floor(Math.random() * 1e6)}`,
      name: '', // replaced by the entered name on submit
      distance: result.distance,
      date: new Date().toISOString(),
      prestige: clampPrestige(progress.prestige),
      // Anti-cheat stage 2: the replay stats travel with the entry (the full
      // record goes to the server on submit, never into localStorage).
      stats: result.throwRecord ? result.throwRecord.stats : null,
    };
    const list = await storage.loadLeaderboard();
    if (!this.scene.isActive()) return; // scene left while loading
    const { rank } = insertScore(list, entry);
    if (rank === null) {
      this.navLocked = false; // not a top-10 throw: buttons work again
      return;
    }

    this.time.delayedCall(1400, async () => {
      // scene may be gone by now (timers die with the scene, this is a belt)
      if (!this.scene.isActive()) return;
      this.add
        .text(640, 80, t('leaderboard.rank', { rank }), {
          fontFamily: '"Arial Black", Arial, sans-serif',
          fontSize: '30px',
          fontStyle: 'bold',
          color: '#ffd23f',
          stroke: '#1a1a1a',
          strokeThickness: 7,
        })
        .setOrigin(0.5)
        .setDepth(20);
      sound.rankJingle();

      const defaultName = await storage.loadPlayerName();
      // The scene can be left during that await - then the overlay must not
      // appear on top of some other screen.
      if (!this.scene.isActive()) return;
      showNameOverlay({
        defaultName,
        onSubmit: (name) => {
          // Submitted or skipped: the question is handled either way, so a
          // revisit of this result screen must not ask again.
          result.nameHandled = true;
          this.registry.set('ttLastResult', result);
          this.navLocked = false; // question answered: buttons work again
          if (!name) return; // skipped: the score is not recorded
          storage.savePlayerName(name).then(() => {
            // Wait for the launch-time throw token (GameScene started the
            // request at launch; null when there is no server - then we still
            // submit, the server answers 400 and the score lands locally).
            return Promise.resolve(result.tokenPromise).then((token) => {
              const scored = { ...entry, name };
              if (token) scored.token = token;
              // The full replay record (inputs, jumps, stats) for the
              // server's anti-cheat check; the local fallback strips it.
              if (result.throwRecord) scored.throw = result.throwRecord;
              return storage.submitScore(scored).then(() => {
                // The scene may be gone by now - registry writes are safe
                // (game-level), but never start another scene from a dead one.
                if (!this.scene.isActive()) return;
                this.registry.set('ttHighlightId', scored.id);
                this.registry.set('ttLeaderboardFrom', 'Result');
                this.scene.start('Leaderboard');
              });
            });
          });
        },
      });
    });
  }
}