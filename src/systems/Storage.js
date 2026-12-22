// Storage interface + LocalStorageBackend + RemoteLeaderboardBackend (shared
// leaderboard with local fallback). All keys are prefixed "tyretoss.".
// The instance `storage` is created lazily enough that importing this module
// never touches window.localStorage (tests pass a fake storage object instead).

import { CONFIG } from '../config.js';
import { defaultProgress, defaultLeaderboard, insertScore, clampPrestige, bestPerPlayer } from '../progress.js';

const KEY_SETTINGS = 'tyretoss.settings';
const KEY_PROGRESS = 'tyretoss.progress';
const KEY_LEADERBOARD = 'tyretoss.leaderboard';
const KEY_NAME = 'tyretoss.playerName';
const KEY_TOUR = 'tyretoss.tour';

// null = not chosen yet; detectLanguage() then falls back to the browser
// language (an English browser must not get German by accident).
// muted = sound is off (phase 3); the M key and the speaker icons toggle it.
// music = background music on; the note buttons and the N key toggle it.
// Old saved settings without `music` merge onto these defaults (-> true).
export const DEFAULT_SETTINGS = Object.freeze({ language: null, muted: false, music: true });
export const DEFAULT_PLAYER_NAME = '';

export class LocalStorageBackend {
  // storageObject defaults to window.localStorage, but is resolved lazily on
  // first use so that importing this module (e.g. in tests) never touches it.
  constructor(storageObject = null) {
    this._storage = storageObject;
  }

  get storage() {
    if (!this._storage) this._storage = window.localStorage;
    return this._storage;
  }

  async loadSettings() {
    let raw = null;
    try {
      raw = this.storage.getItem(KEY_SETTINGS);
    } catch {
      raw = null;
    }
    if (raw === null || raw === undefined) return { ...DEFAULT_SETTINGS };
    try {
      const parsed = JSON.parse(raw);
      if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) {
        return { ...DEFAULT_SETTINGS };
      }
      return { ...DEFAULT_SETTINGS, ...parsed };
    } catch {
      return { ...DEFAULT_SETTINGS }; // broken JSON -> defaults
    }
  }

  async saveSettings(settings) {
    const merged = { ...DEFAULT_SETTINGS, ...settings };
    this.storage.setItem(KEY_SETTINGS, JSON.stringify(merged));
    return merged;
  }

  // ---------- phase 2: progress / leaderboard / player name ----------

  // World tour position (src/world/tour.js). Synchronous on purpose: the
  // Game scene needs it while it builds the first frame. Returns the parsed
  // object or null; tour.js validates it.
  loadTour() {
    try {
      const raw = this.storage.getItem(KEY_TOUR);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }

  saveTour(tour) {
    try {
      this.storage.setItem(KEY_TOUR, JSON.stringify(tour));
    } catch {
      // storage full or blocked: the tour simply starts fresh next time
    }
  }

  async loadProgress() {
    let raw = null;
    try {
      raw = this.storage.getItem(KEY_PROGRESS);
    } catch {
      raw = null;
    }
    if (raw === null || raw === undefined) return defaultProgress();
    try {
      const parsed = JSON.parse(raw);
      if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) {
        return defaultProgress();
      }
      return sanitizeProgress(parsed);
    } catch {
      return defaultProgress(); // broken JSON -> defaults
    }
  }

  async saveProgress(progress) {
    this.storage.setItem(KEY_PROGRESS, JSON.stringify(progress));
    return progress;
  }

  // view 'top' (default): the stored top-10 list. view 'players': the best
  // throw per player (first entry per name), same entry shape.
  async loadLeaderboard({ view = 'top' } = {}) {
    let raw = null;
    try {
      raw = this.storage.getItem(KEY_LEADERBOARD);
    } catch {
      raw = null;
    }
    if (raw === null || raw === undefined) return defaultLeaderboard();
    let parsed;
    try {
      parsed = JSON.parse(raw);
    } catch {
      return defaultLeaderboard(); // broken JSON -> defaults
    }
    if (!Array.isArray(parsed)) return defaultLeaderboard();
    // keep only entries that look like scores
    const entries = parsed.filter(
      (e) =>
        e !== null &&
        typeof e === 'object' &&
        typeof e.distance === 'number' &&
        typeof e.name === 'string'
    );
    return view === 'players' ? bestPerPlayer(entries) : entries;
  }

  // Inserts the entry, saves the new top list and returns
  // { leaderboard, rank } (rank 1-based or null when it did not make the cut).
  async submitScore(entry) {
    const current = await this.loadLeaderboard();
    const { leaderboard, rank } = insertScore(current, entry);
    this.storage.setItem(KEY_LEADERBOARD, JSON.stringify(leaderboard));
    return { leaderboard, rank };
  }

  // The list in this browser, for the progress backup (src/backup.js).
  loadLocalLeaderboard() {
    return this.loadLeaderboard();
  }

  async saveLocalLeaderboard(list) {
    this.storage.setItem(KEY_LEADERBOARD, JSON.stringify(list));
    return list;
  }

  // Throw records live on the server only - nothing to watch locally.
  async loadThrowRecord() {
    return null;
  }

  // Same interface as RemoteLeaderboardBackend.fetchThrowToken(); there is no
  // server here, so there is no token.
  async fetchThrowToken() {
    return null;
  }

  async loadPlayerName() {
    let raw = null;
    try {
      raw = this.storage.getItem(KEY_NAME);
    } catch {
      raw = null;
    }
    if (typeof raw !== 'string') return DEFAULT_PLAYER_NAME;
    return raw.trim().slice(0, 16);
  }

  async savePlayerName(name) {
    const cleaned = String(name).trim().slice(0, 16);
    this.storage.setItem(KEY_NAME, cleaned);
    return cleaned;
  }
}

