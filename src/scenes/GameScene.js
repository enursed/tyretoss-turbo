// GameScene: launcher, throw input, tyre update, world objects, camera and
// the end of a throw. Physics only happens through the logic modules
// (Tyre.js, objectTypes.js, TrackGenerator.js) in fixed steps of FIXED_DT -
// the same order as simulateThrow() in src/sim/simulate.js, so the debug
// simulation and the game cannot drift apart.

import { CONFIG } from '../config.js';
import { createTyre, stepTyre, tryJump } from '../objects/Tyre.js';
import { dragToThrow } from '../objects/throwInput.js';
import { OBJECT_TYPES, dodgeObstacle, isSlick, overlaps } from '../world/objectTypes.js';
import { objectVariant } from '../world/objectArt.js';
import { dodgeFx, startIdle, updateIdle, stopIdle, hitFx, updateSlick, clearSlick } from '../world/objectFx.js';
import { objectLabel } from '../world/objectLabel.js';
import { TrackGenerator } from '../world/TrackGenerator.js';
import { physicsBase } from '../sim/physicsCompat.js';
import { ZoneLayer } from '../world/zoneLayer.js';
import { TileStrip, visibleRange } from '../world/tileStrip.js';
import { RoadsideLayer } from '../world/roadsideLayer.js';
import { SkyLayer } from '../world/skyLayer.js';
import { SeasonSky } from '../world/seasonSky.js';
import { currentSeason } from '../world/season.js';
import { ensureSeasonTextures } from '../world/seasonArt.js';
import { zoneAt, dayAt, lerpColor } from '../world/scenery.js';
import { newTour, validTour, tourOrder, advanceTour } from '../world/tour.js';
import { RolliFace, Launcher } from '../world/rolli.js';
import { moodFor } from '../world/rolliMood.js';
import { zoomForHeight, targetScrollYForView } from '../world/camera.js';
import { markerPositions } from '../world/markers.js';
import { t, formatDecimal, formatMeters, formatSpeed } from '../i18n.js';
import { setupDebug, updateDebug, destroyDebug } from '../debug.js';
import { applyUpgrades, coinsForThrow, recordThrow, defaultProgress } from '../progress.js';
import { tyreTextureKey } from '../world/tyreTexture.js';
import { tyreView, TYRE_SQUASH, FLAT_SQUASH, TEX_EDGE } from '../world/tyreView.js';
import { shadowFor } from '../world/shadow.js';
import { pullOffset, snapOffset, SLING_SETTLE_MS } from '../world/slingshot.js';
import { storage } from '../systems/Storage.js';
import { sound } from '../systems/Sound.js';
import { toggleMuted, toggleMusic } from '../systems/mute.js';

const PXM = CONFIG.PX_PER_METER; // pixels per metre
// The road has two lanes: scenery (signs, verge) stands on the road top edge
// ROAD_TOP_Y; the tyre, objects and launcher drive on the drive line DRIVE_Y
// one DRIVE_LINE_OFFSET_PX further down the screen.
const ROAD_TOP_Y = CONFIG.ROAD_TOP_Y; // screen y of the road top edge (scrollY = 0)
const DRIVE_Y = ROAD_TOP_Y + CONFIG.DRIVE_LINE_OFFSET_PX; // drive line (far lane)
const CAM_LEFT_FRACTION = 0.35; // tyre sits 35 % from the left edge
const CAM_TOP_MARGIN = 120; // px above the tyre where the camera stops
const CAM_GROUND_MARGIN = 60; // px of road kept visible when the camera clamps
const DESTROY_BEHIND_M = 30; // sprites are destroyed this far behind the tyre
const OUTLINE = 0x1a1a1a;
// Dotted aim line (drawAim): dot count and radius grow with the power.
const AIM_DOTS_MIN = 3;
const AIM_DOTS_MAX = 8;
const AIM_DOT_R_MIN = 4;
const AIM_DOT_R_MAX = 7;
const AIM_DOT_GAP = 22; // px between dot centres
const AIM_GREY = 0x9aa0a8; // dots below MIN_POWER (no throw on release)
// Flat objects lying ON the road are drawn as a top-down decal across the
// whole road (deco-* textures from BootScene) at depth 0.2 - above the road
// (-1), below the marker posts (0.5), the objects (2) and the tyre (4).
// oil, pothole and nails have NO side-on sprite any more; the clamp keeps its
// upright claw sprite on the drive line and gets the chain decal under it.
const DECAL_ONLY_TYPES = new Set(['oil', 'pothole', 'nails']);
const HAS_DECAL_TYPES = new Set(['oil', 'pothole', 'nails', 'clamp']);
const DECAL_DEPTH = 0.2;

export default class GameScene extends Phaser.Scene {
  constructor() {
    super({ key: 'Game' });
  }

  async create(data) {
    // The scene instance is reused between starts, so "state" still holds the
    // last throw's value here. Phaser calls update() in the same frame as
    // create() - before the progress below has loaded - and the update guard
    // must not let it touch the previous run's destroyed layers.
    this.state = null;
    // Watching a recorded throw again: scene.start('Game', { replay: { record,
    // name, distance, returnTo, returnData } }). Phaser keeps the start data
    // for the next start without data, so it is cleared right away.
    this.replay = data && data.replay && data.replay.record ? data.replay : null;
    this.sys.settings.data = {};
    this.registry.set('ttReplay', this.replay ? { name: this.replay.name } : null);
    this.replayJumpIndex = 0;
    this.leavingReplay = false;

    // Phase 2: the effective config is the base config plus the purchased
    // upgrades. Loading is async; update() guards against the not-built state.
    this.progress = await storage.loadProgress();
    if (!this.scene.isActive()) return; // scene left while loading
    if (this.replay) {
      // The recorded throw's upgrades and stars, never saved: the player's
      // own progress stays untouched. The red line marks where it landed.
      const rec = this.replay.record;
      this.progress = {
        ...this.progress,
        upgrades: { ...rec.upgrades },
        prestige: rec.prestige,
        best: this.replay.distance,
      };
    }
    // A watched throw plays with the physics of the version it was thrown with.
    const base = this.replay ? physicsBase(this.replay.record) : CONFIG;
    this.cfg = applyUpgrades(base, this.progress.upgrades, this.progress.prestige);

    this.seed = this.replay ? this.replay.record.seed : (this.game.registry.get('ttSeed') ?? CONFIG.SEED);
    this.environment = { frictionFactor: 1, windX: 0, gravityFactor: 1 };

    // Per-throw state. "state" is "aiming" | "flying" | "ended".
    this.state = 'aiming';
    this.tyre = null;
    this.track = new TrackGenerator(this.cfg, this.seed);
    this.accumulator = 0;
    this.before = null; // tyre position before the last physics step
    this.view = null; // tyre position to draw in this frame (drawnTyre)
    this.throwParams = null;
    this.dragStart = null;
    // Slingshot (visual only, src/world/slingshot.js): Rolli's drawn offset
    // from the rest point while aiming, the offset that snaps back to 0
    // after the release, and the one that eases back after a cancelled pull.
    this.pull = null; // {x, y} while aiming
    this.launchOffset = null; // {x, y} at the release, shrinks to 0 in SLING_SNAP_MS
    this.launchAt = 0; // scene time of the release
    this.launchSnap = null; // the current shrinking offset (drawn on the tyre)
    this.settle = null; // { from: {x, y}, at } after a cancelled pull
    this.sessionBest = this.game.registry.get('ttSessionBest') || 0;
    this.helpersHit = 0; // helper objects hit this throw (coin bonus)
    this.endReason = 'stopped'; // "stopped" | "pothole"
    this.resultPending = false; // true while a pothole stop waits for the result screen
    this.markerSprites = []; // { xM, post, label } roadside distance signs
    this.recordGfx = null; // dashed record line (personal best)
    this.recordLabel = null;
    this.speedGfx = null; // speed lines overlay
    this.lastAimStep = null; // power step of the last aim ratchet click
    this.nextMilestone = null; // metres of the next milestone chime (null: none)

    // World tour: home zone first, then the countries in the stored shuffled
    // order, travelling on from where the last throw stopped (visual only).
    const savedTour = storage.loadTour();
    this.tour = validTour(savedTour, CONFIG) ? savedTour : newTour(CONFIG);
    storage.saveTour(this.tour);
    this.tourMaxZone = 0; // furthest zone index the camera reached this throw

    this.season = null;
    this.buildBackground();
    this.applySeason();
    this.buildWorldObjects();
    this.buildTyreSprite();
    this.aimGfx = this.add.graphics().setDepth(5);
    this.aimLabel = this.add
      .text(0, 0, '', {
        fontFamily: 'Arial, sans-serif',
        fontSize: '24px',
        fontStyle: 'bold',
        color: '#ffffff',
        stroke: '#1a1a1a',
        strokeThickness: 5,
      })
      .setOrigin(0.5)
      .setDepth(6)
      .setVisible(false);

    this.camera = this.cameras.main;
    this.camera.scrollX = -1280 * CAM_LEFT_FRACTION; // launcher visible at start
    this.speedGfx = this.add.graphics().setDepth(5);
    this.updateCamera();
    this.buildRecordLine();

    this.setupInput();
    if (this.scene.isActive('Hud')) this.scene.stop('Hud');
    this.scene.launch('Hud');
    setupDebug(this, this.game);
    if (this.replay) {
      // Rolli sits in the cradle for a moment, then the recorded throw starts.
      const rec = this.replay.record;
      this.time.delayedCall(CONFIG.REPLAY_START_DELAY_MS, () => {
        if (this.state === 'aiming') this.launch({ angleDeg: rec.angleDeg, power: rec.power, valid: true });
      });
    }
    // Any wind/rolling layers stop when the scene goes away.
    this.events.once('shutdown', () => {
      this.state = null; // nothing to update until the next create() is done
      this.travelOn(); // leaving mid-throw still counts the zones seen
      this.sky.destroy();
      this.seasonSky.destroy();
      this.roadside.destroy();
      this.rolliFace.destroy();
      this.launcher.destroy();
      if (this.tyreShadow) this.tyreShadow.destroy();
      if (this.launcherShadow) this.launcherShadow.destroy();
      if (this.track) {
        for (const obj of this.track.objects) {
          if (obj.shadowSprite) obj.shadowSprite.destroy();
        }
      }
      sound.stopMotion();
      sound.setMusicMood('calm'); // calm music waits in the menu
    });
  }

