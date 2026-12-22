// Progress backup: turns the saved game into one line of text and back.
// Phaser-free and DOM-free; the overlay (src/systems/backupOverlay.js) only
// shows the result.
//
// The code is scrambled with a key that ships in this file. That keeps honest
// players honest, it is NOT protection: localStorage can be edited anyway. It
// is written by hand because WebCrypto does not exist on plain http pages,
// and it needs no server on purpose - a backup must still load after the
// server was reinstalled.
//
// Format: "TyreToss<version>." + base64url( scramble( checksum + JSON ) ).
// Never change KEY or the steps of an existing version, or saved codes stop
// loading; add a new version instead.

import { CONFIG } from './config.js';
import { clampPrestige } from './progress.js';
import { cleanPlayerName } from './playerName.js';
import { mulberry32 } from './random.js';
import { validTour } from './world/tour.js';
import { sanitizeProgress, sanitizeEntries } from './systems/Storage.js';

export const BACKUP_VERSION = 1;
const KEY = 'Rolli rollt und rollt und rollt';
const CHECKSUM_BYTES = 4;

// FNV-1a, 32 bit.
function hash(bytes) {
  let h = 0x811c9dc5;
  for (const b of bytes) h = Math.imul(h ^ b, 0x01000193) >>> 0;
  return h;
}

// XOR with a key stream; running it twice gives the input back.
function scramble(bytes) {
  const rand = mulberry32(hash(new TextEncoder().encode(KEY)));
  return bytes.map((b) => b ^ Math.floor(rand() * 256));
}

function toBase64Url(bytes) {
  let binary = '';
  for (const b of bytes) binary += String.fromCharCode(b);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(text) {
  const binary = atob(text.replace(/-/g, '+').replace(/_/g, '/'));
  return Uint8Array.from(binary, (c) => c.charCodeAt(0));
}

function validDate(value) {
  return typeof value === 'string' && !Number.isNaN(new Date(value).getTime()) ? value : null;
}

// The throw details of a leaderboard entry (see GameScene.onThrowEnded()).
const STAT_NUMBERS = ['steps', 'tricks', 'helpers', 'bounces', 'topSpeed'];
const END_REASONS = ['stopped', 'pothole', 'timeout'];

function cleanStats(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const stats = {};
  for (const key of STAT_NUMBERS) {
    if (Number.isFinite(raw[key]) && raw[key] >= 0) stats[key] = raw[key];
  }
  if (END_REASONS.includes(raw.endReason)) stats.endReason = raw.endReason;
  return stats;
}

function cleanEntry(raw) {
  const entry = {
    name: raw.name,
    distance: raw.distance,
    date: validDate(raw.date),
    prestige: clampPrestige(raw.prestige),
  };
  if (typeof raw.id === 'string') entry.id = raw.id.slice(0, 40);
  if (raw.stats !== undefined) entry.stats = cleanStats(raw.stats);
  return entry;
}

// Only known fields with the expected types: a backup is text from outside.
function cleanBackup(raw) {
  return {
    savedAt: validDate(raw.savedAt),
    progress: sanitizeProgress(raw.progress),
    name: cleanPlayerName(raw.name),
    tour: validTour(raw.tour, CONFIG) ? { deck: raw.tour.deck, pos: raw.tour.pos } : null,
    leaderboard: sanitizeEntries(Array.isArray(raw.leaderboard) ? raw.leaderboard : [])
      .filter((e) => e.distance >= 0)
      .map(cleanEntry)
      .sort((a, b) => b.distance - a.distance)
      .slice(0, CONFIG.LEADERBOARD_MAX),
  };
}

export function encodeBackup(data) {
  const json = new TextEncoder().encode(JSON.stringify(data));
  const bytes = new Uint8Array(CHECKSUM_BYTES + json.length);
  new DataView(bytes.buffer).setUint32(0, hash(json));
  bytes.set(json, CHECKSUM_BYTES);
  return `TyreToss${BACKUP_VERSION}.${toBase64Url(scramble(bytes))}`;
}

// Returns { data } or { error: 'empty' | 'invalid' | 'version' }. Never
// throws. Line breaks and spaces (mail, chat) do not matter.
export function decodeBackup(text) {
  const code = String(text ?? '').replace(/\s+/g, '');
  if (code === '') return { error: 'empty' };
  const match = /^TyreToss(\d+)\.([\w-]+)$/.exec(code);
  if (!match) return { error: 'invalid' };
  if (Number(match[1]) > BACKUP_VERSION) return { error: 'version' };
  try {
    const bytes = scramble(fromBase64Url(match[2]));
    const json = bytes.slice(CHECKSUM_BYTES);
    if (new DataView(bytes.buffer).getUint32(0) !== hash(json)) return { error: 'invalid' };
    const raw = JSON.parse(new TextDecoder().decode(json));
    if (!raw || typeof raw !== 'object' || !raw.progress || typeof raw.progress !== 'object') {
      return { error: 'invalid' };
    }
    return { data: cleanBackup(raw) };
  } catch {
    return { error: 'invalid' };
  }
}

// Everything except the settings: language and sound belong to the device.
// The leaderboard is the one in this browser, never the shared server list.
export async function collectBackup(storage, now = new Date()) {
  return {
    savedAt: now.toISOString(),
    progress: await storage.loadProgress(),
    name: await storage.loadPlayerName(),
    tour: storage.loadTour(),
    leaderboard: await storage.loadLocalLeaderboard(),
  };
}

// Replaces the saved game with `data` (from decodeBackup). All or nothing: if
// the browser refuses a part (storage full), the old saved game is put back
// and the error goes on to the caller.
export async function restoreBackup(storage, data) {
  const before = await collectBackup(storage);
  try {
    await writeBackup(storage, data);
  } catch (error) {
    await writeBackup(storage, before);
    throw error;
  }
}

async function writeBackup(storage, data) {
  await storage.saveProgress(data.progress);
  await storage.savePlayerName(data.name);
  storage.saveTour(data.tour);
  await storage.saveLocalLeaderboard(data.leaderboard);
}

// File name for a downloaded backup, so several players and stars can be told
// apart: "<base>-Rolli-prestige-3-2026-12-22.txt" (local date). Characters
// that file systems do not like become "-"; without a name that part is left out.
export function backupFileName(base, data, now = new Date()) {
  const name = data.name.replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-+|-+$/g, '');
  const two = (n) => String(n).padStart(2, '0');
  const day = `${now.getFullYear()}-${two(now.getMonth() + 1)}-${two(now.getDate())}`;
  return `${[base, name, `prestige-${data.progress.prestige}`, day].filter(Boolean).join('-')}.txt`;
}

// Sum of all upgrade levels, for the comparison before loading.
export function upgradeLevels(progress) {
  return Object.values(progress.upgrades).reduce((sum, level) => sum + level, 0);
}
