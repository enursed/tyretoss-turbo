// Winter artwork (Phaser Graphics, no image files): decorated trees and
// presents for the roadside, Santa's sleigh, fireworks, and the winter version
// of the landscapes. The textures are made on the first throw that needs them
// (ensureSeasonTextures), so nothing is drawn in summer and a tab that has
// been open since November works too.

import { ZONE_DRAW } from './zones/index.js';
import { BAUBLES, OUTLINE, bauble, parcel, star } from './zones/helpers.js';
import { ROADSIDE_ART } from './roadsideArt.js';
import { makeParallaxTexture, makeTexture } from './textures.js';

const S = 3; // roadside textures are drawn at 3x, like roadsideArt.js
const OUT_W = 2 * S;

// Which decorated tree stands in which country.
export const TREE_KIND = {
  city: 'fir', tulips: 'fir', harbour: 'fir', mountains: 'fir', arctic: 'fir', japan: 'fir',
  sahara: 'palm', jungle: 'palm', coast: 'palm',
  savanna: 'bush', outback: 'bush',
};
export const TREE_SIZE = { fir: [180, 240], palm: [204, 252], bush: [192, 135] };
export const GIFT_SIZE = { 1: [72, 60], 2: [108, 66], 3: [144, 66] };

function shadow(g, w, h, width) {
  g.fillStyle(0x000000, 0.18);
  g.fillEllipse(w / 2, h - 3, width, 8);
}

// draw(g, w, h, lights): lights = only what glows at night.
export const TREE_ART = {
  fir(g, w, h, lights) {
    const x = w / 2;
    const base = h - OUT_W / 2;
    const tiers = [[76, 66, 84], [60, 116, 74], [42, 162, 66]]; // half width, height above base, tier height
    if (!lights) {
      shadow(g, w, h, 90);
      g.fillStyle(0x6e5233, 1);
      g.fillRect(x - 9, base - 34, 18, 34);
      g.lineStyle(OUT_W, OUTLINE, 1);
      g.strokeRect(x - 9, base - 34, 18, 34);
      for (const [tw, up, th] of tiers) {
        const y = base - up + 38;
        g.fillStyle(0x2f7a44, 1);
        g.fillTriangle(x - tw, y, x + tw, y, x, y - th);
        g.fillStyle(0x3f9a58, 1);
        g.fillTriangle(x - tw * 0.55, y - 8, x, y - 8, x - tw * 0.05, y - th * 0.75);
        g.lineStyle(OUT_W, OUTLINE, 1);
        g.strokeTriangle(x - tw, y, x + tw, y, x, y - th);
      }
    }
    tiers.forEach(([tw, up], i) => {
      const y = base - up + 26;
      const sag = (t) => y + 7 * (1 - t * t);
      const half = tw * 0.68;
      if (!lights) {
        g.lineStyle(5, 0xf2d060, 1);
        for (let k = -4; k < 4; k += 1) g.lineBetween(x + (half * k) / 4, sag(k / 4), x + (half * (k + 1)) / 4, sag((k + 1) / 4));
      }
      [-0.9, -0.3, 0.3, 0.9].forEach((t, k) => bauble(g, x + half * t, sag(t) + 5, 7, BAUBLES[(i + k) % 4], lights));
    });
    const top = base - 162 + 38 - 66;
    if (lights) bauble(g, x, top, 9, 0xffe27a, true);
    star(g, x, top, 19, 0xffe27a);
    if (!lights) {
      g.lineStyle(3, 0x8a6a10, 1);
      g.strokeCircle(x, top, 5);
    }
  },

  // A small palm with a string of lights around the trunk and in the fronds.
  palm(g, w, h, lights) {
    const base = h - OUT_W / 2;
    const at = (t) => ({ x: w / 2 - 12 + 26 * t * t, y: base - 158 * t }); // trunk, t = 0..1
    const crown = at(1);
    const fronds = [[-86, 34], [-80, -8], [-50, -40], [36, -44], [70, -12], [76, 32]];
    if (!lights) {
      shadow(g, w, h, 70);
      for (let i = 0; i < 9; i += 1) {
        const p = at(i / 8);
        g.fillStyle(i % 2 === 0 ? 0x9a7748 : 0x86653c, 1);
        g.fillEllipse(p.x, p.y - 12, 24 - i, 26);
        g.lineStyle(3, OUTLINE, 1);
        g.strokeEllipse(p.x, p.y - 12, 24 - i, 26);
      }
      for (const [dx, dy] of fronds) {
        const tip = { x: crown.x + dx, y: crown.y + dy };
        const arch = { x: crown.x + dx * 0.5, y: crown.y + dy * 0.6 - 30 }; // rises, then hangs down
        const leaf = [crown, arch, { x: crown.x + dx * 0.82, y: crown.y + dy * 0.85 - 20 }, tip, { x: arch.x, y: arch.y + 24 }];
        g.fillStyle(0x3f9a4a, 1);
        g.fillPoints(leaf, true);
        g.lineStyle(OUT_W - 1, OUTLINE, 1);
        g.strokePoints(leaf, true);
      }
    }
    for (let i = 0; i < 6; i += 1) {
      const p = at(0.12 + i * 0.13);
      bauble(g, p.x + (i % 2 === 0 ? -7 : 7), p.y, 6, BAUBLES[i % 4], lights);
    }
    fronds.forEach(([dx, dy], i) => bauble(g, crown.x + dx * 0.86, crown.y + dy * 0.86 + 8, 7, BAUBLES[(i + 1) % 4], lights));
    if (lights) bauble(g, crown.x, crown.y - 20, 9, 0xffe27a, true);
    star(g, crown.x, crown.y - 20, 18, 0xffe27a);
  },

  // A dry bush dressed up with everything there was.
  bush(g, w, h, lights) {
    const x = w / 2;
    const base = h - OUT_W / 2;
    const twigs = [[-72, -46], [-50, -78], [-18, -92], [20, -94], [52, -76], [74, -44]];
    if (!lights) {
      shadow(g, w, h, 120);
      g.lineStyle(OUT_W + 6, OUTLINE, 1);
      for (const [dx, dy] of twigs) g.lineBetween(x, base - 4, x + dx, base + dy);
      g.lineStyle(OUT_W, 0x9a8a4a, 1);
      for (const [dx, dy] of twigs) {
        g.lineBetween(x, base - 4, x + dx, base + dy);
        g.lineBetween(x + dx * 0.55, base + dy * 0.55, x + dx * 0.9, base + dy * 0.45);
      }
      g.lineStyle(5, 0xf2d060, 1);
      for (let i = 0; i < twigs.length - 1; i += 1) {
        const [ax, ay] = twigs[i];
        const [bx, by] = twigs[i + 1];
        g.lineBetween(x + ax * 0.8, base + ay * 0.8, x + bx * 0.8, base + by * 0.8);
      }
    }
    twigs.forEach(([dx, dy], i) => {
      bauble(g, x + dx, base + dy, 8, BAUBLES[i % 4], lights);
      if (i % 2 === 0) bauble(g, x + dx * 0.5, base + dy * 0.5, 7, BAUBLES[(i + 2) % 4], lights);
    });
    if (lights) bauble(g, x, base - 108, 9, 0xffe27a, true);
    star(g, x, base - 108, 18, 0xffe27a);
  },
};

