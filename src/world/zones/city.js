import { OUTLINE, hillFill, windows, lampPost, parcel, roundTree } from './helpers.js';

// Felgenhausen (start of the trip): soft hills, a German small town with
// half-timbered houses, a church with spire and clock, a stepped-gable town
// hall, pastel apartment blocks and the tyre shop; linden trees, an old lamp,
// a German bus stop, bench, hedge and garden fence; green grass verge.
export const city = {
  far(g, w, h) {
    hillFill(g, w, h, 0.48, 0.15, () => 0x9cc3a8);
    hillFill(g, w, h, 0.66, 0.1, () => 0x8ab694);
  },

  mid(g, w, h, lights) {
    const baseY = h - 24;
    // half-timbered house: cream walls, brown beams, gable roof
    const halfTimber = (bx, bw, bh) => {
      const top = baseY - bh;
      g.fillStyle(0xf0e6cf, 1);
      g.fillRect(bx, top, bw, bh);
      g.fillStyle(0xb0503a, 1);
      g.fillTriangle(bx - 6, top, bx + bw + 6, top, bx + bw / 2, top - 32);
      g.fillStyle(0x7a5a3a, 1); // beams
      g.fillRect(bx, top, 5, bh);
      g.fillRect(bx + bw - 5, top, 5, bh);
      g.fillRect(bx + bw / 2 - 2, top, 5, bh);
      g.fillRect(bx, top, bw, 5);
      g.fillRect(bx, top + bh / 2 - 2, bw, 5);
      g.lineStyle(4, 0x7a5a3a, 1);
      g.lineBetween(bx + 5, top + bh / 2, bx + bw / 2 - 2, top + 5);
      g.lineBetween(bx + bw - 5, top + bh / 2, bx + bw / 2 + 2, top + 5);
      // two windows
      for (const wx of [bx + bw * 0.18, bx + bw * 0.6]) {
        g.fillStyle(lights ? 0xffd86b : 0x8a7a50, 1);
        g.fillRect(wx, top + 14, 14, 16);
      }
      g.fillStyle(0x6a4a2e, 1); // door
      g.fillRect(bx + bw / 2 - 9, baseY - 26, 18, 26);
    };

    if (!lights) {
      halfTimber(14, 104, 88); // house 1
      halfTimber(746, 96, 82); // house 2

      // pastel apartment blocks with flat roof bands
      const blocks = [
        [136, 84, 164, 0xa8c8e0], // blue
        [386, 76, 138, 0xe8b8a0], // pink
        [860, 84, 120, 0xe8d8a0], // yellow
      ];
      for (const [bx, bw, bh, col] of blocks) {
        g.fillStyle(col, 1);
        g.fillRect(bx, baseY - bh, bw, bh);
        g.fillStyle(0x8a94a0, 1);
        g.fillRect(bx - 3, baseY - bh - 7, bw + 6, 7);
        windows(g, bx, baseY - bh, bw, bh, false);
      }

      // church: nave + tower with spire and a clock
      g.fillStyle(0xc8ccd4, 1);
      g.fillRect(238, baseY - 66, 84, 66);
      g.fillStyle(0x6a7a8a, 1);
      g.fillTriangle(232, baseY - 66, 328, baseY - 66, 280, baseY - 92);
      g.fillStyle(0xb8bcc4, 1);
      g.fillRect(326, baseY - 140, 42, 140);
      g.fillStyle(0x5a6a7a, 1);
      g.fillTriangle(322, baseY - 140, 372, baseY - 140, 347, baseY - 186);
      g.lineStyle(3, 0x444a52, 1); // cross on top
      g.lineBetween(347, baseY - 186, 347, baseY - 198);
      g.lineBetween(341, baseY - 192, 353, baseY - 192);
      g.fillStyle(0xf2f4f6, 1); // clock face
      g.fillCircle(347, baseY - 118, 11);
      g.lineStyle(2, 0x2e2e34, 1);
      g.lineBetween(347, baseY - 118, 347, baseY - 126);
      g.lineBetween(347, baseY - 118, 353, baseY - 115);

      g.fillStyle(0x8a7a50, 1); // church window
      g.fillRect(339, baseY - 69, 16, 20);

      // town hall with a stepped gable
      g.fillStyle(0xc86a4a, 1);
      g.fillRect(480, baseY - 80, 112, 80);
      g.fillRect(492, baseY - 94, 88, 14);
      g.fillRect(504, baseY - 108, 64, 14);
      g.fillRect(516, baseY - 122, 40, 14);
      g.fillStyle(0x8a4a34, 1); // darker gable edge
      g.fillRect(492, baseY - 94, 88, 4);
      g.fillRect(504, baseY - 108, 64, 4);
      g.fillRect(516, baseY - 122, 40, 4);
      g.fillStyle(0x5a3a2e, 1); // arched door
      g.fillRect(524, baseY - 34, 24, 34);
      g.fillCircle(536, baseY - 34, 12);
      g.fillStyle(0xf2f4f6, 1); // round window
      g.fillCircle(536, baseY - 62, 8);

      // tyre shop: red board with the white tyre sign (like the old cityTile)
      g.fillStyle(0xe8e0d0, 1);
      g.fillRect(610, baseY - 84, 118, 84);
      g.fillStyle(0xb8b0a0, 1);
      g.fillRect(606, baseY - 90, 126, 8);
      g.fillStyle(0x6a7480, 1);
      g.fillRect(640, baseY - 44, 34, 44); // door
      g.fillStyle(0xd93a2b, 1);
      g.fillRect(690, baseY - 74, 34, 22);
      g.lineStyle(3, 0xffffff, 1);
      g.strokeCircle(707, baseY - 63, 6);
      g.fillStyle(lights ? 0xffd86b : 0x8a7a50, 1);
      g.fillRect(616, baseY - 60, 14, 16); // shop window
    } else {
      // lights mode: only the light sources
      for (const [bx, bw, bh] of [[136, 84, 164], [386, 76, 138], [860, 84, 120]]) {
        windows(g, bx, baseY - bh, bw, bh, true);
      }
      g.fillStyle(0xffd86b, 1); // half-timber windows
      g.fillRect(14 + 104 * 0.18, baseY - 88 + 14, 16, 18);
      g.fillRect(14 + 104 * 0.6, baseY - 88 + 14, 16, 18);
      g.fillRect(746 + 96 * 0.18, baseY - 82 + 14, 16, 18);
      g.fillRect(746 + 96 * 0.6, baseY - 82 + 14, 16, 18);
      g.fillRect(338, baseY - 70, 18, 22); // church window
      g.fillRect(616, baseY - 60, 16, 18); // tyre shop window
      g.fillCircle(536, baseY - 62, 9); // town hall round window
    }
  },

  near(g, w, h, lights, winter = null) {
    const baseY = h - 8;
    if (lights) {
      lampPost(g, 240, baseY, 92, true); // only the lamp head glows
      return;
    }
    // linden trees (round crowns with an outline)
    for (const [tx, r, trunk] of [[60, 26, 44], [890, 22, 38]]) {
      roundTree(g, tx, baseY, r, trunk, 0x2f7a33, 0x3f9440);
      g.lineStyle(2, OUTLINE, 1);
      g.strokeCircle(tx, baseY - trunk - r, r);
    }
    // old lamp post with a curved bracket
    lampPost(g, 240, baseY, 92, false);
    g.lineStyle(2, OUTLINE, 1);
    g.strokeCircle(240, baseY - 96, 8);
    // German bus stop: yellow circle with a green H (three rects)
    g.fillStyle(0x444a52, 1);
    g.fillRect(378, baseY - 72, 5, 72);
    g.fillStyle(0xf2c230, 1);
    g.fillCircle(380, baseY - 82, 14);
    g.lineStyle(2, OUTLINE, 1);
    g.strokeCircle(380, baseY - 82, 14);
    g.fillStyle(0x2f7a33, 1);
    g.fillRect(373, baseY - 89, 4, 14); // H left bar
    g.fillRect(383, baseY - 89, 4, 14); // H right bar
    g.fillRect(373, baseY - 84, 14, 4); // H middle bar
    // bench
    g.fillStyle(0x9a7a4a, 1);
    g.fillRect(450, baseY - 26, 76, 7); // seat
    g.fillRect(450, baseY - 44, 76, 6); // backrest
    g.fillStyle(0x6a5232, 1);
    g.fillRect(454, baseY - 26, 6, 26);
    g.fillRect(516, baseY - 26, 6, 26);
    g.fillRect(452, baseY - 44, 5, 24);
    g.fillRect(519, baseY - 44, 5, 24);
    g.lineStyle(2, OUTLINE, 1);
    g.strokeRect(450, baseY - 26, 76, 7);
    if (winter === 'gifts') {
      // forgotten at the bus stop
      parcel(g, 408, baseY, 20, 0);
      parcel(g, 430, baseY, 15, 1, true);
      parcel(g, 488, baseY - 26, 16, 3); // on the bench
    }
    // hedge
    g.fillStyle(0x3f8f3d, 1);
    g.fillRoundedRect(560, baseY - 38, 140, 38, 12);
    g.lineStyle(2, OUTLINE, 1);
    g.strokeRoundedRect(560, baseY - 38, 140, 38, 12);
    // garden fence
    g.fillStyle(0x9a7a4a, 1);
    for (let fx = 740; fx < 900; fx += 24) g.fillRect(fx, baseY - 32, 8, 32);
    g.fillRect(740, baseY - 28, 160, 6);
    g.fillRect(740, baseY - 12, 160, 6);
    g.lineStyle(2, OUTLINE, 1);
    g.strokeRect(740, baseY - 28, 160, 6);
  },

  verge(g, w, h) {
    // today's vergeTile look: green grass with tufts
    g.fillStyle(0x57b04f, 1);
    g.fillRect(0, 0, w, h);
    g.fillStyle(0x3f8f3d, 1);
    g.fillRect(14, 10, 8, 22);
    g.fillRect(52, 20, 8, 18);
    g.fillRect(92, 6, 8, 26);
    g.fillStyle(0x6cc463, 1);
    g.fillRect(34, 26, 6, 14);
    g.fillRect(76, 12, 6, 16);
  },
};