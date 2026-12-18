import { OUTLINE, mesa, acacia, giraffe, elephant, zebra, grassTuft } from './helpers.js';

// Giraffensavanne: snow-capped flat-top mountains over a hazy plain, acacia
// trees, two giraffes (one eating), a herd of three elephants with a calf,
// zebras and a thatched safari lodge with a campfire; dry grass, termite
// mounds, an olive safari jeep with a spare tyre, a boulder and a warthog
// roadside; dry yellow grass on red earth verge.
export const savanna = {
  far(g, w, h) {
    // hazy plain band along the bottom (full width -> seamless)
    g.fillStyle(0xd8bc90, 1);
    g.fillRect(0, h * 0.72, w, h * 0.28);
    // flat-top mountains with snow caps
    const baseY = h * 0.78;
    for (const [cx, bw, bh] of [[190, 300, 190], [640, 230, 145], [870, 160, 100]]) {
      mesa(g, cx, baseY, bw, bh, 0xb08a6a);
      // snow cap covering the flat top, flaring slightly down the slopes
      const topW = bw * 0.55;
      const top = baseY - bh;
      g.fillStyle(0xf4f7f9, 1);
      g.beginPath();
      g.moveTo(cx - topW / 2, top);
      g.lineTo(cx + topW / 2, top);
      g.lineTo(cx + topW / 2 + bw * 0.06, top + bh * 0.28);
      g.lineTo(cx - topW / 2 - bw * 0.06, top + bh * 0.28);
      g.closePath();
      g.fillPath();
    }
  },

  mid(g, w, h, lights) {
    const baseY = h - 24;
    if (!lights) {
      // safari lodge: cream walls, big thatched roof, dark door
      g.fillStyle(0xe0d0a8, 1);
      g.fillRect(50, baseY - 58, 130, 58);
      g.fillStyle(0xc8b890, 1); // shaded right side
      g.fillRect(150, baseY - 58, 30, 58);
      g.fillStyle(0x9a7a4a, 1); // thatched roof
      g.fillTriangle(30, baseY - 54, 200, baseY - 54, 115, baseY - 106);
      g.fillStyle(0xb08a5a, 1); // lighter thatch stripe
      g.fillTriangle(60, baseY - 54, 170, baseY - 54, 115, baseY - 92);
      g.fillStyle(0x4a3a28, 1); // door
      g.fillRect(103, baseY - 32, 24, 32);
      g.fillStyle(0x8a7a50, 1); // dim windows
      g.fillRect(66, baseY - 44, 14, 12);
      g.fillRect(146, baseY - 44, 14, 12);
      // campfire: crossed logs
      g.lineStyle(4, 0x6b4a2b, 1);
      g.lineBetween(222, baseY, 244, baseY - 8);
      g.lineBetween(244, baseY, 222, baseY - 8);
      // acacias
      acacia(g, 290, baseY, 112);
      acacia(g, 885, baseY, 96);
      // two giraffes, the second one bending down to eat
      giraffe(g, 370, baseY, 78, false, 1);
      giraffe(g, 445, baseY, 60, true, -1);
      // elephant herd: two adults and a calf
      elephant(g, 545, baseY, 72, 1);
      elephant(g, 618, baseY, 62, 1);
      elephant(g, 662, baseY, 34, -1);
      // two zebras
      zebra(g, 730, baseY, 46, -1);
      zebra(g, 782, baseY, 38, 1);
    } else {
      // lights mode: only the lodge windows and the campfire glow
      g.fillStyle(0xffd86b, 1);
      g.fillRect(65, baseY - 45, 16, 14);
      g.fillRect(145, baseY - 45, 16, 14);
      g.fillStyle(0xffa040, 1); // campfire
      g.fillCircle(233, baseY - 10, 7);
      g.fillTriangle(227, baseY - 8, 239, baseY - 8, 233, baseY - 22);
      g.fillStyle(0xf2c230, 1); // inner flame
      g.fillTriangle(230, baseY - 8, 236, baseY - 8, 233, baseY - 16);
    }
  },

  near(g, w, h, lights) {
    const baseY = h - 8;
    if (lights) {
      // lights mode: only the jeep headlights
      g.fillStyle(0xfff2b0, 1);
      g.fillCircle(500, baseY - 22, 6);
      return;
    }
    // dry grass tufts
    for (const [tx, ts] of [[70, 24], [180, 18], [420, 26], [700, 20], [920, 24]]) {
      grassTuft(g, tx, baseY, ts, 0xc8a84a);
    }
    // termite mounds: tapered cones with a darker ridge
    for (const [mx, ms] of [[265, 46], [810, 32]]) {
      g.fillStyle(0xb0763a, 1);
      g.fillTriangle(mx - ms * 0.5, baseY, mx + ms * 0.5, baseY, mx, baseY - ms);
      g.fillStyle(0x9a6230, 1);
      g.fillTriangle(mx + ms * 0.06, baseY, mx + ms * 0.5, baseY, mx, baseY - ms);
    }
    // boulders
    g.fillStyle(0xb09a7a, 1);
    g.fillEllipse(350, baseY - 9, 56, 24);
    g.fillStyle(0x9a8a6a, 1);
    g.fillEllipse(372, baseY - 5, 30, 14);
    g.fillStyle(0xb09a7a, 1);
    g.fillEllipse(620, baseY - 7, 40, 18);
    // olive safari jeep, facing left, with a spare tyre on the back
    g.fillStyle(0x6a7a3a, 1);
    g.fillRect(512, baseY - 26, 78, 16); // body
    g.fillRect(560, baseY - 36, 30, 12); // seat back
    g.lineStyle(2, OUTLINE, 1);
    g.strokeRect(512, baseY - 26, 78, 16);
    g.lineStyle(2, 0x3a3a42, 1); // windscreen
    g.lineBetween(556, baseY - 26, 550, baseY - 40);
    for (const wx of [528, 578]) {
      // wheels + hubcaps
      g.fillStyle(0x2e2e34, 1);
      g.fillCircle(wx, baseY - 8, 9);
      g.fillStyle(0x8a8a92, 1);
      g.fillCircle(wx, baseY - 8, 3.5);
    }
    g.fillStyle(0x2e2e34, 1); // spare tyre on the back
    g.fillCircle(598, baseY - 20, 8);
    g.fillStyle(0x8a8a92, 1);
    g.fillCircle(598, baseY - 20, 3);
    g.fillStyle(0xf2e2a0, 1); // headlight
    g.fillCircle(500, baseY - 22, 4);
    // warthog: low body, bristle mane, snout, small tusks
    g.fillStyle(0x8a6b45, 1);
    g.fillEllipse(870, baseY - 14, 52, 24);
    g.fillStyle(0x6b5238, 1); // mane + legs
    for (const lx of [-0.3, -0.14, 0.1, 0.26]) {
      g.fillRect(870 + lx * 52, baseY - 10, 5, 10);
    }
    g.fillEllipse(880, baseY - 26, 22, 8);
    g.fillStyle(0xa8845a, 1); // snout
    g.fillEllipse(898, baseY - 12, 16, 12);
    g.fillStyle(0xe8e4da, 1); // tusks
    g.fillTriangle(902, baseY - 8, 906, baseY - 8, 904, baseY - 16);
    g.fillStyle(0x23262c, 1); // eye + nostril
    g.fillCircle(890, baseY - 18, 2);
    g.fillCircle(901, baseY - 13, 1.5);
  },

  verge(g, w, h) {
    // dry yellow grass on red earth
    g.fillStyle(0xd8b860, 1);
    g.fillRect(0, 0, w, h);
    g.fillStyle(0xb06a48, 1); // red earth patches
    g.fillEllipse(30, 34, 34, 12);
    g.fillEllipse(86, 14, 26, 10);
    g.fillStyle(0xc8a84a, 1); // grass blades
    for (const [gx, gy] of [[14, 20], [48, 40], [70, 28], [100, 38], [112, 16]]) {
      g.fillRect(gx, gy, 2, 7);
      g.fillRect(gx + 3, gy + 2, 2, 5);
    }
    g.fillStyle(0x8a6b45, 1); // pebbles
    g.fillRect(58, 42, 4, 3);
    g.fillRect(96, 24, 4, 3);
  },
};