// 1-3 parcels side by side.
export function drawGifts(g, w, h, count) {
  const base = h - OUT_W / 2;
  shadow(g, w, h, w * 0.8);
  if (count === 1) parcel(g, w / 2, base, 48, 0);
  if (count === 2) {
    parcel(g, 34, base, 46, 1);
    parcel(g, 80, base, 34, 0, true);
  }
  if (count === 3) {
    parcel(g, 32, base, 44, 3);
    parcel(g, 74, base, 34, 2, true);
    parcel(g, 114, base, 42, 0);
  }
}

// The arctic snowman with a Santa hat (same size as in roadsideArt.js).
export function drawSnowmanWithHat(g, w, h) {
  const { draw } = ROADSIDE_ART.arctic.snowman;
  draw(g, w, h);
  const x = w / 2;
  const y = h - OUT_W / 2 - 100;
  g.fillStyle(0xd9402f, 1);
  g.fillTriangle(x - 13, y, x + 13, y, x + 9, y - 15);
  g.lineStyle(3, OUTLINE, 1);
  g.strokeTriangle(x - 13, y, x + 13, y, x + 9, y - 15);
  g.fillStyle(0xffffff, 1);
  g.fillRoundedRect(x - 16, y - 2, 32, 8, 4);
  g.lineStyle(2, OUTLINE, 1);
  g.strokeRoundedRect(x - 16, y - 2, 32, 8, 4);
  g.fillStyle(0xffffff, 1);
  g.fillCircle(x + 11, y - 14, 4);
}

// ------------------------------------------------------------------- Santa

// Sleigh with Santa and four reindeer, flying right. Drawn at 2x, two gallop
// frames. SANTA_NOSE is the red nose (the glow sits there).
export const SANTA_SIZE = [880, 270];
export const SANTA_NOSE = { x: 846, y: 92 };