  // ---------------------------------------------------------------- setup

  buildBackground() {
    // Zoom trap: the camera zooms out to CONFIG.ZOOM_MIN, which shows
    // 1280/ZOOM_MIN x 720/ZOOM_MIN world pixels. Every screen-spanning layer
    // is therefore 2560 wide / the sky 1440 tall, centred at x = 640 - w/2,
    // so the zoomed-out view never runs past an edge.
    // Sky gradient: screen-fixed (scrollFactor 0) and oversized. The colours
    // come from dayAt() and are redrawn only when they change (updateScenery).
    const skyGradient = this.add.graphics().setDepth(-10).setScrollFactor(0);
    skyGradient.fillGradientStyle(0x7ec8f0, 0x7ec8f0, 0xcfeeff, 0xcfeeff, 1);
    skyGradient.fillRect(-640, -360, 2560, 1440);
    this.skyGradient = skyGradient;
    this.lastSkyTop = 0x7ec8f0;
    this.lastSkyBottom = 0xcfeeff;

    // Stars: screen-fixed tiles over the sky, faded in with dayAt().night.
    this.stars = [];
    for (let x = -640; x < 1920; x += 512) {
      for (let y = -360; y < 1080; y += 512) {
        this.stars.push(this.add.image(x, y, 'starsTile').setOrigin(0, 0).setDepth(-9.8).setScrollFactor(0, 0).setVisible(false));
      }
    }

    // Sun and moon ride their arcs (dayAt); their vertical scroll factor is
    // set per frame (low = with the horizon, high = screen-fixed); the sun texture is
    // white and gets tinted with the day tint, the moon keeps its own colours.
    this.sun = this.add.image(0, 0, 'sun').setDepth(-9.6).setScrollFactor(0, 0).setVisible(false);
    this.moon = this.add.image(0, 0, 'moon').setDepth(-9.6).setScrollFactor(0, 0).setVisible(false);

    // Living sky: three parallax cloud layers, aurora, birds, balloons,
    // plane + banner, zeppelin and shooting stars (src/world/skyLayer.js).
    this.sky = new SkyLayer(this);
    // Santa and the New Year fireworks (src/world/seasonSky.js).
    this.seasonSky = new SeasonSky(this);

    // Bleed fix: every parallax texture has 4 extra transparent rows at the
    // bottom (makeParallaxTexture), so bilinear filtering at zoom < 1 never
    // blends content into the opposite edge. The y stays unchanged: the
    // content still occupies the same pixels, and the extra transparent band
    // hangs below the old bottom edge, hidden by the verge/road (or, for the
    // clouds, simply invisible against the sky).
    const PARALLAX_BLEED = 4;

    // Zone scenery: far/mid/near layers crossfade between the six zone
    // textures (ZoneLayer). Mid and near carry a lights variant that is added
    // on top with ADD blend at night. Screen-fixed horizontally (tilePositionX
    // moves them at a fraction of the camera scroll) but pinned vertically to
    // the world (scrollFactor y = 1), so the horizon stays with the road.
    this.farZone = new ZoneLayer(this, {
      prefix: 'far',
      parallax: CONFIG.PARALLAX_FAR,
      edgeWidth: CONFIG.ZONE_EDGE_WIDTH_PX.far,
      y: ROAD_TOP_Y - 260,
      tileWidth: 960,
      height: 260 + PARALLAX_BLEED,
      depth: -8,
    });
    this.midZone = new ZoneLayer(this, {
      prefix: 'mid',
      parallax: CONFIG.PARALLAX_MID,
      // changes together with the near layer: its things (polar bears, bus stop)
      // must not stand in front of the next country
      edgeFactor: CONFIG.PARALLAX_NEAR,
      edgeWidth: CONFIG.ZONE_EDGE_WIDTH_PX.mid,
      y: ROAD_TOP_Y - 300 - CONFIG.MID_LAYER_LIFT_PX,
      tileWidth: 960,
      height: 300 + PARALLAX_BLEED,
      depth: -7,
      hasLights: true,
    });
    this.nearZone = new ZoneLayer(this, {
      prefix: 'near',
      parallax: CONFIG.PARALLAX_NEAR,
      edgeWidth: CONFIG.ZONE_EDGE_WIDTH_PX.near,
      y: ROAD_TOP_Y - 160 - CONFIG.NEAR_LAYER_LIFT_PX,
      tileWidth: 960,
      height: 160 + PARALLAX_BLEED,
      depth: -6,
      hasLights: true,
    });

    // Road + verge: scrollFactor (0, 1) keeps them fixed horizontally (the
    // texture scrolls 1:1 with the camera via tilePositionX) but moves them
    // vertically with the world like every other world object. The verge is a
    // ZoneLayer too (no bleed band - it is only 48 px and hides the layer
    // bottoms), scrolling 1:1 with the camera.
    this.vergeZone = new ZoneLayer(this, {
      prefix: 'verge',
      parallax: 1,
      edgeWidth: CONFIG.ZONE_EDGE_WIDTH_PX.verge,
      y: ROAD_TOP_Y - 48,
      tileWidth: 120,
      height: 48,
      depth: -2,
    });
    // Props standing on the verge, different in every zone (roadside.js).
    this.roadside = new RoadsideLayer(this);
    this.road = new TileStrip(this, { y: ROAD_TOP_Y, height: 160, depth: -1, scrollFactorY: 1 });

    // Dirt below the road: a high, zoomed-out camera must never see a gap
    // under the road strip. Redrawn (not tinted) when the day tint changes.
    const under = this.add.graphics().setDepth(-2).setScrollFactor(0, 1);
    under.fillStyle(0x4a3b28, 1);
    under.fillRect(-640, ROAD_TOP_Y + 160, 2560, 1600);
    this.under = under;
    this.lastDirt = -1; // force the first redraw in update()

    // Launcher at world x = 0, standing on the drive line (far lane), built
    // from parts (src/world/rolli.js): the ramp upgrade only makes its mast
    // longer.
    this.launcher = new Launcher(this, 0, DRIVE_Y, 1);
    this.refreshLauncher();

    // Contact shadow under the launcher base (visual only, src/world/shadow.js):
    // placed and faded every frame in updateLauncherShadow().
    this.launcherShadow = this.add.image(0, DRIVE_Y, 'shadow').setDepth(CONFIG.SHADOW_DEPTH).setVisible(false);
  }

