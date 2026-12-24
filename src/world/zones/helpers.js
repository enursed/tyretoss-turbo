// Shared drawing helpers for the scenery zone textures (src/world/zones/*.js).
// Pure Phaser Graphics calls, no state.

export const OUTLINE = 0x1a1a1a; // the bold comic outline colour (same as BootScene)

// Draw functions for the zone textures below (ZONE_DRAW). Every mid/near
// function takes a `lights` flag: in lights mode ONLY the light sources are
// drawn (GameScene adds the texture on top at night with blend ADD), in base
// mode everything is drawn with dim windows so day does not glow.

// Hill top as a fraction of h: sum of integer-period sines over the tile
// width, so a full-width silhouette always matches at both edges (seamless).
export function sineTop(x, w, base, amp) {
  const u = (x / w) * Math.PI * 2;
  return base - Math.sin(u * 2) * amp - Math.sin(u * 5 + 1.1) * amp * 0.35;
}

// Fill a full-width hill silhouette column by column (4 px steps). colorFn(x)
// returns the fill colour for a column - varying it makes patchwork fields
// that follow the hill shape.
export function hillFill(g, w, h, base, amp, colorFn) {
  for (let x = 0; x < w; x += 4) {
    const top = sineTop(x, w, base, amp) * h;
    g.fillStyle(colorFn(x), 1);
    g.fillRect(x, top, 4, h - top);
  }
}

// Window grid inside a building rect [bx, top, bw, bh]. Base mode: dim
// colour; lights mode: bright warm windows, 1 px larger so the ADD layer
// makes them bloom over the dark building.
export function windows(g, bx, top, bw, bh, lights) {
  const grow = lights ? 1 : 0;
  g.fillStyle(lights ? 0xffd86b : 0x8a7a50, 1);
  for (let wy = top + 14; wy <= top + bh - 26; wy += 24) {
    for (let wx = bx + 8; wx <= bx + bw - 18; wx += 20) {
      g.fillRect(wx - grow, wy - grow, 10 + grow * 2, 12 + grow * 2);
    }
  }
}

// Lamp post: pole + head. Lights mode draws only the glowing head, a bit
// larger than the dim daytime head.
export function lampPost(g, x, baseY, height, lights) {
  if (!lights) {
    g.fillStyle(0x444a52, 1);
    g.fillRect(x - 3, baseY - height, 6, height);
    g.fillStyle(0xcfc39a, 1);
    g.fillCircle(x, baseY - height - 4, 8);
  } else {
    g.fillStyle(0xfff2b0, 1);
    g.fillCircle(x, baseY - height - 4, 10);
  }
}

// Round tree (city, fields): trunk + leaf circles.
export function roundTree(g, x, baseY, r, trunk, leaf, leafHi) {
  g.fillStyle(0x6b4a2b, 1);
  g.fillRect(x - r * 0.14, baseY - trunk, r * 0.28, trunk);
  g.fillStyle(leaf, 1);
  g.fillCircle(x, baseY - trunk - r, r);
  g.fillStyle(leafHi, 1);
  g.fillCircle(x - r * 0.45, baseY - trunk - r * 0.55, r * 0.6);
}

// Pine tree (mountains): trunk + three stacked triangles.
export function pine(g, x, baseY, size, color) {
  g.fillStyle(0x5a4028, 1);
  g.fillRect(x - size * 0.05, baseY - size * 0.22, size * 0.1, size * 0.22);
  g.fillStyle(color, 1);
  for (let i = 0; i < 3; i++) {
    const tw = size * (0.62 - i * 0.16);
    const ty = baseY - size * (0.16 + i * 0.26);
    g.fillTriangle(x - tw, ty, x + tw, ty, x, ty - size * 0.4);
  }
}

// Palm tree (coast): leaning trunk of stacked segments + frond ellipses.
export function palm(g, x, baseY, size) {
  g.fillStyle(0x8a6b45, 1);
  let px = x;
  for (let i = 0; i < 5; i++) {
    px += size * 0.05;
    g.fillRect(px - size * 0.05, baseY - size * (0.2 + i * 0.18), size * 0.1, size * 0.2);
  }
  const topX = px + size * 0.02;
  const topY = baseY - size * 0.98;
  g.fillStyle(0x2f9440, 1);
  for (let i = 0; i < 5; i++) {
    const a = -Math.PI * 0.9 + (i / 4) * Math.PI * 0.8; // fan over the top
    g.fillEllipse(
      topX + Math.cos(a) * size * 0.26,
      topY + Math.sin(a) * size * 0.14,
      size * 0.44,
      size * 0.14
    );
  }
}

// Saguaro cactus (desert): trunk + two arms.
export function cactus(g, x, baseY, size, color) {
  g.fillStyle(color, 1);
  const cw = size * 0.16;
  g.fillRect(x - cw / 2, baseY - size, cw, size); // trunk
  g.fillRect(x - cw / 2 - size * 0.2, baseY - size * 0.6, size * 0.2, cw * 0.8);
  g.fillRect(x - cw / 2 - size * 0.2, baseY - size * 0.85, cw * 0.8, size * 0.33);
  g.fillRect(x + cw / 2, baseY - size * 0.42, size * 0.18, cw * 0.8);
  g.fillRect(x + cw / 2 + size * 0.18 - cw * 0.8, baseY - size * 0.66, cw * 0.8, size * 0.32);
}

