// Living-sky sprites (the only Phaser part of the living sky): the three
// parallax cloud layers, the aurora band and the sky life (bird flocks,
// hot-air balloons, plane + banner, zeppelin, shooting stars). All positions
// come from skyLife.js (hashRandom), so the sky is deterministic per slot and
// never touches the track's random stream. GameScene creates one SkyLayer in
// buildBackground() and calls update() every frame, reset() in resetThrow()
// and destroy() on shutdown.

import { CONFIG } from '../config.js';
import { skyLifeBetween, auroraStrength } from './skyLife.js';
import { hashRandom } from './scenery.js';

const PXM = CONFIG.PX_PER_METER; // pixels per metre
const DRIVE_Y = CONFIG.ROAD_TOP_Y + CONFIG.DRIVE_LINE_OFFSET_PX; // drive line (world y)
const SKY_DEPTH = -5; // birds: in front of the landscape, behind objects (2) and tyre (4)
const BG_DEPTH = -8.5; // plane, zeppelin, balloons: behind the far hills (-8)
const BG_PARALLAX = CONFIG.PARALLAX_FAR; // they scroll like the far hills
// Plane, zeppelin and balloons are far away: they scroll with the far hills
// (scrollFactorX BG_PARALLAX) and move in that layer's own coordinates
// ("local x" = x - scrollX * BG_PARALLAX, 0..1280 on screen at zoom 1), so
// their flight is visible however fast Rolli is. They appear just right of
// the current view and are removed outside the fully zoomed-out view.
const BG_TYPES = new Set(['plane', 'zeppelin', 'balloon']);
const BG_CULL_LEFT = 640 - 640 / CONFIG.ZOOM_MIN - 600;
const BG_CULL_RIGHT = 640 + 640 / CONFIG.ZOOM_MIN + 900;
const MAX_SKY_OBJECTS = 16; // never more than 16 sky-life slots at once
const MARGIN_M = 40; // extra metres beyond the 300 px view margin
const SCATTER_MS = 1600; // a scattered flock fades out over this time

// Small helpers (Math.random is allowed here: visual jitter only, the slot
// layout itself is hashRandom-driven and never changes).
const rnd = Math.random;
const range = (lo, hi) => lo + rnd() * (hi - lo);

export class SkyLayer {
  constructor(scene) {
    this.scene = scene;

    // Cloud layers: zoom-safe 2560 px wide, origin top-left, screen-fixed
    // horizontally (scrollFactorX 0, tilePositionX does the parallax) and
    // pinned vertically per layer (scrollFactorY from the config). The height
    // is the texture height, which already includes the 4 bleed rows.
    this.clouds = CONFIG.CLOUD_LAYERS.map((layer) => {
      const tex = scene.textures.get(layer.key);
      const tile = scene.add
        .tileSprite(-640, layer.y, 2560, tex.height, layer.key)
        .setOrigin(0, 0)
        .setScrollFactor(0, layer.scrollFactorY)
        .setAlpha(layer.alpha)
        .setDepth(layer.depth);
      return { layer, tile };
    });

    // Aurora: screen-fixed band over the upper sky, ADD blend, invisible
    // until auroraStrength() says so (depth -9.7: behind the far clouds,
    // in front of the stars).
    const auroraTex = scene.textures.get('aurora');
    this.aurora = scene.add
      .tileSprite(-640, -20, 2560, auroraTex.height, 'aurora') // bright lower edge just above the skyline
      .setOrigin(0, 0)
      .setScrollFactor(0, 0)
      .setDepth(-9.7)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setAlpha(0)
      .setVisible(false);

    // Sky life: one record per slot, keyed by the slot index. A record is
    // { entry, objs, state } with state 'live' | 'scattered' | 'gone';
    // 'scattered' (a bird flock that fled) and 'gone' (everything destroyed
    // off-screen) never respawn, so objects do not churn while their slot is
    // still inside the query range. Shooting stars are transient screen
    // effects and live in this.stars, not in a record's objs.
    this.slots = new Map();
    this.stars = [];
  }

  // ------------------------------------------------------------------ frame