  refreshLauncher() {
    // The tyre centre sits cfg.LAUNCH_HEIGHT * PXM px above the drive line
    // (plus the visual lift of the bigger drawn tyre); the cradle goes under
    // it, the mast fills the rest.
    this.launcher.setTyreY(this.tyreRestY(), tyreView(1, false, this.cfg).radius);
  }

  // Screen y of the tyre sprite while it rests in the cradle.
  tyreRestY() {
    return DRIVE_Y - this.cfg.LAUNCH_HEIGHT * PXM - tyreView(1, false, this.cfg).lift;
  }

  buildWorldObjects() {
    // Object sprites are created lazily by syncObjectSprites() as the track
    // generator produces them; each TrackGenerator object gets a .sprite
    // and/or a .decoSprite (the flat road objects).
  }

  buildTyreSprite() {
    // Drawn TYRE_VISUAL_SCALE times the physics size (src/world/tyreView.js).
    this.tyreScale = tyreView(1, false, this.cfg).scale;
    // Visible right away: while "aiming" the tyre rests in the cradle.
    // create() has already loaded progress and built this.cfg with upgrades,
    // so the first throw positions the tyre on the (possibly taller) stand.
    this.tyreSprite = this.add
      .image(0, this.tyreRestY(), tyreTextureKey(this.progress.prestige))
      .setScale(this.tyreScale)
      .setDepth(4)
      .setRotation(-0.25) // resting against the cradle
      .setVisible(true);
    // Rolli's gloss and face: follow the tyre, never rotate with it.
    this.rolliFace = new RolliFace(this, 4);
    // Sunglasses once the "shades" upgrade is bought (level >= 1). Replays
    // replace this.progress with the record's upgrades above, so this also
    // covers watching a recorded throw.
    this.rolliFace.setShades((this.progress.upgrades.shades || 0) > 0);
    this.lastMoodEvent = null; // { tone, at } of the last object hit
    // Contact shadow under the tyre (visual only): shrinks and fades with the
    // height above the road, placed every frame in updateTyreShadow().
    this.tyreShadow = this.add.image(0, DRIVE_Y, 'shadow').setDepth(CONFIG.SHADOW_DEPTH).setVisible(false);
  }

  setupInput() {
    if (this.replay) {
      this.setupReplayInput();
      return;
    }
    this.input.on('pointerdown', (pointer) => {
      sound.unlock(); // first click creates/resumes the AudioContext
      if (pointer.rightButtonDown()) {
        this.cancelDrag();
        return;
      }
      if (this.state === 'ended') {
        if (this.resultPending) return; // the result screen is about to open
        this.resetThrow();
        return;
      }
      // Touch: a tap anywhere during the flight is the jump button, the same
      // as Space (a mouse click keeps doing nothing, so desktop play does
      // not change). The HUD buttons (sound, restart, menu) are interactive
      // objects of the Hud scene on top, which keeps their taps from
      // reaching this scene (Phaser's globalTopOnly).
      if (this.state === 'flying') {
        if (pointer.wasTouch) this.doJump();
        return;
      }
      if (this.state !== 'aiming') return;
      this.dragStart = { x: pointer.x, y: pointer.y };
      this.lastAimStep = null; // the first click ticks again
    });

    this.input.on('pointerup', (pointer) => {
      if (this.state !== 'aiming' || !this.dragStart) return;
      const result = this.currentDragResult(pointer);
      if (!result.valid) {
        this.cancelDrag(); // too weak: Rolli eases back, no throw
        return;
      }
      const pulled = this.pull;
      this.pull = null; // the launch takes the offset over (snap, no settle)
      this.cancelDrag();
      this.launch(result, pulled);
    });

    // Right click cancels even while dragging (contextmenu is suppressed).
    this.input.mouse.disableContextMenu();

    this.input.keyboard.on('keydown-SPACE', () => {
      if (this.state !== 'flying') return;
      this.doJump();
    });

    this.input.keyboard.on('keydown-R', () => this.restartThrow());
    this.setupSoundKeys();
    this.input.keyboard.on('keydown-ESC', () => this.backToMenu());
  }

  // R key and the HUD restart button (touch).
  restartThrow() {
    if (!this.resultPending) this.resetThrow();
  }

  // Esc key and the HUD menu button (touch).
  backToMenu() {
    if (this.replay) {
      this.exitReplay();
      return;
    }
    destroyDebug(this);
    sound.stopMotion();
    sound.setMusicMood('calm'); // back to calm music with the menu
    this.scene.stop('Hud');
    this.scene.start('Menu');
  }

  // Watching a recorded throw: no aiming, no Space - a click or Esc goes back.
  setupReplayInput() {
    this.input.on('pointerdown', () => {
      sound.unlock();
      this.exitReplay();
    });
    this.input.keyboard.on('keydown-ESC', () => this.exitReplay());
    this.setupSoundKeys();
  }

  exitReplay() {
    if (this.leavingReplay) return;
    this.leavingReplay = true;
    destroyDebug(this);
    sound.stopMotion();
    sound.setMusicMood('calm');
    this.registry.set('ttReplay', null);
    this.scene.stop('Hud');
    this.scene.start(this.replay.returnTo || 'Menu', this.replay.returnData || {});
  }

  // One Space press (or a recorded one in a replay): jump, feedback, record.
  doJump() {
    const result = tryJump(this.tyre, this.cfg);
    if (!result) {
      // Flash the energy bar red (HudScene runs in parallel) + soft "no air".
      sound.noAir();
      const hud = this.scene.get('Hud');
      if (hud && hud.flashEnergy) hud.flashEnergy();
    } else if (result === 'trick') {
      // Anti-cheat stage 2: record the successful press (step number + 't')
      // so the server-side replay can reproduce the throw exactly.
      this.throwJumps.push([this.physicsSteps, 't']);
      this.throwTricks += 1;
      sound.trick();
      const perfect = this.cfg.MATRIX_TRICK_VX > 0 && this.tyre.trickQuality >= CONFIG.MATRIX_PERFECT_LABEL;
      this.showTyreText(t(perfect ? 'event.perfect' : 'event.trick'), perfect ? '#7dff5a' : '#ffd23f');
    } else {
      this.throwJumps.push([this.physicsSteps, 'j']);
      sound.boing();
    }
    return result;
  }

  setupSoundKeys() {
    // M toggles the mute state (persisted); the HUD icon follows.
    this.input.keyboard.on('keydown-M', () => {
      sound.unlock();
      toggleMuted().then(() => {
        if (!this.scene.isActive()) return; // scene left while saving
        const hud = this.scene.get('Hud');
        if (hud && hud.refreshMuteButton) hud.refreshMuteButton();
      });
    });
    // N toggles the background music (persisted); the HUD icon follows.
    this.input.keyboard.on('keydown-N', () => {
      sound.unlock();
      toggleMusic().then(() => {
        if (!this.scene.isActive()) return; // scene left while saving
        const hud = this.scene.get('Hud');
        if (hud && hud.refreshMusicButton) hud.refreshMusicButton();
      });
    });
  }

  // ------------------------------------------------------------ throwing

  currentDragResult(pointer) {
    return dragToThrow(pointer.x - this.dragStart.x, pointer.y - this.dragStart.y, this.cfg);
  }

  cancelDrag() {
    // a pulled-back Rolli eases back into the cradle (update() moves him)
    if (this.pull && (this.pull.x !== 0 || this.pull.y !== 0)) {
      this.settle = { from: this.pull, at: this.time.now };
    }
    this.pull = null;
    this.dragStart = null;
    this.lastAimStep = null;
    this.aimGfx.clear();
    this.aimLabel.setVisible(false);
  }

