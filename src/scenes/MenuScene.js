// MenuScene: start menu with logo + T3 badge, comic buttons, DE|EN switcher.
// The road and the tyre on its launcher are visible in the background.

import { CONFIG } from '../config.js';
import { storage } from '../systems/Storage.js';
import { sound } from '../systems/Sound.js';
import { isMuted, toggleMuted, drawMuteButton, isMusicOn, toggleMusic, drawMusicButton } from '../systems/mute.js';
import { showAboutOverlay, hideAboutOverlay } from '../systems/aboutOverlay.js';
import { showBackupOverlay, hideBackupOverlay } from '../systems/backupOverlay.js';
import { RolliFace, Launcher } from '../world/rolli.js';
import { tyreView, TYRE_SQUASH } from '../world/tyreView.js';
import { dayAt } from '../world/scenery.js';
import { shadowFor } from '../world/shadow.js';
import { coinLabel } from '../systems/coinLabel.js';
import { t, setLanguage, getLanguage, formatCoins } from '../i18n.js';
import { tyreTextureKey } from '../world/tyreTexture.js';
import { isTouchDevice, BUTTON_HIT, drawFullscreenButton } from '../systems/touch.js';

const OUTLINE = 0x1a1a1a;
// Scenery sits on the road top edge; the launcher and its tyre stand on the
// drive line (far lane), same as in the game.
const ROAD_TOP_Y = CONFIG.ROAD_TOP_Y; // screen y of the road top edge
const DRIVE_Y = ROAD_TOP_Y + CONFIG.DRIVE_LINE_OFFSET_PX; // drive line (far lane)
const VERGE_Y = ROAD_TOP_Y - 48;

export default class MenuScene extends Phaser.Scene {
  constructor() {
    super({ key: 'Menu' });
  }

  create() {
    if (this.scene.isActive('Hud')) this.scene.stop('Hud');
    this.buildBackground();
    this.buildLogo();
    this.buildButtons();
    this.buildCoinsText();
    this.buildLanguageSwitcher();
    this.buildMuteButton();
    this.buildMusicButton();
    this.buildFullscreenButton();
    // The portrait hint (index.html) follows the chosen language.
    const rotateText = document.getElementById('rotate-text');
    if (rotateText) rotateText.textContent = t('touch.rotate');
    sound.setMusicMood('calm');
    sound.setMusicIntensity(0.3);

    this.add
      .text(640, 692, t('menu.hint'), {
        fontFamily: 'Arial, sans-serif',
        fontSize: '22px',
        fontStyle: 'bold',
        color: '#ffffff',
        stroke: '#1a1a1a',
        strokeThickness: 4,
      })
      .setOrigin(0.5)
      .setDepth(10);

    // Corner labels: the version (bottom right, no i18n key) opens the About
    // page, the saved game (bottom left) opens the progress backup.
    this.versionLabel = this.cornerLabel(1280 - 16, 1, 'v' + CONFIG.VERSION, () => this.openAbout());
    this.backupLabel = this.cornerLabel(16, 0, t('menu.backup'), () => this.openBackup());

    // The keyboard plugin survives scene restarts; make sure a stale
    // "disabled" (about overlay was open on a previous visit) cannot block
    // Enter from starting a game.
    this.input.keyboard.enabled = true;
    this.input.keyboard.on('keydown-ENTER', () => this.startGame());

    // The overlays are HTML and outlive the scene: never let one leak
    // into another screen (e.g. the language switcher restarts this scene).
    this.events.once('shutdown', () => {
      hideAboutOverlay();
      hideBackupOverlay();
      if (this.menuFace) this.menuFace.destroy();
      if (this.menuLauncher) this.menuLauncher.destroy();
      if (this.menuLauncherShadow) this.menuLauncherShadow.destroy();
      if (this.menuTyreShadow) this.menuTyreShadow.destroy();
    });
  }