  update(time, delta, camera, tyre, day, zoneCentreM, zoneCfg = CONFIG) {
    const dtS = delta / 1000;

    // a) Clouds: parallax scroll + time drift, day tint, dimmed at night.
    for (const { layer, tile } of this.clouds) {
      tile.tilePositionX = camera.scrollX * layer.parallaxX + (time / 1000) * layer.driftPxS;
      tile.setTint(day.tint);
      tile.setAlpha(layer.alpha * (1 - 0.4 * day.night));
    }

    // b) Aurora: pulses slowly, drifts, only visible when there is strength.
    const s = auroraStrength(zoneCentreM, day.night, zoneCfg);
    const a = s * (0.75 + 0.25 * Math.sin(time / 900));
    this.aurora.setVisible(a > 0);
    if (a > 0) {
      this.aurora.setAlpha(a);
      this.aurora.tilePositionX += delta * 0.01;
    }

    // c) Sky life: the visible world range (view +- 300 px, plus a 40 m
    // margin) is turned into a metre range and queried deterministically.
    const wv = camera.worldView;
    const left = wv.x;
    const right = wv.x + wv.width;
    const entries = skyLifeBetween((left - 300) / PXM - MARGIN_M, (right + 300) / PXM + MARGIN_M, CONFIG);

    // The cap counts slots, not sprites (a flock is one sky-life object).
    let live = 0;
    for (const rec of this.slots.values()) if (rec.state !== 'gone') live++;

    for (const entry of entries) {
      if (this.slots.has(entry.slot)) continue;
      if (live >= MAX_SKY_OBJECTS) break; // full: skip new slots for now
      // Far objects appear when the camera reaches their slot position
      // (they enter from the right edge of the view, see spawnSlot()).
      if (BG_TYPES.has(entry.type) && entry.xM * PXM > right) continue;
      this.slots.set(entry.slot, this.spawnSlot(entry, day, time, camera));
      live++;
    }
    // Every live record moves until its sprites are gone, also after its slot
    // left the query range (far objects stay on screen much longer).
    for (const rec of this.slots.values()) {
      if (rec.state === 'gone') continue;
      this.updateRecord(rec, rec.entry, time, delta, dtS, tyre, day);
      this.cullRecord(rec, left, right, camera);
    }

    this.updateStars(time, delta);
  }

  // ------------------------------------------------------------------ spawn

  spawnSlot(entry, day, time, camera) {
    const rec = { entry, objs: [], state: 'live' };
    const scene = this.scene;
    const y = DRIVE_Y - entry.altM * PXM;
    // Birds live in the world (Rolli can reach them), far objects in the
    // far-hill layer, entering at its right edge.
    // Far objects start just right of the current view (zoom included).
    const x = BG_TYPES.has(entry.type)
      ? 640 + 640 / camera.zoom + 200 + camera.scrollX * BG_PARALLAX
      : entry.xM * PXM;

    switch (entry.type) {
      case 'birds': {
        // A loose V: the leader at the origin, the rest trailing right
        // (the flock flies left) with alternating vertical offsets.
        for (let i = 0; i < entry.count; i++) {
          const dx = i === 0 ? 0 : 15 * Math.ceil(i / 2) + range(0, 8);
          const dy = i === 0 ? 0 : (i % 2 === 1 ? -1 : 1) * range(12, 20);
          const interval = range(120, 180);
          const sprite = scene.add.image(x + dx, y + dy, 'bird0').setDepth(SKY_DEPTH);
          rec.objs.push({
            sprite,
            flapT: rnd() * interval, // random phase so the flock does not sync
            flapInterval: interval,
            scatter: null,
          });
        }
        break;
      }
      case 'balloon': {
        const sprite = scene.add
          .image(x, y, `balloon${entry.variant}`)
          .setDepth(BG_DEPTH)
          .setScrollFactor(BG_PARALLAX, 1);
        sprite.setScale(range(0.8, 1.1));
        rec.objs.push({ sprite, baseY: y, phase: rnd() * Math.PI * 2 });
        break;
      }
      case 'plane': {
        rec.objs.push(this.spawnPlane(x, y, day, time));
        break;
      }
      case 'zeppelin': {
        const sprite = scene.add.image(x, y, 'zeppelin').setDepth(BG_DEPTH).setScrollFactor(BG_PARALLAX, 1);
        rec.objs.push({ sprite, baseY: y, phase: rnd() * Math.PI * 2 });
        break;
      }
      case 'shootingStar': {
        // Screen effect: fires once, when the slot first comes into view.
        this.fireShootingStar(entry, day);
        rec.state = 'gone'; // never fires again
        break;
      }
    }
    return rec;
  }

