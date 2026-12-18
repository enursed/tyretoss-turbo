// Texture key for the tyre sprite, depending on the prestige (retread stars).
// Prestige 0 uses the classic 'tyre' / 'tyre-flat' textures (unchanged);
// every star level gets its own rim colour baked into 'tyre-p<n>' /
// 'tyre-flat-p<n>' (BootScene builds them from CONFIG.PRESTIGE_RIM_COLORS).
// Pure logic - no Phaser - so it is unit-testable.

import { clampPrestige } from '../progress.js';

export function tyreTextureKey(prestige, flat = false) {
  const p = clampPrestige(prestige);
  if (p === 0) return flat ? 'tyre-flat' : 'tyre';
  return flat ? `tyre-flat-p${p}` : `tyre-p${p}`;
}