  // Small clickable text in a bottom corner (same style as the hint). The hit
  // area is larger than the text so a finger does not miss it.
  cornerLabel(x, originX, text, action) {
    const label = this.add
      .text(x, 720 - 16, text, {
        fontFamily: 'Arial, sans-serif',
        fontSize: '18px',
        color: '#ffffff',
        stroke: '#1a1a1a',
        strokeThickness: 3,
      })
      .setOrigin(originX, 1)
      .setDepth(10);
    label.setInteractive({
      hitArea: new Phaser.Geom.Rectangle(-16, -16, label.width + 32, label.height + 32),
      hitAreaCallback: Phaser.Geom.Rectangle.Contains,
      useHandCursor: true,
    });
    label.on('pointerover', () => label.setColor('#ffd23f'));
    label.on('pointerout', () => label.setColor('#ffffff'));
    label.on('pointerup', action);
    return label;
  }

  // The menu ignores keys and pointers while an HTML overlay is open.
  lockInput() {
    sound.unlock(); // first user click creates/resumes the AudioContext
    sound.click();
    // Enter must not start a game behind the card.
    this.input.keyboard.enabled = false;
    // Phaser also listens for mouse/touch on window, so a click on the HTML
    // card still hit-tests the menu buttons underneath (e.g. Back above the
    // Workshop button started the shop). The menu ignores pointers while the
    // overlay is open.
    this.input.enabled = false;
  }

  unlockInput() {
    this.input.keyboard.enabled = true;
    this.input.enabled = true;
    // The overlay covered the label, so 'pointerout' never fired: reset the
    // hover colour by hand.
    this.versionLabel.setColor('#ffffff');
    this.backupLabel.setColor('#ffffff');
  }

  openAbout() {
    this.lockInput();
    showAboutOverlay({
      tyreImage: this.textures.getBase64('tyre-about'), // Rolli with face
      onClose: () => this.unlockInput(),
    });
  }

  openBackup() {
    this.lockInput();
    showBackupOverlay({
      onClose: (changed) => {
        this.unlockInput();
        if (!changed) return;
        // The HUD record is max(saved, session): forget the old session best.
        this.registry.set('ttSessionBest', 0);
        this.scene.restart(); // coins, stars and Rolli from the loaded backup
      },
    });
  }

  buildBackground() {
    // sky gradient, light blue
    const sky = this.add.graphics().setDepth(-10);
    sky.fillGradientStyle(0x7ec8f0, 0x7ec8f0, 0xcfeeff, 0xcfeeff, 1);
    sky.fillRect(0, 0, 1280, 720);

    // green verge + grey asphalt road (static tiles)
    this.add.tileSprite(0, VERGE_Y, 1280, 48, 'vergeTile').setOrigin(0, 0).setDepth(-2);
    this.add.tileSprite(0, ROAD_TOP_Y, 1280, 160, 'roadTile').setOrigin(0, 0).setDepth(-1);

    // Launcher with Rolli resting on it, on the drive line (far lane), the
    // same parts as in the game (src/world/rolli.js).
    const launcherX = 300;
    this.menuLauncher = new Launcher(this, launcherX, DRIVE_Y, 0);
    const view = tyreView(1); // drawn bigger than the physics radius, lifted to match
    const tyreY = DRIVE_Y - CONFIG.LAUNCH_HEIGHT * CONFIG.PX_PER_METER - view.lift;
    this.menuLauncher.setTyreY(tyreY, view.radius);
    this.menuTyre = this.add
      .image(launcherX, tyreY, 'tyre')
      .setScale(view.scale)
      .setRotation(-0.25)
      .setDepth(1);
    this.menuFace = new RolliFace(this, 1); // happy and blinking

    // Contact shadows under the launcher and the resting tyre (visual only,
    // src/world/shadow.js). The menu has no day cycle: a fixed morning sun
    // (300 m into the cycle) leans them to the right. Created here and
    // destroyed in the shutdown handler so scene.restart() cannot duplicate.
    const day = dayAt(300, 0, CONFIG);
    const ls = shadowFor(0, this.menuLauncher.base.displayWidth, day, CONFIG);
    this.menuLauncherShadow = this.add
      .image(launcherX + ls.dx, DRIVE_Y, 'shadow')
      .setDepth(CONFIG.SHADOW_MENU_DEPTH)
      .setDisplaySize(ls.w, ls.h)
      .setAlpha(ls.alpha)
      .setVisible(ls.alpha > 0);
    // The resting tyre sits in the cradle above the road: its shadow is
    // slightly smaller and fainter (gap = drawn tyre bottom to the road).
    const gapM = Math.max(0, DRIVE_Y - (tyreY + view.radius * TYRE_SQUASH)) / CONFIG.PX_PER_METER;
    const ts = shadowFor(gapM, view.radius * 2, day, CONFIG);
    this.menuTyreShadow = this.add
      .image(launcherX + ts.dx, DRIVE_Y, 'shadow')
      .setDepth(CONFIG.SHADOW_MENU_DEPTH)
      .setDisplaySize(ts.w, ts.h)
      .setAlpha(ts.alpha)
      .setVisible(ts.alpha > 0);
  }

