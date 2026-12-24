// HudScene: runs in parallel on top of GameScene and shows distance, speed,
// the energy bar ("air pressure") and the session best. It only reads state
// from the Game scene - all values come from the logic modules.

import { CONFIG } from '../config.js';
import { t, formatDistance, formatMeters, formatSpeed } from '../i18n.js';
import { heightShown } from '../world/camera.js';
import { storage } from '../systems/Storage.js';
import { sound } from '../systems/Sound.js';
import {
  isMuted,
  toggleMuted,
  drawMuteButton,
  isMusicOn,
  toggleMusic,
  drawMusicButton,
} from '../systems/mute.js';
import { isDebugOn, buildDebugText } from '../debug.js';
import { GlyphText } from '../systems/glyphText.js';
import { centredTexture, repaintTexture } from '../world/textures.js';
import { isTouchDevice, hintKey, BUTTON_HIT, drawRestartButton, drawMenuButton } from '../systems/touch.js';

const FONT = 'Arial, sans-serif';
const OUTLINE = '#1a1a1a';
const BAR_MARGIN = 8; // room for the border around the energy bar

export default class HudScene extends Phaser.Scene {
  constructor() {
    super({ key: 'Hud' });
  }

  create() {
    // Big distance, top centre.
    this.distanceText = new GlyphText(this, 'glyphs-distance', 640, 24, 0.5, {
      fontFamily: '"Arial Black", Arial, sans-serif',
      fontSize: '64px',
      fontStyle: 'bold',
      color: '#ffffff',
      stroke: OUTLINE,
      strokeThickness: 10,
    }).setText(formatDistance(0));

    // Watching a recorded throw: say whose it is, under the distance.
    const replay = this.registry.get('ttReplay');
    if (replay) {
      this.add
        .text(640, 100, `▶ ${t('replay.banner', { name: replay.name })}`, {
          fontFamily: FONT,
          fontSize: '26px',
          fontStyle: 'bold',
          color: '#ffd23f',
          stroke: OUTLINE,
          strokeThickness: 6,
        })
        .setOrigin(0.5, 0);
    }

    // Speed, top left.
    this.speedText = new GlyphText(this, 'glyphs-speed', 32, 30, 0, {
      fontFamily: FONT,
      fontSize: '30px',
      fontStyle: 'bold',
      color: '#ffffff',
      stroke: OUTLINE,
      strokeThickness: 6,
    }).setText(`0 ${t('hud.speedUnit')}`);

    // Height above the road, under the speed: only while Rolli is high up.
    this.heightOn = false;
    this.heightText = new GlyphText(this, 'glyphs-height', 32, 72, 0, {
      fontFamily: FONT,
      fontSize: '24px',
      fontStyle: 'bold',
      color: '#ffffff',
      stroke: OUTLINE,
      strokeThickness: 5,
    }).setAlpha(0);

    // Best distance, top right: the saved best (across sessions) plus the
    // session best, whichever is higher.
    this.savedBest = 0;
    storage.loadProgress().then((progress) => {
      if (!this.scene.isActive()) return; // scene left while loading
      this.savedBest = progress.best || 0;
    });
    const best = Math.max(this.savedBest, this.registry.get('ttSessionBest') || 0);
    this.bestText = this.add
      .text(1248, 30, `${t('hud.best')}: ${formatDistance(best)}`, {
        fontFamily: FONT,
        fontSize: '24px',
        fontStyle: 'bold',
        color: '#ffd23f',
        stroke: OUTLINE,
        strokeThickness: 6,
      })
      .setOrigin(1, 0);

    // Energy bar ("air pressure"), bottom left.
    this.buildEnergyBar();

    // Mute speaker button, top right under the best text. Container + child
    // graphics at local (0, 0), same pattern as MenuScene's buildMuteButton,
    // so the 54x36 button is centred on (1221, 84) and fully on screen.
    // The M key in GameScene toggles too; refreshMuteButton() keeps this
    // icon in sync.
    this.muteContainer = this.add.container(1221, 84).setDepth(10);
    this.muteIcon = this.make.image({ x: 0, y: 0, key: this.muteKey(), add: false });
    this.muteContainer.add(this.muteIcon);
    this.muteContainer
      .setInteractive(new Phaser.Geom.Rectangle(-27, -18, 54, 36), Phaser.Geom.Rectangle.Contains)
      .on('pointerdown', () => {
        toggleMuted().then(() => {
          if (!this.scene.isActive()) return; // scene left while saving
          // Click sound only when we just unmuted (muted playback is a no-op).
          sound.click();
          this.refreshMuteButton();
        });
      });

    // Music note button left of the speaker. The N key in GameScene toggles
    // too; refreshMusicButton() keeps this icon in sync.
    this.musicContainer = this.add.container(1159, 84).setDepth(10);
    this.musicIcon = this.make.image({ x: 0, y: 0, key: this.musicKey(), add: false });
    this.musicContainer.add(this.musicIcon);
    this.musicContainer
      .setInteractive(new Phaser.Geom.Rectangle(-27, -18, 54, 36), Phaser.Geom.Rectangle.Contains)
      .on('pointerdown', () => {
        toggleMusic().then(() => {
          if (!this.scene.isActive()) return; // scene left while saving
          sound.click(); // audible only when we just switched music on
          this.refreshMusicButton();
        });
      });

    // Touch devices have no R and Esc keys: restart and menu buttons left of
    // the note button. They call the same GameScene methods as the keys.
    // In a replay only the menu button (= back) is shown.
    if (isTouchDevice()) {
      const replay = Boolean(this.registry.get('ttReplay'));
      this.iconButton(1097, 84, drawMenuButton, () => this.scene.get('Game').backToMenu());
      if (!replay) this.iconButton(1035, 84, drawRestartButton, () => this.scene.get('Game').restartThrow());
    }

    // Debug overlay text (only with ?debug). This scene's camera is never
    // zoomed, so the text stays readable at any GameScene zoom.
    this.debugText = null;
    if (isDebugOn(this.game)) {
      this.debugText = this.add
        .text(12, 112, '', {
          fontFamily: 'monospace',
          fontSize: '16px',
          color: '#ffffff',
          stroke: '#1a1a1a',
          strokeThickness: 3,
          lineSpacing: 3,
        })
        .setOrigin(0, 0)
        .setDepth(50);
    }

    // Zone banner state: index of the last frame's zone (for the change
    // detection) and the running banner objects/tweens (if any).
    this.lastZoneIndex = 0;
    this.zoneBanner = null;
    this.zoneBannerTweens = null;

    // Controls hint, bottom centre (touch devices get the tap variant).
    this.add
      .text(640, 696, t(hintKey(this.registry.get('ttReplay') ? 'replay.controls' : 'hud.controls')), {
        fontFamily: FONT,
        fontSize: '18px',
        fontStyle: 'bold',
        color: '#ffffff',
        stroke: OUTLINE,
        strokeThickness: 4,
      })
      .setOrigin(0.5)
      .setAlpha(0.85);
  }

