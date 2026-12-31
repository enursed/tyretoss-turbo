import { sineTop, hillFill } from './helpers.js';

// Harbour: hazy hills with wind turbines, warehouses / chimneys / gantry
// crane / containers, chain-link fence + drums + tyres, gravel verge.
export const harbour = {
  far(g, w, h) {
    hillFill(g, w, h, 0.5, 0.12, () => 0x9aa8b8);
    // white wind turbines standing on the hill line
    for (const tx of [160, 400, 640, 860]) {
      const baseY = sineTop(tx, w, 0.5, 0.12) * h;
      const hubY = baseY - 46;
      g.lineStyle(4, 0xf2f4f6, 1);
      g.lineBetween(tx, baseY, tx, hubY); // pole
      for (let i = 0; i < 3; i++) {
        const a = -Math.PI / 2 + (i * Math.PI * 2) / 3;
        g.lineBetween(tx, hubY, tx + Math.cos(a) * 20, hubY + Math.sin(a) * 20);
      }
    }
  },

  mid(g, w, h, lights) {
    if (!lights) {
      // warehouse 1 with a roof band and a big door
      g.fillStyle(0x8a94a0, 1);
      g.fillRect(40, h - 110, 200, 110);
      g.fillStyle(0x7a8490, 1);
      g.fillRect(40, h - 118, 200, 8);
      g.fillStyle(0x6a7480, 1);
      g.fillRect(120, h - 60, 44, 60);
      // chimney 1 with flat smoke shapes
      g.fillStyle(0x9a8a7a, 1);
      g.fillRect(272, h - 175, 18, 175);
      g.fillStyle(0xb8bcc4, 0.8);
      g.fillEllipse(292, h - 195, 40, 14);
      g.fillEllipse(306, h - 212, 30, 11);
      // warehouse 2
      g.fillStyle(0x94a0ac, 1);
      g.fillRect(330, h - 90, 170, 90);
      g.fillStyle(0x848f9c, 1);
      g.fillRect(330, h - 97, 170, 7);
      // gantry crane: two legs, beam, cable + hook block
      g.fillStyle(0xc04a3a, 1);
      g.fillRect(540, h - 185, 14, 185);
      g.fillRect(736, h - 185, 14, 185);
      g.fillRect(520, h - 200, 250, 16);
      g.lineStyle(3, 0x444a52, 1);
      g.lineBetween(640, h - 184, 640, h - 120);
      g.fillStyle(0x444a52, 1);
      g.fillRect(632, h - 120, 16, 10);
      // stacked shipping containers in red/blue/green/orange
      const cont = [0xc04a3a, 0x3a6ab0, 0x3a9a5a, 0xd98a3a];
      [70, 150, 230, 310, 390].forEach((cx, i) => {
        g.fillStyle(cont[i % 4], 1);
        g.fillRect(cx, h - 30, 72, 26);
      });
      [110, 190, 270, 350].forEach((cx, i) => {
        g.fillStyle(cont[(i + 2) % 4], 1);
        g.fillRect(cx, h - 56, 72, 26);
      });
      // chimney 2 with smoke
      g.fillStyle(0x9a8a7a, 1);
      g.fillRect(800, h - 155, 18, 155);
      g.fillStyle(0xb8bcc4, 0.8);
      g.fillEllipse(820, h - 172, 36, 12);
      // small office
      g.fillStyle(0xa8b0ba, 1);
      g.fillRect(850, h - 75, 90, 75);
      g.fillStyle(0x6a7480, 1);
      g.fillRect(884, h - 40, 26, 40); // door
      // windows, lit at night
      g.fillStyle(0x8a7a50, 1);
      for (const [wx, wy] of [[60, 90], [84, 90], [862, 60], [886, 60]]) g.fillRect(wx + 1, h - wy + 1, 10, 12);
    }
    if (lights) {
      // red crane lights on the beam ends
      g.fillStyle(0xff4040, 1);
      g.fillCircle(527, h - 206, 5);
      g.fillCircle(763, h - 206, 5);
      // a few lit windows on the warehouses and the office
      g.fillStyle(0xffd86b, 1);
      g.fillRect(60, h - 90, 12, 14);
      g.fillRect(84, h - 90, 12, 14);
      g.fillRect(862, h - 60, 12, 14);
      g.fillRect(886, h - 60, 12, 14);
    }
  },

  near(g, w, h, lights) {
    if (lights) return; // no glow at the harbour roadside
    // chain-link fence: posts every 80 px (divides 960 -> seamless) with
    // thin crossing wires and a top rail across the full width
    g.lineStyle(2, 0x8a94a0, 1);
    for (let fx = 0; fx <= w; fx += 80) g.lineBetween(fx, h - 60, fx, h);
    g.lineStyle(1.5, 0x9aa4b0, 0.9);
    for (let fx = 0; fx < w; fx += 80) {
      g.lineBetween(fx, h - 60, fx + 80, h);
      g.lineBetween(fx, h, fx + 80, h - 60);
    }
    g.lineStyle(2, 0x8a94a0, 1);
    g.lineBetween(0, h - 60, w, h - 60);
    // pallets
    g.fillStyle(0x9a7a4a, 1);
    g.fillRect(120, h - 18, 70, 8);
    g.fillRect(120, h - 8, 70, 8);
    g.fillRect(126, h - 26, 10, 8);
    g.fillRect(174, h - 26, 10, 8);
    // tyre stack
    for (const ty of [h - 12, h - 30, h - 48]) {
      g.fillStyle(0x2e2e34, 1);
      g.fillEllipse(260, ty, 56, 20);
      g.fillStyle(0x55565e, 1);
      g.fillEllipse(260, ty, 24, 9);
    }
    // oil drums
    g.fillStyle(0x3a6ab0, 1);
    g.fillRect(330, h - 44, 30, 44);
    g.fillStyle(0x2e548a, 1);
    g.fillRect(330, h - 34, 30, 5);
    g.fillRect(330, h - 18, 30, 5);
    g.fillStyle(0xc04a3a, 1);
    g.fillRect(372, h - 44, 30, 44);
    g.fillStyle(0x8a3a2e, 1);
    g.fillRect(372, h - 34, 30, 5);
    g.fillRect(372, h - 18, 30, 5);
    // bollards
    for (const bx of [560, 640, 720]) {
      g.fillStyle(0x444a52, 1);
      g.fillRect(bx - 7, h - 34, 14, 34);
      g.fillCircle(bx, h - 34, 7);
    }
    // wooden crate with cross bracing
    g.fillStyle(0xb08a5a, 1);
    g.fillRect(820, h - 40, 44, 40);
    g.lineStyle(2, 0x8a6b45, 1);
    g.strokeRect(820, h - 40, 44, 40);
    g.lineBetween(820, h - 40, 864, h);
    g.lineBetween(864, h - 40, 820, h);
  },

  verge(g, w, h) {
    // grey gravel with speckles and a few weeds
    g.fillStyle(0x9a9a94, 1);
    g.fillRect(0, 0, w, h);
    g.fillStyle(0x8a8a84, 1);
    g.fillRect(12, 14, 7, 5);
    g.fillRect(44, 30, 9, 5);
    g.fillRect(78, 10, 6, 5);
    g.fillRect(100, 34, 8, 5);
    g.fillRect(30, 40, 6, 4);
    g.fillRect(62, 22, 5, 4);
    g.lineStyle(2, 0x5a8a4a, 1);
    g.lineBetween(24, h, 22, h - 12);
    g.lineBetween(24, h, 28, h - 10);
    g.lineBetween(88, h, 86, h - 14);
    g.lineBetween(88, h, 92, h - 9);
  },
};