  // Plane + towed banner in a Container (the banner trails right because the
  // plane flies left). At night: no banner, blinking red/green wing lights.
  spawnPlane(x, y, day, time) {
    const scene = this.scene;
    const container = scene.add.container(x, y).setDepth(BG_DEPTH).setScrollFactor(BG_PARALLAX, 1);
    container.add(scene.add.image(0, 0, 'plane'));
    const night = day.night > 0.5;
    if (night) {
      const red = scene.add.graphics();
      red.fillStyle(0xff3b30, 1);
      red.fillCircle(-14, 13, 3);
      const green = scene.add.graphics();
      green.fillStyle(0x34c759, 1);
      green.fillCircle(22, 13, 3);
      container.add([red, green]);
      return { container, night: true, red, green, lastBlink: -1 };
    }
    const rope = scene.add.graphics();
    rope.lineStyle(2, 0x1a1a1a, 1);
    rope.lineBetween(60, 0, 68, 0); // from the tail to the banner
    const banner = scene.add.image(198, 0, 'banner');
    const text = scene.add
      .text(198, 0, 'TyreToss Turbo', {
        fontFamily: '"Arial Black", Arial, sans-serif',
        fontSize: '20px',
        fontStyle: 'bold',
        color: '#d93a2b',
      })
      .setOrigin(0.5);
    container.add([rope, banner, text]);
    return { container, night: false };
  }

  // One shooting star: screen-fixed, starts at a hashRandom point in the
  // upper sky, flies down-left over 700 ms while fading, then is destroyed.
  fireShootingStar(entry, day) {
    if (day.night <= 0.5) return; // first sight was not at night: no star
    const x0 = 200 + hashRandom(entry.slot * 7919 + 7) * 900; // 200..1100
    const y0 = 60 + hashRandom(entry.slot * 7919 + 8) * 200; // 60..260
    const sprite = this.scene.add
      .image(x0, y0, 'shootingStar')
      .setScrollFactor(0, 0)
      .setDepth(-9.6)
      .setAlpha(1)
      .setRotation(Math.atan2(130, -220)); // the bright head leads (flight down-left)
    this.stars.push({ sprite, x0, y0, t: 0 });
  }

  // ----------------------------------------------------------------- update

  updateRecord(rec, entry, time, delta, dtS, tyre, day) {
    switch (entry.type) {
      case 'birds':
        this.updateBirds(rec, dtS, tyre);
        break;
      case 'balloon':
        for (const o of rec.objs) {
          o.sprite.x += CONFIG.SKY_BALLOON_DRIFT_PXS * dtS; // drift right
          o.sprite.y = o.baseY + 6 * Math.sin(time / 1500 + o.phase);
        }
        break;
      case 'plane':
        for (const o of rec.objs) {
          o.container.x -= CONFIG.SKY_PLANE_SPEED_PXS * dtS; // flies left
          if (o.night) {
            const phase = Math.floor(time / 500) % 2; // toggle every 500 ms
            o.red.setVisible(phase === 0);
            o.green.setVisible(phase === 1);
          }
        }
        break;
      case 'zeppelin':
        for (const o of rec.objs) {
          o.sprite.x -= CONFIG.SKY_ZEPPELIN_SPEED_PXS * dtS; // flies left
          o.sprite.y = o.baseY + 4 * Math.sin(time / 1400 + o.phase);
        }
        break;
    }
  }