// Flat-topped mesa / butte (desert far layer).
export function mesa(g, cx, baseY, bw, bh, color) {
  const topW = bw * 0.55;
  g.fillStyle(color, 1);
  g.beginPath();
  g.moveTo(cx - bw / 2, baseY);
  g.lineTo(cx - topW / 2, baseY - bh);
  g.lineTo(cx + topW / 2, baseY - bh);
  g.lineTo(cx + bw / 2, baseY);
  g.closePath();
  g.fillPath();
}

// Windmill (tulips): tapered brick body, shaded side, cap, four lattice sails.
// Used small in the far layer and big in the mid layer.
export function windmill(g, x, baseY, size) {
  const bw = size * 0.42;
  const tw = size * 0.22;
  const bodyH = size * 0.72;
  g.fillStyle(0x9a5a3a, 1);
  g.beginPath();
  g.moveTo(x - bw / 2, baseY);
  g.lineTo(x - tw / 2, baseY - bodyH);
  g.lineTo(x + tw / 2, baseY - bodyH);
  g.lineTo(x + bw / 2, baseY);
  g.closePath();
  g.fillPath();
  g.fillStyle(0x7a4530, 1); // shaded side
  g.beginPath();
  g.moveTo(x + bw * 0.08, baseY);
  g.lineTo(x + tw * 0.08, baseY - bodyH);
  g.lineTo(x + tw / 2, baseY - bodyH);
  g.lineTo(x + bw / 2, baseY);
  g.closePath();
  g.fillPath();
  g.fillStyle(0x444a52, 1); // cap
  g.fillCircle(x, baseY - bodyH - size * 0.02, size * 0.12);
  const hubX = x;
  const hubY = baseY - bodyH - size * 0.05;
  const R = size * 0.42;
  g.lineStyle(Math.max(1.5, size * 0.018), 0x5a4a3a, 1);
  for (let i = 0; i < 4; i++) {
    const a = Math.PI / 4 + (i * Math.PI) / 2;
    const ex = hubX + Math.cos(a) * R;
    const ey = hubY + Math.sin(a) * R;
    g.lineBetween(hubX, hubY, ex, ey);
    // lattice: two crossbars along each sail
    const px = Math.cos(a + Math.PI / 2);
    const py = Math.sin(a + Math.PI / 2);
    const wd = size * 0.05;
    for (const f of [0.45, 0.75]) {
      const mx = hubX + (ex - hubX) * f;
      const my = hubY + (ey - hubY) * f;
      g.lineBetween(mx - px * wd, my - py * wd, mx + px * wd, my + py * wd);
    }
  }
  g.fillStyle(0x2e2e34, 1); // hub
  g.fillCircle(hubX, hubY, size * 0.04);
}

// Pyramid (sahara): two-tone - lit face on the left, shadow on the right.
export function pyramid(g, cx, baseY, size) {
  const half = size * 0.6;
  const apexY = baseY - size;
  g.fillStyle(0xc49a52, 1); // shadow
  g.fillTriangle(cx - half, baseY, cx + half, baseY, cx, apexY);
  g.fillStyle(0xe8c27a, 1); // lit face
  g.fillTriangle(cx - half, baseY, cx - half * 0.15, baseY, cx, apexY);
}

// Igloo (arctic): snow dome with an entrance. Lights mode draws only the
// warm orange entrance glow.
export function igloo(g, x, baseY, size, lights) {
  if (lights) {
    g.fillStyle(0xffa040, 1);
    g.fillEllipse(x, baseY - size * 0.1, size * 0.26, size * 0.3);
    return;
  }
  // dome: an ellipse centred on the ground line - its lower half is hidden
  g.fillStyle(0xeef4f8, 1);
  g.fillEllipse(x, baseY, size, size * 0.78);
  g.fillStyle(0xcfe0ec, 1); // shaded right side
  g.fillEllipse(x + size * 0.18, baseY, size * 0.6, size * 0.7);
  g.fillStyle(0xeef4f8, 1);
  g.fillEllipse(x - size * 0.08, baseY, size * 0.7, size * 0.78);
  g.fillStyle(0x8aa8bc, 1); // ice block seams
  g.lineStyle(1.5, 0x8aa8bc, 1);
  g.lineBetween(x - size * 0.36, baseY - size * 0.18, x + size * 0.36, baseY - size * 0.18);
  g.lineBetween(x - size * 0.24, baseY - size * 0.34, x + size * 0.24, baseY - size * 0.34);
  g.fillStyle(0x6a8aa0, 1); // entrance
  g.fillEllipse(x, baseY - size * 0.1, size * 0.3, size * 0.34);
}

// Camel (sahara): body, hump, neck + head, four legs, tail; optional rider
// (a robed figure on the hump) for the first camel of a caravan.
export function camel(g, x, baseY, size, rider) {
  const bodyY = baseY - size * 0.5;
  g.fillStyle(0xb08a5a, 1);
  g.fillEllipse(x, bodyY, size * 0.72, size * 0.32); // body
  g.fillEllipse(x - size * 0.08, bodyY - size * 0.17, size * 0.3, size * 0.24); // hump
  g.fillStyle(0x9a7a4a, 1); // legs
  for (const lx of [-0.28, -0.12, 0.14, 0.3]) {
    g.fillRect(x + size * lx, bodyY, size * 0.07, size * 0.5);
  }
  g.fillStyle(0xb08a5a, 1);
  g.fillRect(x + size * 0.28, bodyY - size * 0.4, size * 0.1, size * 0.44); // neck
  g.fillEllipse(x + size * 0.4, bodyY - size * 0.42, size * 0.22, size * 0.12); // head
  g.lineStyle(2, 0x8a6b45, 1); // tail
  g.lineBetween(x - size * 0.36, bodyY, x - size * 0.42, bodyY + size * 0.16);
  if (rider) {
    g.fillStyle(0xc04a3a, 1); // robed rider
    g.fillEllipse(x - size * 0.06, bodyY - size * 0.3, size * 0.16, size * 0.22);
    g.fillStyle(0xe8e0d0, 1); // head cloth
    g.fillCircle(x - size * 0.06, bodyY - size * 0.44, size * 0.07);
  }
}

