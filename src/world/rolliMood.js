// Rolli's facial expression (pure, no Phaser). GameScene calls moodFor()
// every frame; RolliFace shows the matching 'face-<mood>' texture and adds
// the blink on top of 'happy' itself.

import { CONFIG } from '../config.js';

// state: 'aiming' | 'flying' | 'ended' (GameScene.state)
// phase: tyre phase 'flying' | 'rolling' | 'stopped', or null without a tyre
// lastTone: 'good' | 'bad' | null - tone of the last object event
// eventAgeMs: ms since that event (Infinity when there was none)
export function moodFor({ state, phase = null, flat = false, vy = 0, lastTone = null, eventAgeMs = Infinity }) {
  if (state === 'ended') return flat ? 'sad' : 'dizzy';
  const fresh = eventAgeMs < CONFIG.ROLLI_REACT_MS;
  if (fresh && lastTone === 'bad') return 'scared';
  if (fresh && lastTone === 'good') return 'joy';
  if (flat) return 'sad';
  if (state === 'aiming' || phase === null) return 'happy';
  if (phase === 'flying' && vy > 2) return 'excited';
  return 'focused';
}
