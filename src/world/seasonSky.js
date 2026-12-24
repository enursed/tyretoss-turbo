// Winter sky (Phaser sprites): Santa's sleigh and the New Year fireworks. When
// something happens is decided in season.js (pure). Everything is fixed to the
// screen and keeps its size at any zoom, so it is also seen during a very high
// flight. Depth: in front of the stars, the moon and the far clouds, behind
// the hills.

import { CONFIG } from '../config.js';
import { sound } from '../systems/Sound.js';
import { fireworkDelayMs, santaVisits } from './season.js';
import { BURST_KINDS, SANTA_NOSE, SANTA_SIZE } from './seasonArt.js';

const DEPTH = -9.3;
const SANTA_SCALE = 0.5; // drawn at 2x
const SANTA_HALF_W = (SANTA_SIZE[0] * SANTA_SCALE) / 2;
const HORIZON_Y = 520; // rockets start behind the skyline
const BANG_GAP_MS = 1000; // at most one bang per second

const range = (lo, hi) => lo + Math.random() * (hi - lo); // visual jitter only
const pick = (list) => list[Math.floor(Math.random() * list.length)];

// Put a screen-fixed sprite at screen position (x, y), whatever the zoom is.
function place(sprite, x, y, scale, zoom) {
  sprite.setPosition(640 + (x - 640) / zoom, 360 + (y - 360) / zoom).setScale(scale / zoom);
}

export class SeasonSky {
  constructor(scene) {
    this.scene = scene;
    this.season = null;
    this.pool = []; // hidden { rocket, burst } pairs, used again
    this.shows = []; // running fireworks
    this.santa = null;
    this.reset();
  }

  setSeason(season) {
    if (season === this.season) return;
    this.season = season;
    this.reset();
  }

  // A new throw: nothing in the sky, the first rocket comes soon.
  reset() {
    this.lastM = null;
    this.lastScrollX = null;
    this.launches = 0;
    this.waitMs = 400;
    this.sinceBangMs = BANG_GAP_MS;
    this.removeSanta();
    for (const show of this.shows) this.release(show);
    this.shows = [];
  }

  // distanceM: camera centre; altitudeM: camera height; night: 0..1; cfg: the
  // cfg of the throw (tour order, day offset); flying: a throw is running.
  update(deltaMs, camera, distanceM, altitudeM, night, cfg, flying) {
    const season = this.season;
    if (!season) return;
    const dt = Math.min(deltaMs, 100); // a hidden tab must not catch up
    if (season.santa) this.updateSanta(dt, camera, distanceM, cfg, flying);
    if (season.fireworks) this.updateFireworks(dt, camera, altitudeM, night);
  }

  // ------------------------------------------------------------------ Santa

  updateSanta(dt, camera, distanceM, cfg, flying) {
    if (flying && this.lastM !== null && !this.santa && santaVisits(this.lastM, distanceM, cfg).length > 0) {
      this.santa = {
        t: 0,
        sleigh: this.scene.add.image(0, 0, 'santa0').setScrollFactor(0, 0).setDepth(DEPTH),
        nose: this.scene.add.image(0, 0, 'santaNose').setScrollFactor(0, 0).setDepth(DEPTH + 0.01).setBlendMode(Phaser.BlendModes.ADD),
      };
      sound.playEvent('bells');
    }
    this.lastM = distanceM;
    const s = this.santa;
    if (!s) return;
    s.t += dt;
    const p = s.t / CONFIG.SANTA_FLIGHT_MS;
    if (p >= 1) {
      this.removeSanta();
      return;
    }
    // From the left edge to the right one: he overtakes Rolli.
    const x = -SANTA_HALF_W + (1280 + 2 * SANTA_HALF_W) * p;
    const y = CONFIG.SANTA_Y - 40 * Math.sin(Math.PI * p) + 7 * Math.sin(s.t / 260);
    s.sleigh.setTexture(`santa${Math.floor(s.t / 170) % 2}`);
    place(s.sleigh, x, y, SANTA_SCALE, camera.zoom);
    const noseX = x + (SANTA_NOSE.x - SANTA_SIZE[0] / 2) * SANTA_SCALE;
    const noseY = y + (SANTA_NOSE.y - SANTA_SIZE[1] / 2) * SANTA_SCALE;
    s.nose.setAlpha(0.65 + 0.35 * Math.sin(s.t / 120));
    place(s.nose, noseX, noseY, SANTA_SCALE, camera.zoom);
  }