// Polar bear seen from the side (arctic). size = body length in px, baseY =
// ground line, facing 1 = right, -1 = left. Cream-white with a shaded belly,
// a shoulder hump, a long neck, small ear, black eye and nose, and a soft
// ground shadow so it reads on snow and ice.
export function polarBear(g, x, baseY, size, facing) {
  const f = facing >= 0 ? 1 : -1;
  const s = size;
  const X = (k) => x + f * k * s; // offset along the facing direction
  const bodyY = baseY - s * 0.42;
  // ground shadow
  g.fillStyle(0x8fa8ba, 0.45);
  g.fillEllipse(x, baseY, s * 0.95, s * 0.08);
  // far legs (shaded), then near legs
  g.fillStyle(0xd2dde6, 1);
  for (const k of [-0.24, 0.26]) {
    g.fillRect(X(k) - s * 0.05, bodyY, s * 0.1, s * 0.42);
    g.fillEllipse(X(k) + f * s * 0.02, baseY - s * 0.02, s * 0.13, s * 0.05);
  }
  g.fillStyle(0xeef3f6, 1);
  for (const k of [-0.33, 0.17]) {
    g.fillRect(X(k) - s * 0.06, bodyY, s * 0.12, s * 0.42);
    g.fillEllipse(X(k) + f * s * 0.02, baseY - s * 0.02, s * 0.15, s * 0.06);
  }
  // body: rump, barrel, shoulder hump
  g.fillStyle(0xf4f7f9, 1);
  g.fillCircle(X(-0.27), bodyY - s * 0.02, s * 0.22);
  g.fillEllipse(x, bodyY, s * 0.78, s * 0.4);
  g.fillCircle(X(0.16), bodyY - s * 0.05, s * 0.2);
  // belly shade and tail
  g.fillStyle(0xdfe7ee, 1);
  g.fillEllipse(X(-0.02), bodyY + s * 0.12, s * 0.56, s * 0.12);
  g.fillCircle(X(-0.47), bodyY - s * 0.08, s * 0.04);
  // neck, head, snout (head held a little low, typical for polar bears)
  g.fillStyle(0xf4f7f9, 1);
  g.fillEllipse(X(0.36), bodyY - s * 0.02, s * 0.26, s * 0.2);
  g.fillEllipse(X(0.5), bodyY + s * 0.01, s * 0.24, s * 0.17);
  g.fillEllipse(X(0.62), bodyY + s * 0.04, s * 0.13, s * 0.1);
  g.fillCircle(X(0.44), bodyY - s * 0.08, s * 0.045); // ear
  // eye and nose
  g.fillStyle(0x23262c, 1);
  g.fillCircle(X(0.54), bodyY - s * 0.02, s * 0.022);
  g.fillCircle(X(0.68), bodyY + s * 0.03, s * 0.03);
}

// Iceberg (arctic): a jagged peak above the waterline (baseY) with a
// brighter facet on the left and a hint of ice below the surface.
export function iceberg(g, x, baseY, size) {
  const peak = size * 0.9;
  // main body: left slope, peak, right slope down to the water
  g.fillStyle(0xeef4f8, 1);
  g.fillTriangle(
    x - size * 0.55, baseY,
    x - size * 0.1, baseY - peak,
    x + size * 0.25, baseY
  );
  g.fillTriangle(
    x - size * 0.1, baseY - peak,
    x + size * 0.5, baseY,
    x + size * 0.25, baseY
  );
  // bright facet on the sunlit left side
  g.fillStyle(0xd8ecf8, 1);
  g.fillTriangle(
    x - size * 0.55, baseY,
    x - size * 0.1, baseY - peak,
    x - size * 0.22, baseY
  );
  // shaded notch on the right
  g.fillStyle(0xcfe0ec, 1);
  g.fillTriangle(
    x + size * 0.02, baseY - peak * 0.45,
    x + size * 0.5, baseY,
    x + size * 0.18, baseY
  );
  // ice below the waterline, faintly visible
  g.fillStyle(0xb8d8ec, 1);
  g.fillEllipse(x, baseY + size * 0.08, size * 1.1, size * 0.2);
}

// Flat-topped acacia (savanna): forking trunk + wide flat two-tone canopy.
export function acacia(g, x, baseY, size) {
  const trunkH = size * 0.55;
  g.fillStyle(0x6b4a2b, 1);
  g.fillRect(x - size * 0.04, baseY - trunkH, size * 0.08, trunkH);
  g.lineStyle(Math.max(2, size * 0.04), 0x6b4a2b, 1); // forking branches
  g.lineBetween(x, baseY - trunkH * 0.7, x - size * 0.18, baseY - trunkH);
  g.lineBetween(x, baseY - trunkH * 0.7, x + size * 0.18, baseY - trunkH);
  const cy = baseY - trunkH - size * 0.08;
  g.fillStyle(0x7a8a3a, 1); // flat canopy, two tones
  g.fillEllipse(x, cy, size * 0.9, size * 0.22);
  g.fillStyle(0x93a34a, 1);
  g.fillEllipse(x - size * 0.12, cy - size * 0.04, size * 0.6, size * 0.14);
}