  // pulled: Rolli's drawn slingshot offset at the release (null for a
  // replay): it snaps back to 0 in SLING_SNAP_MS on top of the physics
  // position, then the empty bands swing (launcher.fire()). The physics
  // start is the same with or without it.
  launch(result, pulled = null) {
    this.throwParams = result;
    this.settle = null;
    if (pulled && (pulled.x !== 0 || pulled.y !== 0)) {
      this.launchOffset = pulled;
      this.launchAt = this.time.now;
    } else {
      this.launchOffset = null;
      this.launcher.fire(); // no pull: the bands swing right away
    }
    sound.twang(); // the slingshot snaps back
    sound.whoosh(result.power);
    sound.startMotion(); // wind + rolling layers follow the tyre
    sound.setMusicMood('flight'); // the music takes off with the tyre
    sound.setMusicIntensity(1);
    this.nextMilestone = CONFIG.SOUND_MILESTONE_M;
    this.tyre = createTyre(this.cfg, {
      angleDeg: result.angleDeg,
      power: result.power,
      launchHeight: this.cfg.LAUNCH_HEIGHT,
    });
    // Anti-cheat: ask the server for a single-use throw token NOW, but do not
    // wait for it - the throw starts immediately. ResultScene waits for it
    // when it submits the score (null if the request fails).
    this.throwTokenPromise = this.replay ? null : storage.fetchThrowToken();
    this.state = 'flying';
    this.accumulator = 0;
    this.before = null;
    this.view = null;
    // Anti-cheat stage 2: fresh replay bookkeeping for this throw.
    this.physicsSteps = 0;
    this.throwJumps = [];
    this.throwTricks = 0;
    this.topSpeed = 0;
    this.lastBounces = 0; // fresh bounce counter for the dust effect
    this.tyreSprite.setTexture(tyreTextureKey(this.progress.prestige)).setVisible(true).setRotation(-0.25);
  }

  // CONFIG with everything that is different for this throw's scenery: the tour
  // order and, in the winter season, the later start of the day.
  sceneryCfg() {
    return { ...CONFIG, ZONE_ORDER: tourOrder(this.tour, CONFIG), DAY_OFFSET_M: this.season.dayOffsetM };
  }

  // Look up the winter season (visual only). Called for every new throw, so a
  // tab that stays open over midnight changes with the next one.
  applySeason() {
    const season = currentSeason();
    if (season === this.season) return;
    this.season = season;
    ensureSeasonTextures(this, season);
    this.zoneCfg = this.sceneryCfg();
    this.sky.banner = season.banner;
    this.seasonSky.setSeason(season);
    for (const layer of [this.farZone, this.midZone, this.nearZone, this.vergeZone]) layer.look = season.look;
  }

  // Strike the zones this throw reached off the tour and use the new order
  // from the next frame on (the camera is back at the home zone by then).
  travelOn() {
    if (this.replay || this.tourMaxZone <= 0) return; // watching: stay put
    this.tour = advanceTour(this.tour, this.tourMaxZone, CONFIG);
    storage.saveTour(this.tour);
    this.zoneCfg = this.sceneryCfg();
    this.tourMaxZone = 0;
  }

  resetThrow() {
    this.travelOn();
    this.applySeason();
    this.lastMoodEvent = null;
    clearSlick(this);
    // A finished or aborted throw becomes a fresh one; the session best stays.
    for (const obj of this.track.objects) {
      stopIdle(obj);
      if (obj.sprite) obj.sprite.destroy();
      if (obj.decoSprite) obj.decoSprite.destroy();
      if (obj.shadowSprite) obj.shadowSprite.destroy();
      obj.sprite = null;
      obj.decoSprite = null;
      obj.shadowSprite = null;
    }
    this.track = new TrackGenerator(this.cfg, this.seed);
    this.sky.reset(); // fresh sky life for the new throw
    this.seasonSky.reset();
    this.tyre = null;
    this.throwParams = null;
    this.launchOffset = null; // no slingshot snap left over
    this.launchSnap = null;
    this.throwTokenPromise = null; // a new launch fetches a new token
    this.state = 'aiming';
    this.accumulator = 0;
    this.helpersHit = 0; // fresh throw: the helper coin bonus starts at 0
    this.endReason = 'stopped';
    // Anti-cheat stage 2: replay bookkeeping starts from scratch.
    this.physicsSteps = 0;
    this.throwJumps = [];
    this.throwTricks = 0;
    this.topSpeed = 0;
    this.nextMilestone = null;
    sound.stopMotion();
    sound.setMusicMood('calm'); // aiming again: calm music
    sound.setMusicIntensity(0.3);
    this.cancelDrag();
    // Visible again in the cradle (positioned with the current cfg; the
    // loadProgress() callback below re-positions it if the ramp upgrade
    // changed LAUNCH_HEIGHT).
    this.tyreSprite
      .setTexture(tyreTextureKey(this.progress.prestige))
      .setVisible(true)
      .setPosition(0, this.tyreRestY())
      .setScale(this.tyreScale)
      .setRotation(-0.25);
    // Rebuild the effective config from the saved progress, so a new throw
    // always uses the currently purchased upgrades.
    storage.loadProgress().then((progress) => {
      if (!this.scene.isActive()) return; // scene left while loading
      this.progress = progress;
      this.cfg = applyUpgrades(CONFIG, progress.upgrades, progress.prestige);
      this.track = new TrackGenerator(this.cfg, this.seed);
      this.refreshLauncher();
      // The sunglasses follow the freshly loaded upgrade levels.
      this.rolliFace.setShades((progress.upgrades.shades || 0) > 0);
      // The ramp upgrade may have changed LAUNCH_HEIGHT (and thus the stand
      // height): move the tyre onto the top of the (possibly taller) stand.
      this.tyreSprite.setPosition(0, this.tyreRestY());
      this.clearRecordLine();
      this.buildRecordLine(); // the best distance may have changed
    });
    this.clearMarkers();
    this.camera.scrollX = -1280 * CAM_LEFT_FRACTION;
    this.updateCamera(); // no delta -> snaps the zoom back to 1
  }

  // -------------------------------------------------------------- physics

  // One fixed physics step, mirroring simulateThrow() exactly:
  // stepTyre -> overlap check -> apply.
  physicsStep() {
    const dt = this.cfg.FIXED_DT;
    const tyre = this.tyre;

    // Replay: the Space presses recorded for THIS step number, in record
    // order - exactly where src/sim/replay.js applies them.
    if (this.replay) {
      const jumps = Array.isArray(this.replay.record.jumps) ? this.replay.record.jumps : [];
      while (this.replayJumpIndex < jumps.length && jumps[this.replayJumpIndex][0] === this.physicsSteps) {
        this.doJump();
        this.replayJumpIndex += 1;
      }
    }

    // vy BEFORE the step is the impact speed of any bounce happening in it.
    const impactVy = Math.abs(tyre.vy);
    stepTyre(tyre, dt, this.cfg, this.environment);
    this.physicsSteps += 1; // replay record: this step is now completed

    // Phase 3 juice: dust puff + thud on every significant bounce.
    if (tyre.bounces > this.lastBounces) {
      this.lastBounces = tyre.bounces;
      if (impactVy >= CONFIG.DUST_MIN_IMPACT) {
        sound.bounce(impactVy);
        this.spawnDust();
      }
    }

    const ahead = tyre.x + 2 * this.cfg.TRACK_GAP_MAX_M;
    for (const obj of this.track.objectsBetween(0, ahead)) {
      if (obj.triggered) continue;
      if (overlaps(tyre, obj, this.cfg)) {
        obj.triggered = true;
        const def = OBJECT_TYPES[obj.type];
        // vx before apply() so the floating label can show the speed change.
        const vxBefore = tyre.vx;
        const slickBefore = isSlick(tyre);
        const event = def.apply(tyre, this.cfg);
        if (def.kind === 'helper') this.helpersHit += 1; // coin bonus
        this.onObjectEvent(event, obj, vxBefore, tyre.vx, slickBefore);
      } else if (dodgeObstacle(tyre, obj, this.cfg)) {
        this.onDodge();
      }
    }

    // Anti-cheat stage 2: top speed after the step, BEFORE the stopped check
    // (replayThrow() does the same, so the recorded stat matches exactly).
    const speed = Math.hypot(tyre.vx, tyre.vy);
    if (speed > this.topSpeed) this.topSpeed = speed;

    if (tyre.phase === 'stopped') this.onThrowEnded();
  }

