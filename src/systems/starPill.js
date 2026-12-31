// Star pill ("★ 3"): the number of retread stars on a coloured pill, one
// colour per star. Used everywhere a star COUNT is shown - a row of up to nine
// stars cannot be counted at a glance. Pure drawing - no game logic.

import { CONFIG } from '../config.js';
import { centredTexture } from '../world/textures.js';

const OUTLINE = 0x1a1a1a;
const BORDER = 2;

export function starLabel(stars) {
  return `\u2605 ${stars}`;
}

/**
 * @param {Phaser.Scene} scene
 * @param {number} x anchor x (interpreted by align)
 * @param {number} y vertical centre
 * @param {number} stars 1..CONFIG.PRESTIGE_MAX
 * @param {object} opts { align: 'left' | 'right', fontSize }
 * @returns {Phaser.GameObjects.Container} centred on the pill, width/height set
 */
export function starPill(scene, x, y, stars, { align = 'left', fontSize = 18 } = {}) {
  const label = scene.add
    .text(0, 0, starLabel(stars), {
      fontFamily: 'Arial, sans-serif',
      fontSize: `${fontSize}px`,
      fontStyle: 'bold',
      color: '#1a1a1a',
    })
    .setOrigin(0.5);
  const w = Math.ceil(label.width) + 20;
  const h = fontSize + 8;
  const key = centredTexture(scene, `star-pill-${stars}-${w}x${h}`, (g) => {
    g.fillStyle(CONFIG.PRESTIGE_PILL_COLORS[stars], 1);
    g.fillRoundedRect(-w / 2, -h / 2, w, h, h / 2);
    g.lineStyle(BORDER, OUTLINE, 1);
    g.strokeRoundedRect(-w / 2, -h / 2, w, h, h / 2);
  }, w + 2 * BORDER, h + 2 * BORDER);
  const centreX = align === 'right' ? x - w / 2 : x + w / 2;
  return scene.add.container(centreX, y, [scene.add.image(0, 0, key), label]).setSize(w, h);
}