// Giraffe (savanna): body, four legs with dark hooves, spots, long neck held
// up or bent down while eating, small head with ossicones. facing = right (+1)
// or left (-1).
export function giraffe(g, x, baseY, size, eating, facing) {
  const f = facing >= 0 ? 1 : -1;
  const s = size;
  const X = (k) => x + f * k * s;
  const bodyY = baseY - s * 0.52;
  g.fillStyle(0x8a6b45, 1); // far legs (shaded)
  for (const k of [-0.18, 0.12]) g.fillRect(X(k) - s * 0.03, bodyY, s * 0.06, s * 0.52);
  g.fillStyle(0xd8b060, 1);
  g.fillEllipse(x, bodyY, s * 0.5, s * 0.26); // body
  for (const k of [-0.22, 0.16]) {
    // near legs + hooves
    g.fillStyle(0xd8b060, 1);
    g.fillRect(X(k) - s * 0.035, bodyY, s * 0.07, s * 0.47);
    g.fillStyle(0x4a3a28, 1);
    g.fillRect(X(k) - s * 0.035, baseY - s * 0.05, s * 0.07, s * 0.05);
  }
  g.fillStyle(0x9a7038, 1); // spots
  g.fillCircle(X(-0.1), bodyY - s * 0.03, s * 0.05);
  g.fillCircle(X(0.05), bodyY + s * 0.04, s * 0.045);
  g.fillCircle(X(0.14), bodyY - s * 0.05, s * 0.04);
  // neck: held up, or bent down to graze
  g.lineStyle(s * 0.09, 0xd8b060, 1);
  if (eating) {
    g.lineBetween(X(0.2), bodyY - s * 0.05, X(0.34), baseY - s * 0.08);
  } else {
    g.lineBetween(X(0.2), bodyY - s * 0.05, X(0.3), bodyY - s * 0.55);
  }
  const hx = eating ? X(0.38) : X(0.31);
  const hy = eating ? baseY - s * 0.05 : bodyY - s * 0.58;
  g.fillStyle(0xd8b060, 1);
  g.fillEllipse(hx, hy, s * 0.16, s * 0.09); // head
  g.fillStyle(0x9a7038, 1); // ossicones
  g.fillCircle(hx - f * s * 0.03, hy - s * 0.07, s * 0.02);
  g.fillCircle(hx + f * s * 0.02, hy - s * 0.07, s * 0.02);
  g.lineStyle(s * 0.02, 0x8a6b45, 1); // tail
  g.lineBetween(X(-0.24), bodyY - s * 0.02, X(-0.28), bodyY + s * 0.14);
}

// Elephant (savanna): round body, big ear, trunk and tusk, four legs. Use a
// small size for the calf next to the herd. facing = right (+1) or left (-1).
export function elephant(g, x, baseY, size, facing) {
  const f = facing >= 0 ? 1 : -1;
  const s = size;
  const X = (k) => x + f * k * s;
  const bodyY = baseY - s * 0.62;
  g.fillStyle(0x6f6f78, 1); // far legs
  for (const k of [-0.24, 0.2]) g.fillRect(X(k) - s * 0.09, bodyY, s * 0.18, s * 0.62);
  g.fillStyle(0x8a8a94, 1);
  g.fillEllipse(x, bodyY, s * 0.9, s * 0.66); // body
  for (const k of [-0.3, 0.12]) g.fillRect(X(k) - s * 0.1, bodyY, s * 0.2, s * 0.62);
  g.fillCircle(X(0.42), bodyY - s * 0.08, s * 0.26); // head
  g.fillStyle(0x77777f, 1); // ear
  g.fillEllipse(X(0.34), bodyY - s * 0.1, s * 0.22, s * 0.3);
  g.lineStyle(s * 0.1, 0x8a8a94, 1); // trunk
  g.lineBetween(X(0.58), bodyY + s * 0.02, X(0.6), baseY - s * 0.05);
  g.lineStyle(s * 0.045, 0xe8e4da, 1); // tusk
  g.lineBetween(X(0.55), bodyY + s * 0.1, X(0.66), baseY - s * 0.12);
  g.fillStyle(0x23262c, 1); // eye
  g.fillCircle(X(0.5), bodyY - s * 0.12, s * 0.025);
  g.lineStyle(s * 0.04, 0x77777f, 1); // tail
  g.lineBetween(X(-0.44), bodyY - s * 0.05, X(-0.5), bodyY + s * 0.2);
}

// Zebra (savanna): light body with black stripes, dark mane, muzzle and legs.
// facing = right (+1) or left (-1).
export function zebra(g, x, baseY, size, facing) {
  const f = facing >= 0 ? 1 : -1;
  const s = size;
  const X = (k) => x + f * k * s;
  const bodyY = baseY - s * 0.42;
  g.fillStyle(0x3a3a42, 1); // legs
  for (const k of [-0.24, -0.14, 0.12, 0.22]) {
    g.fillRect(X(k) - s * 0.03, bodyY, s * 0.06, s * 0.42);
  }
  g.fillStyle(0xe8e4da, 1);
  g.fillEllipse(x, bodyY, s * 0.62, s * 0.3); // body
  g.lineStyle(s * 0.05, 0x2e2e34, 1); // stripes across the body
  for (let i = -2; i <= 2; i++) {
    g.lineBetween(X(i * 0.1), bodyY - s * 0.13, X(i * 0.1) - f * s * 0.03, bodyY + s * 0.13);
  }
  g.lineStyle(s * 0.12, 0xe8e4da, 1); // neck
  g.lineBetween(X(0.22), bodyY - s * 0.06, X(0.32), bodyY - s * 0.24);
  g.fillStyle(0xe8e4da, 1); // head
  g.fillEllipse(X(0.36), bodyY - s * 0.28, s * 0.16, s * 0.1);
  g.fillStyle(0x2e2e34, 1); // mane + muzzle
  g.fillEllipse(X(0.34), bodyY - s * 0.33, s * 0.1, s * 0.05);
  g.fillEllipse(X(0.43), bodyY - s * 0.26, s * 0.06, s * 0.06);
}