  // A 54x36 icon button (touch only) with a finger-sized hit area.
  iconButton(x, y, draw, onTap) {
    const container = this.add.container(x, y).setDepth(10);
    container.add(this.make.image({ x: 0, y: 0, key: centredTexture(this, draw.name, draw), add: false }));
    container
      .setInteractive(
        new Phaser.Geom.Rectangle(BUTTON_HIT.x, BUTTON_HIT.y, BUTTON_HIT.w, BUTTON_HIT.h),
        Phaser.Geom.Rectangle.Contains
      )
      .on('pointerup', () => {
        sound.click();
        onTap();
      });
    return container;
  }

  buildEnergyBar() {
    const x = 32;
    const y = 640;
    const w = 280;
    const h = 26;
    this.energyBar = { x, y, w, h, value: 1 };

    this.add
      .text(x, y - 26, t('hud.airPressure'), {
        fontFamily: FONT,
        fontSize: '18px',
        fontStyle: 'bold',
        color: '#ffffff',
        stroke: OUTLINE,
        strokeThickness: 4,
      })
      .setOrigin(0, 1);

    this.barImage = null; // made by the first drawEnergyBar()
    this.barLook = '';
    this.barFlash = 0; // > 0: flash red after a failed jump
  }

  // Called by GameScene when Space failed (not enough energy / not on ground).
  flashEnergy() {
    this.barFlash = 0.6; // seconds of red flashing
  }