// Defensive normalisation of stored progress: numbers, clamps, all upgrade
// keys present. Anything unexpected falls back to the defaults.
export function sanitizeProgress(parsed) {
  const base = defaultProgress();
  const coins = Number(parsed.coins);
  const best = Number(parsed.best);
  const upgrades = { ...base.upgrades };
  if (parsed.upgrades && typeof parsed.upgrades === 'object') {
    for (const key of Object.keys(base.upgrades)) {
      const v = Number(parsed.upgrades[key]);
      upgrades[key] = Number.isFinite(v)
        ? Math.min(CONFIG.UPGRADE_LEVEL_MAX, Math.max(0, Math.floor(v)))
        : 0;
    }
  }
  return {
    coins: Number.isFinite(coins) && coins > 0 ? Math.floor(coins) : 0,
    best: Number.isFinite(best) && best > 0 ? best : 0,
    upgrades,
    // Old saves without the field (or with a broken value) load with 0.
    prestige: clampPrestige(parsed.prestige),
  };
}

// ---------- shared leaderboard on the server, with a local fallback ----------

const LEADERBOARD_URL = 'api/leaderboard.php'; // relative: works under any docroot
const LEADERBOARD_TIMEOUT_MS = 4000;

// Only the leaderboard lives on the server (api/leaderboard.php); settings,
// progress and the player name stay in localStorage. Any failure - network
// error, timeout, non-2xx status, non-JSON body, unexpected shape - falls back
// to LocalStorageBackend, so the game keeps working without PHP (plain
// python3 -m http.server).
// Anti-cheat (stage 1): at launch the game fetches a signed, single-use throw
// token (fetchThrowToken()) and sends it with the score; a missing or invalid
// token means the server rejects the entry and it lands locally instead.
export class RemoteLeaderboardBackend {
  // url and fetch are injectable for tests; fetch defaults to
  // globalThis.fetch. local is the fallback backend (a LocalStorageBackend).
  // Constructing this never touches window.localStorage.
  constructor({ url = LEADERBOARD_URL, fetch: fetchImpl = null, local = new LocalStorageBackend() } = {}) {
    this.url = url;
    this._fetchImpl = fetchImpl;
    this.timeoutMs = LEADERBOARD_TIMEOUT_MS;
    this._local = local;
    this.lastSource = null; // 'server' | 'local' - set by every load/submit
  }

  async loadLeaderboard({ view = 'top' } = {}) {
    try {
      const data =
        view === 'players'
          ? await this._request('GET', undefined, 'view=players')
          : await this._request('GET');
      if (!Array.isArray(data)) throw new Error('unexpected shape');
      this.lastSource = 'server';
      return sanitizeEntries(data);
    } catch {
      this.lastSource = 'local';
      return this._local.loadLeaderboard({ view });
    }
  }