// Grass tuft: a fan of blades from one point. Used for the dry grass of the
// savanna and the spinifex of the outback. color = blade colour.
export function grassTuft(g, x, baseY, size, color) {
  g.lineStyle(Math.max(1.5, size * 0.08), color, 1);
  for (let i = -2; i <= 2; i++) {
    g.lineBetween(x, baseY, x + i * size * 0.16, baseY - size * (1 - Math.abs(i) * 0.18));
  }
}

// Cherry tree (japan): dark trunk with two branches + a cloud of pink
// blossoms in a lighter and a darker tone.
export function cherryTree(g, x, baseY, size) {
  g.fillStyle(0x5a4030, 1);
  g.fillRect(x - size * 0.05, baseY - size * 0.5, size * 0.1, size * 0.5);
  g.lineStyle(size * 0.05, 0x5a4030, 1);
  g.lineBetween(x, baseY - size * 0.4, x - size * 0.14, baseY - size * 0.55);
  g.lineBetween(x, baseY - size * 0.45, x + size * 0.14, baseY - size * 0.6);
  const cy = baseY - size * 0.68;
  g.fillStyle(0xe890b0, 1); // blossom cloud
  g.fillCircle(x - size * 0.16, cy, size * 0.2);
  g.fillCircle(x + size * 0.16, cy - size * 0.02, size * 0.18);
  g.fillCircle(x, cy - size * 0.1, size * 0.22);
  g.fillStyle(0xf8bcd0, 1); // sunlit blossoms
  g.fillCircle(x - size * 0.06, cy - size * 0.12, size * 0.14);
  g.fillCircle(x + size * 0.1, cy - size * 0.04, size * 0.1);
}

// Stone lantern (japan): base, shaft, light box with a dark opening, roof and
// jewel. Lights mode draws only the warm glow in the box, a bit larger.
export function stoneLantern(g, x, baseY, size, lights) {
  if (lights) {
    g.fillStyle(0xffd86b, 1);
    g.fillCircle(x, baseY - size * 0.58, size * 0.13);
    return;
  }
  g.fillStyle(0x8a8a92, 1);
  g.fillRect(x - size * 0.16, baseY - size * 0.1, size * 0.32, size * 0.1); // base
  g.fillRect(x - size * 0.05, baseY - size * 0.45, size * 0.1, size * 0.35); // shaft
  g.fillRect(x - size * 0.14, baseY - size * 0.72, size * 0.28, size * 0.27); // box
  g.fillStyle(0x6f6f78, 1); // roof + jewel
  g.fillTriangle(x - size * 0.22, baseY - size * 0.72, x + size * 0.22, baseY - size * 0.72, x, baseY - size * 0.92);
  g.fillRect(x - size * 0.04, baseY - size * 0.98, size * 0.08, size * 0.08);
  g.fillStyle(0x3a3a42, 1); // opening
  g.fillRect(x - size * 0.07, baseY - size * 0.66, size * 0.14, size * 0.15);
}

// Rubber tree (jungle): straight trunk with a diagonal tapping cut and a
// white latex cup, glossy dark-green canopy with reddish young leaves.
export function rubberTree(g, x, baseY, size) {
  const trunkH = size * 0.55;
  g.fillStyle(0x8a7a5a, 1);
  g.fillRect(x - size * 0.06, baseY - trunkH, size * 0.12, trunkH);
  g.fillStyle(0x6a5a40, 1); // shaded side
  g.fillRect(x + size * 0.02, baseY - trunkH, size * 0.04, trunkH);
  g.lineStyle(Math.max(1.5, size * 0.03), 0x4a3a28, 1); // tapping cut
  g.lineBetween(x - size * 0.06, baseY - trunkH * 0.3, x + size * 0.06, baseY - trunkH * 0.45);
  g.fillStyle(0xe8e4da, 1); // latex cup
  g.fillRect(x - size * 0.11, baseY - trunkH * 0.52, size * 0.08, size * 0.06);
  const cy = baseY - trunkH - size * 0.16;
  g.fillStyle(0x2f6a38, 1); // canopy
  g.fillCircle(x, cy, size * 0.28);
  g.fillCircle(x - size * 0.2, cy + size * 0.06, size * 0.2);
  g.fillCircle(x + size * 0.2, cy + size * 0.04, size * 0.19);
  g.fillStyle(0x3f8a48, 1); // lit leaves
  g.fillCircle(x - size * 0.08, cy - size * 0.1, size * 0.16);
  g.fillStyle(0xc05a40, 1); // reddish young leaf
  g.fillCircle(x + size * 0.14, cy - size * 0.14, size * 0.07);
}