  muteKey() {
    const muted = isMuted();
    return centredTexture(this, `mute-${muted}`, (g) => drawMuteButton(g, muted));
  }

  musicKey() {
    const on = isMusicOn();
    return centredTexture(this, `music-${on}`, (g) => drawMusicButton(g, on));
  }

  // Redraws the mute icon from the shared sound state (M key or button click).
  refreshMuteButton() {
    if (this.muteIcon) this.muteIcon.setTexture(this.muteKey());
  }

  // Redraws the music icon from the shared sound state (N key or button click).
  refreshMusicButton() {
    if (this.musicIcon) this.musicIcon.setTexture(this.musicKey());
  }

  update(time, delta) {
    const game = this.scene.get('Game');
    if (!game || !game.scene.isActive()) return;

    const tyre = game.tyre;
    const distance = tyre ? Math.max(0, tyre.x) : 0;
    this.distanceText.setText(formatDistance(distance));

    const speedKmh = tyre ? Math.hypot(tyre.vx, tyre.vy) * 3.6 : 0;
    this.speedText.setText(`${formatSpeed(speedKmh)} ${t('hud.speedUnit')}`);

    const height = tyre ? tyre.y - CONFIG.TYRE_RADIUS : 0;
    this.heightOn = heightShown(height, this.heightOn, CONFIG);
    const fade = delta / CONFIG.HUD_HEIGHT_FADE_MS;
    this.heightText.setAlpha(Phaser.Math.Clamp(this.heightText.alpha + (this.heightOn ? fade : -fade), 0, 1));
    if (this.heightText.alpha > 0) this.heightText.setText(`\u2191 ${formatMeters(Math.max(0, height))}`);

    const best = Math.max(this.savedBest || 0, game.sessionBest || 0);
    this.bestText.setText(`${t('hud.best')}: ${formatDistance(best)}`);

    // Energy bar uses the EFFECTIVE (upgraded) config from the Game scene.
    const maxEnergy = game.cfg ? game.cfg.ENERGY_MAX : CONFIG.ENERGY_MAX;
    const energy = tyre ? tyre.energy : maxEnergy;
    const jumpCost = game.cfg ? game.cfg.JUMP_COST : CONFIG.JUMP_COST;
    this.drawEnergyBar(energy, maxEnergy, jumpCost, delta / 1000);

    // Debug overlay text (content built in debug.js, drawn here so zoom
    // cannot make it tiny).
    if (this.debugText) this.debugText.setText(buildDebugText(game));

    // Zone banner: once per zone change while a throw is running. The change
    // counts at the boundary (index change), not at the start of the blend.
    // No banner for zone 0; a reset (index going back) kills a running
    // banner instead of showing a new one.
    const zone = game.sceneryZone;
    if (zone) {
      if (tyre && zone.index > 0 && zone.index > this.lastZoneIndex) {
        this.showZoneBanner(zone.key);
      } else if (zone.index < this.lastZoneIndex) {
        this.clearZoneBanner();
      }
      this.lastZoneIndex = zone.index;
    }
  }

  // "Welcome to <zone>" banner: small line above, zone name below, centred
  // at (640, 166). Fades in with a Back.Out pop (alpha + scale 0.8 -> 1,
  // 250 ms), holds ZONE_BANNER_HOLD_MS, fades out over 400 ms. A new banner
  // replaces a running one (its tweens are killed first).
  showZoneBanner(key) {
    this.clearZoneBanner();

    const style = {
      fontFamily: FONT,
      fontStyle: 'bold',
      color: '#ffffff',
      stroke: OUTLINE,
    };
    const welcome = this.add
      .text(640, 128, t('zone.welcome'), { ...style, fontSize: '20px', strokeThickness: 4 })
      .setOrigin(0.5)
      .setDepth(60)
      .setAlpha(0)
      .setScale(0.8);
    const name = this.add
      .text(640, 166, t(`zone.${key}`), {
        ...style,
        fontFamily: '"Arial Black", Arial, sans-serif',
        fontSize: '40px',
        strokeThickness: 6,
      })
      .setOrigin(0.5)
      .setDepth(60)
      .setAlpha(0)
      .setScale(0.8);

    this.zoneBanner = [welcome, name];
    this.zoneBannerTweens = [
      this.tweens.add({
        targets: this.zoneBanner,
        alpha: 1,
        scale: 1,
        duration: 250,
        ease: 'Back.Out',
      }),
      this.tweens.add({
        targets: this.zoneBanner,
        alpha: 0,
        duration: 400,
        delay: 250 + CONFIG.ZONE_BANNER_HOLD_MS, // after the 250 ms pop-in
        onComplete: () => this.clearZoneBanner(),
      }),
    ];
  }

