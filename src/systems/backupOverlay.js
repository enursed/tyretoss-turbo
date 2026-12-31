// HTML overlay for the progress backup (save / load a code), opened from the
// menu's "saved game" label. The markup lives in index.html (all text nodes
// empty); this module fills it via t() at open time. The code itself comes
// from src/backup.js. No Phaser involved.
//
// Two views in one card: the main view (save + load) and the comparison that
// asks before the saved game is replaced.

import { t, formatCoins, formatDistance, formatDate } from '../i18n.js';
import { CONFIG } from '../config.js';
import { storage } from './Storage.js';
import { starLabel } from './starPill.js';
import {
  backupFileName,
  collectBackup,
  decodeBackup,
  encodeBackup,
  restoreBackup,
  upgradeLevels,
} from '../backup.js';

const MAX_FILE_BYTES = 100000; // a real backup has a few kB

let els = null; // cached DOM elements, filled on first use
let onClose = null;
let current = null; // the saved game in this browser (collectBackup)
let pending = null; // decoded backup waiting for the player's yes
let changed = false; // a backup was loaded while the overlay was open
let session = 0; // goes up on open and hide; late async results check it

const byId = (id) => document.getElementById(`backup-${id}`);

function getEls() {
  if (els) return els;
  els = {
    overlay: byId('overlay'),
    title: byId('title'),
    content: byId('content'),
    main: byId('main'),
    code: byId('code'),
    input: byId('input'),
    paste: byId('paste'),
    file: byId('file'),
    confirm: byId('confirm'),
    table: byId('table'),
    message: byId('message'),
    mainButtons: byId('main-buttons'),
    confirmButtons: byId('confirm-buttons'),
  };
  wire();
  return els;
}

function wire() {
  byId('copy').addEventListener('click', copyCode);
  byId('download').addEventListener('click', downloadCode);
  els.paste.addEventListener('click', pasteCode);
  byId('load').addEventListener('click', () => offerBackup(els.input.value));
  byId('open-file').addEventListener('click', () => els.file.click());
  els.file.addEventListener('change', readFile);
  byId('replace').addEventListener('click', replaceSavedGame);
  byId('cancel').addEventListener('click', showMain);
  byId('back').addEventListener('click', close);
  els.code.addEventListener('focus', () => els.code.select());
  els.overlay.addEventListener('click', (event) => {
    if (event.target === els.overlay) goBack();
  });
  // Typed keys must not reach Phaser's window listeners.
  els.overlay.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape') event.stopPropagation();
  });
}

function onEscape(event) {
  if (event.key === 'Escape') goBack();
}

// Escape and the dark backdrop: from the comparison back to the main view,
// from there out of the overlay.
function goBack() {
  if (pending) showMain();
  else close();
}

function close() {
  const cb = onClose;
  const wasChanged = changed;
  hideBackupOverlay();
  if (cb) cb(wasChanged);
}

// Hides without calling onClose (Menu scene shutdown).
export function hideBackupOverlay() {
  session += 1;
  document.removeEventListener('keydown', onEscape);
  onClose = null;
  pending = null;
  changed = false;
  if (els) els.overlay.hidden = true;
}

function setMessage(key = null, isError = false) {
  els.message.textContent = key ? t(key) : '';
  els.message.classList.toggle('error', isError);
}

function setView(confirming) {
  els.title.textContent = t(confirming ? 'backup.confirmTitle' : 'backup.title');
  els.overlay.classList.toggle('confirming', confirming);
  els.main.hidden = confirming;
  els.mainButtons.hidden = confirming;
  els.confirm.hidden = !confirming;
  els.confirmButtons.hidden = !confirming;
  setMessage();
  els.content.scrollTop = 0;
}

function showMain() {
  pending = null;
  setView(false);
}

// showBackupOverlay({ onClose }): onClose(changed) runs exactly once when the
// player closes it; changed = a backup replaced the saved game.
export async function showBackupOverlay({ onClose: callback }) {
  const e = getEls();
  hideBackupOverlay();
  const mySession = session;
  onClose = callback;

  for (const node of e.overlay.querySelectorAll('[data-t]')) {
    node.textContent = t(node.dataset.t);
  }
  e.input.placeholder = t('backup.placeholder');
  e.input.value = '';
  // Browsers offer the clipboard only on https pages (and localhost).
  e.paste.hidden = !navigator.clipboard?.readText;
  e.code.value = '';
  showMain();
  e.overlay.hidden = false;
  document.addEventListener('keydown', onEscape);
  await refreshCode(mySession);
}