// Toucan/parrot perched on a branch (jungle): round body, big orange beak,
// pale throat patch, tail and feet. body = feather colour, (x, y) = body
// centre.
export function parrot(g, x, y, size, body) {
  const s = size;
  g.lineStyle(s * 0.07, body, 1); // tail
  g.lineBetween(x - s * 0.18, y + s * 0.12, x - s * 0.4, y + s * 0.34);
  g.fillStyle(body, 1);
  g.fillEllipse(x, y, s * 0.5, s * 0.6); // body
  g.fillCircle(x + s * 0.1, y - s * 0.3, s * 0.2); // head
  g.fillStyle(0xf2a030, 1); // big beak
  g.fillTriangle(x + s * 0.24, y - s * 0.38, x + s * 0.24, y - s * 0.2, x + s * 0.62, y - s * 0.26);
  g.fillStyle(0xf8f4e8, 1); // throat patch
  g.fillCircle(x + s * 0.14, y - s * 0.18, s * 0.09);
  g.fillStyle(0x23262c, 1); // eye
  g.fillCircle(x + s * 0.12, y - s * 0.34, s * 0.03);
  g.fillStyle(0xf2a030, 1); // feet
  g.fillRect(x - s * 0.08, y + s * 0.26, s * 0.05, s * 0.1);
  g.fillRect(x + s * 0.02, y + s * 0.26, s * 0.05, s * 0.1);
}

// Fan of big banana leaves (jungle): thick strokes radiating from one point.
export function bananaLeaves(g, x, baseY, size, color) {
  g.lineStyle(Math.max(3, size * 0.12), color, 1);
  for (let i = 0; i < 5; i++) {
    const a = -Math.PI * 0.9 + (i / 4) * Math.PI * 0.8;
    g.lineBetween(x, baseY, x + Math.cos(a) * size * 0.5, baseY + Math.sin(a) * size * 0.5);
  }
}

// Fern (jungle): five arching fronds from one point, drawn as bent polylines.
export function fern(g, x, baseY, size, color) {
  g.lineStyle(Math.max(1.5, size * 0.07), color, 1);
  for (let i = -2; i <= 2; i++) {
    const dir = i === 0 ? 1 : Math.sign(i);
    let px = x;
    let py = baseY;
    const steps = 4;
    for (let s = 1; s <= steps; s++) {
      const t = s / steps;
      const nx = x + dir * size * 0.55 * t * t;
      const ny = baseY - size * (0.95 * t - 0.3 * t * t);
      g.lineBetween(px, py, nx, ny);
      px = nx;
      py = ny;
    }
  }
}

// Mushroom (jungle): thick pale stem + rounded brown cap with a light spot.
export function mushroom(g, x, baseY, size) {
  g.fillStyle(0xe8dcc0, 1);
  g.fillRect(x - size * 0.12, baseY - size * 0.5, size * 0.24, size * 0.5);
  g.fillStyle(0xb06a3a, 1);
  g.fillEllipse(x, baseY - size * 0.5, size, size * 0.5);
  g.fillStyle(0xc88a52, 1);
  g.fillEllipse(x - size * 0.15, baseY - size * 0.56, size * 0.4, size * 0.18);
}