  buildLogo() {
    // The name is never translated; split t('game.title') so all text still
    // comes from i18n.
    const [first, second] = t('game.title').split(' ');

    const logo = this.add.container(640, 0).setDepth(10);

    // speed lines behind "TURBO"
    const lines = this.add.graphics();
    lines.lineStyle(7, 0xff8a5c, 0.95);
    lines.lineBetween(360, 252, 560, 252);
    lines.lineStyle(5, 0xffffff, 0.9);
    lines.lineBetween(330, 272, 540, 272);
    lines.lineStyle(7, 0xff8a5c, 0.95);
    lines.lineBetween(380, 292, 570, 292);
    logo.add(lines);

    const titleText = this.add
      .text(0, 160, first.toUpperCase(), {
        fontFamily: '"Arial Black", Arial, sans-serif',
        fontSize: '96px',
        fontStyle: 'bold',
        color: '#ffffff',
        stroke: '#1a1a1a',
        strokeThickness: 16,
      })
      .setOrigin(0.5);
    const turboText = this.add
      .text(0, 272, second.toUpperCase(), {
        fontFamily: '"Arial Black", Arial, sans-serif',
        fontSize: '64px',
        fontStyle: 'italic bold',
        color: '#ff4a1f',
        stroke: '#1a1a1a',
        strokeThickness: 10,
        // Phaser measures the text without the italic slant, so the last
        // letter was clipped on the right; equal padding keeps it centred.
        padding: { left: 14, right: 14 },
      })
      .setOrigin(0.5);
    logo.add([titleText, turboText]);

    logo.setAlpha(0);
    logo.setScale(0.85);
    this.tweens.add({ targets: logo, alpha: 1, scale: 1, duration: 300, ease: 'Quad.easeOut' });

    // T3 badge: round yellow badge, thick dark outline, tilted ~15 degrees,
    // pops in with a small bounce after the logo appeared.
    const badge = this.add.container(950, 105).setDepth(11);
    const badgeGfx = this.add.graphics();
    badgeGfx.fillStyle(0xffd23f, 1);
    badgeGfx.fillCircle(0, 0, 52);
    badgeGfx.lineStyle(8, OUTLINE, 1);
    badgeGfx.strokeCircle(0, 0, 52);
    const letterT = this.add
      .text(-4, 6, 'T', {
        fontFamily: '"Arial Black", Arial, sans-serif',
        fontSize: '54px',
        fontStyle: 'bold',
        color: '#1a1a1a',
      })
      .setOrigin(0.5);
    // the superscript 3 is a separate smaller text (no reliance on the "3" glyph)
    const superscript3 = this.add
      .text(28, -28, '3', {
        fontFamily: '"Arial Black", Arial, sans-serif',
        fontSize: '26px',
        fontStyle: 'bold',
        color: '#1a1a1a',
      })
      .setOrigin(0.5);
    badge.add([badgeGfx, letterT, superscript3]);
    badge.setRotation((15 * Math.PI) / 180);
    badge.setScale(0);
    this.tweens.add({
      targets: badge,
      scale: 1,
      duration: 500,
      delay: 500,
      ease: 'Back.easeOut',
    });
  }

