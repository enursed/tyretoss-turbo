// HTML about overlay (Rolli's story + release notes), opened from the menu's
// version label. The markup lives in index.html (all text nodes empty); this
// module fills everything at open time in the CURRENT language, always via
// textContent - never innerHTML for text. The long story/release texts come
// from src/about.js, the short strings from t(). No Phaser involved, so
// MenuScene can use it without touching the game loop.

import { t, getLanguage, formatDate } from '../i18n.js';
import { ABOUT_STORY, RELEASE_NOTES } from '../about.js';

let els = null; // cached DOM elements, filled on first use
let wired = false;
let onClose = null;
let escapeHandler = null; // added while open, removed on hide

function getEls() {
  if (els) return els;
  els = {
    overlay: document.getElementById('about-overlay'),
    card: document.getElementById('about-card'),
    title: document.getElementById('about-title'),
    content: document.getElementById('about-content'),
    back: document.getElementById('about-back'),
  };
  return els;
}

function wire() {
  if (wired) return;
  wired = true;
  const e = getEls();
  e.back.addEventListener('click', closeAboutOverlay);
  // A click on the dark backdrop closes the overlay; clicks inside the card
  // (target !== overlay) do not.
  e.overlay.addEventListener('click', (event) => {
    if (event.target === e.overlay) closeAboutOverlay();
  });
}

// User-facing close: hide, then call onClose once (hiding clears it first, so
// it can never run twice).
function closeAboutOverlay() {
  const cb = onClose;
  hideAboutOverlay();
  if (cb) cb();
}

// Hides without calling onClose - used for cleanup (e.g. Menu scene shutdown),
// where the callback would act on a scene that is already gone.
export function hideAboutOverlay() {
  const e = getEls();
  if (e.overlay) e.overlay.hidden = true;
  if (escapeHandler) {
    document.removeEventListener('keydown', escapeHandler);
    escapeHandler = null;
  }
  onClose = null;
}

function makeHeading(text) {
  const h = document.createElement('h2');
  h.textContent = text;
  return h;
}

// showAboutOverlay({ tyreImage, onClose }): fills title, story and release
// notes in the current language, shows the overlay. onClose() runs exactly
// once when the player closes it (back button, Escape or backdrop click).
export function showAboutOverlay({ tyreImage, onClose: callback }) {
  wire();
  const e = getEls();
  const lang = getLanguage();

  // Rebuild from scratch: a previous open (possibly in another language) must
  // not leave anything behind.
  e.content.textContent = '';

  e.title.textContent = t('about.title');
  e.back.textContent = t('about.back');

  // --- Rolli's story -------------------------------------------------------
  e.content.appendChild(makeHeading(t('about.story')));

  if (tyreImage) {
    const img = document.createElement('img');
    img.id = 'about-rolli-img';
    img.src = tyreImage; // data URL of the generated 'tyre' texture, no image file
    img.alt = 'Rolli'; // a name, never translated (like "TyreToss Turbo")
    e.content.appendChild(img);
  }
  const story = ABOUT_STORY[lang] || ABOUT_STORY.en;
  for (const paragraph of story) {
    const p = document.createElement('p');
    p.textContent = paragraph;
    e.content.appendChild(p);
  }

  // --- release notes -------------------------------------------------------
  e.content.appendChild(makeHeading(t('about.news')));
  for (const entry of RELEASE_NOTES) {
    const block = document.createElement('div');
    block.className = 'about-release';

    const head = document.createElement('div');
    head.className = 'about-release-head';
    const versionText = document.createElement('span');
    versionText.textContent = t('about.version', { version: entry.version });
    const dateText = document.createElement('span');
    dateText.className = 'about-release-date';
    // noon local time, so the date never shifts a day with time zones
    dateText.textContent = formatDate(new Date(entry.date + 'T12:00:00'));
    head.appendChild(versionText);
    head.appendChild(dateText);
    block.appendChild(head);

    const list = document.createElement('ul');
    const notes = entry[lang] || entry.en;
    for (const note of notes) {
      const li = document.createElement('li');
      li.textContent = note;
      list.appendChild(li);
    }
    block.appendChild(list);

    e.content.appendChild(block);
  }

  onClose = callback || null;
  e.overlay.hidden = false;
  e.content.scrollTop = 0;

  // Escape closes the overlay. The caller disables the menu's Phaser keyboard
  // while the overlay is open, so this document-level handler is the only one
  // that sees the key.
  escapeHandler = (event) => {
    if (event.key === 'Escape') closeAboutOverlay();
  };
  document.addEventListener('keydown', escapeHandler);
}
