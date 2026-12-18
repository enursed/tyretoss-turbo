import { OUTLINE, hillFill, cherryTree, stoneLantern } from './helpers.js';

// Kirschblütental: a cone volcano with a snow cap between misty blue hills,
// a five-storey pagoda, a red torii with a curved top beam, cherry trees in
// blossom, a red arched bridge over a pond, houses with grey tiled roofs and
// a stone lantern; paper lanterns and windows glow at night; blossom bushes,
// a red lantern string on posts, a bamboo fence, a stone lantern and a
// vending machine roadside; moss green verge with pink petals.
export const japan = {
  far(g, w, h) {
    // misty blue hills behind (full-width sine hills -> seamless)
    hillFill(g, w, h, 0.62, 0.12, (x) => (Math.sin(x * 0.007) > 0 ? 0x9ab8d0 : 0x8fb0c8));
    // cone volcano with a snow cap, standing between the hills
    const vx = 620;
    const vBase = h * 0.66;
    g.fillStyle(0x7a90b0, 1);
    g.fillTriangle(vx - 190, vBase, vx + 190, vBase, vx, vBase - 200);
    g.fillStyle(0x8aa2c0, 1); // sunlit left slope
    g.fillTriangle(vx - 190, vBase, vx - 60, vBase, vx, vBase - 200);
    g.fillStyle(0xf4f7f9, 1); // snow cap with drips
    g.fillTriangle(vx - 47, vBase - 150, vx + 47, vBase - 150, vx, vBase - 200);
    g.fillTriangle(vx - 47, vBase - 150, vx - 24, vBase - 150, vx - 36, vBase - 138);
    g.fillTriangle(vx + 47, vBase - 150, vx + 24, vBase - 150, vx + 36, vBase - 138);
    // darker hills in front
    hillFill(g, w, h, 0.78, 0.1, (x) => (Math.sin(x * 0.009 + 1.7) > 0 ? 0x7a98b8 : 0x7090b0));
  },

  mid(g, w, h, lights) {
    const baseY = h - 24;
    if (!lights) {
      // five-storey pagoda: shrinking red storeys under dark roofs
      let pw = 84;
      let py = baseY;
      for (let i = 0; i < 5; i++) {
        const bh = 20 - i * 1.5;
        g.fillStyle(0xc03a2b, 1);
        g.fillRect(150 - pw / 2 + 6, py - bh, pw - 12, bh);
        g.fillStyle(0x4a4a52, 1); // roof with a slight upturn
        g.fillRect(150 - pw / 2 - 8, py - bh - 2, pw + 16, 4);
        g.fillTriangle(150 - pw / 2 - 8, py - bh - 2, 150 + pw / 2 + 8, py - bh - 2, 150, py - bh - 12);
        py -= bh + 10;
        pw -= 10;
      }
      g.fillStyle(0x4a4a52, 1); // finial
      g.fillRect(148, py - 16, 4, 16);
      // red torii with an upturned top beam
      g.fillStyle(0xc03a2b, 1);
      g.fillRect(322, baseY - 88, 9, 88);
      g.fillRect(369, baseY - 88, 9, 88);
      g.fillRect(314, baseY - 58, 72, 7); // mid beam
      g.fillRect(344, baseY - 89, 12, 10); // centre strut
      g.fillStyle(0x2e2e34, 1); // top beam, ends lifted
      g.fillRect(304, baseY - 96, 92, 7);
      g.fillTriangle(304, baseY - 96, 304, baseY - 89, 296, baseY - 99);
      g.fillTriangle(396, baseY - 96, 396, baseY - 89, 404, baseY - 99);
      // cherry trees in blossom
      cherryTree(g, 70, baseY, 92);
      cherryTree(g, 470, baseY, 78);
      cherryTree(g, 560, baseY, 62);
      // stone lantern
      stoneLantern(g, 640, baseY, 56, false);
      // pond with a red arched bridge
      g.fillStyle(0x6aa8d8, 1);
      g.fillEllipse(740, baseY - 4, 150, 22);
      g.fillStyle(0x8fc4e8, 1);
      g.fillEllipse(726, baseY - 6, 100, 10);
      g.lineStyle(7, 0xc03a2b, 1); // arched deck
      g.lineBetween(672, baseY - 8, 706, baseY - 32);
      g.lineBetween(706, baseY - 32, 774, baseY - 32);
      g.lineBetween(774, baseY - 32, 808, baseY - 8);
      g.lineStyle(3, 0x8a2a20, 1); // railings
      g.lineBetween(676, baseY - 16, 706, baseY - 40);
      g.lineBetween(706, baseY - 40, 774, baseY - 40);
      g.lineBetween(774, baseY - 40, 804, baseY - 16);
      for (const rx of [690, 720, 760, 790]) {
        // railing posts
        g.lineBetween(rx, baseY - 32, rx, baseY - 44);
      }
      // two houses with grey tiled roofs
      for (const [hx, hw] of [[840, 76], [910, 56]]) {
        g.fillStyle(0xe8dcc0, 1);
        g.fillRect(hx - hw / 2, baseY - 40, hw, 40);
        g.fillStyle(0x6a7a8a, 1); // tiled roof
        g.fillTriangle(hx - hw / 2 - 8, baseY - 38, hx + hw / 2 + 8, baseY - 38, hx, baseY - 62);
        g.fillStyle(0x556270, 1); // ridge
        g.fillRect(hx - hw / 2 - 8, baseY - 40, hw + 16, 3);
        g.fillStyle(0x8a7a50, 1); // dim windows
        g.fillRect(hx - hw / 2 + 8, baseY - 30, 10, 9);
        g.fillRect(hx + hw / 2 - 18, baseY - 30, 10, 9);
        g.fillStyle(0x4a3a28, 1); // door
        g.fillRect(hx - 7, baseY - 18, 14, 18);
      }
    } else {
      // lights mode: only lanterns and windows
      g.fillStyle(0xff8a50, 1); // paper lanterns hanging at the torii
      g.fillCircle(330, baseY - 70, 6);
      g.fillCircle(370, baseY - 70, 6);
      g.fillStyle(0xff8a50, 1); // lanterns by the bridge
      g.fillCircle(688, baseY - 46, 5);
      g.fillCircle(792, baseY - 46, 5);
      g.fillStyle(0xffd86b, 1); // pagoda windows
      g.fillRect(142, baseY - 74, 8, 9);
      g.fillRect(152, baseY - 104, 8, 9);
      g.fillRect(146, baseY - 132, 7, 8);
      for (const [hx, hw] of [[840, 76], [910, 56]]) {
        g.fillRect(hx - hw / 2 + 7, baseY - 31, 12, 11);
        g.fillRect(hx + hw / 2 - 19, baseY - 31, 12, 11);
      }
    }
  },

  near(g, w, h, lights) {
    const baseY = h - 8;
    if (lights) {
      // lights mode: only the lantern string and the vending machine panel
      g.fillStyle(0xff8a50, 1);
      for (const [lx, ly] of [[255, baseY - 52], [300, baseY - 46], [345, baseY - 52]]) {
        g.fillCircle(lx, ly, 7);
      }
      g.fillStyle(0xfff2b0, 1);
      g.fillRect(52, baseY - 46, 22, 20);
      return;
    }
    // vending machine: red box with a lit display panel
    g.fillStyle(0xc03a2b, 1);
    g.fillRect(48, baseY - 54, 30, 54);
    g.lineStyle(2, OUTLINE, 1);
    g.strokeRect(48, baseY - 54, 30, 54);
    g.fillStyle(0xa02a20, 1);
    g.fillRect(70, baseY - 54, 8, 54);
    g.fillStyle(0xf4f7f9, 1); // display panel
    g.fillRect(52, baseY - 46, 22, 20);
    g.fillStyle(0x3a3a42, 1); // slots
    g.fillRect(54, baseY - 20, 18, 5);
    g.fillRect(54, baseY - 12, 18, 4);
    // blossom bushes
    for (const [bx, bs] of [[120, 30], [500, 24], [860, 28]]) {
      g.fillStyle(0xe890b0, 1);
      g.fillCircle(bx, baseY - bs * 0.5, bs * 0.7);
      g.fillCircle(bx - bs * 0.55, baseY - bs * 0.3, bs * 0.5);
      g.fillCircle(bx + bs * 0.55, baseY - bs * 0.32, bs * 0.52);
      g.fillStyle(0xf8bcd0, 1);
      g.fillCircle(bx - bs * 0.2, baseY - bs * 0.7, bs * 0.35);
    }
    // red lantern string on two posts
    g.fillStyle(0x4a3a28, 1);
    g.fillRect(237, baseY - 62, 5, 62);
    g.fillRect(363, baseY - 62, 5, 62);
    g.lineStyle(2, 0x4a3a28, 1); // sagging string
    g.lineBetween(240, baseY - 58, 300, baseY - 50);
    g.lineBetween(300, baseY - 50, 365, baseY - 58);
    g.fillStyle(0xd93a2b, 1); // paper lanterns
    for (const [lx, ly] of [[255, baseY - 52], [300, baseY - 46], [345, baseY - 52]]) {
      g.fillEllipse(lx, ly, 13, 15);
      g.fillStyle(0x8a2a20, 1);
      g.fillRect(lx - 3, ly - 9, 6, 2);
      g.fillRect(lx - 3, ly + 7, 6, 2);
      g.fillStyle(0xd93a2b, 1);
    }
    // bamboo fence: poles with nodes between two rails
    for (let bx = 560; bx <= 800; bx += 20) {
      g.fillStyle(0xb8c070, 1);
      g.fillRect(bx, baseY - 42, 8, 42);
      g.fillStyle(0x8a9a4a, 1); // nodes
      g.fillRect(bx, baseY - 30, 8, 2);
      g.fillRect(bx, baseY - 16, 8, 2);
    }
    g.fillStyle(0x9aa85a, 1); // rails
    g.fillRect(556, baseY - 36, 252, 4);
    g.fillRect(556, baseY - 14, 252, 4);
    // stone lantern
    stoneLantern(g, 920, baseY, 62, false);
  },

  verge(g, w, h) {
    // moss green with pink petals
    g.fillStyle(0x7a9a5a, 1);
    g.fillRect(0, 0, w, h);
    g.fillStyle(0x6a8a4a, 1); // moss patches
    g.fillEllipse(26, 30, 30, 10);
    g.fillEllipse(84, 16, 26, 9);
    g.fillStyle(0xf0a0b8, 1); // fallen petals
    for (const [px, py] of [[16, 12], [44, 38], [66, 22], [98, 34], [110, 10], [80, 42]]) {
      g.fillCircle(px, py, 2);
    }
    g.fillStyle(0x8aaa6a, 1); // light grass flecks
    g.fillRect(34, 20, 2, 6);
    g.fillRect(58, 40, 2, 5);
    g.fillRect(104, 26, 2, 6);
  },
};