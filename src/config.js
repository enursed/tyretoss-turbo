// TyreToss Turbo - ALL tuning numbers live here. No magic numbers elsewhere.

export const CONFIG = {
  // world / drawing
  PX_PER_METER: 40,
  ROAD_TOP_Y: 560, // screen y of the top edge of the road at scrollY 0
  DRIVE_LINE_OFFSET_PX: 40, // drive line (far lane) = ROAD_TOP_Y + this

  // version label shown in the menu
  VERSION: '1.19.4',

  // physics
  GRAVITY: 20, // m/s^2
  RESTITUTION: 0.55,
  MIN_BOUNCE_SPEED: 1.5, // m/s, below this the tyre stops bouncing
  ROLL_FRICTION: 10, // m/s^2 while rolling
  AIR_DRAG: 0.02, // fraction of speed lost per second in the air
  STOP_SPEED: 0.3, // m/s, below this the tyre is "not moving"
  STOP_TIME: 0.5, // s below STOP_SPEED before the throw ends
  MAX_LAUNCH_SPEED: 30, // m/s at power 1
  LAUNCH_BOOST: 0, // m/s added to the launch speed (launch ramp upgrade)
  MAX_DRAG_PX: 220,
  MIN_POWER: 0.1,
  ANGLE_MIN: 5, // degrees
  ANGLE_MAX: 80, // degrees
  LAUNCH_HEIGHT: 1.0, // m
  TYRE_RADIUS: 0.6, // m (physics)
  TYRE_VISUAL_SCALE: 1.6, // Rolli is drawn this much bigger than the physics radius (visual only)
  TYRE_MIN_SCREEN_PX: 56, // zoomed out, Rolli never gets smaller than this on screen (diameter)

  // jump button
  JUMP_SPEED: 8, // m/s
  JUMP_COST: 25, // energy
  ENERGY_MAX: 100,
  JUMP_GROUND_TOLERANCE: 0.3, // m above the ground a jump is still allowed
  TRICK_WINDOW_S: 0.25, // s after touching a trick object in which Space is a trick jump
  TRICK_OBJECT_TYPES: ['skijump', 'ramp', 'lift'], // objects that open the trick window
  // Air pressure: the energy value is the tyre's air pressure. More pressure
  // makes the bounce harder, less pressure makes it softer (see
  // effectiveRestitution() in src/objects/Tyre.js).
  PRESSURE_REFERENCE: 100, // pressure at which the bounce is unchanged (= base ENERGY_MAX)
  PRESSURE_RESTITUTION: 0.14, // restitution change per 100 pressure above/below the reference
  RESTITUTION_MAX: 0.9, // cap for the effective restitution

  // oil effect timeline (seconds per phase, residual friction)
  OIL_TIME: 3, // s of rolling with frictionFactor 0 after the oil (the clock pauses in the air)
  OIL_RESIDUAL_FRICTION: 0.2, // frictionFactor for the next OIL_TIME seconds of rolling
  OIL_TRAIL_STEP_M: 0.5, // visual: one oil mark on the road per this many metres while slick
  ROLLI_REACT_MS: 700, // Rolli's face: scared/laughing this long after an object
  ROLLI_BLINK_MIN_MS: 2500, // Rolli blinks every 2.5-4.5 s while happy
  ROLLI_BLINK_MAX_MS: 4500,
  POTHOLE_RESULT_DELAY_MS: 800, // stuck in a pothole: pause before the result screen
  OIL_SPARKLE_MS: 160, // visual: a glint on the slick tyre every this many ms

  // object effects
  CLAMP_VX_FACTOR: 0.45,
  CLAMP_VY: 2, // m/s
  POTHOLE_SPEED_LIMIT: 6, // m/s, slower than this ends the throw
  POTHOLE_BUMP_VX_FACTOR: 0.75,
  POTHOLE_BUMP_VY: 3, // m/s
  RAMP_VX_FACTOR: 0.85,
  RAMP_VY_FACTOR: 0.5, // vy = factor * |vx| after the vx change
  NAILS_ENERGY_COST: 40,
  NAILS_RESTITUTION_FACTOR: 0.7,
  RUNFLAT: false, // true from Tyre quality level 4: nails have no effect
  COMPRESSOR_VX_BONUS: 6, // m/s
  COMPRESSOR_VY: 6, // m/s
  SKI_JUMP_VY_FACTOR: 0.9, // vy = factor * |vx|
  LIFT_VY: 14, // m/s

  // object sizes (metres), used by src/world/objectTypes.js
  OBJ_CLAMP_WIDTH_M: 0.6,
  OBJ_CLAMP_HEIGHT_M: 0.5,
  OBJ_POTHOLE_WIDTH_M: 2.0,
  OBJ_POTHOLE_HEIGHT_M: 0.3,
  OBJ_RAMP_WIDTH_M: 2.0,
  OBJ_RAMP_HEIGHT_M: 0.8,
  OBJ_NAILS_WIDTH_M: 1.2,
  OBJ_NAILS_HEIGHT_M: 0.15,
  OBJ_COMPRESSOR_WIDTH_M: 1.0,
  OBJ_COMPRESSOR_HEIGHT_M: 1.0,
  OBJ_SKI_JUMP_WIDTH_M: 3.0,
  OBJ_SKI_JUMP_HEIGHT_M: 1.2,
  OBJ_OIL_WIDTH_M: 4.0,
  OBJ_OIL_HEIGHT_M: 0.1,
  OBJ_LIFT_WIDTH_M: 1.5,
  OBJ_LIFT_HEIGHT_M: 0.5,

  // objects (visual): idle animations and hit reactions (src/world/objectFx.js)
  OBJ_FX_PUFF_MIN_MS: 1600, // compressor steam puffs: min delay
  OBJ_FX_PUFF_MAX_MS: 2400, // compressor steam puffs: max delay
  OBJ_FX_LAMP_BLINK_MS: 450, // lift warning lamp blink half-period
  OBJ_FX_FLAG_MS: 220, // skijump flag flap frame swap interval
  OBJ_FX_SQUASH_MS: 260, // squash-and-stretch on ramp/skijump/lift hits

  // track generation
  TRACK_EMPTY_START_M: 25, // no objects before this distance
  TRACK_GAP_MIN_M: 8,
  TRACK_GAP_MAX_M: 25,
  TRACK_OBSTACLE_BOOST: 0.1, // +10 % obstacle weight ...
  TRACK_BOOST_INTERVAL_M: 200, // ... per this many metres
  SPAWN_WEIGHTS: {
    clamp: 3,
    pothole: 2,
    ramp: 2,
    nails: 2,
    compressor: 1.5,
    skijump: 1.5,
    oil: 1.5,
    lift: 1,
  },

  // simulation
  FIXED_DT: 1 / 60, // s, fixed physics step
  SIM_MAX_TIME_S: 600, // simulateThrow() gives up ("timeout"); the game itself has no limit, maxed throws take minutes
  REPLAY_MAX_TIME_S: 600, // server-side replay guard (anti-cheat stage 2)
  REPLAY_START_DELAY_MS: 900, // watching a throw: Rolli waits in the cradle this long
  REPLAY_END_DELAY_MS: 2200, // ... and the view stays this long after it stopped

  // economy + upgrades (phase 2). applyUpgrades() in src/progress.js is the
  // only place these numbers become effective config values.
  COIN_PER_METER: 1, // coins = floor(distance) * this
  COIN_PER_HELPER: 25, // bonus coins per helper object hit
  LEADERBOARD_MAX: 10,
  UPGRADE_KEYS: ['power', 'tank', 'quality', 'ramp'],
  PRESTIGE_UPGRADE_KEYS: ['turbo', 'shock', 'spring', 'radar', 'racing', 'shades', 'ai', 'weights', 'matrix', 'oilcombo'],
  // the retread star that unlocks each of them (api/leaderboard.php has the same)
  PRESTIGE_UPGRADE_STARS: { turbo: 1, shock: 2, spring: 3, radar: 4, racing: 5, shades: 6, ai: 7, weights: 8, matrix: 9, oilcombo: 9 },
  UPGRADE_LEVEL_MAX: 5,
  // Prices are fitted by `bin/balance --fit` (target: ~80 throws until
  // everything is maxed). Never tune them by hand.
  UPGRADE_PRICE_GROWTH: 1.7, // price = round(base * growth^level)
  UPGRADE_BASES: {
    power: 434,
    tank: 521,
    quality: 694,
    ramp: 607,
    // prestige items (PRESTIGE_UPGRADE_KEYS), one per retread star. NOT fitted by
    // bin/balance (it only knows the four base keys): measured in the browser for
    // ~75-80 throws per run, see docs/prompts/workshop-items.md.
    turbo: 800,
    shock: 1100,
    spring: 1500,
    radar: 2000,
    racing: 2700,
    shades: 3600, // like the other items, not fitted by bin/balance
    ai: 4800, // like the other items, not fitted by bin/balance
    weights: 6400, // like the other items, not fitted by bin/balance
    matrix: 8500, // like the other items, not fitted by bin/balance
    oilcombo: 8500, // like the other items, not fitted by bin/balance
  },
  // effective values per level (applied by applyUpgrades)
  UPGRADE_POWER_SPEED: 0.1, // +10 % MAX_LAUNCH_SPEED per level
  UPGRADE_TANK_ENERGY: 25, // +25 ENERGY_MAX (= air pressure, one more jump) per level
  UPGRADE_QUALITY_RESTITUTION: 0.03, // RESTITUTION +0.03 per level
  UPGRADE_QUALITY_FRICTION: 0.08, // ROLL_FRICTION -8 % of the base per level
  UPGRADE_QUALITY_CLAMP: 0.1, // clamp braking (speed loss) -10 % of the base per level
  UPGRADE_QUALITY_NAILS: 0.25, // nails energy damage -25 % of the base per level
  UPGRADE_QUALITY_RUNFLAT: 4, // from this level: nails have no effect ("runflat")
  UPGRADE_RAMP_HEIGHT: 0.6, // LAUNCH_HEIGHT +0.6 m per level
  UPGRADE_RAMP_BOOST: 1.5, // LAUNCH_BOOST +1.5 m/s per level
  // prestige items (PRESTIGE_UPGRADE_KEYS), applied by applyUpgrades()
  UPGRADE_ITEM_BOOST: 0.2, // LAUNCH_BOOST +0.2 m/s per level of every prestige item
  UPGRADE_TURBO_COMPRESSOR: 0.8, // COMPRESSOR_VX_BONUS +0.8 m/s per level
  UPGRADE_SHOCK_POTHOLE_VX: 0.016, // POTHOLE_BUMP_VX_FACTOR +0.016 per level
  UPGRADE_SHOCK_RAMP_VX: 0.01, // RAMP_VX_FACTOR +0.01 per level
  UPGRADE_SHOCK_POTHOLE_LIMIT: 0.3, // POTHOLE_SPEED_LIMIT -0.3 m/s per level
  UPGRADE_SPRING_JUMP: 0.4, // JUMP_SPEED +0.4 m/s per level
  UPGRADE_SPRING_COST: 1, // JUMP_COST -1 energy per level
  UPGRADE_RADAR_HELPERS: 0.05, // spawn weight of every helper type +5 % per level
  UPGRADE_RACING_FRICTION: 0.1, // ROLL_FRICTION -10 % per level, multiplied after the quality upgrade
  UPGRADE_SHADES_DRAG: 0.03, // AIR_DRAG -3 % of the base per level (measured, see docs/prompts/sunglasses.md)
  UPGRADE_SHADES_OBSTACLE: 0.015, // obstacle speed loss (1 - factor) -1.5 % per level, after quality/shock
  // Wuchtgewichte ('weights'): balancing weights on the rim - a smooth run.
  // Both factors multiply the existing chain (quality/racing for friction,
  // shades for drag), see applyUpgrades() in src/progress.js.
  UPGRADE_WEIGHTS_FRICTION: 0.05, // ROLL_FRICTION -5 % per level, after quality/racing
  UPGRADE_WEIGHTS_DRAG: 0.03, // AIR_DRAG -3 % per level, after shades
  // KI-Tuning ('ai'): the joke item that "optimises the other upgrades" -
  // every level makes the effect of every OTHER upgrade +2 % stronger (see
  // the fx() wrapper in applyUpgrades) and adds UPGRADE_ITEM_BOOST to the
  // launch boost like the other prestige items.
  UPGRADE_AI_BOOST: 0.02,
  // Matrix 2.0 ('matrix'): better physics, see docs/prompts/matrix-2.md for the
  // rules and the measurements. Per level:
  UPGRADE_MATRIX_UP: 0.2, // share of Rolli's own momentum kept at helpers and the ramp
  UPGRADE_MATRIX_DODGE_VX: 0.15, // m/s forward for a close jump over an obstacle
  UPGRADE_MATRIX_POTHOLE: 0.05, // smaller speed loss at the pothole at full speed
  UPGRADE_MATRIX_LEAK_S: 0.6, // s the nails take to let the air out (not strengthened by ai)
  UPGRADE_MATRIX_TRICK_UP: 0.1, // of JUMP_SPEED on top of a trick jump pressed at once
  UPGRADE_MATRIX_TRICK_VX: 0.2, // m/s forward for a trick jump pressed at once
  UPGRADE_MATRIX_CHAIN_VX: 0.03, // m/s forward per link of a helper chain
  // The live values applyUpgrades() fills in, 0 = rule off:
  MATRIX_UP: 0,
  MATRIX_DODGE_VX: 0,
  MATRIX_POTHOLE: 0,
  MATRIX_LEAK_S: 0,
  MATRIX_TRICK_UP: 0,
  MATRIX_TRICK_VX: 0,
  MATRIX_CHAIN_VX: 0,
  // Fixed limits of the rules:
  MATRIX_DODGE_GAP_M: 1, // "close" = less air than this between tyre and obstacle
  MATRIX_POTHOLE_VX: 40, // m/s from which the pothole rule works fully
  MATRIX_CHAIN_MAX: 4, // the chain bonus grows for this many links
  MATRIX_PERFECT_LABEL: 0.6, // visual: "Perfect!" from this trick quality (pressed within 0.1 s)
  // Oil combo ('oilcombo'): a ramp or ski jump while the oil is still on the
  // tread. Per level:
  UPGRADE_OILCOMBO_TIME: 0.4, // OIL_TIME +0.4 s
  UPGRADE_OILCOMBO_RAMP: 0.2, // share of the ramp's speed loss that disappears
  UPGRADE_OILCOMBO_SKI_VX: 0.4, // m/s forward at the ski jump
  // The live values, 0 = rule off:
  OILCOMBO_RAMP: 0,
  OILCOMBO_SKI_VX: 0,
  RADAR_HELPER_TYPES: ['compressor', 'skijump', 'oil', 'lift'], // the helper object types (kind 'helper')

  // prestige ("retread" / "Runderneuerung"): with all upgrades maxed the
  // player can start over for a star. Each star permanently boosts coins and
  // launch speed (see clampPrestige / canRetread / retread in src/progress.js).
  PRESTIGE_MAX: 9, // at most 9 retreads (stars)
  PRESTIGE_COIN_BONUS: 0.25, // +25 % coins per throw per star
  PRESTIGE_POWER_BONUS: 0.05, // +5 % MAX_LAUNCH_SPEED per star (on top of the power upgrade)
  // Rim colour per star: index 0 is the classic silver (prestige 0), then one
  // colour per retread star (PRESTIGE_MAX = 9).
  PRESTIGE_RIM_COLORS: [0xc9ccd4, 0xcd7f32, 0xf2c230, 0xd9534f, 0x4a90e2, 0x9b59b6, 0x2fbf71, 0xff4fa3, 0xff7f11, 0xa6ff00],
  // Fill of the star pill ("★ 3", systems/starPill.js), light so the dark label
  // stays readable. Index = stars; index 0 is unused (no pill without stars).
  // Keep the length PRESTIGE_MAX + 1 - a missing entry draws a black pill.
  PRESTIGE_PILL_COLORS: [0xffffff, 0xd08a4a, 0xc8ccd2, 0xffd23f, 0x5fd3c8, 0xc58cff, 0x7ddc9e, 0xff9ccc, 0xffb066, 0xd0ff80],

  // camera zoom (phase 3). zoomForHeight() in src/world/camera.js is the
  // only user of these; camera.js must stay free of Phaser.
  ZOOM_START_HEIGHT: 12, // m above the road where the zoom-out starts
  ZOOM_MIN: 0.5, // the zoom never goes below this
  // height display in the HUD (visual only): appears from SHOW_M on and goes
  // away below HIDE_M, so it does not flicker around the limit
  HUD_HEIGHT_SHOW_M: 100,
  HUD_HEIGHT_HIDE_M: 90,
  HUD_HEIGHT_FADE_MS: 300,
  ZOOM_LERP: 3.5, // per-second smoothing of the camera zoom
  MARKER_SPACING_M: 50, // roadside distance sign every N metres

  // parallax (phase 3): scrollFactor of the layers. FAR/MID are the old
  // HILLS/CITY values, renamed for the six scenery zones (scenery block).
  PARALLAX_FAR: 0.1,
  PARALLAX_MID: 0.3,
  PARALLAX_NEAR: 0.6,
  // The verge (48 px) covers the bottom of the mid and near layers; lifting
  // them keeps low roadside things (pallets, hay bales, containers) visible.
  MID_LAYER_LIFT_PX: 24,
  NEAR_LAYER_LIFT_PX: 40,

  // ---------------------------------------------------------- scenery zones
  // All numbers for "Scenery Zones + Time of Day" live here; the pure logic
  // is in src/world/scenery.js and the drawing in src/world/zoneLayer.js.
  ZONE_ORDER: ['city', 'tulips', 'harbour', 'mountains', 'sahara', 'savanna', 'arctic', 'japan', 'jungle', 'outback', 'coast'],
  ZONE_LENGTHS_M: [250, 300, 350, 400, 450, 500, 550, 600, 650, 700, 750], // zone i covers this many metres
  ZONE_REPEAT_LENGTH_M: 800, // after the first eleven the order repeats from 'city'
  ZONE_BLEND_M: 80, // zoneAt().blend runs over this length, ending exactly at the zone boundary
  // Zone changes wipe across the screen layer by layer: a boundary moves with
  // the layer's parallax factor, the middle layer together with the near one.
  // It is at least ZONE_EDGE_MIN_FACTOR, so even fully zoomed out at most one
  // boundary is visible: 2 * 640 / (ZOOM_MIN * factor) / PX_PER_METER = 213 m
  // < shortest zone. The edge is soft:
  // ZONE_EDGE_SLICES alpha steps over ZONE_EDGE_WIDTH_PX[layer] pixels.
  ZONE_EDGE_MIN_FACTOR: 0.3,
  ZONE_EDGE_MARGIN_PX: 200, // handle edges this far outside the view too
  ZONE_EDGE_SLICES: 10,
  ZONE_EDGE_WIDTH_PX: { far: 360, mid: 280, near: 200, verge: 100 },
  DAY_CYCLE_M: 4200, // the day cycle repeats after this distance
  // top/bottom = sky gradient colours, tint = colour multiplied onto the
  // landscape layers, night = 0..1 (stars, lit windows). Keyframe 4200 is
  // identical to keyframe 0 so the cycle loops seamlessly.
  DAY_KEYFRAMES: [
    { m: 0, top: 0x6fb6e8, bottom: 0xffe2b8, tint: 0xfff4e6, night: 0 }, // morning
    { m: 300, top: 0x4fa8e8, bottom: 0xcfeeff, tint: 0xffffff, night: 0 }, // day
    { m: 900, top: 0x5aa0dc, bottom: 0xffe9b0, tint: 0xfff2dc, night: 0 }, // afternoon
    { m: 1400, top: 0x3f5f9e, bottom: 0xff9a5a, tint: 0xffc8a0, night: 0.15 }, // sunset
    { m: 1800, top: 0x1f2a5a, bottom: 0x8a5a8a, tint: 0x9a90c0, night: 0.6 }, // dusk
    { m: 2200, top: 0x0a1030, bottom: 0x24305a, tint: 0x6070a8, night: 1 }, // night
    { m: 3200, top: 0x0a1030, bottom: 0x24305a, tint: 0x6070a8, night: 1 }, // still night
    { m: 3700, top: 0x3a4a8a, bottom: 0xffb090, tint: 0xd8c0c0, night: 0.3 }, // dawn
    { m: 4200, top: 0x6fb6e8, bottom: 0xffe2b8, tint: 0xfff4e6, night: 0 }, // = morning again
  ],
  SUN_SET_M: 1650, // the sun sets at this distance in the cycle
  MOON_RISE_M: 1900,
  MOON_SET_M: 3600,
  SKY_ALTITUDE_DARKEN: 0.35, // max share the sky top moves towards space blue
  SKY_SPACE_COLOR: 0x1a3a78,
  SKY_ALTITUDE_FULL_M: 60, // altitude at which the darkening is at maximum
  // Living sky (src/world/skyLife.js, skyArt.js, skyLayer.js): three cloud
  // layers and sky life in deterministic slots. y = the layer's top edge in
  // screen pixels at camera scrollY 0. The near layer is pinned to the world
  // (scrollFactorY 1) at 30 m altitude (ROAD_TOP_Y + 40 - 30 * PX_PER_METER
  // = 560 + 40 - 1200 = -600) and drawn IN FRONT of the tyre, so a high throw
  // flies through it.
  CLOUD_LAYERS: [
    { key: 'cloudsFar', y: 20, scrollFactorY: 0.2, parallaxX: 0.03, driftPxS: 4, alpha: 0.75, depth: -9.5 },
    { key: 'cloudsMid', y: -40, scrollFactorY: 0.5, parallaxX: 0.08, driftPxS: 9, alpha: 0.85, depth: -9.2 },
    { key: 'cloudsNear', y: -600, scrollFactorY: 1, parallaxX: 0.35, driftPxS: 16, alpha: 0.7, depth: 4.5 }, // in front of the tyre (4)
  ],
  ROADSIDE_SLOT_M: 5, // roadside props: one roll per slot of the road
  ROADSIDE_CHANCE: 0.45, // probability that a slot holds a prop
  ROADSIDE_START_M: 8, // no props around the launcher
  ROADSIDE_BLEND_M: 20, // props of the next zone may stand this far before the boundary
  ROADSIDE_BASE_OFFSET_PX: 14, // props stand this far above the road edge (on the verge)
  ROADSIDE_SCALE: 1.6, // shown this much bigger than drawn at 1x (textures are 3x, so still sharp)
  ROADSIDE_DEPTH: -1.5, // in front of the verge (-2), behind road objects and the tyre
  SKY_SLOT_M: 50, // one sky-life object per slot of the track
  SKY_LIFE_CHANCE: 1, // every slot holds something: evenly spread, at most 2 slots apart
  SKY_LIFE_WEIGHTS: { birds: 6, balloon: 2, plane: 2, zeppelin: 1 }, // day types
  SKY_NIGHT_WEIGHTS: { shootingStar: 3, plane: 2 }, // night types (plane blinks)
  // From the ground the view reaches about 15 m up, so most sky life flies
  // below that; only a high plane needs a high throw now and then.
  SKY_BIRD_ALT_M: [5, 13],
  SKY_BALLOON_ALT_M: [9, 16],
  SKY_PLANE_ALT_M: [9, 20],
  SKY_ZEPPELIN_ALT_M: [9, 14],
  SKY_BIRD_SCATTER_M: 8, // a flock scatters when the tyre comes this close (m)
  SKY_BIRD_SPEED_MS: 3, // world metres per second, to the LEFT (towards the tyre)
  // Plane, zeppelin and balloons fly far away in the far-hill layer
  // (src/world/skyLayer.js): speeds in screen px per second at zoom 1, on
  // top of that layer's parallax. Plane and zeppelin fly left, balloons drift right.
  SKY_PLANE_SPEED_PXS: 240,
  SKY_ZEPPELIN_SPEED_PXS: 50,
  SKY_BALLOON_DRIFT_PXS: 12,
  AURORA_FADE_M: 80, // northern lights fade in/out at the zone edges
  AURORA_ZONE: 'arctic',
  ZONE_BANNER_HOLD_MS: 1600, // how long the zone banner stays on screen

  // ------------------------------------------------------- winter season
  // Decoration from December to 6 January (calendar: src/world/season.js,
  // drawing: src/world/seasonArt.js, sky: src/world/seasonSky.js). Visual only.
  DAY_OFFSET_M: 0, // the day clock starts this far into the cycle (set per season)
  WINTER_EVENING_OFFSET_M: 1800, // 24, 31 December and 1 January: throws start at dusk
  WINTER_TREE_SHARE: 0.4, // share of the roadside props that become a decorated tree
  WINTER_GIFT_SHARE: 0.5, // share of these trees with presents
  SANTA_FIRST_M: 60, // first visit this far into the night
  SANTA_SLOT_M: 600, // then at most one visit in this distance ...
  SANTA_CHANCE: 0.5, // ... with this probability
  SANTA_BEFORE_DAWN_M: 150, // no new visit this shortly before the day
  SANTA_FLIGHT_MS: 4500, // time to cross the screen
  SANTA_Y: 200, // screen height of his path
  FIREWORK_MIN_GAP_MS: 500, // at most two bursts per second (photosensitivity: below three)
  FIREWORK_ROCKET_MS: 600, // climb
  FIREWORK_BURST_MS: 1400, // burst and fade
  FIREWORK_ROCKET_MAX_ALT_M: 30, // from this camera height on only bursts, no climbing rockets
  FIREWORK_COLORS: [0xff5a4a, 0xffd23f, 0x5ee07a, 0x6ab8ff, 0xe58aff],

  // juice (phase 3)
  DUST_PARTICLES: 8, // dust puffs per bounce
  DUST_MIN_IMPACT: 2, // m/s vertical impact before dust appears
  SPEED_LINES_MS: 25, // m/s from which the speed lines appear
  SHAKE_POTHOLE_MS: 180, // camera shake duration on a pothole (ms)
  SHAKE_POTHOLE_INTENSITY: 0.008,
  SHAKE_CLAMP_MS: 120, // camera shake on a wheel clamp (ms)
  SHAKE_CLAMP_INTENSITY: 0.004,

  // sound
  COIN_TICKS_MAX: 12, // at most this many coin ticks while the coins count up
  SOUND_MILESTONE_M: 500, // metres between milestone chimes during a throw

  // ---------------------------------------------------------- shadows (visual)
  // Soft contact-shadow ovals under Rolli, the launcher and the side-on track
  // objects (src/world/shadow.js). Purely visual - never touches physics.
  SHADOW_DEPTH: 0.9, // game: above road (-1), decals (0.2) and markers (0.5),
  // below the launcher base (1), the objects (2) and the tyre (4)
  SHADOW_MENU_DEPTH: -0.5, // menu: above the road (-1), below launcher (0) and tyre (1)
  SHADOW_ALPHA: 0.28, // darkest a shadow ever gets (caster on the road)
  SHADOW_MIN_ALPHA: 0.02, // below this alpha the shadow is hidden
  SHADOW_FADE_M: 6, // height (m) at which the alpha is halved
  SHADOW_MIN_SCALE: 0.45, // size factor the shadow shrinks to when very high
  SHADOW_WIDTH_FACTOR: 1.05, // shadow slightly wider than its caster
  SHADOW_FLATNESS: 0.22, // shadow height = width * this (flat oval)
  SHADOW_SHIFT_PX: 14, // max horizontal shift away from the light (px)
  SHADOW_STRETCH: 0.35, // extra width when the light is low (|lean| = 1)
  SHADOW_MOON_FACTOR: 0.35, // moonlight shadows: strength = moon alpha * this
  SHADOW_NIGHT_FLOOR: 0.25, // minimum strength: a faint contact shadow always stays
  SHADOW_LEAN_CENTRE: 0.5, // light x (screen fraction) with lean 0
  SHADOW_LEAN_SPAN: 0.38, // x distance from the centre for lean +-1
  SHADOW_TEX_W: 192, // baked shadow texture size (px)
  SHADOW_TEX_H: 48,
  SHADOW_TEX_RINGS: 8, // concentric ellipses faking the soft edge
  SHADOW_TEX_RING_ALPHA: 0.18,

  SEED: 1,
};