  // Returns { leaderboard, rank } like LocalStorageBackend.submitScore().
  // The entry (including its throw token and replay record, if any) is sent
  // as JSON; only the local fallback strips token and throw again - they must
  // never reach localStorage.
  async submitScore(entry) {
    try {
      const data = await this._request('POST', entry);
      if (!data || !Array.isArray(data.leaderboard)) throw new Error('unexpected shape');
      this.lastSource = 'server';
      return {
        leaderboard: sanitizeEntries(data.leaderboard),
        rank: typeof data.rank === 'number' ? data.rank : null,
      };
    } catch {
      this.lastSource = 'local';
      const localEntry = { ...entry };
      delete localEntry.token;
      delete localEntry.throw; // anti-cheat stage 2: the record stays server-side
      return this._local.submitScore(localEntry);
    }
  }

  // One leaderboard entry with its throw record (GET ?view=record&id=...),
  // for watching the throw again: { id, name, distance, prestige, record } or
  // null on ANY problem (unknown id, no record, network). Never throws.
  async loadThrowRecord(id) {
    if (typeof id !== 'string' || id === '') return null;
    try {
      const data = await this._request('GET', undefined, `view=record&id=${encodeURIComponent(id)}`);
      if (!data || typeof data !== 'object' || !data.record || typeof data.record !== 'object') return null;
      if (typeof data.distance !== 'number' || typeof data.name !== 'string') return null;
      return data;
    } catch {
      return null;
    }
  }

  // Signed, single-use throw token from the server (POST ?action=token).
  // Returns the token string, or null on ANY problem - network error, timeout,
  // non-2xx status, non-JSON body, missing/empty/non-string token - and never
  // throws, so a throw without a server keeps working (the score then lands
  // in the local leaderboard).
  async fetchThrowToken() {
    try {
      const data = await this._request('POST', undefined, 'action=token');
      if (data !== null && typeof data === 'object' && typeof data.token === 'string' && data.token !== '') {
        return data.token;
      }
      return null;
    } catch {
      return null;
    }
  }

  // ---- everything below stays in localStorage ----

  loadSettings() {
    return this._local.loadSettings();
  }

  saveSettings(settings) {
    return this._local.saveSettings(settings);
  }

  loadProgress() {
    return this._local.loadProgress();
  }

  saveProgress(progress) {
    return this._local.saveProgress(progress);
  }

  loadLocalLeaderboard() {
    return this._local.loadLocalLeaderboard();
  }

  saveLocalLeaderboard(list) {
    return this._local.saveLocalLeaderboard(list);
  }

  loadPlayerName() {
    return this._local.loadPlayerName();
  }

  loadTour() {
    return this._local.loadTour();
  }

  saveTour(tour) {
    return this._local.saveTour(tour);
  }

  savePlayerName(name) {
    return this._local.savePlayerName(name);
  }

  async _request(method, body, query = null) {
    const fetchFn = this._fetchImpl || globalThis.fetch;
    if (typeof fetchFn !== 'function') throw new Error('fetch unavailable');
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), this.timeoutMs);
    try {
      const init = {
        method,
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
      };
      if (body !== undefined) init.body = JSON.stringify(body);
      const url = query ? `${this.url}?${query}` : this.url;
      const res = await fetchFn.call(globalThis, url, init);
      if (!res || !res.ok) throw new Error(`HTTP ${res ? res.status : '?'}`);
      return await res.json(); // non-JSON body throws -> fallback
    } finally {
      clearTimeout(timer);
    }
  }
}

// Same entry filter as LocalStorageBackend.loadLeaderboard(): keep only
// objects with a string name and a number distance.
export function sanitizeEntries(list) {
  return list.filter(
    (e) =>
      e !== null &&
      typeof e === 'object' &&
      typeof e.distance === 'number' &&
      typeof e.name === 'string',
  );
}

// One shared instance. Constructing it does NOT touch window.localStorage,
// because the backends resolve the real storage lazily on first use.
export const storage = new RemoteLeaderboardBackend();
