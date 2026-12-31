import { OUTLINE, windmill, lampPost } from './helpers.js';

// Tulip Land (Holland): flat polder with windmills and poplars; canal houses
// with varied gables over a canal strip, a white drawbridge, two big
// windmills; tulip blocks, bicycles, clogs on a crate and a lantern post.
export const tulips = {
  far(g, w, h) {
    const groundY = 0.62 * h;
    g.fillStyle(0xa8c898, 1); // flat polder land, full width -> seamless
    g.fillRect(0, groundY, w, h - groundY);
    // small windmills on the horizon
    for (const mx of [200, 560, 820]) windmill(g, mx, 0.72 * h, 54);
    // poplar clusters: narrow dark-green ellipses
    g.fillStyle(0x6a9a5a, 1);
    for (const px of [70, 95, 120, 300, 325, 350, 640, 665, 690, 890, 915]) {
      g.fillEllipse(px, 0.66 * h, 13, 44);
    }
  },

  mid(g, w, h, lights) {
    const baseY = h - 24;
    // canal house: body + gable on top; gableKind: 'step' | 'neck' | 'point' | 'bell'
    const house = (bx, bw, bh, col, gableKind) => {
      const top = baseY - bh;
      const dark = col === 0xb0503a ? 0x8a3a2e : col === 0xd89a4a ? 0xb07a34 : col === 0x7a5a4a ? 0x5e4438 : 0x9a503a;
      g.fillStyle(col, 1);
      g.fillRect(bx, top, bw, bh);
      g.fillStyle(dark, 1); // shaded side
      g.fillRect(bx + bw - 10, top, 10, bh);
      if (gableKind === 'step') {
        g.fillStyle(col, 1);
        g.fillRect(bx + bw * 0.14, top - 14, bw * 0.72, 14);
        g.fillRect(bx + bw * 0.3, top - 28, bw * 0.4, 14);
        g.fillRect(bx + bw * 0.42, top - 40, bw * 0.16, 12);
      } else if (gableKind === 'neck') {
        g.fillStyle(col, 1);
        g.fillRect(bx + bw * 0.1, top - 10, bw * 0.2, 10); // shoulders
        g.fillRect(bx + bw * 0.7, top - 10, bw * 0.2, 10);
        g.fillRect(bx + bw * 0.3, top - 30, bw * 0.4, 30); // neck
      } else if (gableKind === 'point') {
        g.fillStyle(col, 1);
        g.fillTriangle(bx, top, bx + bw, top, bx + bw / 2, top - 34);
      } else {
        // bell-ish trapezoid
        g.fillStyle(col, 1);
        g.beginPath();
        g.moveTo(bx + bw * 0.12, top);
        g.lineTo(bx + bw * 0.3, top - 26);
        g.lineTo(bx + bw * 0.7, top - 26);
        g.lineTo(bx + bw * 0.88, top);
        g.closePath();
        g.fillPath();
      }
      // tall slim windows + attic window
      for (const wx of [bx + bw * 0.22, bx + bw * 0.56]) {
        g.fillStyle(lights ? 0xffd86b : 0x8a7a50, 1);
        g.fillRect(wx, top + 18, 12, 20);
        g.fillRect(wx, top + 56, 12, 20);
      }
      g.fillStyle(lights ? 0xffd86b : 0x8a7a50, 1);
      g.fillRect(bx + bw / 2 - 5, top - 20, 10, 12);
      g.fillStyle(0x4a3a2e, 1); // door
      g.fillRect(bx + bw / 2 - 8, baseY - 24, 16, 24);
    };

    if (!lights) {
      house(20, 110, 150, 0xb0503a, 'step'); // brick red
      house(150, 90, 132, 0xd89a4a, 'neck'); // amber
      house(260, 90, 142, 0x7a5a4a, 'point'); // dark brown
      house(500, 90, 124, 0xc06a4a, 'bell'); // muted red
      windmill(g, 420, baseY, 130); // big windmill 1
      windmill(g, 860, baseY, 110); // big windmill 2
      lampPost(g, 610, baseY, 84, false); // quay lamps
      lampPost(g, 800, baseY, 84, false);
    } else {
      // lights mode: only windows and lamp heads
      for (const [bx, bw, bh] of [[20, 110, 150], [150, 90, 132], [260, 90, 142], [500, 90, 124]]) {
        const top = baseY - bh;
        g.fillStyle(0xffd86b, 1);
        for (const wx of [bx + bw * 0.22, bx + bw * 0.56]) {
          g.fillRect(wx - 1, top + 17, 14, 22);
          g.fillRect(wx - 1, top + 55, 14, 22);
        }
        g.fillRect(bx + bw / 2 - 6, top - 21, 12, 14);
      }
      lampPost(g, 610, baseY, 84, true);
      lampPost(g, 800, baseY, 84, true);
      return;
    }

    // canal strip in front of the houses (full width -> seamless)
    g.fillStyle(0x6aa8d8, 1);
    g.fillRect(0, h - 40, w, 16);
    g.fillStyle(0x8ac0e8, 1);
    g.fillRect(0, h - 40, w, 3);
    // white drawbridge over the canal
    g.fillStyle(0xf2f4f6, 1);
    g.fillRect(630, h - 46, 140, 8);
    g.lineStyle(2, OUTLINE, 0.5);
    g.strokeRect(630, h - 46, 140, 8);
    g.fillStyle(0xf2f4f6, 1); // railing posts
    for (let rx = 636; rx <= 764; rx += 16) g.fillRect(rx, h - 58, 3, 12);
    g.fillRect(632, h - 60, 136, 3);
    g.fillStyle(0xc04a3a, 1); // little control hut
    g.fillRect(742, h - 74, 22, 16);
  },

  near(g, w, h, lights) {
    if (lights) return; // no glow at the tulip fields
    const baseY = h - 8;
    // tulip blocks: green leaf band + rows of flower dots
    const blocks = [
      [30, 120, 0xd93a2b], // red
      [170, 100, 0xf2c230], // yellow
      [290, 130, 0xe87a9a], // pink
      [440, 90, 0xe88a3a], // orange
    ];
    for (const [bx, bw, col] of blocks) {
      g.fillStyle(0x3f8f3d, 1);
      g.fillRect(bx, baseY - 12, bw, 12);
      g.lineStyle(2, OUTLINE, 1);
      g.strokeRect(bx, baseY - 12, bw, 12);
      g.fillStyle(col, 1);
      for (let fx = bx + 6; fx < bx + bw - 4; fx += 12) {
        g.fillCircle(fx, baseY - 16, 4);
        if (fx + 6 < bx + bw - 4) g.fillCircle(fx + 6, baseY - 23, 4);
      }
    }
    // bicycle leaning between the blocks
    g.lineStyle(2, OUTLINE, 1);
    g.strokeCircle(596, baseY - 15, 15);
    g.strokeCircle(648, baseY - 15, 15);
    g.lineStyle(3, 0xc04a3a, 1);
    g.lineBetween(596, baseY - 15, 618, baseY - 34); // frame
    g.lineBetween(618, baseY - 34, 648, baseY - 15);
    g.lineBetween(596, baseY - 15, 630, baseY - 15);
    g.lineBetween(630, baseY - 15, 640, baseY - 36); // fork
    g.lineStyle(3, 0x2e2e34, 1);
    g.lineBetween(634, baseY - 36, 646, baseY - 36); // handlebar
    g.lineBetween(612, baseY - 38, 624, baseY - 38); // saddle
    // clogs on a wooden crate
    g.fillStyle(0xb08a5a, 1);
    g.fillRect(700, baseY - 30, 52, 30);
    g.lineStyle(2, OUTLINE, 1);
    g.strokeRect(700, baseY - 30, 52, 30);
    g.lineBetween(700, baseY - 30, 752, baseY);
    g.lineBetween(752, baseY - 30, 700, baseY);
    g.fillStyle(0xc8863a, 1);
    g.fillRoundedRect(706, baseY - 40, 18, 10, 4);
    g.fillRoundedRect(728, baseY - 40, 18, 10, 4);
    g.lineStyle(2, OUTLINE, 1);
    g.strokeRoundedRect(706, baseY - 40, 18, 10, 4);
    g.strokeRoundedRect(728, baseY - 40, 18, 10, 4);
    // lantern post
    g.fillStyle(0x444a52, 1);
    g.fillRect(856, baseY - 84, 5, 84);
    g.fillStyle(0xf2e0a0, 1);
    g.fillRect(850, baseY - 98, 17, 16);
    g.lineStyle(2, OUTLINE, 1);
    g.strokeRect(850, baseY - 98, 17, 16);
    g.fillStyle(0x444a52, 1);
    g.fillTriangle(846, baseY - 98, 871, baseY - 98, 858, baseY - 108);
  },

  verge(g, w, h) {
    // polder grass with a few tiny tulips
    g.fillStyle(0x57b04f, 1);
    g.fillRect(0, 0, w, h);
    g.fillStyle(0x3f8f3d, 1);
    g.fillRect(20, 16, 4, 18);
    g.fillRect(64, 22, 4, 16);
    g.fillRect(98, 10, 4, 22);
    g.fillStyle(0xd93a2b, 1);
    g.fillCircle(22, 12, 5);
    g.fillCircle(66, 18, 5);
    g.fillStyle(0xf2c230, 1);
    g.fillCircle(100, 6, 5);
  },
};