async function refreshCode(mySession = session) {
  const data = await collectBackup(storage);
  if (mySession !== session) return; // closed in the meantime
  current = data;
  els.code.value = encodeBackup(data);
}

// ---------- save ----------

async function copyCode() {
  const mySession = session;
  let ok = false;
  try {
    // Missing on plain http pages: then the old way.
    await navigator.clipboard.writeText(els.code.value);
    ok = true;
  } catch {
    els.code.focus();
    els.code.select();
    ok = document.execCommand('copy');
  }
  if (mySession === session) setMessage(ok ? 'backup.copied' : 'backup.copyFailed', !ok);
}

function downloadCode() {
  if (!current) return; // the saved game is still loading
  const url = URL.createObjectURL(new Blob([els.code.value], { type: 'text/plain' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = backupFileName(t('backup.fileName'), current);
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
  setMessage('backup.downloaded');
}

// ---------- load ----------

// Clipboard straight to the comparison, for browsers where the text field is
// hard to use (tablets). Browsers may ask the player first.
async function pasteCode() {
  const mySession = session;
  let text = null;
  try {
    text = await navigator.clipboard.readText();
  } catch {
    // not allowed
  }
  if (mySession !== session || pending) return; // closed or already comparing
  if (text === null) {
    setMessage('backup.pasteFailed', true);
  } else if (!text.trim()) {
    setMessage('backup.pasteEmpty', true);
  } else {
    els.input.value = text;
    offerBackup(text);
  }
}

async function readFile() {
  const mySession = session;
  const file = els.file.files[0];
  els.file.value = ''; // the same file can be picked again
  if (!file) return;
  let text = 'x'; // unreadable or far too big: reported as an invalid code
  try {
    if (file.size <= MAX_FILE_BYTES) text = await file.text();
  } catch {
    // keep the invalid text
  }
  if (mySession === session) offerBackup(text);
}

function offerBackup(text) {
  if (!current) return; // the saved game is still loading
  const { data, error } = decodeBackup(text);
  if (error) {
    const keys = {
      empty: 'backup.errorEmpty',
      invalid: 'backup.errorInvalid',
      version: 'backup.errorVersion',
    };
    setMessage(keys[error], true);
    return;
  }
  pending = data;
  fillTable(current, data);
  setView(true);
}

// The star pill of the game scenes (systems/starPill.js) as HTML.
function starPillElement(stars) {
  const pill = document.createElement('span');
  pill.className = 'star-pill';
  pill.style.backgroundColor = `#${CONFIG.PRESTIGE_PILL_COLORS[stars].toString(16).padStart(6, '0')}`;
  pill.textContent = starLabel(stars);
  return pill;
}

function fillTable(now, backup) {
  const rows = [
    ['coins', (d) => formatCoins(d.progress.coins)],
    ['stars', (d) => (d.progress.prestige > 0 ? starPillElement(d.progress.prestige) : '\u2013')],
    ['upgrades', (d) => formatCoins(upgradeLevels(d.progress))],
    ['best', (d) => formatDistance(d.progress.best)],
    ['name', (d) => d.name || '\u2013'],
    ['entries', (d) => formatCoins(d.leaderboard.length)],
  ];
  els.table.textContent = '';
  const addRow = (cells, tag) => {
    const tr = document.createElement('tr');
    cells.forEach((content, i) => {
      const cell = document.createElement(i === 0 ? 'th' : tag);
      if (typeof content === 'string') cell.textContent = content;
      else cell.appendChild(content);
      tr.appendChild(cell);
    });
    els.table.appendChild(tr);
  };
  addRow(['', t('backup.now'), t('backup.backup')], 'th');
  for (const [key, show] of rows) addRow([t(`backup.${key}`), show(now), show(backup)], 'td');
  const savedAt = backup.savedAt ? formatDate(new Date(backup.savedAt)) : '\u2013';
  addRow([t('backup.savedAt'), '', savedAt], 'td');
}

async function replaceSavedGame() {
  if (!pending) return;
  const mySession = session;
  const data = pending;
  pending = null; // a double click must not restore twice
  let ok = true;
  try {
    await restoreBackup(storage, data);
  } catch {
    ok = false;
  }
  if (mySession !== session) return;
  changed = true; // also after a half-finished save: the menu reloads
  await refreshCode(mySession);
  if (mySession !== session) return;
  els.input.value = '';
  showMain();
  setMessage(ok ? 'backup.done' : 'backup.errorSave', !ok);
}
