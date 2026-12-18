import { OUTLINE, grassTuft, kangaroo, emu, eucalyptus } from './helpers.js';

// Känguru-Outback: a red plain with a huge flat-top monolith with grooves
// and a purple ridge; eucalyptus trees, kangaroos (one with a joey, one
// hopping) and emus; a windmill pump with a water tank and a corrugated-iron
// roadhouse with fuel pump and tyre sign; spinifex, red rocks, a yellow
// diamond kangaroo road sign, a cattle grid with fence and a spare tyre
// roadside; red dust, stones and grass verge. No lights mode.
export const outback = {
  far(g, w, h) {
    // purple ridge (sine silhouette with whole periods across the tile -> seamless)
    g.fillStyle(0x8a6a9a, 1);
    const k1 = (Math.PI * 2 * 3) / w;
    const k2 = (Math.PI * 2 * 7) / w;
    g.beginPath();
    g.moveTo(0, h);
    for (let x = 0; x <= w; x += 16) {
      g.lineTo(x, h * 0.62 - Math.sin(x * k1 + 0.9) * h * 0.1 - Math.sin(x * k2) * h * 0.03);
    }
    g.lineTo(w, h);
    g.closePath();
    g.fillPath();
    // red plain band (full width -> seamless)
    g.fillStyle(0xc87850, 1);
    g.fillRect(0, h * 0.74, w, h * 0.26);
    // huge monolith: long and low with rounded ends, shaded base, grooves
    const mx = 480;
    const baseY = h * 0.8;
    const mw = 420;
    const mh = 120;
    g.fillStyle(0xb8603a, 1);
    g.fillEllipse(mx - mw * 0.36, baseY - mh * 0.42, mw * 0.36, mh * 0.9);
    g.fillEllipse(mx + mw * 0.36, baseY - mh * 0.38, mw * 0.36, mh * 0.82);
    g.fillRect(mx - mw * 0.38, baseY - mh * 0.86, mw * 0.76, mh * 0.86);
    g.fillEllipse(mx, baseY - mh * 0.86, mw * 0.76, mh * 0.32); // rounded top
    g.fillStyle(0xcf7448, 1); // sunlit upper band
    g.fillEllipse(mx - mw * 0.05, baseY - mh * 0.86, mw * 0.62, mh * 0.18);
    g.fillStyle(0x8f4a2e, 1); // shadow along the foot
    g.fillRect(mx - mw * 0.5, baseY - mh * 0.14, mw, mh * 0.14);
    g.lineStyle(3, 0x9a4e30, 1); // vertical grooves
    for (const k of [-0.3, -0.17, -0.05, 0.08, 0.2, 0.31]) {
      const x = mx + k * mw;
      g.lineBetween(x, baseY - mh * 0.85, x + 6, baseY - mh * 0.15);
    }
  },

  mid(g, w, h, lights) {
    if (lights) return; // no night lights in the outback
    const baseY = h - 24;
    // windmill pump with a water tank
    g.fillStyle(0x6a6a72, 1);
    g.lineStyle(4, 0x6a6a72, 1); // lattice tower legs
    g.lineBetween(120, baseY, 150, baseY - 90);
    g.lineBetween(180, baseY, 150, baseY - 90);
    g.lineBetween(132, baseY - 30, 168, baseY - 30);
    g.lineBetween(140, baseY - 58, 160, baseY - 58);
    g.fillStyle(0x8a8a92, 1); // multi-blade wheel
    g.fillCircle(150, baseY - 96, 20);
    g.fillStyle(0x5a5a62, 1);
    g.fillCircle(150, baseY - 96, 6);
    g.lineStyle(3, 0x5a5a62, 1);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      g.lineBetween(150, baseY - 96, 150 + Math.cos(a) * 19, baseY - 96 + Math.sin(a) * 19);
    }
    g.fillStyle(0x7a8a9a, 1); // water tank on a stand
    g.fillRect(216, baseY - 34, 44, 24);
    g.fillStyle(0x5a6a7a, 1);
    g.fillRect(216, baseY - 34, 44, 6);
    g.lineStyle(3, 0x4a4a52, 1);
    g.lineBetween(222, baseY - 10, 222, baseY);
    g.lineBetween(254, baseY - 10, 254, baseY);
    // eucalyptus trees
    eucalyptus(g, 330, baseY, 110);
    eucalyptus(g, 880, baseY, 96);
    // corrugated-iron roadhouse with a fuel pump and a tyre sign
    g.fillStyle(0xc8b898, 1);
    g.fillRect(560, baseY - 56, 150, 56);
    g.fillStyle(0xb0a080, 1); // shaded side
    g.fillRect(680, baseY - 56, 30, 56);
    g.fillStyle(0x8a8a92, 1); // corrugated iron roof
    g.fillRect(552, baseY - 62, 166, 8);
    g.lineStyle(2, 0x6a6a72, 1);
    for (let rx = 556; rx <= 714; rx += 8) {
      g.lineBetween(rx, baseY - 62, rx, baseY - 54);
    }
    g.fillStyle(0x4a3a28, 1); // door + windows
    g.fillRect(600, baseY - 32, 20, 32);
    g.fillStyle(0x8a7a50, 1);
    g.fillRect(570, baseY - 42, 16, 12);
    g.fillRect(644, baseY - 42, 16, 12);
    g.fillStyle(0xc03a2b, 1); // fuel pump
    g.fillRect(736, baseY - 34, 18, 34);
    g.fillStyle(0xf4f7f9, 1);
    g.fillRect(739, baseY - 30, 12, 10);
    g.lineStyle(2, 0x2e2e34, 1); // hose
    g.lineBetween(754, baseY - 28, 762, baseY - 14);
    g.fillStyle(0x4a3a28, 1); // tyre sign on a post
    g.fillRect(796, baseY - 40, 4, 40);
    g.fillStyle(0x2e2e34, 1);
    g.fillCircle(798, baseY - 50, 12);
    g.fillStyle(0xc8b898, 1);
    g.fillCircle(798, baseY - 50, 5);
    // kangaroos: one with a joey, one hopping away
    kangaroo(g, 430, baseY, 92, { joey: true, facing: 1 });
    kangaroo(g, 880, baseY, 84, { hopping: true, lift: 14, facing: -1 }); // mid-jump, tail tip at 942 (inside the tile)
    // two emus
    emu(g, 250, baseY, 54, -1);
    emu(g, 520, baseY, 42, 1);
  },

  near(g, w, h, lights) {
    if (lights) return; // no night lights in the outback
    const baseY = h - 8;
    // spinifex grass tufts
    for (const [tx, ts] of [[90, 22], [310, 18], [600, 24], [880, 20]]) {
      grassTuft(g, tx, baseY, ts, 0xd8c070);
    }
    // red rocks
    for (const [rx, rs] of [[190, 30], [700, 40], [950, 24]]) {
      g.fillStyle(0xb06a48, 1);
      g.fillEllipse(rx, baseY - rs * 0.3, rs * 1.6, rs * 0.8);
      g.fillStyle(0x9a5a3a, 1);
      g.fillEllipse(rx + rs * 0.3, baseY - rs * 0.2, rs * 0.9, rs * 0.5);
    }
    // yellow diamond kangaroo road sign
    g.fillStyle(0x4a3a28, 1);
    g.fillRect(438, baseY - 46, 4, 46);
    g.fillStyle(0xf2c230, 1);
    g.fillTriangle(440, baseY - 78, 414, baseY - 52, 466, baseY - 52);
    g.fillTriangle(440, baseY - 26, 414, baseY - 52, 466, baseY - 52);
    g.lineStyle(2, OUTLINE, 1); // diamond outline
    g.lineBetween(440, baseY - 78, 466, baseY - 52);
    g.lineBetween(466, baseY - 52, 440, baseY - 26);
    g.lineBetween(440, baseY - 26, 414, baseY - 52);
    g.lineBetween(414, baseY - 52, 440, baseY - 78);
    g.fillStyle(0x23262c, 1); // tiny kangaroo silhouette on the sign
    g.fillEllipse(440, baseY - 56, 8, 12);
    g.fillCircle(443, baseY - 64, 3);
    g.fillTriangle(434, baseY - 46, 438, baseY - 46, 436, baseY - 54);
    // cattle grid: two posts with a rail and cross bars on the ground
    for (const px of [530, 590]) {
      g.fillStyle(0x6a6a72, 1);
      g.fillRect(px, baseY - 24, 5, 24);
    }
    g.lineStyle(3, 0x6a6a72, 1);
    g.lineBetween(532, baseY - 20, 592, baseY - 20);
    g.lineStyle(2, 0x4a4a52, 1);
    for (let cx = 534; cx <= 590; cx += 8) {
      g.lineBetween(cx, baseY - 2, cx, baseY);
    }
    // fence stretching to the left edge
    g.fillStyle(0x8a7a5a, 1);
    for (const px of [30, 100, 170]) {
      g.fillRect(px, baseY - 18, 4, 18);
    }
    g.fillRect(30, baseY - 14, 144, 3);
    g.fillRect(30, baseY - 7, 144, 3);
    // spare tyre half-buried in the dust
    g.fillStyle(0x2e2e34, 1);
    g.fillCircle(820, baseY - 4, 12);
    g.fillStyle(0xb06a48, 1); // dust covering the bottom half
    g.fillRect(804, baseY - 2, 32, 6);
    g.fillStyle(0x5a5a62, 1);
    g.fillCircle(820, baseY - 4, 5);
  },

  verge(g, w, h) {
    // red dust with stones and dry grass
    g.fillStyle(0xc06a48, 1);
    g.fillRect(0, 0, w, h);
    g.fillStyle(0xa85a3a, 1); // darker dust patches
    g.fillEllipse(30, 32, 34, 12);
    g.fillEllipse(86, 14, 26, 10);
    g.fillStyle(0x8a5a40, 1); // stones
    g.fillCircle(20, 16, 3);
    g.fillCircle(58, 38, 4);
    g.fillCircle(96, 26, 3);
    g.fillStyle(0xd8c070, 1); // dry grass blades
    for (const [gx, gy] of [[12, 24], [46, 12], [74, 40], [106, 34]]) {
      g.fillRect(gx, gy, 2, 7);
      g.fillRect(gx + 3, gy + 2, 2, 5);
    }
  },
};