  // Comic-style button: rounded, bold outline, grows slightly on hover.
  makeButton(x, y, label, { enabled, soon, action }) {
    const w = 340;
    const h = 66;
    const container = this.add.container(x, y).setDepth(10);

    const gfx = this.add.graphics();
    gfx.fillStyle(enabled ? 0x3fae4e : 0x9aa0a8, 1);
    gfx.fillRoundedRect(-w / 2, -h / 2, w, h, 18);
    gfx.lineStyle(5, OUTLINE, 1);
    gfx.strokeRoundedRect(-w / 2, -h / 2, w, h, 18);
    container.add(gfx);

    const text = this.add
      .text(0, 0, label, {
        fontFamily: '"Arial Black", Arial, sans-serif',
        fontSize: '30px',
        fontStyle: 'bold',
        color: enabled ? '#ffffff' : '#5a5f66',
        stroke: enabled ? '#1a1a1a' : undefined,
        strokeThickness: enabled ? 6 : 0,
      })
      .setOrigin(0.5);
    container.add(text);

    if (soon) {
      const badge = this.add.container(w / 2 - 26, -h / 2 - 6);
      const badgeGfx = this.add.graphics();
      badgeGfx.fillStyle(0xffd23f, 1);
      badgeGfx.fillRoundedRect(-38, -15, 76, 30, 9);
      badgeGfx.lineStyle(3, OUTLINE, 1);
      badgeGfx.strokeRoundedRect(-38, -15, 76, 30, 9);
      const badgeText = this.add
        .text(0, 0, t('menu.soon'), {
          fontFamily: 'Arial, sans-serif',
          fontSize: '17px',
          fontStyle: 'bold',
          color: '#1a1a1a',
        })
        .setOrigin(0.5);
      badge.add([badgeGfx, badgeText]);
      badge.setRotation((-8 * Math.PI) / 180);
      container.add(badge);
    }

    if (enabled) {
      container.setInteractive(new Phaser.Geom.Rectangle(-w / 2, -h / 2, w, h), Phaser.Geom.Rectangle.Contains);
      container.on('pointerover', () => this.tweens.add({ targets: container, scale: 1.07, duration: 120 }));
      container.on('pointerout', () => this.tweens.add({ targets: container, scale: 1, duration: 120 }));
      container.on('pointerdown', () => {
        sound.unlock(); // first user click creates/resumes the AudioContext
        sound.click();
        action();
      });
    }
    return container;
  }

  buildButtons() {
    this.makeButton(640, 400, t('menu.play'), { enabled: true, action: () => this.startGame() });
    this.makeButton(640, 482, t('menu.leaderboard'), {
      enabled: true,
      action: () => {
        this.registry.set('ttLeaderboardFrom', 'Menu');
        this.scene.start('Leaderboard');
      },
    });
    this.makeButton(640, 564, t('menu.workshop'), {
      enabled: true,
      action: () => {
        this.registry.set('ttShopFrom', 'Menu');
        this.scene.start('Shop');
      },
    });
  }