  removeSanta() {
    if (!this.santa) return;
    this.santa.sleigh.destroy();
    this.santa.nose.destroy();
    this.santa = null;
  }

  // -------------------------------------------------------------- fireworks

  updateFireworks(dt, camera, altitudeM, night) {
    this.sinceBangMs += dt;
    if (night > 0.5) {
      this.waitMs -= dt;
      if (this.waitMs <= 0) {
        this.launch(altitudeM);
        this.launches += 1;
        this.waitMs = fireworkDelayMs(this.launches, Math.random(), CONFIG);
      }
    }
    // Far away: they drift past as slowly as the far hills.
    const drift = this.lastScrollX === null ? 0 : (camera.scrollX - this.lastScrollX) * CONFIG.PARALLAX_FAR;
    this.lastScrollX = camera.scrollX;
    this.shows = this.shows.filter((show) => {
      show.t += dt;
      show.x -= Math.max(0, drift);
      const alive = this.drawShow(show, camera.zoom);
      if (!alive) this.release(show);
      return alive;
    });
  }

  launch(altitudeM) {
    const sprites = this.pool.pop() || {
      rocket: this.scene.add.image(0, 0, 'rocket').setScrollFactor(0, 0).setDepth(DEPTH).setOrigin(0.5, 0),
      burst: this.scene.add.image(0, 0, 'burst-ball').setScrollFactor(0, 0).setDepth(DEPTH).setBlendMode(Phaser.BlendModes.ADD),
    };
    sprites.burst.setTexture(`burst-${pick(BURST_KINDS)}`).setTint(pick(CONFIG.FIREWORK_COLORS)).setVisible(false);
    sprites.rocket.setVisible(false);
    this.shows.push({
      ...sprites,
      t: 0,
      x: range(140, 1240),
      y: range(130, 330),
      size: range(0.65, 1.15),
      climbs: altitudeM < CONFIG.FIREWORK_ROCKET_MAX_ALT_M,
      opened: false,
    });
  }

  // Returns false when it is over.
  drawShow(show, zoom) {
    if (show.t < CONFIG.FIREWORK_ROCKET_MS) {
      const p = show.t / CONFIG.FIREWORK_ROCKET_MS;
      const up = 1 - (1 - p) * (1 - p); // slows down towards the top
      show.rocket.setVisible(show.climbs).setAlpha(1 - 0.6 * p);
      place(show.rocket, show.x, HORIZON_Y + (show.y - HORIZON_Y) * up, 1, zoom);
      return true;
    }
    if (!show.opened) {
      show.opened = true;
      show.rocket.setVisible(false);
      show.burst.setVisible(true);
      if (this.sinceBangMs >= BANG_GAP_MS) {
        this.sinceBangMs = 0;
        sound.playEvent('firework');
      }
    }
    const p = (show.t - CONFIG.FIREWORK_ROCKET_MS) / CONFIG.FIREWORK_BURST_MS;
    if (p >= 1) return false;
    const grow = 1 - (1 - p) ** 3;
    show.burst.setAlpha(p < 0.45 ? 1 : 1 - (p - 0.45) / 0.55);
    place(show.burst, show.x, show.y + 26 * p * p, show.size * (0.12 + 0.88 * grow), zoom);
    return true;
  }

  release(show) {
    show.rocket.setVisible(false);
    show.burst.setVisible(false);
    this.pool.push({ rocket: show.rocket, burst: show.burst });
  }

  destroy() {
    this.reset();
    for (const { rocket, burst } of this.pool) {
      rocket.destroy();
      burst.destroy();
    }
    this.pool = [];
  }
}