function reindeer(g, x, y, frame, fur, redNose) {
  // legs first: stretched in one frame, gathered in the other
  g.lineStyle(8, fur, 1);
  const reach = frame === 0 ? 30 : -8;
  g.lineBetween(x - 34, y + 14, x - 44 - reach, y + 50);
  g.lineBetween(x - 24, y + 16, x - 26 - reach * 0.6, y + 54);
  g.lineBetween(x + 28, y + 14, x + 40 + reach, y + 48);
  g.lineBetween(x + 20, y + 16, x + 24 + reach * 0.6, y + 54);
  g.fillStyle(fur, 1);
  g.fillEllipse(x, y, 96, 42);
  g.fillTriangle(x + 26, y - 14, x + 48, y + 8, x + 66, y - 42); // neck
  g.fillEllipse(x + 72, y - 44, 44, 24); // head
  g.fillStyle(0xf0e2cc, 1);
  g.fillEllipse(x - 48, y - 10, 16, 12); // tail
  g.lineStyle(5, 0xd8c09a, 1); // antlers
  for (const dx of [0, 14]) {
    g.lineBetween(x + 58 + dx, y - 54, x + 48 + dx, y - 86);
    g.lineBetween(x + 53 + dx, y - 70, x + 68 + dx, y - 82);
  }
  g.lineStyle(6, 0xd9402f, 1); // harness
  g.lineBetween(x + 22, y - 18, x + 26, y + 18);
  g.fillStyle(0x14141c, 1);
  g.fillCircle(x + 74, y - 48, 3.5);
  g.fillStyle(redNose ? 0xff3b30 : 0x14141c, 1);
  g.fillCircle(x + 94, y - 42, redNose ? 9 : 5);
}

export function drawSanta(g, w, h, frame) {
  // sparkles behind the sleigh, different in the two frames
  for (let i = 0; i < 18; i += 1) {
    const k = (i * 5 + frame * 3) % 14;
    g.fillStyle(i % 3 === 0 ? 0xffffff : 0xffe27a, 0.25 + 0.05 * k);
    g.fillCircle(12 + k * 11, 172 + ((i * 37 + frame * 19) % 46), 2.5 + (i % 3) * 1.2);
  }
  // reins
  g.lineStyle(4, 0x7a4a22, 1);
  g.lineBetween(330, 140, 480, 122);
  g.lineBetween(480, 122, 770, 124);
  // far reindeer first, then the near ones
  reindeer(g, 520, 108, 1 - frame, 0x74502f, false);
  reindeer(g, 766, 106, 1 - frame, 0x74502f, false);
  reindeer(g, 480, 136, frame, 0x9a6a3e, false);
  reindeer(g, SANTA_NOSE.x - 94, SANTA_NOSE.y + 42, frame, 0x9a6a3e, true);
  // sack
  g.fillStyle(0x8a6238, 1);
  g.fillCircle(212, 118, 42);
  g.fillEllipse(222, 78, 26, 22);
  // Santa: coat, arm with the reins, beard, face, hat
  g.fillStyle(0xd9402f, 1);
  g.fillEllipse(288, 126, 74, 84);
  g.lineStyle(18, 0xd9402f, 1);
  g.lineBetween(300, 116, 334, 138);
  g.fillStyle(0xffffff, 1);
  g.fillCircle(337, 139, 9);
  g.fillStyle(0xf6cfa8, 1);
  g.fillCircle(296, 76, 23);
  g.fillStyle(0xffffff, 1);
  g.fillEllipse(302, 94, 46, 32); // beard
  g.fillStyle(0x14141c, 1);
  g.fillCircle(305, 71, 3.5);
  g.fillStyle(0xe88a6a, 1);
  g.fillCircle(316, 79, 5); // nose
  g.fillStyle(0xd9402f, 1);
  g.fillTriangle(272, 66, 320, 62, 256, 30);
  g.fillStyle(0xffffff, 1);
  g.fillRoundedRect(270, 58, 52, 12, 6);
  g.fillCircle(254, 32, 9);
  // sleigh body with a curled front, golden runner
  const body = [
    { x: 160, y: 112 }, { x: 178, y: 142 }, { x: 330, y: 150 }, { x: 352, y: 116 },
    { x: 366, y: 124 }, { x: 348, y: 192 }, { x: 196, y: 196 }, { x: 166, y: 168 },
  ];
  g.fillStyle(0xb8261c, 1);
  g.fillPoints(body, true);
  g.lineStyle(5, 0xffd23f, 1);
  g.strokePoints(body, true);
  g.lineStyle(8, 0xffd23f, 1);
  g.lineBetween(176, 222, 360, 222);
  g.lineBetween(360, 222, 384, 200);
  g.lineBetween(216, 196, 216, 222);
  g.lineBetween(320, 194, 320, 222);
}