  // Kill the banner tweens and destroy the banner texts (no-op if none).
  clearZoneBanner() {
    if (this.zoneBannerTweens) {
      for (const tw of this.zoneBannerTweens) tw.stop();
      this.zoneBannerTweens = null;
    }
    if (this.zoneBanner) {
      for (const obj of this.zoneBanner) obj.destroy();
      this.zoneBanner = null;
    }
  }

  // The bar shows the whole air pressure (it also changes how hard Rolli
  // bounces), but a jump needs a full JUMP_COST. So: one tick per jump, and
  // the rest below a full jump is drawn dimmed - air that is there, but not
  // enough to jump with.
  drawEnergyBar(energy, maxEnergy, jumpCost, dtSeconds) {
    const { w, h } = this.energyBar;
    if (this.barFlash > 0) this.barFlash = Math.max(0, this.barFlash - dtSeconds);

    const max = Math.max(1, maxEnergy);
    const level = Math.min(max, Math.max(0, energy));
    const fraction = level / max;
    const cost = jumpCost > 0 ? jumpCost : max;
    const usable = Math.floor(level / cost + 1e-9) * cost; // whole jumps only

    // Fill: flashes red while flashing, otherwise green->yellow->red by level.
    const flashOn = this.barFlash > 0 && Math.floor(this.barFlash * 10) % 2 === 0;
    const color = flashOn
      ? 0xd93a2b
      : fraction > 0.5
        ? 0x3fae4e
        : fraction > 0.25
          ? 0xffd23f
          : 0xd93a2b;
    // Painted into a texture, and only when it looks different: rounded shapes
    // are expensive to build in every frame.
    const px = (value) => Math.round((w * value) / max);
    const look = [px(usable), px(level), px(cost), color].join();
    if (look === this.barLook) return;
    this.barLook = look;
    const x = BAR_MARGIN;
    const y = BAR_MARGIN;
    repaintTexture(this, 'hud-energy', w + 2 * BAR_MARGIN, h + 2 * BAR_MARGIN, (g) => {
      // Background.
      g.fillStyle(0x000000, 0.45);
      g.fillRoundedRect(x - 4, y - 4, w + 8, h + 8, 8);
      g.fillStyle(0x2b2f36, 1);
      g.fillRoundedRect(x, y, w, h, 6);

      const fill = (from, to, alpha) => {
        const fw = w * ((to - from) / max);
        if (fw <= 1) return;
        g.fillStyle(color, alpha);
        g.fillRoundedRect(x + w * (from / max), y, fw, h, Math.min(6, fw / 2));
      };
      fill(usable, level, 0.3); // rest: not enough for a jump
      fill(0, usable, 1);

      // One tick per jump (at every full JUMP_COST, not at the ends).
      g.lineStyle(2, 0x1a1a1a, 0.7);
      for (let e = cost; e < max - 0.5; e += cost) {
        const tx = Math.round(x + w * (e / max));
        g.lineBetween(tx, y + 3, tx, y + h - 3);
      }

      g.lineStyle(3, 0x1a1a1a, 1);
      g.strokeRoundedRect(x - 4, y - 4, w + 8, h + 8, 8);
    });
    if (!this.barImage) {
      this.barImage = this.add.image(this.energyBar.x - BAR_MARGIN, this.energyBar.y - BAR_MARGIN, 'hud-energy').setOrigin(0, 0);
    }
  }
}
