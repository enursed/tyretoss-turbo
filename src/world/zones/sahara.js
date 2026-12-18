import { OUTLINE, hillFill, palm, camel, pyramid } from './helpers.js';

// Pyramidental (Egypt): two-tone dunes far away, three pyramids, an obelisk,
// an oasis with palms and a striped Bedouin tent plus a camel caravan;
// small palms, rocks, clay pots, a camel warning sign and a market stall
// roadside; sand verge.
export const sahara = {
  far(g, w, h) {
    // two dune tones, full-width sine hills -> seamless
    hillFill(g, w, h, 0.6, 0.1, (x) => (Math.sin(x * 0.008) > 0 ? 0xe8c27a : 0xe0b870));
    hillFill(g, w, h, 0.74, 0.08, (x) => (Math.sin(x * 0.011 + 2) > 0 ? 0xd8b068 : 0xcfa860));
  },

  mid(g, w, h, lights) {
    const baseY = h - 24;
    if (!lights) {
      // three pyramids of different sizes
      pyramid(g, 120, baseY, 170);
      pyramid(g, 330, baseY, 120);
      pyramid(g, 480, baseY, 80);
      // obelisk: tapered shaft + pyramidion
      g.fillStyle(0xc49a52, 1);
      g.fillRect(586, baseY - 96, 22, 96);
      g.fillTriangle(586, baseY - 96, 608, baseY - 96, 597, baseY - 116);
      g.fillStyle(0xe8c27a, 1); // lit edge
      g.fillRect(586, baseY - 96, 7, 96);
      g.fillTriangle(586, baseY - 96, 593, baseY - 96, 597, baseY - 116);
      // oasis pond + palms
      g.fillStyle(0x5a9ad0, 1);
      g.fillEllipse(730, baseY - 4, 150, 20);
      g.fillStyle(0x7ab8e0, 1);
      g.fillEllipse(720, baseY - 6, 100, 10);
      palm(g, 668, baseY - 6, 96);
      palm(g, 786, baseY - 6, 78);
      palm(g, 736, baseY - 10, 62);
      // Bedouin tent: striped canvas triangle + dark entrance
      g.fillStyle(0xe8dcc0, 1);
      g.fillTriangle(850, baseY, 990, baseY, 920, baseY - 62);
      g.fillStyle(0xc04a3a, 1); // stripes
      g.fillTriangle(872, baseY, 894, baseY, 920, baseY - 52);
      g.fillTriangle(922, baseY, 944, baseY, 920, baseY - 52);
      g.fillStyle(0x3a2e24, 1); // entrance
      g.fillEllipse(920, baseY, 26, 30);
      // camel caravan of three, rider on the first
      camel(g, 170, baseY, 58, true);
      camel(g, 240, baseY, 52, false);
      camel(g, 300, baseY, 46, false);
    } else {
      // lights mode: only the tent lantern and the two oasis torches
      g.fillStyle(0xffa040, 1);
      g.fillCircle(920, baseY - 24, 5); // lantern in the tent entrance
      g.fillStyle(0x6a5232, 1); // torch poles
      g.fillRect(688, baseY - 40, 4, 40);
      g.fillRect(772, baseY - 40, 4, 40);
      g.fillStyle(0xffa040, 1);
      g.fillCircle(690, baseY - 44, 6);
      g.fillCircle(774, baseY - 44, 6);
    }
  },

  near(g, w, h, lights) {
    if (lights) return; // no glow at the desert roadside
    const baseY = h - 8;
    // small palms
    palm(g, 90, baseY, 52);
    palm(g, 620, baseY, 44);
    // rocks of two sizes
    g.fillStyle(0xb09a7a, 1);
    g.fillEllipse(200, baseY - 8, 54, 22);
    g.fillStyle(0x9a8a6a, 1);
    g.fillEllipse(240, baseY - 5, 32, 14);
    g.fillStyle(0xb09a7a, 1);
    g.fillEllipse(770, baseY - 6, 44, 18);
    // clay pots: rounded bodies with a rim
    for (const [px, s] of [[330, 20], [362, 15]]) {
      g.fillStyle(0xb86a3a, 1);
      g.fillEllipse(px, baseY - s * 0.6, s, s * 1.2);
      g.fillStyle(0x9a5530, 1);
      g.fillRect(px - s * 0.35, baseY - s * 1.25, s * 0.7, s * 0.25);
    }
    // camel warning sign: triangle board on a pole
    g.fillStyle(0x6a5232, 1);
    g.fillRect(472, baseY - 66, 6, 66);
    g.fillStyle(0xf2c230, 1);
    g.fillTriangle(450, baseY - 40, 500, baseY - 40, 475, baseY - 78);
    g.lineStyle(2, OUTLINE, 1);
    g.strokeTriangle(450, baseY - 40, 500, baseY - 40, 475, baseY - 78);
    g.fillStyle(0x2e2e34, 1); // little camel silhouette inside
    g.fillEllipse(475, baseY - 52, 16, 8);
    g.fillRect(480, baseY - 60, 4, 10);
    g.fillRect(468, baseY - 50, 3, 8);
    g.fillRect(481, baseY - 50, 3, 8);
    // market stall: striped awning over a table with goods
    g.fillStyle(0x8a6b45, 1);
    g.fillRect(850, baseY - 44, 6, 44);
    g.fillRect(934, baseY - 44, 6, 44);
    g.fillStyle(0xe8dcc0, 1);
    g.fillRect(846, baseY - 30, 98, 10); // table
    for (let sx = 840; sx < 946; sx += 18) {
      g.fillStyle((sx / 18) % 2 < 1 ? 0xd93a2b : 0xe8dcc0, 1);
      g.fillRect(sx, baseY - 62, 18, 12);
    }
    g.fillStyle(0xf2c230, 1); // fruit on the table
    g.fillCircle(866, baseY - 35, 5);
    g.fillCircle(880, baseY - 35, 5);
    g.fillStyle(0x7a9a3a, 1);
    g.fillCircle(908, baseY - 35, 5);
    g.fillCircle(922, baseY - 35, 5);
  },

  verge(g, w, h) {
    // rippled sand with pebbles
    g.fillStyle(0xe0c88a, 1);
    g.fillRect(0, 0, w, h);
    g.fillStyle(0xcdb276, 1);
    g.fillRect(10, 14, 26, 3);
    g.fillRect(54, 26, 22, 3);
    g.fillRect(88, 10, 20, 3);
    g.fillStyle(0xb89a60, 1);
    g.fillRect(30, 36, 5, 3);
    g.fillRect(74, 38, 5, 3);
    g.fillRect(104, 30, 4, 3);
  },
};
