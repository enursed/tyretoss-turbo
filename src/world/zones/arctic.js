import { OUTLINE, hillFill, iceberg, igloo, parcel, polarBear } from './helpers.js';

// Polar Bear Bay (Arctic): white glaciers far away, a dark blue sea with
// ice floes, two icebergs, an igloo village, a research station on stilts,
// polar bears and a seal; snow drifts, ice blocks, a dog sled, a signpost
// and a sitting polar bear roadside; snow verge. winter 'gifts': presents in
// front of the igloos.
export const arctic = {
  far(g, w, h) {
    // two ice tones, full-width sine hills -> seamless
    hillFill(g, w, h, 0.55, 0.16, () => 0xeef4f8);
    hillFill(g, w, h, 0.72, 0.1, () => 0xdfeaf2);
  },

  mid(g, w, h, lights, winter = null) {
    const shoreY = h - 70; // far shore line behind the sea strip
    const seaTop = h - 70;
    const seaBottom = h - 24;

    // igloo village (base mode): three domes of different sizes
    if (!lights) {
      igloo(g, 110, shoreY, 64, false);
      igloo(g, 180, shoreY, 46, false);
      igloo(g, 235, shoreY, 36, false);
      if (winter === 'gifts') {
        parcel(g, 148, shoreY, 15, 0);
        parcel(g, 162, shoreY, 11, 1, true);
        parcel(g, 262, shoreY, 13, 2);
      }
      // research station on stilts: box + roof band + four legs
      g.fillStyle(0xc04a3a, 1);
      g.fillRect(430, shoreY - 74, 130, 52);
      g.fillStyle(0x8a3a2e, 1);
      g.fillRect(426, shoreY - 82, 138, 10);
      g.fillStyle(0x444a52, 1);
      for (const lx of [438, 470, 522, 548]) g.fillRect(lx, shoreY - 22, 7, 22);
      g.fillStyle(0x9ab8c8, 1); // window band
      g.fillRect(444, shoreY - 62, 26, 18);
      g.fillRect(520, shoreY - 62, 26, 18);
      // mother bear + cub walking on the shore
      polarBear(g, 636, shoreY, 62, 1);
      polarBear(g, 690, shoreY, 34, 1);
      // seal: grey blob with head and tail flippers
      g.fillStyle(0x7a8a96, 1);
      g.fillEllipse(760, shoreY - 8, 52, 18);
      g.fillCircle(786, shoreY - 16, 8);
      g.fillTriangle(734, shoreY - 8, 722, shoreY - 16, 724, shoreY - 2);
      g.fillStyle(0x2e2e34, 1);
      g.fillCircle(790, shoreY - 18, 2); // eye
    } else {
      // lights mode: only igloo entrances and the station windows
      igloo(g, 110, shoreY, 64, true);
      igloo(g, 180, shoreY, 46, true);
      igloo(g, 235, shoreY, 36, true);
      g.fillStyle(0xffd86b, 1);
      g.fillRect(443, shoreY - 63, 28, 20);
      g.fillRect(519, shoreY - 63, 28, 20);
      return;
    }

    // dark blue sea strip in front (full width -> seamless)
    g.fillStyle(0x2a5a8a, 1);
    g.fillRect(0, seaTop, w, seaBottom - seaTop);
    g.fillStyle(0x3a6a9a, 1); // highlight lines
    g.fillRect(0, seaTop, w, 3);
    g.fillRect(60, seaTop + 14, 180, 2);
    g.fillRect(420, seaTop + 24, 220, 2);
    g.fillRect(760, seaTop + 12, 140, 2);

    // two icebergs floating in the sea
    iceberg(g, 330, seaTop + 26, 64);
    iceberg(g, 830, seaTop + 22, 48);

    // ice floes with a polar bear on one of them
    g.fillStyle(0xeef4f8, 1);
    g.fillEllipse(520, seaTop + 30, 90, 16);
    g.fillEllipse(680, seaTop + 36, 70, 13);
    g.fillStyle(0xcfe0ec, 1);
    g.fillEllipse(520, seaTop + 32, 90, 12);
    polarBear(g, 520, seaTop + 26, 40, -1);
  },

  near(g, w, h, lights) {
    if (lights) return; // no glow at the arctic roadside
    const baseY = h - 8;
    // snow drifts: soft white mounds along the verge line
    g.fillStyle(0xf4f8fb, 1);
    g.fillEllipse(140, baseY, 160, 26);
    g.fillEllipse(560, baseY, 200, 30);
    g.fillEllipse(880, baseY, 130, 22);
    g.fillStyle(0xe2ecf4, 1);
    g.fillEllipse(150, baseY + 2, 120, 16);
    // ice blocks: pale blue polygons with a bright facet
    for (const [bx, s] of [[330, 34], [372, 24], [860, 30]]) {
      g.fillStyle(0xb8d8ec, 1);
      g.fillRect(bx, baseY - s, s, s);
      g.fillStyle(0xd8ecf8, 1);
      g.fillTriangle(bx, baseY - s, bx + s, baseY - s, bx, baseY);
      g.lineStyle(2, 0x7fa6c0, 1);
      g.strokeRect(bx, baseY - s, s, s);
    }
    // dog sled: runners + seat + two dogs pulling
    g.fillStyle(0x8a6b45, 1);
    g.fillRect(450, baseY - 6, 70, 5); // runner
    g.fillRect(450, baseY - 24, 6, 20); // back post
    g.fillRect(456, baseY - 22, 50, 16); // seat box
    g.lineStyle(3, 0x8a6b45, 1);
    g.lineBetween(520, baseY - 16, 570, baseY - 12); // tow line
    for (const dx of [580, 620]) { // dogs: body + head + legs
      g.fillStyle(0x6a5a4a, 1);
      g.fillEllipse(dx, baseY - 14, 26, 11);
      g.fillCircle(dx + 14, baseY - 20, 5);
      g.fillRect(dx - 9, baseY - 9, 4, 9);
      g.fillRect(dx + 5, baseY - 9, 4, 9);
    }
    // signpost with two boards
    g.fillStyle(0x6a5232, 1);
    g.fillRect(250, baseY - 64, 6, 64);
    g.fillStyle(0xa8845a, 1);
    g.fillRect(232, baseY - 60, 44, 12);
    g.fillRect(250, baseY - 42, 48, 12);
    g.lineStyle(2, OUTLINE, 1);
    g.strokeRect(232, baseY - 60, 44, 12);
    g.strokeRect(250, baseY - 42, 48, 12);
    // mother bear and cub walking along the roadside drift
    polarBear(g, 700, baseY - 2, 96, -1);
    polarBear(g, 610, baseY - 2, 52, -1);
  },

  verge(g, w, h) {
    // snow with sparkles
    g.fillStyle(0xf4f8fb, 1);
    g.fillRect(0, 0, w, h);
    g.fillStyle(0xdfeaf2, 1);
    g.fillRect(18, 18, 20, 4);
    g.fillRect(62, 30, 16, 4);
    g.fillRect(94, 12, 14, 4);
    g.fillStyle(0xffffff, 1);
    g.fillCircle(30, 10, 2);
    g.fillCircle(76, 20, 2);
    g.fillCircle(106, 36, 2);
    g.fillCircle(50, 40, 2);
  },
};
