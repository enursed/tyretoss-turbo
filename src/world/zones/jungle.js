import { OUTLINE, hillFill, rubberTree, parrot, bananaLeaves, fern, mushroom } from './helpers.js';

// Gummibaum-Dschungel: two layered jungle hill silhouettes with a waterfall
// between the cliffs; huge buttress-root trees, rubber trees with tapping
// cuts and latex cups, lianas, palm/banana leaves and a stepped stone temple
// ruin with vines and torches; toucans on the branches, fireflies at night;
// ferns, giant leaves, mushrooms, a mossy log, a tapir and a frog roadside;
// dark green undergrowth verge with ferns.
export const jungle = {
  far(g, w, h) {
    // Back canopy: rows of tree crowns whose radius and height follow sines
    // with whole periods over the tile, so the edges match (seamless).
    const canopy = (baseFrac, rMin, rVar, step, phase, color, colorHi) => {
      for (let x = 0; x <= w; x += step) {
        const u = (x / w) * Math.PI * 2;
        const r = rMin + rVar * (0.5 + 0.5 * Math.sin(u * 4 + phase));
        const y = h * baseFrac - 18 * Math.sin(u * 3 + phase * 2);
        g.fillStyle(color, 1);
        g.fillCircle(x, y, r);
        g.fillStyle(colorHi, 1);
        g.fillCircle(x - r * 0.25, y - r * 0.3, r * 0.45);
      }
      g.fillStyle(color, 1);
      g.fillRect(0, h * baseFrac, w, h * (1 - baseFrac));
    };
    canopy(0.42, 30, 22, 40, 0.4, 0x3a7a4a, 0x468a56);
    // Waterfall: a rock cliff with water pouring from its top into mist.
    g.fillStyle(0x5a6a5a, 1);
    g.fillRect(560, h * 0.18, 150, h * 0.6);
    g.fillStyle(0x4a5a4a, 1);
    g.fillRect(560, h * 0.18, 34, h * 0.6);
    g.fillRect(676, h * 0.18, 34, h * 0.6);
    g.fillStyle(0x3a7a4a, 1); // jungle on the cliff top
    for (const cx of [560, 590, 620, 650, 680, 710]) g.fillCircle(cx, h * 0.18, 16);
    g.fillStyle(0xd8eef8, 1);
    g.fillRect(604, h * 0.2, 62, h * 0.58);
    g.fillStyle(0xb4dcee, 1); // streaks
    for (const sx of [612, 628, 646, 658]) g.fillRect(sx, h * 0.22, 3, h * 0.54);
    g.fillStyle(0xf2f8fb, 0.9); // mist at the bottom
    g.fillEllipse(635, h * 0.78, 150, 30);
    g.fillEllipse(600, h * 0.74, 70, 20);
    g.fillEllipse(672, h * 0.74, 70, 20);
    // Front canopy, darker and lower.
    canopy(0.7, 26, 18, 48, 2.1, 0x2a5a38, 0x336a42);
  },

  mid(g, w, h, lights) {
    const baseY = h - 24;
    if (!lights) {
      // Canopy groups along the top with trunks below and lianas hanging
      // from the crowns. Crowns crossing a tile edge are drawn on both sides
      // (seamless). Gaps between the groups let the far waterfall show.
      const crown = (x, y, r, color) => {
        g.fillStyle(color, 1);
        for (const dx of [0, -w, w]) {
          if (x + dx + r > 0 && x + dx - r < w) g.fillCircle(x + dx, y, r);
        }
      };
      const groups = [[0, 150], [420, 230], [760, 180]]; // [x start, width]
      for (const [gx, gw] of groups) {
        for (let x = gx; x <= gx + gw; x += 36) {
          const y = baseY - 168 + ((x * 7) % 23);
          crown(x, y, 40 + ((x * 13) % 14), 0x255a32);
        }
        for (let x = gx + 18; x <= gx + gw; x += 72) {
          g.fillStyle(0x4a3c2a, 1);
          g.fillRect(x - 7, baseY - 150, 14, 150);
          g.lineStyle(3, 0x3a6a3a, 1); // liana: a sagging curve of short segments
          const x0 = x + 12;
          const len = 70 + ((x * 11) % 50);
          for (let i = 0; i < 8; i++) {
            const t0 = i / 8;
            const t1 = (i + 1) / 8;
            g.lineBetween(
              x0 + Math.sin(t0 * Math.PI) * 10, baseY - 140 + t0 * len,
              x0 + Math.sin(t1 * Math.PI) * 10, baseY - 140 + t1 * len
            );
          }
        }
        for (let x = gx; x <= gx + gw; x += 36) {
          crown(x + 10, baseY - 182 + ((x * 5) % 19), 22, 0x34753f); // highlights
        }
      }
      // huge buttress-root tree on the left
      g.fillStyle(0x5a4a34, 1);
      g.fillRect(96, baseY - 120, 22, 120);
      g.fillStyle(0x4a3c2a, 1);
      g.fillTriangle(96, baseY, 66, baseY, 96, baseY - 40); // buttress roots
      g.fillTriangle(118, baseY, 148, baseY, 118, baseY - 40);
      g.fillStyle(0x2f6a38, 1); // canopy
      g.fillCircle(107, baseY - 140, 46);
      g.fillCircle(70, baseY - 120, 32);
      g.fillCircle(148, baseY - 124, 30);
      g.fillStyle(0x3f8a48, 1);
      g.fillCircle(92, baseY - 152, 26);
      // stepped stone temple ruin with vines
      for (let i = 0; i < 4; i++) {
        const tw = 130 - i * 26;
        g.fillStyle(i % 2 ? 0x8a8a80 : 0x7a7a70, 1);
        g.fillRect(330 - tw / 2, baseY - 18 - i * 18, tw, 18);
      }
      g.fillStyle(0x3a3a34, 1); // dark doorway
      g.fillRect(322, baseY - 26, 16, 26);
      g.lineStyle(3, 0x4a8a4a, 1); // vines hanging down
      g.lineBetween(286, baseY - 18, 280, baseY - 54);
      g.lineBetween(374, baseY - 18, 380, baseY - 60);
      g.lineBetween(330, baseY - 54, 326, baseY - 84);
      // rubber trees with tapping cuts and latex cups
      rubberTree(g, 500, baseY, 96);
      rubberTree(g, 575, baseY, 80);
      // more parrots in the canopy
      parrot(g, 470, baseY - 150, 24, 0xd93a2b);
      parrot(g, 600, baseY - 132, 22, 0x3a6ab0);
      parrot(g, 830, baseY - 160, 24, 0xf2c230);
      // palm/banana leaves at the right edge
      bananaLeaves(g, 900, baseY, 90, 0x3f8a48);
      bananaLeaves(g, 940, baseY, 70, 0x2f6a38);
      // toucan perched on the branch of the buttress tree
      parrot(g, 160, baseY - 96, 26, 0x23262c);
    } else {
      // lights mode: only the temple torches and the fireflies
      g.fillStyle(0xffa040, 1); // torch flames
      g.fillCircle(262, baseY - 60, 6);
      g.fillTriangle(256, baseY - 56, 268, baseY - 56, 262, baseY - 72);
      g.fillCircle(398, baseY - 60, 6);
      g.fillTriangle(392, baseY - 56, 404, baseY - 56, 398, baseY - 72);
      g.fillStyle(0x6b4a2b, 1); // torch posts
      g.fillRect(260, baseY - 56, 4, 56);
      g.fillRect(396, baseY - 56, 4, 56);
      g.fillStyle(0xf2e2a0, 1); // fireflies
      for (const [fx, fy] of [[120, 90], [220, 150], [450, 70], [560, 130], [700, 100], [820, 160], [900, 80]]) {
        g.fillCircle(fx, fy, 2.5);
      }
    }
  },

  near(g, w, h, lights) {
    const baseY = h - 8;
    if (lights) {
      // lights mode: only fireflies
      g.fillStyle(0xf2e2a0, 1);
      for (const [fx, fy] of [[60, 40], [180, 70], [330, 30], [470, 60], [610, 36], [760, 66], [880, 44]]) {
        g.fillCircle(fx, fy, 3);
      }
      return;
    }
    // giant leaves on the left
    bananaLeaves(g, 40, baseY, 80, 0x2f6a38);
    bananaLeaves(g, 20, baseY, 60, 0x3f8a48);
    // ferns
    fern(g, 130, baseY, 44, 0x3a8a48);
    fern(g, 700, baseY, 38, 0x2f6a38);
    fern(g, 930, baseY, 46, 0x3a8a48);
    // mushrooms
    mushroom(g, 210, baseY, 30);
    mushroom(g, 236, baseY, 20);
    // mossy log with a frog sitting on it
    g.fillStyle(0x5a4a34, 1);
    g.fillRect(330, baseY - 18, 110, 18);
    g.lineStyle(2, OUTLINE, 1);
    g.strokeRect(330, baseY - 18, 110, 18);
    g.fillStyle(0x4a8a4a, 1); // moss
    g.fillRect(330, baseY - 20, 110, 5);
    g.fillStyle(0x3a3a34, 1); // log end
    g.fillEllipse(440, baseY - 9, 12, 18);
    g.fillStyle(0x5aa848, 1); // frog
    g.fillEllipse(360, baseY - 26, 22, 12);
    g.fillCircle(352, baseY - 32, 4);
    g.fillCircle(366, baseY - 32, 4);
    g.fillStyle(0x23262c, 1);
    g.fillCircle(352, baseY - 33, 1.5);
    g.fillCircle(366, baseY - 33, 1.5);
    // tapir: dark body, white side bands, short trunk-snout
    g.fillStyle(0x3a3a42, 1); // legs
    for (const lx of [-0.28, -0.14, 0.12, 0.26]) {
      g.fillRect(560 + lx * 90, baseY - 22, 7, 22);
    }
    g.fillStyle(0x4a4a52, 1);
    g.fillEllipse(560, baseY - 34, 90, 40); // body
    g.fillEllipse(612, baseY - 46, 34, 24); // head
    g.lineStyle(8, 0x4a4a52, 1); // trunk-snout
    g.lineBetween(626, baseY - 42, 636, baseY - 30);
    g.fillStyle(0xe8e4da, 1); // side bands
    g.fillTriangle(540, baseY - 52, 552, baseY - 52, 546, baseY - 16);
    g.fillTriangle(572, baseY - 54, 584, baseY - 54, 578, baseY - 16);
    g.fillStyle(0x23262c, 1); // eye + ear
    g.fillCircle(610, baseY - 52, 2);
    g.fillEllipse(600, baseY - 60, 8, 8);
    // lianas hanging in from the top
    g.lineStyle(3, 0x3a6a3a, 1);
    g.lineBetween(480, 0, 476, baseY - 60);
    g.lineBetween(830, 0, 834, baseY - 48);
  },

  verge(g, w, h) {
    // dark green undergrowth with ferns
    g.fillStyle(0x2f5a38, 1);
    g.fillRect(0, 0, w, h);
    g.fillStyle(0x255232, 1); // darker patches
    g.fillEllipse(28, 30, 32, 12);
    g.fillEllipse(88, 14, 28, 10);
    fern(g, 40, h, 22, 0x3a8a48);
    fern(g, 96, h, 18, 0x4a9a58);
    g.fillStyle(0x4a8a4a, 1); // light leaf flecks
    g.fillCircle(20, 12, 3);
    g.fillCircle(64, 36, 3);
    g.fillCircle(108, 22, 3);
  },
};