// --------------------------------------------------------------- fireworks

// White, tinted at runtime. Three shapes: ball, ring, willow.
export const BURST_KINDS = ['ball', 'ring', 'willow'];
export const BURST_SIZE = 320;

export function drawBurst(g, w, h, kind) {
  const c = w / 2;
  const rays = kind === 'willow' ? 16 : 20;
  for (let i = 0; i < rays; i += 1) {
    const a = (i * 2 * Math.PI) / rays;
    const reach = kind === 'ball' && i % 2 === 1 ? 0.62 : 0.92;
    const from = kind === 'ring' ? 0.72 : 0.12;
    for (let k = 0; k <= 9; k += 1) {
      const t = from + ((reach - from) * k) / 9;
      const drop = kind === 'willow' ? 34 * t * t : 0; // falling sparks
      g.fillStyle(0xffffff, 0.15 + 0.085 * k);
      g.fillCircle(c + Math.cos(a) * t * (c - 40), c - 14 + Math.sin(a) * t * (c - 40) + drop, 1.5 + k * 0.4);
    }
  }
  // soft glow in the middle
  for (let r = 48; r > 0; r -= 6) {
    g.fillStyle(0xffffff, 0.05);
    g.fillCircle(c, c - 14, r);
  }
}

// ----------------------------------------------------- landscapes, textures

// Landscapes with a winter version, per look (season.look).
const WINTER_ZONES = {
  mountains: { mid: ['trees', 'gifts'], near: ['trees', 'gifts'] },
  city: { near: ['gifts'] },
  arctic: { mid: ['gifts'] },
};

// Texture key of a landscape layer: the winter version if there is one.
export function zoneTextureKey(prefix, zone, look) {
  const looks = look && WINTER_ZONES[zone] && WINTER_ZONES[zone][prefix];
  return looks && looks.includes(look) ? `${prefix}-${zone}-${look}` : `${prefix}-${zone}`;
}

const LAYER_H = { mid: 300, near: 160 }; // as in BootScene

export function ensureSeasonTextures(scene, season) {
  const once = (key, make) => {
    if (!scene.textures.exists(key)) make(key);
  };
  if (season.trees) {
    for (const [kind, [w, h]] of Object.entries(TREE_SIZE)) {
      once(`winter-${kind}`, (key) => makeTexture(scene, key, w, h, (g) => TREE_ART[kind](g, w, h, false)));
      once(`winter-${kind}-lights`, (key) => makeTexture(scene, key, w, h, (g) => TREE_ART[kind](g, w, h, true)));
    }
    const { w, h } = ROADSIDE_ART.arctic.snowman;
    once('winter-snowman', (key) => makeTexture(scene, key, w, h, (g) => drawSnowmanWithHat(g, w, h)));
  }
  if (season.gifts) {
    for (const [count, [w, h]] of Object.entries(GIFT_SIZE)) {
      once(`winter-gifts-${count}`, (key) => makeTexture(scene, key, w, h, (g) => drawGifts(g, w, h, Number(count))));
    }
  }
  for (const [zone, layers] of Object.entries(WINTER_ZONES)) {
    for (const [prefix, looks] of Object.entries(layers)) {
      if (!looks.includes(season.look)) continue;
      const name = zoneTextureKey(prefix, zone, season.look);
      for (const lights of [false, true]) {
        once(lights ? `${name}-lights` : name, (key) =>
          makeParallaxTexture(scene, key, 960, LAYER_H[prefix], (g, w, h) => ZONE_DRAW[zone][prefix](g, w, h, lights, season.look))
        );
      }
    }
  }
  if (season.santa) {
    const [w, h] = SANTA_SIZE;
    for (const frame of [0, 1]) once(`santa${frame}`, (key) => makeTexture(scene, key, w, h, (g) => drawSanta(g, w, h, frame)));
    once('santaNose', (key) => makeTexture(scene, key, 64, 64, (g) => bauble(g, 32, 32, 13, 0xff4a3a, true)));
  }
  if (season.fireworks) {
    for (const kind of BURST_KINDS) once(`burst-${kind}`, (key) => makeTexture(scene, key, BURST_SIZE, BURST_SIZE, (g, w, h) => drawBurst(g, w, h, kind)));
    once('rocket', (key) =>
      makeTexture(scene, key, 12, 72, (g) => {
        for (let k = 0; k < 12; k += 1) {
          g.fillStyle(0xffd9a0, 0.8 - k * 0.06);
          g.fillCircle(6, 6 + k * 5.5, 4.5 - k * 0.3);
        }
      })
    );
  }
}