  // Matrix 2.0: a close jump over an obstacle. Visual only, the speed bonus is
  // already in the tyre.
  onDodge() {
    sound.playEvent('dodge');
    this.lastMoodEvent = { tone: 'good', at: this.time.now };
    this.showTyreText(t('event.dodge'), '#7dff5a');
    dodgeFx(this, this.tyreSprite);
  }

  onObjectEvent(event, obj, vxBefore, vxAfter, slickBefore) {
    // Phase 3: every object event has a synthesised sound.
    sound.playEvent(event);
    // Phase 3 juice: short camera shakes.
    if (event === 'pothole-end' || event === 'pothole-bump') {
      this.camera.shake(CONFIG.SHAKE_POTHOLE_MS, CONFIG.SHAKE_POTHOLE_INTENSITY);
    } else if (event === 'clamp') {
      this.camera.shake(CONFIG.SHAKE_CLAMP_MS, CONFIG.SHAKE_CLAMP_INTENSITY);
    }
    if (event === 'nails') {
      // Hiss particles + flat tyre.
      this.tyreSprite.setTexture(tyreTextureKey(this.progress.prestige, true));
      this.hissParticles(obj);
    } else if (event === 'pothole-end') {
      // apply() already set phase = "stopped"; ResultScene shows the reason.
      this.endReason = 'pothole';
    } else if (event === 'compressor') {
      this.tyreSprite.setTexture(tyreTextureKey(this.progress.prestige)); // air pressure restored
    }
    // Every event shows a short floating label: object name + the change of
    // the forward speed (red for obstacles, green for helpers).
    const label = objectLabel(event, vxBefore, vxAfter);
    if (label) this.lastMoodEvent = { tone: label.tone, at: this.time.now }; // Rolli reacts
    if (label) {
      const lines = [t(label.nameKey)];
      if (label.deltaKmh !== null) {
        const sign = label.deltaKmh > 0 ? '+' : '\u2212'; // U+2212 minus
        lines.push(`${sign}${formatSpeed(Math.abs(label.deltaKmh))} ${t('hud.speedUnit')}`);
      } else if (label.detailKey) {
        const s = this.cfg.OIL_TIME; // only event.slippery uses {s}
        lines.push(t(label.detailKey, { s: Number.isInteger(s) ? s : formatDecimal(s) }));
      }
      // Star-9 items: what made this hit special
      const combo = slickBefore && this.cfg.OILCOMBO_SKI_VX > 0 && (event === 'skijump' || event === 'ramp');
      if (combo) lines.push(t('event.oilcombo'));
      const isHelper = OBJECT_TYPES[obj.type].kind === 'helper';
      if (isHelper && this.cfg.MATRIX_CHAIN_VX > 0 && this.tyre.chain > 1) {
        lines.push(t('event.chain', { n: this.tyre.chain }));
      }
      this.showObjectText(obj, lines.join('\n'), label.tone === 'bad' ? '#ff5a4f' : '#5ee05e');
    }
    // Visual-only object FX (squash, sparks, chips ...) - never touches the
    // physics above. Pothole chips fly up where the tyre hit, everything
    // else bursts at the object's centre.
    const fxDef = OBJECT_TYPES[obj.type];
    let fxX = (obj.x + fxDef.widthM / 2) * PXM;
    let fxY = DRIVE_Y - fxDef.heightM * PXM * 0.4;
    if (event === 'pothole-bump' || event === 'pothole-end') {
      fxX = this.tyre.x * PXM;
      fxY = DRIVE_Y;
    }
    hitFx(this, obj, event, fxX, fxY);
  }

  hissParticles(obj) {
    const worldX = obj.x * PXM;
    const emitter = this.add.particles(worldX, DRIVE_Y - 10, 'particle', {
      speed: { min: 60, max: 160 },
      angle: { min: 200, max: 340 },
      lifespan: 500,
      quantity: 14,
      scale: { start: 0.8, end: 0 },
      emitting: false,
    });
    emitter.setDepth(6);
    emitter.explode(14); // at the emitter position (explode x/y are emitter-local in Phaser 3.60+)
    this.time.delayedCall(700, () => emitter.destroy());
  }

  // Floating label over an object: rises and fades. Two lines are joined
  // with '\n' and centred; color defaults to the old yellow.
  showObjectText(obj, text, color = '#ffd23f') {
    const worldX = (obj.x + OBJECT_TYPES[obj.type].widthM / 2) * PXM;
    const label = this.add
      .text(worldX, DRIVE_Y - 60, text, {
        fontFamily: 'Arial, sans-serif',
        fontSize: '22px',
        fontStyle: 'bold',
        color,
        stroke: '#1a1a1a',
        strokeThickness: 4,
        align: 'center',
      })
      .setOrigin(0.5)
      .setDepth(7);
    this.tweens.add({
      targets: label,
      y: label.y - 40,
      alpha: 0,
      duration: 1100,
      onComplete: () => label.destroy(),
    });
  }

  // Floating label at the tyre (trick jump): same look as showObjectText().
  showTyreText(text, color = '#ffd23f') {
    const label = this.add
      .text(this.tyreSprite.x, this.tyreSprite.y - 50, text, {
        fontFamily: 'Arial, sans-serif',
        fontSize: '22px',
        fontStyle: 'bold',
        color,
        stroke: '#1a1a1a',
        strokeThickness: 4,
        align: 'center',
      })
      .setOrigin(0.5)
      .setDepth(7);
    this.tweens.add({
      targets: label,
      y: label.y - 40,
      alpha: 0,
      duration: 1100,
      onComplete: () => label.destroy(),
    });
  }

  onThrowEnded() {
    if (this.state === 'ended') return;
    this.state = 'ended';
    sound.stopMotion();
    sound.setMusicMood('calm'); // landed: calm music until the next throw
    sound.setMusicIntensity(0.3);
    if (this.endReason === 'stopped') sound.settle(); // rolls to a standstill
    const distance = Math.round(this.tyre.x * 10) / 10;
    if (this.replay) {
      // Watching only: nothing is earned or saved; back after a moment.
      this.time.delayedCall(CONFIG.REPLAY_END_DELAY_MS, () => this.exitReplay());
      return;
    }

    // Phase 2: coins for this throw, then the new progress goes to storage.
    const coinsEarned = coinsForThrow(distance, this.helpersHit, this.progress.prestige);
    const recorded = recordThrow(this.progress, distance, coinsEarned);
    this.progress = recorded.progress;
    storage.saveProgress(this.progress);

    if (distance > this.sessionBest) this.sessionBest = distance;
    this.game.registry.set('ttSessionBest', this.sessionBest);

    // Anti-cheat stage 2: the full replay record - inputs, jumps and stats -
    // travels with the score so the server can re-run the throw exactly.
    const throwRecord = {
      v: 1,
      version: CONFIG.VERSION,
      seed: this.seed,
      angleDeg: this.throwParams.angleDeg, // exact numbers, not rounded
      power: this.throwParams.power,
      upgrades: { ...this.progress.upgrades }, // all levels, as purchased
      prestige: this.progress.prestige,
      jumps: this.throwJumps,
      stats: {
        steps: this.physicsSteps,
        tricks: this.throwTricks,
        helpers: this.helpersHit,
        bounces: this.tyre.bounces,
        topSpeed: Math.round(this.topSpeed * 10) / 10,
        endReason: this.endReason,
      },
    };

    this.game.registry.set('ttLastResult', {
      distance,
      coinsEarned,
      newBest: recorded.newBest,
      totalCoins: this.progress.coins,
      best: this.progress.best,
      endReason: this.endReason,
      throwRecord,
      // Resolved by ResultScene when it submits; null when the server did not
      // answer with a token (score then lands locally).
      tokenPromise: this.throwTokenPromise || Promise.resolve(null),
    });

    // ResultScene shows distance, coins and the buttons. A tyre stuck in a
    // pothole gets a short moment first, so the shake and the flying asphalt
    // chips are actually seen (input is blocked meanwhile, see setupInput).
    const showResult = () => {
      destroyDebug(this);
      this.scene.stop('Hud');
      this.scene.start('Result');
    };
    if (this.endReason === 'pothole') {
      this.resultPending = true;
      this.time.delayedCall(CONFIG.POTHOLE_RESULT_DELAY_MS, showResult);
    } else {
      showResult();
    }
  }

