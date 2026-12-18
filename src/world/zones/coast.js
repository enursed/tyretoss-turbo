import { palm } from './helpers.js';

// Coast: sea band + island + sailboat far away, lighthouse / beach huts /
// palms / pier in the mid layer, palms / umbrellas / dune grass / lifebuoy
// stand roadside, sandy verge.
export const coast = {
  far(g, w, h) {
    // sea band across the FULL width (seamless), two blue tones + light line
    g.fillStyle(0x3a7ab0, 1);
    g.fillRect(0, h * 0.55, w, h * 0.45);
    g.fillStyle(0x4a8ac0, 1);
    g.fillRect(0, h * 0.62, w, h * 0.12);
    g.fillStyle(0x7ab0d8, 1);
    g.fillRect(0, h * 0.55, w, 4); // horizon light line
    // distant island: two rounded humps
    g.fillStyle(0x5a7a6a, 1);
    g.fillEllipse(200, h * 0.55, 150, 46);
    g.fillEllipse(260, h * 0.55, 90, 30);
    // small sailboat: hull + two triangles
    g.fillStyle(0xf2f4f6, 1);
    g.fillTriangle(660, h * 0.55, 660, h * 0.55 - 34, 686, h * 0.55);
    g.fillTriangle(654, h * 0.55, 654, h * 0.55 - 24, 636, h * 0.55);
    g.fillStyle(0x8a5a3a, 1);
    g.fillRect(648, h * 0.55, 44, 7);
  },

  mid(g, w, h, lights) {
    if (!lights) {
      // lighthouse: red/white striped tower, gallery, lamp room
      g.fillStyle(0xf2f4f6, 1);
      g.fillRect(70, h - 190, 46, 48);
      g.fillStyle(0xd93a2b, 1);
      g.fillRect(70, h - 142, 46, 48);
      g.fillStyle(0xf2f4f6, 1);
      g.fillRect(70, h - 94, 46, 47);
      g.fillStyle(0xd93a2b, 1);
      g.fillRect(70, h - 47, 46, 47);
      g.fillStyle(0x444a52, 1);
      g.fillRect(62, h - 198, 62, 10); // gallery
      g.fillRect(80, h - 226, 26, 28); // lamp room
      g.fillTriangle(76, h - 226, 110, h - 226, 93, h - 244); // roof
      // beach huts in pastel colours with doors and windows
      const huts = [
        [180, 0xe8a0a0],
        [280, 0xa0c8e8],
        [380, 0xe8d8a0],
      ];
      for (const [hx, col] of huts) {
        g.fillStyle(col, 1);
        g.fillRect(hx, h - 70, 76, 70);
        g.fillStyle(0x8a6b45, 1);
        g.fillTriangle(hx - 8, h - 70, hx + 84, h - 70, hx + 38, h - 104);
        g.fillStyle(0x7a5a3a, 1);
        g.fillRect(hx + 12, h - 44, 20, 44); // door
        g.fillStyle(0x9ab8c8, 1);
        g.fillRect(hx + 46, h - 56, 18, 16); // window
      }
      // palms between the huts
      palm(g, 490, h, 110);
      palm(g, 560, h, 88);
      // wooden pier: deck on posts going right, with a railing
      g.fillStyle(0x9a7a4a, 1);
      g.fillRect(640, h - 60, 320, 10);
      for (let px = 650; px < 960; px += 60) g.fillRect(px, h - 50, 8, 50);
      g.fillStyle(0x8a6b45, 1);
      g.fillRect(640, h - 78, 6, 18);
      g.fillRect(950, h - 78, 6, 18);
      g.fillRect(640, h - 78, 316, 4);
      // small boat hanging at the pier end
      g.fillStyle(0x3a6ab0, 1);
      g.fillEllipse(920, h - 18, 56, 18);
    }
    if (lights) {
      // lighthouse lamp: big warm glow (ADD blend makes it bloom)
      g.fillStyle(0xfff2b0, 1);
      g.fillCircle(93, h - 212, 12);
    }
  },

  near(g, w, h, lights) {
    if (lights) return; // no glow at the coast roadside
    // palms
    palm(g, 80, h, 120);
    palm(g, 620, h, 96);
    // beach umbrellas: pole + striped canopy
    for (const [ux, col] of [[250, 0xd93a2b], [450, 0x3a6ab0]]) {
      g.fillStyle(0x8a6b45, 1);
      g.fillRect(ux - 3, h - 84, 6, 84);
      g.fillStyle(col, 1);
      g.fillTriangle(ux - 46, h - 74, ux + 46, h - 74, ux, h - 108);
      g.fillStyle(0xf2f4f6, 1);
      g.fillTriangle(ux - 16, h - 82, ux + 16, h - 82, ux, h - 108);
    }
    // dune grass tufts
    g.lineStyle(2, 0x8aa85a, 1);
    for (const gx of [530, 730, 860]) {
      g.lineBetween(gx, h, gx - 6, h - 18);
      g.lineBetween(gx, h, gx, h - 22);
      g.lineBetween(gx, h, gx + 6, h - 16);
    }
    // lifebuoy stand: post + orange/white ring
    g.fillStyle(0x8a6b45, 1);
    g.fillRect(776, h - 70, 8, 70);
    g.fillStyle(0xd93a2b, 1);
    g.fillCircle(780, h - 82, 18);
    g.fillStyle(0xf2f4f6, 1);
    g.fillCircle(780, h - 82, 11);
    g.fillStyle(0xd93a2b, 1);
    g.fillCircle(780, h - 82, 5);
  },

  verge(g, w, h) {
    // sand with dune grass tufts
    g.fillStyle(0xe8d8a8, 1);
    g.fillRect(0, 0, w, h);
    g.fillStyle(0xd8c898, 1);
    g.fillRect(20, 26, 8, 4);
    g.fillRect(70, 14, 6, 4);
    g.fillRect(98, 34, 7, 4);
    g.lineStyle(2, 0x8aa85a, 1);
    g.lineBetween(40, h, 36, h - 14);
    g.lineBetween(40, h, 40, h - 18);
    g.lineBetween(40, h, 45, h - 12);
    g.lineBetween(84, h, 80, h - 12);
    g.lineBetween(84, h, 88, h - 16);
  },
};
