// TyreToss Turbo - shared mute toggle (phase 3). Flips sound.muted and
// persists it with a load-modify-save of the settings, so changing one field
// never wipes the other. No Phaser import.

import { sound } from './Sound.js';
import { storage } from './Storage.js';

const OUTLINE = 0x1a1a1a;

export function isMuted() {
  return sound.muted;
}

export async function setMuted(muted) {
  sound.setMuted(muted);
  const settings = await storage.loadSettings();
  await storage.saveSettings({ ...settings, muted });
}

export function toggleMuted() {
  return setMuted(!sound.muted);
}

// ---- music toggle (same load-modify-save pattern) --------------------------

export function isMusicOn() {
  return sound.musicEnabled;
}

export async function setMusicOn(on) {
  sound.setMusicEnabled(on);
  const settings = await storage.loadSettings();
  await storage.saveSettings({ ...settings, music: !!on });
}

export function toggleMusic() {
  return setMusicOn(!sound.musicEnabled);
}

// Draws the speaker button (background + icon) centred on (0, 0) of the given
// Graphics object. Used by MenuScene and HudScene so both look the same.
// 54x36 rounded button like the language switcher.
export function drawMuteButton(g, muted) {
  g.clear();
  g.fillStyle(muted ? 0x9aa0a8 : 0xe8e8e8, 1);
  g.fillRoundedRect(-27, -18, 54, 36, 9);
  g.lineStyle(3, OUTLINE, 1);
  g.strokeRoundedRect(-27, -18, 54, 36, 9);

  // speaker body + cone
  g.fillStyle(OUTLINE, 1);
  g.fillRect(-16, -5, 7, 10);
  g.fillTriangle(-9, -5, -1, -12, -1, 12);
  g.fillRect(-9, -5, 8, 10);

  if (muted) {
    // red cross instead of sound waves
    g.lineStyle(3, 0xd23f3f, 1);
    g.lineBetween(4, -7, 16, 7);
    g.lineBetween(16, -7, 4, 7);
  } else {
    // two sound waves
    g.lineStyle(2.5, OUTLINE, 1);
    g.beginPath();
    g.arc(2, 0, 7, -Math.PI / 3, Math.PI / 3);
    g.strokePath();
    g.beginPath();
    g.arc(2, 0, 12, -Math.PI / 3, Math.PI / 3);
    g.strokePath();
  }
}

// Draws the music button (background + eighth note) centred on (0, 0) of the
// given Graphics object, in the same 54x36 style as drawMuteButton. Off: grey
// button with a diagonal red stroke. Used by MenuScene and HudScene.
export function drawMusicButton(g, on) {
  g.clear();
  g.fillStyle(on ? 0xe8e8e8 : 0x9aa0a8, 1);
  g.fillRoundedRect(-27, -18, 54, 36, 9);
  g.lineStyle(3, OUTLINE, 1);
  g.strokeRoundedRect(-27, -18, 54, 36, 9);

  if (on) {
    // eighth note: filled oval head, stem up on the right, small flag
    g.fillStyle(OUTLINE, 1);
    g.fillEllipse(-6, 8, 12, 9);
    g.fillRect(3, -12, 2.5, 20);
    g.beginPath();
    g.moveTo(5.5, -12);
    g.lineTo(13, -8);
    g.lineTo(13, -2);
    g.lineTo(5.5, -6);
    g.closePath();
    g.fillPath();
  } else {
    // grey note shape dimmed away + red diagonal
    g.fillStyle(0x6b7078, 1);
    g.fillEllipse(-6, 8, 12, 9);
    g.fillRect(3, -12, 2.5, 20);
    g.lineStyle(3, 0xd23f3f, 1);
    g.lineBetween(-14, -11, 14, 11);
  }
}