  // ------------------------------------------------------- objects & tyre

  // Create sprites for new track objects, destroy sprites far behind.
  syncObjectSprites() {
    const aheadM = this.tyre ? this.tyre.x : this.camera.scrollX / PXM + 1280 / PXM;
    for (const obj of this.track.objectsBetween(0, aheadM + 2 * this.cfg.TRACK_GAP_MAX_M)) {
      if (obj.sprite || obj.decoSprite) continue; // sprites already created
      // Textures are drawn at 3x; show them at 1/3 scale.
      if (!DECAL_ONLY_TYPES.has(obj.type)) {
        // Colour variant chosen from the object's own position (objectArt.js),
        // so the same object always looks the same but the road varies.
        obj.sprite = this.add
          .image(obj.x * PXM, DRIVE_Y, `obj-${obj.type}-${objectVariant(obj)}`)
          .setOrigin(0, 1)
          .setScale(1 / 3)
          .setDepth(2);
        startIdle(this, obj, obj.x * PXM, DRIVE_Y);
        // Contact shadow on the road under the object (visual only). Decal-only
        // types (oil, pothole, nails) have no side-on sprite and get no shadow.
        const objWidthPx = OBJECT_TYPES[obj.type].widthM * PXM;
        obj.shadowSprite = this.add
          .image(obj.x * PXM + objWidthPx / 2, DRIVE_Y, 'shadow')
          .setDepth(CONFIG.SHADOW_DEPTH)
          .setVisible(false);
      }
      if (HAS_DECAL_TYPES.has(obj.type)) {
        // Top-down decal across the whole road, starting at the road top.
        obj.decoSprite = this.add
          .image(obj.x * PXM, ROAD_TOP_Y, `deco-${obj.type}`)
          .setOrigin(0, 0)
          .setScale(1 / 3)
          .setDepth(DECAL_DEPTH);
      }
    }
    const behindM = (this.tyre ? this.tyre.x : this.camera.scrollX / PXM) - DESTROY_BEHIND_M;
    for (const obj of this.track.objectsBetween(0, behindM + 2 * this.cfg.TRACK_GAP_MAX_M)) {
      if (obj.x + OBJECT_TYPES[obj.type].widthM >= behindM) continue;
      stopIdle(obj);
      if (obj.sprite) {
        obj.sprite.destroy();
        obj.sprite = null;
      }
      if (obj.decoSprite) {
        obj.decoSprite.destroy();
        obj.decoSprite = null;
      }
      if (obj.shadowSprite) {
        obj.shadowSprite.destroy();
        obj.shadowSprite = null;
      }
    }
  }

  // Where the tyre is drawn: between the last two physics steps, as far as the
  // time left over in the accumulator. Physics runs in fixed steps, the screen
  // does not: without this about every twelfth frame showed no movement and
  // the next one twice as much (visual only, the physics never reads it).
  drawnTyre() {
    const { tyre, before } = this;
    if (!before || this.state !== 'flying') return { x: tyre.x, y: tyre.y, rotation: tyre.rotation };
    const f = Math.min(1, this.accumulator / this.cfg.FIXED_DT);
    const mix = (key) => before[key] + (tyre[key] - before[key]) * f;
    return { x: mix('x'), y: mix('y'), rotation: mix('rotation') };
  }

  updateTyreSprite() {
    const tyre = this.tyre;
    if (!tyre) return;
    const drawn = this.view || tyre;
    // Physics y = tyre-centre height above the road, y-up; screen y grows down.
    // The drawn tyre is bigger than the physics one (and grows a bit more
    // when zoomed out): lift it so it still touches the road.
    const view = tyreView(this.camera.zoom, tyre.flat, this.cfg);
    // right after the release the slingshot offset still shrinks (visual)
    const snap = this.launchSnap || { x: 0, y: 0 };
    this.tyreSprite
      .setPosition(drawn.x * PXM + snap.x, DRIVE_Y - drawn.y * PXM - view.lift + snap.y)
      .setScale(view.scale);
    this.tyreSprite.rotation = drawn.rotation;
  }

  // Contact shadow under the tyre (visual only), every frame in every state:
  // in the cradle, in the air, rolling, after the throw. Follows the sprite;
  // the gap between the drawn tyre's bottom edge and the road drives shrink
  // and fade (squash as in tyreView: flattened while the tyre is flat).
  updateTyreShadow(day) {
    const sprite = this.tyreSprite;
    if (!sprite.visible) {
      this.tyreShadow.setVisible(false);
      return;
    }
    const flat = !!(this.tyre && this.tyre.flat);
    const radius = sprite.scaleX * TEX_EDGE; // drawn radius, as in tyreView
    const squash = flat ? FLAT_SQUASH : TYRE_SQUASH;
    const gapPx = Math.max(0, DRIVE_Y - (sprite.y + radius * squash));
    const s = shadowFor(gapPx / PXM, radius * 2, day, CONFIG);
    this.tyreShadow
      .setPosition(sprite.x + s.dx, DRIVE_Y)
      .setDisplaySize(s.w, s.h)
      .setAlpha(s.alpha)
      .setVisible(s.alpha > 0);
  }

  // Places the launcher shadow (visual only, src/world/shadow.js); only the
  // light direction of the day moves it.
  updateLauncherShadow(day) {
    const s = shadowFor(0, this.launcher.base.displayWidth, day, CONFIG);
    this.launcherShadow
      .setPosition(this.launcher.x + s.dx, DRIVE_Y)
      .setDisplaySize(s.w, s.h)
      .setAlpha(s.alpha)
      .setVisible(s.alpha > 0);
  }

  // Places the shadows of the side-on track objects (visual only). Objects
  // stand on the road (gap 0); only the light direction moves them. Runs
  // every frame for objects on screen - idle/hit animations bob the sprite
  // but never the shadow.
  updateTrackShadows(day) {
    if (!this.track) return;
    for (const obj of this.track.objects) {
      if (!obj.shadowSprite) continue; // decal-only type: no sprite, no shadow
      const s = shadowFor(0, OBJECT_TYPES[obj.type].widthM * PXM, day, CONFIG);
      obj.shadowSprite
        .setPosition(obj.x * PXM + (OBJECT_TYPES[obj.type].widthM * PXM) / 2 + s.dx, DRIVE_Y)
        .setDisplaySize(s.w, s.h)
        .setAlpha(s.alpha)
        .setVisible(s.alpha > 0);
    }
  }

  updateCamera(delta) {
    const tyre = this.tyre && (this.view || this.tyre);
    const focusX = tyre ? tyre.x * PXM : 0;
    this.camera.scrollX = focusX - 1280 * CAM_LEFT_FRACTION;
    // Vertical: fixed unless the tyre rises above the top edge. When zoomed
    // out, keep the road visible too (targetScrollYForView in world/camera.js).
    const tyreWorldY = DRIVE_Y - (tyre ? tyre.y * PXM : 0);
    const targetScrollY = targetScrollYForView(tyreWorldY, this.camera.zoom, {
      height: this.scale.height,
      groundY: DRIVE_Y,
      topMargin: CAM_TOP_MARGIN,
      groundMargin: CAM_GROUND_MARGIN,
    });
    // 20 % per 1/60 s, the same speed at any frame rate
    this.camera.scrollY += (targetScrollY - this.camera.scrollY) * (1 - 0.8 ** ((delta || 1000 / 60) * 0.06));
    // Phase 3: smooth zoom. Full zoom on the ground, zoomed out for high
    // jumps (zoomForHeight is a pure function, clamped to ZOOM_MIN). Called
    // without delta (create / resetThrow) it snaps instead of lerping.
    const targetZoom = tyre ? zoomForHeight(tyre.y, this.cfg) : 1;
    if (!delta) {
      this.camera.zoom = targetZoom;
    } else {
      const k = Math.min(1, CONFIG.ZOOM_LERP * (delta / 1000));
      this.camera.zoom += (targetZoom - this.camera.zoom) * k;
    }
  }

  // ------------------------------------------------------- markers & record