  buildCoinsText() {
    // The scene object survives a restart, its texts do not: without this the
    // stars were written to a destroyed text from the second visit on.
    this.prestigeText = null;
    // total coins from saved progress (phase 2): coin icon + amount
    this.coinsText = coinLabel(this, 1256, 96, {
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
    storage.loadProgress().then((progress) => {
      if (!this.scene.isActive()) return; // scene left while loading
      if (this.coinsText) this.coinsText.setValue(formatCoins(progress.coins));
      // Rolli wears the sunglasses in the menu once "shades" is bought.
      if (this.menuFace) this.menuFace.setShades((progress.upgrades.shades || 0) > 0);
      this.showPrestige(progress.prestige);
    });
  }

  update(time) {
    if (this.menuFace) this.menuFace.update(time, this.menuTyre, 'happy');
  }

  showPrestige(prestige) {
    // Stars only appear once the player has retreaded at least once; the
    // launcher tyre then wears the rim colour of the current star level.
    const n = prestige > 0 ? prestige : 0;
    if (this.menuTyre && n > 0) this.menuTyre.setTexture(tyreTextureKey(n));
    if (n <= 0) {
      if (this.prestigeText) this.prestigeText.setVisible(false);
      return;
    }
    if (!this.prestigeText) {
      this.prestigeText = this.add
        .text(1256, 136, '', {
          fontFamily: '"Arial Black", Arial, sans-serif',
          fontSize: '26px',
          fontStyle: 'bold',
          color: '#ffd23f',
          stroke: '#1a1a1a',
          strokeThickness: 6,
        })
        .setOrigin(1, 0.5)
        .setDepth(10);
    }
    this.prestigeText.setText(t('menu.prestige', { stars: '\u2605'.repeat(n) })).setVisible(true);
  }

  buildLanguageSwitcher() {
    const current = getLanguage();
    for (const [i, lang] of ['de', 'en'].entries()) {
      const active = lang === current;
      const x = 1160 + i * 64;
      const y = 42;
      const container = this.add.container(x, y).setDepth(10);
      const gfx = this.add.graphics();
      gfx.fillStyle(active ? 0xffd23f : 0xe8e8e8, 1);
      gfx.fillRoundedRect(-27, -18, 54, 36, 9);
      gfx.lineStyle(3, OUTLINE, 1);
      gfx.strokeRoundedRect(-27, -18, 54, 36, 9);
      const text = this.add
        .text(0, 0, lang.toUpperCase(), {
          fontFamily: '"Arial Black", Arial, sans-serif',
          fontSize: '20px',
          fontStyle: 'bold',
          color: active ? '#1a1a1a' : '#5a5f66',
        })
        .setOrigin(0.5);
      container.add([gfx, text]);
      container.setInteractive(new Phaser.Geom.Rectangle(-27, -18, 54, 36), Phaser.Geom.Rectangle.Contains);
      container.on('pointerdown', () => {
        if (lang === getLanguage()) return;
        sound.unlock();
        sound.click();
        setLanguage(lang);
        // load-modify-save: saveSettings() merges over DEFAULT_SETTINGS only,
        // so saving a partial object would wipe the other stored fields.
        storage
          .loadSettings()
          .then((settings) => storage.saveSettings({ ...settings, language: lang }));
        this.scene.restart(); // rebuild everything with the new language
      });
    }
  }

  // Speaker icon left of the DE | EN switcher. Same look as the HUD button
  // (shared drawMuteButton); toggling persists via load-modify-save.
  buildMuteButton() {
    const container = this.add.container(1096, 42).setDepth(10);
    const gfx = this.add.graphics();
    drawMuteButton(gfx, isMuted());
    container.add(gfx);
    container.setInteractive(new Phaser.Geom.Rectangle(-27, -18, 54, 36), Phaser.Geom.Rectangle.Contains);
    container.on('pointerdown', () => {
      sound.unlock();
      toggleMuted().then(() => {
        if (!this.scene.isActive()) return; // scene left while saving
        drawMuteButton(gfx, isMuted());
        sound.click(); // audible only when we just unmuted
      });
    });
  }

  // Note icon left of the speaker button: background music on/off, persisted
  // like the mute state (load-modify-save).
  buildMusicButton() {
    const container = this.add.container(1034, 42).setDepth(10);
    const gfx = this.add.graphics();
    drawMusicButton(gfx, isMusicOn());
    container.add(gfx);
    container.setInteractive(new Phaser.Geom.Rectangle(-27, -18, 54, 36), Phaser.Geom.Rectangle.Contains);
    container.on('pointerdown', () => {
      sound.unlock();
      toggleMusic().then(() => {
        if (!this.scene.isActive()) return; // scene left while saving
        drawMusicButton(gfx, isMusicOn());
        sound.click(); // audible only when we just switched music on
      });
    });
  }

  // Touch devices only: fullscreen on/off, left of the note button. Phaser
  // starts fullscreen on pointerup (browsers need a user gesture); the
  // whole page goes fullscreen, so it stays on in the game and workshop.
  buildFullscreenButton() {
    if (!isTouchDevice() || !this.scale.fullscreen.available) return;
    const container = this.add.container(972, 42).setDepth(10);
    const gfx = this.add.graphics();
    drawFullscreenButton(gfx, this.scale.isFullscreen);
    container.add(gfx);
    container.setInteractive(
      new Phaser.Geom.Rectangle(BUTTON_HIT.x, BUTTON_HIT.y, BUTTON_HIT.w, BUTTON_HIT.h),
      Phaser.Geom.Rectangle.Contains
    );
    container.on('pointerup', () => {
      sound.unlock();
      sound.click();
      if (this.scale.isFullscreen) this.scale.stopFullscreen();
      else this.scale.startFullscreen();
    });
    const redraw = () => drawFullscreenButton(gfx, this.scale.isFullscreen);
    this.scale.on('enterfullscreen', redraw);
    this.scale.on('leavefullscreen', redraw);
    this.events.once('shutdown', () => {
      this.scale.off('enterfullscreen', redraw);
      this.scale.off('leavefullscreen', redraw);
    });
  }

  startGame() {
    this.scene.start('Game');
  }
}