  updateBirds(rec, dtS, tyre) {
    for (const o of rec.objs) {
      // Flap: swap bird0/bird1 every flapInterval ms.
      o.flapT += dtS * 1000 * (o.scatter ? 3 : 1); // panic: flap 3x faster
      if (o.flapT >= o.flapInterval) {
        o.flapT -= o.flapInterval;
        o.flapInterval = range(120, 180);
        o.sprite.setTexture(o.sprite.texture.key === 'bird0' ? 'bird1' : 'bird0');
      }
      if (o.scatter) {
        // Scattering: flee steeply up/away, fade out within SCATTER_MS.
        o.sprite.x += o.scatter.vx * PXM * dtS;
        o.sprite.y -= o.scatter.vy * PXM * dtS;
        o.scatter.t += dtS * 1000;
        o.sprite.setAlpha(Math.max(0, 1 - o.scatter.t / SCATTER_MS));
      } else {
        o.sprite.x -= CONFIG.SKY_BIRD_SPEED_MS * PXM * dtS; // fly left
      }
    }
    if (rec.state !== 'scattered' && tyre) {
      // Scatter check: the tyre centre within SKY_BIRD_SCATTER_M of any bird.
      for (const o of rec.objs) {
        const bx = o.sprite.x / PXM;
        const by = (DRIVE_Y - o.sprite.y) / PXM;
        if (Math.hypot(bx - tyre.x, by - tyre.y) < CONFIG.SKY_BIRD_SCATTER_M) {
          rec.state = 'scattered';
          for (const b of rec.objs) {
            b.scatter = {
              vx: (rnd() < 0.5 ? -1 : 1) * range(2, 5), // 2-5 m/s left or right
              vy: range(6, 10), // 6-10 m/s up
              t: 0,
            };
          }
          break;
        }
      }
    }
    if (rec.state === 'scattered' && rec.objs.length && rec.objs.every((o) => o.scatter.t >= SCATTER_MS)) {
      for (const o of rec.objs) o.sprite.destroy();
      rec.objs = [];
      rec.state = 'gone'; // fled for good: the slot never respawns
    }
  }

  // Destroy objects that left the view: more than 600 px behind the left
  // edge or beyond the spawn reach on the right. When nothing is left, the
  // slot is 'gone' and never respawns (the camera only moves right). The
  // right limit must lie beyond everything update() spawns (a slot enters
  // the query when its START is 300 px + MARGIN_M ahead, its object sits
  // anywhere in the slot), otherwise a new object dies in its first frame.
  // Far objects are culled in their own layer coordinates (local x).
  cullRecord(rec, left, right, camera) {
    if (rec.state === 'scattered') return;
    const bg = BG_TYPES.has(rec.entry.type);
    const farRight = right + 300 + (MARGIN_M + CONFIG.SKY_SLOT_M) * PXM + 600;
    const kept = [];
    for (const o of rec.objs) {
      const x = o.sprite ? o.sprite.x : o.container.x;
      const out = bg
        ? x - camera.scrollX * BG_PARALLAX < BG_CULL_LEFT || x - camera.scrollX * BG_PARALLAX > BG_CULL_RIGHT
        : x < left - 600 || x > farRight;
      if (out) {
        if (o.sprite) o.sprite.destroy();
        else o.container.destroy();
      } else {
        kept.push(o);
      }
    }
    rec.objs = kept;
    if (rec.objs.length === 0) rec.state = 'gone';
  }

  updateStars(time, delta) {
    const kept = [];
    for (const st of this.stars) {
      st.t += delta;
      const p = st.t / 700; // 700 ms flight
      if (p >= 1) {
        st.sprite.destroy();
        continue;
      }
      st.sprite.x = st.x0 - 220 * p; // down-left
      st.sprite.y = st.y0 + 130 * p;
      st.sprite.setAlpha(1 - p);
      kept.push(st);
    }
    this.stars = kept;
  }

  // ---------------------------------------------------------------- lifecycle

  // Called from resetThrow(): a fresh sky for the new throw. Clouds and
  // aurora stay; only the sky life is destroyed.
  reset() {
    for (const rec of this.slots.values()) {
      for (const o of rec.objs) {
        if (o.sprite) o.sprite.destroy();
        else o.container.destroy();
      }
    }
    this.slots.clear();
    for (const st of this.stars) st.sprite.destroy();
    this.stars = [];
  }

  destroy() {
    this.reset();
    for (const { tile } of this.clouds) tile.destroy();
    this.clouds = [];
    this.aurora.destroy();
  }
}