// Red kangaroo in side view, comic style like polarBear: bold outline, one
// light (belly) and one dark (far limbs) shade, soft ground shadow. size is
// the height from the ground to the ear tips. opts: facing (1 right, -1 left),
// hopping (mid-jump, body leaning forward), lift (px above the ground, the
// shadow stays on it), joey (head peeking from the pouch).
// Coordinates below are in units of size: kx forward, ky up from baseY.
export function kangaroo(g, x, baseY, size, opts = {}) {
  const f = (opts.facing ?? 1) >= 0 ? 1 : -1;
  const s = size;
  const lift = opts.lift ?? 0;
  const P = (kx, ky) => ({ x: x + f * kx * s, y: baseY - lift - ky * s });
  // An ellipse as points, rotated by r (positive: the top leans forward).
  const oval = (cx, cy, rx, ry, r = 0) => {
    const pts = [];
    for (let i = 0; i < 20; i++) {
      const t = (i / 20) * Math.PI * 2;
      const lx = rx * Math.cos(t);
      const ly = ry * Math.sin(t);
      pts.push(P(cx + lx * Math.cos(r) + ly * Math.sin(r), cy - lx * Math.sin(r) + ly * Math.cos(r)));
    }
    return pts;
  };
  const poly = (list) => list.map(([kx, ky]) => P(kx, ky));

  const FUR = 0xb0703a;
  const DARK = 0x86522c;
  const BELLY = 0xe2c096;
  const EAR_IN = 0x6a3f22;

  // [points, colour] in drawing order (back to front)
  const shapes = opts.hopping
    ? [
        [poly([[-0.14, 0.27], [-0.34, 0.1], [-0.54, 0.03], [-0.55, 0.07], [-0.36, 0.15], [-0.14, 0.33]]), DARK], // far leg
        [poly([[-0.1, 0.44], [-0.4, 0.43], [-0.72, 0.48], [-0.74, 0.45], [-0.42, 0.35], [-0.08, 0.33]]), FUR], // tail
        [poly([[-0.1, 0.25], [-0.3, 0.07], [-0.5, 0.0], [-0.51, 0.04], [-0.32, 0.12], [-0.06, 0.3]]), FUR], // near foot
        [oval(-0.08, 0.3, 0.17, 0.12, -0.6), FUR], // thigh
        [oval(0.09, 0.42, 0.25, 0.135, 0.35), FUR], // body
        [oval(0.12, 0.37, 0.14, 0.055, 0.35), BELLY],
        [oval(0.28, 0.555, 0.08, 0.06, 0.6), FUR], // neck
        [poly([[0.26, 0.65], [0.3, 0.68], [0.2, 0.8]]), FUR], // ears, swept back
        [poly([[0.3, 0.67], [0.34, 0.67], [0.27, 0.79]]), FUR],
        [oval(0.34, 0.62, 0.09, 0.065, -0.1), FUR], // head
        [oval(0.43, 0.6, 0.07, 0.04, -0.15), FUR], // snout
        [oval(0.31, 0.44, 0.028, 0.075, 0.9), DARK], // arm
      ]
    : [
        [poly([[-0.2, 0.0], [0.22, 0.0], [0.22, 0.04], [-0.16, 0.07]]), DARK], // far foot
        [poly([[-0.1, 0.3], [-0.3, 0.14], [-0.5, 0.05], [-0.68, 0.015], [-0.66, 0.0], [-0.46, 0.0], [-0.26, 0.04], [-0.02, 0.17]]), FUR], // tail on the ground
        [poly([[-0.12, 0.0], [0.32, 0.0], [0.32, 0.04], [0.2, 0.065], [-0.08, 0.09]]), FUR], // near foot
        [oval(-0.02, 0.24, 0.18, 0.2), FUR], // thigh
        [oval(0.05, 0.45, 0.165, 0.27, 0.25), FUR], // body
        [oval(0.11, 0.45, 0.085, 0.18, 0.25), BELLY],
        [oval(0.13, 0.7, 0.07, 0.1, 0.45), FUR], // neck
        [poly([[0.11, 0.84], [0.16, 0.86], [0.09, 1.0]]), FUR], // ears
        [poly([[0.15, 0.86], [0.2, 0.85], [0.17, 0.99]]), FUR],
        [oval(0.18, 0.8, 0.09, 0.07, -0.2), FUR], // head
        [oval(0.275, 0.775, 0.07, 0.045, -0.25), FUR], // snout
        [oval(0.2, 0.55, 0.03, 0.09, 0.65), DARK], // arm
      ];
  if (opts.joey && !opts.hopping) {
    shapes.push([oval(0.16, 0.43, 0.05, 0.04), FUR]); // joey in the pouch
    shapes.push([poly([[0.13, 0.46], [0.16, 0.47], [0.12, 0.53]]), FUR]);
  }

  g.fillStyle(0x000000, 0.18); // ground shadow
  g.fillEllipse(x - f * s * 0.12, baseY, s * (lift ? 0.7 : 0.95), s * 0.07);

  // Outline: every shape stamped in the outline colour around its position,
  // then the colours on top - outer contour only, no lines inside the body.
  const o = Math.max(1.5, s * 0.025);
  g.fillStyle(OUTLINE, 1);
  for (const [dx, dy] of [[o, 0], [-o, 0], [0, o], [0, -o], [o * 0.7, o * 0.7], [-o * 0.7, o * 0.7], [o * 0.7, -o * 0.7], [-o * 0.7, -o * 0.7]]) {
    for (const [pts] of shapes) g.fillPoints(pts.map((p) => ({ x: p.x + dx, y: p.y + dy })), true);
  }
  for (const [pts, col] of shapes) {
    g.fillStyle(col, 1);
    g.fillPoints(pts, true);
  }

  // inner ears, eye, nose
  const ears = opts.hopping
    ? [[[0.265, 0.67], [0.285, 0.68], [0.225, 0.77]], [[0.305, 0.68], [0.325, 0.68], [0.28, 0.765]]]
    : [[[0.12, 0.86], [0.145, 0.865], [0.105, 0.96]], [[0.16, 0.865], [0.185, 0.86], [0.17, 0.95]]];
  g.fillStyle(EAR_IN, 1);
  for (const e of ears) g.fillPoints(poly(e), true);
  const eye = opts.hopping ? P(0.37, 0.635) : P(0.2, 0.815);
  const nose = opts.hopping ? P(0.495, 0.612) : P(0.34, 0.788);
  g.fillStyle(0x1a1a1a, 1);
  g.fillCircle(eye.x, eye.y, Math.max(1.2, s * 0.018));
  g.fillCircle(nose.x, nose.y, Math.max(1.2, s * 0.02));
  if (opts.joey && !opts.hopping) {
    const je = P(0.18, 0.44);
    g.fillCircle(je.x, je.y, Math.max(1, s * 0.011));
  }
}

// Emu (outback): shaggy dark body, long bare neck, two strong legs.
// facing = right (+1) or left (-1).
export function emu(g, x, baseY, size, facing) {
  const f = facing >= 0 ? 1 : -1;
  const s = size;
  const X = (k) => x + f * k * s;
  const bodyY = baseY - s * 0.55;
  g.fillStyle(0x8a7a5a, 1); // legs
  for (const k of [-0.08, 0.1]) g.fillRect(X(k) - s * 0.03, bodyY, s * 0.06, s * 0.55);
  g.fillStyle(0x4a4a52, 1);
  g.fillEllipse(x, bodyY, s * 0.55, s * 0.42); // shaggy body
  g.fillStyle(0x62626c, 1);
  g.fillEllipse(x - f * s * 0.1, bodyY - s * 0.05, s * 0.3, s * 0.2);
  g.lineStyle(s * 0.08, 0x5a5a62, 1); // neck
  g.lineBetween(X(0.2), bodyY - s * 0.1, X(0.32), bodyY - s * 0.5);
  g.fillStyle(0x5a5a62, 1);
  g.fillEllipse(X(0.34), bodyY - s * 0.55, s * 0.14, s * 0.1); // head
  g.fillStyle(0x23262c, 1);
  g.fillCircle(X(0.37), bodyY - s * 0.57, s * 0.02); // eye
  g.fillRect(X(0.4), bodyY - s * 0.56, s * 0.06, s * 0.03); // beak
}