  // Dashed red line + label at the personal best distance. No line while
  // best is 0. Rebuilt whenever the progress reloads.
  buildRecordLine() {
    const best = this.progress ? this.progress.best : 0;
    if (!best || best <= 0) return;
    const x = best * PXM;
    const gfx = this.add.graphics().setDepth(2);
    gfx.lineStyle(3, 0xd93a2b, 0.9);
    const top = DRIVE_Y - 240;
    for (let y = top; y < DRIVE_Y; y += 18) {
      gfx.lineBetween(x, y, x, Math.min(y + 10, DRIVE_Y));
    }
    const label = this.add
      .text(x, top - 6, this.replay ? this.replay.name : t('marker.record'), {
        fontFamily: 'Arial, sans-serif',
        fontSize: '18px',
        fontStyle: 'bold',
        color: '#d93a2b',
        stroke: '#ffffff',
        strokeThickness: 3,
      })
      .setOrigin(0.5, 1)
      .setDepth(2);
    this.recordGfx = gfx;
    this.recordLabel = label;
  }

  clearRecordLine() {
    if (this.recordGfx) {
      this.recordGfx.destroy();
      this.recordGfx = null;
    }
    if (this.recordLabel) {
      this.recordLabel.destroy();
      this.recordLabel = null;
    }
  }

  // Roadside distance signs every MARKER_SPACING_M metres, kept in sync with
  // the visible part of the world (the zoom widens the view, so the range is
  // derived from the current camera zoom).
  syncMarkers() {
    const halfW = 640 / this.camera.zoom; // visible half-width in world px
    const centerX = this.camera.scrollX + 640; // camera centre in world px
    const fromM = Math.max(0, (centerX - halfW) / PXM - 5);
    const toM = (centerX + halfW) / PXM + 5;
    const wanted = markerPositions(fromM, toM, this.cfg);
    // Drop markers that fell behind the view.
    for (let i = this.markerSprites.length - 1; i >= 0; i -= 1) {
      const m = this.markerSprites[i];
      if (m.xM <= fromM) {
        m.post.destroy();
        m.label.destroy();
        this.markerSprites.splice(i, 1);
      }
    }
    for (const m of wanted) {
      if (this.markerSprites.some((s) => s.xM === m)) continue;
      const x = m * PXM;
      const post = this.add
        .image(x, ROAD_TOP_Y, 'markerPost')
        .setOrigin(0.5, 1)
        .setScale(1 / 3)
        .setDepth(0.5);
      const label = this.add
        .text(x, ROAD_TOP_Y - 58, formatMeters(m), {
          fontFamily: 'Arial, sans-serif',
          fontSize: '18px',
          fontStyle: 'bold',
          color: '#1a1a1a',
          backgroundColor: '#ffffff',
          padding: { x: 6, y: 2 },
        })
        .setOrigin(0.5, 1)
        .setDepth(0.5);
      this.markerSprites.push({ xM: m, post, label });
    }
  }

  clearMarkers() {
    for (const m of this.markerSprites) {
      m.post.destroy();
      m.label.destroy();
    }
    this.markerSprites = [];
  }

  // ------------------------------------------------------------- juice

  // Dust puff where the tyre hit the ground.
  spawnDust() {
    const tyre = this.tyre;
    if (!tyre) return;
    const x = tyre.x * PXM;
    const y = DRIVE_Y - 4;
    const emitter = this.add.particles(x, y, 'particle', {
      speed: { min: 40, max: 130 },
      angle: { min: 200, max: 340 },
      lifespan: 400,
      quantity: CONFIG.DUST_PARTICLES,
      scale: { start: 0.6, end: 0 },
      alpha: { start: 0.7, end: 0 },
      tint: 0x9b8b6e,
      emitting: false,
    });
    emitter.setDepth(4);
    emitter.explode(CONFIG.DUST_PARTICLES); // at the emitter position (x/y would be emitter-local)
    this.time.delayedCall(600, () => emitter.destroy());
  }

  // Horizontal streaks behind the tyre while it is fast. Drawn in world
  // space, so the camera zoom handles them like everything else.
  updateSpeedLines() {
    const gfx = this.speedGfx;
    gfx.clear();
    const tyre = this.tyre;
    if (this.state !== 'flying' || !tyre) return;
    const speed = Math.hypot(tyre.vx, tyre.vy);
    if (speed <= CONFIG.SPEED_LINES_MS) return;
    const x = this.tyreSprite.x;
    const y = this.tyreSprite.y;
    const r = tyreView(this.camera.zoom, tyre.flat, this.cfg).radius;
    const alpha = Math.min(0.45, (speed - CONFIG.SPEED_LINES_MS) / 40);
    gfx.lineStyle(3, 0xffffff, alpha);
    for (let i = 0; i < 4; i += 1) {
      const oy = (i - 1.5) * r * 0.6;
      const len = 34 + i * 14;
      gfx.lineBetween(x - r - 10 - len, y + oy, x - r - 10, y + oy);
    }
  }

  // Slingshot visuals outside the drag (visual only): the snap of the drawn
  // offset after the release (then the empty bands swing) and the ease back
  // after a cancelled pull.
  updateSlingshot(time) {
    if (this.launchOffset) {
      const t = time - this.launchAt;
      this.launchSnap = snapOffset(this.launchOffset, t);
      this.launcher.setPull(this.launchSnap);
      if (this.launchSnap.x === 0 && this.launchSnap.y === 0) {
        this.launchOffset = null;
        this.launchSnap = null;
        this.launcher.fire();
      }
    }
    if (this.settle) {
      const o = snapOffset(this.settle.from, time - this.settle.at, SLING_SETTLE_MS);
      if (this.state === 'aiming') {
        this.tyreSprite.setPosition(o.x, this.tyreRestY() + o.y);
        this.launcher.setPull(o);
      }
      if ((o.x === 0 && o.y === 0) || this.state !== 'aiming') this.settle = null;
    }
  }

  // While dragging: Rolli is pulled back in the slingshot (a drawn offset,
  // the physics start does not move) and a straight dotted aim line points
  // the other way, in the throw direction.
  drawAim(pointer) {
    if (!this.dragStart) return;
    const result = this.currentDragResult(pointer);
    // Ratchet click per power step (0..10), like winding the slingshot.
    const step = Math.round(result.power * 10);
    if (step !== this.lastAimStep) {
      this.lastAimStep = step;
      sound.aimTick(step);
    }
    const restY = this.tyreRestY();
    const r = tyreView(1, false, this.cfg).radius;
    this.settle = null;
    this.pull = pullOffset(result.angleDeg, result.power, r);
    this.tyreSprite.setPosition(this.pull.x, restY + this.pull.y);
    this.launcher.setPull(this.pull);

    // Dotted aim line: straight (no trajectory preview), from just right of
    // the cradle in the throw direction. More, bigger dots with more power;
    // green -> yellow -> red, grey below MIN_POWER.
    const p = result.power;
    const a = (result.angleDeg * Math.PI) / 180;
    const ux = Math.cos(a);
    const uy = -Math.sin(a); // screen y grows downwards
    let color = AIM_GREY;
    if (result.valid) {
      const c = p < 0.5 ? Phaser.Display.Color.Interpolate.ColorWithColor(
        new Phaser.Display.Color(0x3f, 0xae, 0x4e), new Phaser.Display.Color(0xff, 0xd2, 0x3f), 100, p * 200)
        : Phaser.Display.Color.Interpolate.ColorWithColor(
        new Phaser.Display.Color(0xff, 0xd2, 0x3f), new Phaser.Display.Color(0xd9, 0x3a, 0x2b), 100, (p - 0.5) * 200);
      color = Phaser.Display.Color.GetColor(Math.round(c.r), Math.round(c.g), Math.round(c.b));
    }
    const dots = Math.round(AIM_DOTS_MIN + (AIM_DOTS_MAX - AIM_DOTS_MIN) * p);
    const dotR = AIM_DOT_R_MIN + (AIM_DOT_R_MAX - AIM_DOT_R_MIN) * p;
    const startD = r * 1.2;
    this.aimGfx.clear();
    let endX = 0;
    let endY = restY;
    for (let i = 0; i < dots; i += 1) {
      const d = startD + i * AIM_DOT_GAP;
      endX = ux * d;
      endY = restY + uy * d;
      this.aimGfx.fillStyle(OUTLINE, 1);
      this.aimGfx.fillCircle(endX, endY, dotR + 2.5);
      this.aimGfx.fillStyle(color, 1);
      this.aimGfx.fillCircle(endX, endY, dotR);
    }

    // Label: angle + power from i18n, just past the last dot.
    const angleText = Math.round(result.angleDeg);
    const powerText = Math.round(result.power * 100);
    this.aimLabel
      .setPosition(endX + ux * 40, endY + uy * 40)
      .setText(result.valid ? t('hud.aim', { angle: angleText, power: powerText }) : t('hud.tooWeak'))
      .setVisible(true);
  }

