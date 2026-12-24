// HTML name-input overlay for the leaderboard top 10. The markup lives in
// index.html (all text nodes empty); this module fills every string from
// i18n via t() and wires the buttons. No Phaser involved, so ResultScene can
// use it while the game is paused. While the overlay is open, keydown events
// on the input never reach Phaser's window-level keyboard listeners.

import { t } from '../i18n.js';
import { cleanPlayerName, PLAYER_NAME_MAX } from '../playerName.js';

let els = null; // cached DOM elements, filled on first use
let wired = false;
let onSubmit = null;

const COMPACT_BELOW_PX = 250; // the full card needs about this much height

// Which part of the page is visible: on phones the keyboard covers the page
// without making it smaller, so a centred card ends up behind it.
export function overlayBox(viewport) {
  return {
    top: `${Math.round(viewport.offsetTop)}px`,
    height: `${Math.round(viewport.height)}px`,
    compact: viewport.height < COMPACT_BELOW_PX,
  };
}

function fitToVisible() {
  const viewport = window.visualViewport;
  if (!viewport || !isNameOverlayOpen()) return;
  const { overlay } = getEls();
  const box = overlayBox(viewport);
  overlay.style.top = box.top;
  overlay.style.height = box.height;
  overlay.classList.toggle('compact', box.compact);
}

function getEls() {
  if (els) return els;
  els = {
    overlay: document.getElementById('name-overlay'),
    title: document.getElementById('name-title'),
    label: document.getElementById('name-label'),
    input: document.getElementById('name-input'),
    submit: document.getElementById('name-submit'),
    cancel: document.getElementById('name-cancel'),
  };
  return els;
}

function wire() {
  if (wired) return;
  wired = true;
  const e = getEls();

  // The callback must be read BEFORE hideNameOverlay(): hiding clears it.
  const doSubmit = () => {
    const name = cleanPlayerName(e.input.value);
    if (!name) return; // an empty name is not a score
    const cb = onSubmit;
    onSubmit = null;
    hideNameOverlay();
    if (cb) cb(name);
  };
  const doCancel = () => {
    const cb = onSubmit;
    onSubmit = null;
    hideNameOverlay();
    if (cb) cb(null); // null = skipped
  };

  if (window.visualViewport) {
    window.visualViewport.addEventListener('resize', fitToVisible);
    window.visualViewport.addEventListener('scroll', fitToVisible);
  }
  e.submit.addEventListener('click', doSubmit);
  e.cancel.addEventListener('click', doCancel);
  // Keys typed into the input must NOT reach Phaser (window listeners) and
  // Enter/Escape act as submit/cancel.
  e.input.addEventListener('keydown', (event) => {
    event.stopPropagation();
    if (event.key === 'Enter') doSubmit();
    if (event.key === 'Escape') doCancel();
  });
}

export function isNameOverlayOpen() {
  const e = getEls();
  return Boolean(e.overlay && !e.overlay.hidden);
}

// showNameOverlay({ defaultName, onSubmit }): fills the labels via t(),
// shows the overlay, focuses the input. onSubmit(name) on submit,
// onSubmit(null) when skipped.
export function showNameOverlay({ defaultName = '', onSubmit: callback }) {
  wire();
  const e = getEls();
  e.title.textContent = t('name.title');
  e.label.textContent = t('name.label');
  e.submit.textContent = t('name.submit');
  e.cancel.textContent = t('name.cancel');
  e.input.value = cleanPlayerName(defaultName);
  e.input.maxLength = PLAYER_NAME_MAX;
  onSubmit = callback;
  e.overlay.hidden = false;
  fitToVisible();
  e.input.focus();
  e.input.select();
}

export function hideNameOverlay() {
  const e = getEls();
  if (e.overlay) e.overlay.hidden = true;
  onSubmit = null;
}
