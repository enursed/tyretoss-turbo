import { OUTLINE, decoratedPine, parcel, pine } from './helpers.js';

// Mountains: jagged peaks with snow caps far away, pine forest + chalet +
// cable car in the mid layer, pines / boulders / guard rail / snow roadside,
// alpine verge. winter (null | 'trees' | 'gifts'): decorated pines, presents at
// the chalet.
export const mountains = {
  far(g, w, h) {
    // jagged ridge: triangles of integer count over the tile width, so the
    // peaks line up at both edges; white snow caps on every other peak
    const n = 6;
    const pw = w / n;
    for (let i = 0; i < n; i++) {
      const x0 = i * pw;
      const peakH = h * (0.55 + ((i * 37) % 10) / 40); // varied, deterministic
      g.fillStyle(i % 2 === 0 ? 0x7a8aa0 : 0x8a9ab0, 1);
      g.fillTriangle(x0, h, x0 + pw, h, x0 + pw / 2, h - peakH);
      if (peakH > h * 0.62) {
        // snow cap: small triangle at the tip
        const capY = h - peakH;
        const cw = pw * 0.16;
        g.fillStyle(0xf2f4f8, 1);
        g.fillTriangle(
          x0 + pw / 2 - cw, capY + peakH * 0.22,
          x0 + pw / 2 + cw, capY + peakH * 0.22,
          x0 + pw / 2, capY
        );
      }
    }
    g.fillStyle(0x6a7a90, 1);
    g.fillRect(0, h - 18, w, 18); // base band
  },

  mid(g, w, h, lights, winter = null) {
    const tree = winter ? decoratedPine : pine;
    const winCol = lights ? 0xffd86b : 0x8a7a50;
    if (!lights) {
      // pine forest in two shades: back row darker, front row lighter
      for (const [px, s] of [[60, 90], [130, 70], [210, 100], [300, 80]]) {
        tree(g, px, h, s, 0x2a5a3a);
      }
      for (const [px, s] of [[100, 76], [170, 96], [260, 84]]) {
        tree(g, px, h, s, 0x3a7a4a);
      }
      // wooden chalet: walls, big roof, balcony rail, door + windows
      g.fillStyle(0x8a6b45, 1);
      g.fillRect(380, h - 90, 120, 90);
      g.fillStyle(0x6a4a2e, 1);
      g.fillTriangle(368, h - 90, 512, h - 90, 440, h - 140);
      g.fillStyle(0x5a4028, 1);
      g.fillRect(380, h - 62, 120, 5); // balcony rail
      g.fillStyle(0x4a3620, 1);
      g.fillRect(428, h - 40, 24, 40); // door
      g.fillStyle(0x9ab8c8, 1);
      g.fillRect(394, h - 78, 22, 18);
      g.fillRect(464, h - 78, 22, 18);
      // cable-car pylons + cable + gondola
      g.fillStyle(0x5d6b7a, 1);
      g.fillRect(560, h - 190, 10, 190);
      g.fillRect(880, h - 175, 10, 175);
      g.fillRect(548, h - 190, 34, 8); // pylon arms
      g.fillRect(868, h - 175, 34, 8);
      g.lineStyle(3, 0x444a52, 1);
      g.lineBetween(565, h - 186, 885, h - 171); // cable
      g.lineStyle(2, 0x444a52, 1);
      g.lineBetween(700, h - 179, 700, h - 158); // hanger
      g.fillStyle(0xd93a2b, 1);
      g.fillRect(684, h - 158, 32, 26); // gondola
      g.lineStyle(2, OUTLINE, 1);
      g.strokeRect(684, h - 158, 32, 26);
      g.fillStyle(0x9ab8c8, 1);
      g.fillRect(689, h - 153, 22, 10); // gondola window
      // right-side pines
      tree(g, 790, h, 88, 0x2a5a3a);
      tree(g, 850, h, 68, 0x3a7a4a);
      tree(g, 930, h, 82, 0x2a5a3a);
      if (winter === 'gifts') {
        // beside the chalet; the verge hides the lowest 24 px of this layer
        parcel(g, 516, h - 23, 20, 0);
        parcel(g, 536, h - 23, 15, 1, true);
        parcel(g, 364, h - 23, 17, 3);
      }
    } else if (winter) {
      // only trees nobody stands in front of
      for (const [px, s] of [[100, 76], [170, 96], [260, 84], [790, 88], [850, 68], [930, 82]]) decoratedPine(g, px, h, s, 0, true);
    }
    // chalet windows glow at night
    g.fillStyle(winCol, 1);
    const grow = lights ? 1 : 0;
    g.fillRect(394 - grow, h - 78 - grow, 22 + grow * 2, 18 + grow * 2);
    g.fillRect(464 - grow, h - 78 - grow, 22 + grow * 2, 18 + grow * 2);
  },

  near(g, w, h, lights, winter = null) {
    if (lights) {
      // only the decorated trees glow at the mountain roadside
      if (winter) for (const [px, s] of [[70, 96], [150, 66], [560, 84]]) decoratedPine(g, px, h, s, 0, true);
      return;
    }
    const tree = winter ? decoratedPine : pine;
    // pines of two sizes
    tree(g, 70, h, 96, 0x2a5a3a);
    tree(g, 150, h, 66, 0x3a7a4a);
    tree(g, 560, h, 84, 0x2a5a3a);
    // boulders
    g.fillStyle(0x8a8a92, 1);
    g.fillEllipse(260, h - 16, 70, 32);
    g.fillStyle(0x7a7a82, 1);
    g.fillEllipse(300, h - 10, 44, 20);
    // guard rail: posts + beam along the middle
    g.fillStyle(0x9aa0a8, 1);
    g.lineStyle(2, OUTLINE, 1);
    for (let gx = 360; gx <= 760; gx += 80) {
      g.fillRect(gx - 1, h - 44, 9, 44);
      g.strokeRect(gx - 1, h - 44, 9, 44);
    }
    g.fillRect(356, h - 40, 412, 10);
    g.strokeRect(356, h - 40, 412, 10);
    // snow patches
    g.fillStyle(0xf2f4f8, 1);
    g.fillEllipse(480, h - 6, 90, 14);
    g.fillEllipse(860, h - 8, 70, 12);
    g.fillEllipse(60, h - 5, 60, 10);
  },

  verge(g, w, h) {
    // alpine green with grey stones and small white snow patches
    g.fillStyle(0x5a9a52, 1);
    g.fillRect(0, 0, w, h);
    g.fillStyle(0x8a8a92, 1);
    g.fillEllipse(24, 30, 16, 10);
    g.fillEllipse(88, 38, 12, 8);
    g.fillStyle(0x6a7a8a, 1);
    g.fillEllipse(60, 20, 10, 6);
    g.fillStyle(0xf2f4f8, 1);
    g.fillEllipse(40, 12, 22, 8);
    g.fillEllipse(102, 16, 18, 7);
  },
};