  // ---------------------------------------------------------------- frame

  update(time, delta) {
    // create() loads the progress asynchronously; until it finished there is
    // nothing to draw or step (create() and shutdown clear "state").
    if (!this.state) return;

    // Time of day for this frame (sun/moon position, night). The camera only
    // moves in updateCamera() at the END of the frame, so the values below
    // (previous frame's camera position) are the same wherever they are read.
    // Computed here so both the physics-block sprite updates and the scenery
    // code at the bottom use the same `day`.
    const sx = this.camera.scrollX;
    const d = (sx + 640) / PXM;
    const altitude = Math.max(0, (DRIVE_Y - (this.camera.scrollY + 360)) / PXM);
    const day = dayAt(d, altitude, this.zoneCfg);

    this.updateSlingshot(time);
    this.launcher.setBandsVisible(sx < 1000); // left behind after a few metres
    if (this.state === 'aiming' && this.dragStart) {
      this.drawAim(this.input.activePointer);
    }

    if (this.state === 'flying') {
      // Fixed time steps, at most 5 per frame (no spiral of death).
      this.accumulator += Math.min(delta, 100) / 1000;
      let steps = 0;
      while (this.accumulator >= this.cfg.FIXED_DT && steps < 5 && this.state === 'flying') {
        this.before = { x: this.tyre.x, y: this.tyre.y, rotation: this.tyre.rotation };
        this.physicsStep();
        this.accumulator -= this.cfg.FIXED_DT;
        steps += 1;
      }
      if (this.accumulator > this.cfg.FIXED_DT * 5) this.accumulator = 0;
      this.view = this.drawnTyre();
      if (this.state === 'flying') {
        // Wind/rolling layers follow phase and speed; milestone chime every
        // SOUND_MILESTONE_M metres. At most one chime per frame - skipped
        // milestones are passed over silently.
        sound.updateMotion(this.tyre.phase, Math.hypot(this.tyre.vx, this.tyre.vy));
        // Music gets busier the faster the tyre rolls.
        sound.setMusicIntensity(Math.min(1, Math.hypot(this.tyre.vx, this.tyre.vy) / 40));
        if (this.nextMilestone !== null && this.tyre.x >= this.nextMilestone) {
          sound.milestone(this.nextMilestone % 1000 === 0);
          while (this.nextMilestone <= this.tyre.x) {
            this.nextMilestone += CONFIG.SOUND_MILESTONE_M;
          }
        }
        this.updateTyreSprite();
        this.syncObjectSprites();
      } else {
        this.updateTyreSprite();
      }
    }

    // Idle object animations (compressor tremble, lift lamp, skijump flag);
    // also runs while aiming so the road already looks alive.
    for (const obj of this.track.objects) {
      if (obj.fx) updateIdle(obj, time);
    }
    updateSlick(this, this.tyre, time); // oily tyre: glints + trail on the road
    const tyre = this.tyre;
    const flat = !!(tyre && tyre.flat);
    const mood = moodFor({
      state: this.state,
      phase: tyre ? tyre.phase : null,
      flat,
      vy: tyre ? tyre.vy : 0,
      lastTone: this.lastMoodEvent ? this.lastMoodEvent.tone : null,
      eventAgeMs: this.lastMoodEvent ? time - this.lastMoodEvent.at : Infinity,
    });
    this.rolliFace.update(time, this.tyreSprite, mood, flat);

    // Scenery: distance (camera centre) and camera altitude in metres, then
    // the current zone. `day` (time of day) was computed at the top of the
    // frame; exposed for the HUD banner and the debug overlay.
    const z = zoneAt(d, this.zoneCfg);
    if (this.tyre && z.index > this.tourMaxZone) this.tourMaxZone = z.index;
    this.sceneryZone = z;
    this.sceneryDay = day;

    // Contact shadows (visual only), all with this frame's day.
    this.updateTyreShadow(day);
    this.updateLauncherShadow(day);
    this.updateTrackShadows(day);

    // The zone layers scroll at their parallax factor and wipe to the next zone one after the other
    // (ZoneLayer / zoneEdgeOnScreen), tinted by the day, lit at night.
    for (const layer of [this.farZone, this.midZone, this.nearZone, this.vergeZone]) {
      layer.update(d, this.camera, day.tint, day.night, this.zoneCfg);
    }
    this.roadside.update(this.camera, day, this.zoneCfg, this.season);

    // Sky: redraw only when one of the colours changed.
    if (day.top !== this.lastSkyTop || day.bottom !== this.lastSkyBottom) {
      this.lastSkyTop = day.top;
      this.lastSkyBottom = day.bottom;
      this.skyGradient.clear();
      this.skyGradient.fillGradientStyle(day.top, day.top, day.bottom, day.bottom, 1);
      this.skyGradient.fillRect(-640, -360, 2560, 1440);
    }

    // Stars fade in with night; sun and moon ride their arcs. Vertically a
    // low sun/moon sticks to the horizon (the far hills are pinned to the
    // world, scrollFactor y 1), a high one stays on the screen (y 0): the
    // scroll factor is 1 - arc height squared, so a setting sun (arc height
    // up to ~0.3) goes almost fully with the hills. On the ground (scrollY 0)
    // every factor gives the same position. Zoom scales around the centre like every other
    // screen-fixed layer.
    for (const tile of this.stars) tile.setVisible(day.night > 0).setAlpha(day.night);
    if (day.sun.alpha > 0) {
      this.sun
        .setVisible(true)
        .setAlpha(day.sun.alpha)
        .setTint(day.sun.color)
        .setScrollFactor(0, 1 - day.sun.y * day.sun.y)
        .setPosition(1280 * day.sun.x, ROAD_TOP_Y - 120 - 380 * day.sun.y);
    } else {
      this.sun.setVisible(false);
    }
    if (day.moon.alpha > 0) {
      this.moon
        .setVisible(true)
        .setAlpha(day.moon.alpha)
        .setScrollFactor(0, 1 - day.moon.y * day.moon.y)
        .setPosition(1280 * day.moon.x, ROAD_TOP_Y - 120 - 380 * day.moon.y);
    } else {
      this.moon.setVisible(false);
    }

    // Living sky: clouds (parallax + drift + day tint), aurora over the
    // arctic zone at night and the deterministic sky life around the view.
    this.sky.update(time, delta, this.camera, this.tyre, day, d, this.zoneCfg);
    this.seasonSky.update(delta, this.camera, d, altitude, day.night, this.zoneCfg, this.state === 'flying');

    // Road and dirt below get a muted version of the day tint so the road
    // never gets too dark to read. Tyre, objects, markers, record line and
    // labels stay untinted (readability).
    // The road scrolls 1:1 with the camera.
    this.road.begin(this.camera);
    this.road.add('roadTile', 240, ...visibleRange(this.camera.zoom), sx + 640, 1, lerpColor(0xffffff, day.tint, 0.7));
    this.road.end();
    const dirt = lerpColor(0x4a3b28, day.tint, 0.7);
    if (dirt !== this.lastDirt) {
      this.lastDirt = dirt;
      this.under.clear();
      this.under.fillStyle(dirt, 1);
      this.under.fillRect(-640, ROAD_TOP_Y + 160, 2560, 1600);
    }

    // Camera zoom follows the tyre height (smoothed); markers and speed
    // lines stay in sync with whatever the zoomed view shows.
    this.updateCamera(delta);
    this.syncMarkers();
    this.updateSpeedLines();

    updateDebug(this);
  }
}