// Eucalyptus/gum tree (outback): pale smooth trunk with dark bark patches,
// droopy blue-green canopy of hanging leaf clusters.
export function eucalyptus(g, x, baseY, size) {
  const trunkH = size * 0.6;
  g.fillStyle(0xd8d0c0, 1);
  g.fillRect(x - size * 0.05, baseY - trunkH, size * 0.1, trunkH);
  g.fillStyle(0x9a8a7a, 1); // bark patches
  g.fillRect(x - size * 0.05, baseY - trunkH * 0.7, size * 0.04, size * 0.08);
  g.fillRect(x + size * 0.01, baseY - trunkH * 0.35, size * 0.04, size * 0.1);
  g.lineStyle(Math.max(2, size * 0.035), 0xd8d0c0, 1); // branches
  g.lineBetween(x, baseY - trunkH * 0.8, x - size * 0.16, baseY - trunkH);
  g.lineBetween(x, baseY - trunkH * 0.85, x + size * 0.16, baseY - trunkH * 1.02);
  const cy = baseY - trunkH - size * 0.12;
  g.fillStyle(0x6a8a6a, 1); // canopy clusters
  g.fillEllipse(x - size * 0.2, cy, size * 0.3, size * 0.16);
  g.fillEllipse(x + size * 0.2, cy - size * 0.04, size * 0.3, size * 0.16);
  g.fillEllipse(x, cy - size * 0.1, size * 0.36, size * 0.18);
  g.fillStyle(0x82a282, 1); // lit cluster
  g.fillEllipse(x - size * 0.08, cy - size * 0.14, size * 0.2, size * 0.1);
  g.fillStyle(0x6a8a6a, 1); // hanging strands
  g.fillEllipse(x - size * 0.24, cy + size * 0.1, size * 0.1, size * 0.16);
  g.fillEllipse(x + size * 0.24, cy + size * 0.08, size * 0.09, size * 0.15);
}

// ------------------------------------------------------------------ winter

export const BAUBLES = [0xe8402f, 0xffd23f, 0x4aa8ff, 0xff7ac0];

// Five-pointed star, centre (x, y), outer radius r.
export function star(g, x, y, r, color) {
  const points = [];
  for (let i = 0; i < 10; i += 1) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const q = i % 2 === 0 ? r : r * 0.45;
    points.push({ x: x + Math.cos(a) * q, y: y + Math.sin(a) * q });
  }
  g.fillStyle(color, 1);
  g.fillPoints(points, true);
}

// One light: a bauble by day, with lights = true a glow for the lights layer.
export function bauble(g, x, y, r, color, lights) {
  if (lights) {
    g.fillStyle(color, 0.35);
    g.fillCircle(x, y, r * 2.2);
  }
  g.fillStyle(color, 1);
  g.fillCircle(x, y, r);
}

// The mountain pine with garlands, baubles and a star (same shape as pine()).
// lights = true draws only what glows at night.
export function decoratedPine(g, x, baseY, size, color, lights = false) {
  if (!lights) pine(g, x, baseY, size, color);
  const r = Math.max(1.6, size * 0.032);
  for (let i = 0; i < 3; i += 1) {
    const tw = size * (0.62 - i * 0.16) * 0.78;
    const ty = baseY - size * (0.16 + i * 0.26) - size * 0.07;
    if (!lights) {
      g.lineStyle(Math.max(1.5, size * 0.022), 0xf2d060, 1);
      const sag = (t) => ty + size * 0.045 * (1 - t * t);
      for (let k = -4; k < 4; k += 1) g.lineBetween(x + (tw * k) / 4, sag(k / 4), x + (tw * (k + 1)) / 4, sag((k + 1) / 4));
    }
    [-0.72, -0.24, 0.24, 0.72].forEach((t, k) => {
      bauble(g, x + tw * t, ty + size * 0.05 * (1 - t * t) + r, r, BAUBLES[(i + k) % BAUBLES.length], lights);
    });
  }
  const top = baseY - size * 1.08;
  if (lights) bauble(g, x, top, size * 0.05, 0xffe27a, true);
  star(g, x, top, size * 0.1, 0xffe27a);
}

const PARCELS = [[0xd9402f, 0xffd23f], [0x2f7fd0, 0xf4f4f4], [0x3f9a4a, 0xe8402f], [0xf0b429, 0x8a3fc0]];

// A wrapped present standing on baseY: paper, ribbon cross, bow.
export function parcel(g, x, baseY, size, look, tall = false) {
  const [paper, ribbon] = PARCELS[look % PARCELS.length];
  const w = size;
  const h = size * (tall ? 1.15 : 0.72);
  g.fillStyle(paper, 1);
  g.fillRect(x - w / 2, baseY - h, w, h);
  g.fillStyle(ribbon, 1);
  g.fillRect(x - w * 0.09, baseY - h, w * 0.18, h);
  g.fillRect(x - w / 2, baseY - h * 0.6, w, w * 0.15);
  g.fillEllipse(x - w * 0.17, baseY - h - w * 0.08, w * 0.32, w * 0.2);
  g.fillEllipse(x + w * 0.17, baseY - h - w * 0.08, w * 0.32, w * 0.2);
  g.lineStyle(Math.max(1.5, size * 0.07), OUTLINE, 1);
  g.strokeRect(x - w / 2, baseY - h, w, h);
}
