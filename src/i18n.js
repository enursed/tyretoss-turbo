// TyreToss Turbo is bilingual. Every player-visible string comes from here via
// t('key', params). Both dictionaries must always have exactly the same keys.

const de = {
  'game.title': 'TyreToss Turbo', // never translated, kept as a key for completeness

  // menu
  'menu.play': 'Spielen',
  'menu.leaderboard': 'Bestenliste',
  'menu.workshop': 'Werkstatt',
  'menu.soon': 'bald',
  'menu.hint': 'Ziehen, loslassen, Rolli fliegt!',
  'menu.language': 'Sprache',
  'menu.prestige': '{stars}', // retread stars under the coins (e.g. "★★★")

  // HUD
  'hud.airPressure': 'Luftdruck',
  'hud.newThrow': 'Klick für neuen Wurf',
  'hud.best': 'Bestweite',
  'hud.speedUnit': 'km/h',
  'hud.aim': '{angle}° · {power} %',
  'hud.controls': 'Leertaste: Hüpfen · R: Neustart · Esc: Menü',
  'hud.controlsTouch': 'Im Flug tippen: Hüpfen',
  'hud.tooWeak': 'Zieh weiter!',

  // result screen
  'result.distance': 'Weite',
  'result.rolled': 'So weit ist Rolli gerollt:',
  'result.coins': 'Münzen',
  'result.best': 'Bestweite',
  'result.newRecord': 'Neue Bestweite!',
  'result.pothole': 'Rolli steckt im Schlagloch fest!',
  'result.again': 'Nochmal werfen',
  'result.totalLabel': 'Gesamt',
  'result.menu': 'Menü',

  // name input overlay (HTML, top-10 leaderboard)
  'name.title': 'Top 10! Trag dich ein!',
  'name.label': 'Name (max. 16 Zeichen)',
  'name.submit': 'Eintragen',
  'name.cancel': 'Überspringen',

  // about page (HTML overlay; the long story/release texts live in src/about.js)
  'about.title': 'Über TyreToss',
  'about.story': 'Rolli stellt sich vor',
  'about.news': 'Was ist neu',
  'about.version': 'Version {version}',
  'about.back': 'Zurück',

  // progress backup (HTML overlay, src/systems/backupOverlay.js)
  'menu.backup': 'Spielstand',
  'backup.title': 'Spielstand',
  'backup.saveTitle': 'Sichern',
  'backup.saveHint': 'Mit diesem Code holst du deinen Fortschritt in jeden anderen Browser. Heb ihn gut auf!',
  'backup.copy': 'Code kopieren',
  'backup.download': 'Als Datei speichern',
  'backup.copied': 'Code kopiert.',
  'backup.copyFailed': 'Kopieren ging nicht. Der Code ist markiert, bitte kopiere ihn von Hand.',
  'backup.downloaded': 'Der Download wurde gestartet.',
  'backup.fileName': 'tyretoss-spielstand',
  'backup.loadTitle': 'Laden',
  'backup.loadHint': 'Du siehst zuerst einen Vergleich. Ersetzt wird erst, wenn du zustimmst.',
  'backup.placeholder': 'Code hier einfügen',
  'backup.paste': 'Einfügen',
  'backup.pasteEmpty': 'Die Zwischenablage ist leer. Kopiere zuerst den Code.',
  'backup.pasteFailed': 'Der Browser erlaubt das Einfügen nicht. Nimm „Datei öffnen“.',
  'backup.load': 'Code laden',
  'backup.openFile': 'Datei öffnen',
  'backup.errorEmpty': 'Füge zuerst einen Code ein.',
  'backup.errorInvalid': 'Dieser Code ist ungültig oder unvollständig. Dein Spielstand bleibt, wie er ist.',
  'backup.errorVersion': 'Dieser Code stammt aus einer neueren Version des Spiels. Dein Spielstand bleibt, wie er ist.',
  'backup.errorSave': 'Der Browser konnte den Spielstand nicht speichern. Dein alter Spielstand bleibt.',
  'backup.confirmTitle': 'Spielstand ersetzen?',
  'backup.confirmHint': 'Dein jetziger Spielstand wird durch das Backup ersetzt, auch die Bestenliste in diesem Browser.',
  'backup.now': 'Jetzt',
  'backup.backup': 'Backup',
  'backup.coins': 'Münzen',
  'backup.stars': 'Sterne',
  'backup.upgrades': 'Upgrade-Stufen',
  'backup.best': 'Bestweite',
  'backup.name': 'Name',
  'backup.entries': 'Einträge in der Bestenliste',
  'backup.savedAt': 'Gesichert am',
  'backup.replace': 'Ersetzen',
  'backup.cancel': 'Abbrechen',
  'backup.done': 'Spielstand geladen. Gute Fahrt!',
  'backup.back': 'Zurück',

  // leaderboard
  'leaderboard.title': 'Bestenliste',
  'leaderboard.empty': 'Noch keine Einträge. Wirf einen Reifen!',
  'leaderboard.back': 'Zurück',
  'leaderboard.name': 'Name',
  'leaderboard.distance': 'Weite',
  'leaderboard.date': 'Datum',
  'leaderboard.rank': 'Platz {rank}!',
  'leaderboard.sourceAll': 'Alle Spieler',
  'leaderboard.sourceLocal': 'Nur dieser Browser',
  'leaderboard.tabTop': 'Top 10',
  'leaderboard.tabPlayers': 'Pro Spieler',
  'leaderboard.gapToFirst': '{distance} bis Platz 1',
  'detail.flightTime': 'Flugzeit',
  'detail.topSpeed': 'Höchsttempo',
  'detail.tricks': 'Tricks',
  'detail.helpers': 'Helfer',
  'detail.bounces': 'Aufpraller',
  'detail.end': 'Ende',
  'detail.endStopped': 'ausgerollt',
  'detail.endPothole': 'Schlagloch',
  'detail.endTimeout': 'Zeit abgelaufen',
  'detail.noStats': 'Für diesen Eintrag sind keine Details gespeichert.',
  'detail.seconds': '{s} s',
  'detail.close': 'Klicken zum Schließen',
  'detail.closeTouch': 'Tippen zum Schließen',
  'detail.watch': 'Wurf ansehen',
  'detail.watchLoading': 'Lädt …',
  'detail.watchOld': 'Dieser Wurf stammt aus einer älteren Spielversion und lässt sich nicht mehr abspielen.',
  'detail.watchNone': 'Für diesen Wurf gibt es keine Aufzeichnung.',
  'replay.banner': 'Wiederholung: {name}',
  'replay.controls': 'Klick oder Esc: zurück',
  'replay.controlsTouch': 'Tippen: zurück',
  'touch.rotate': 'Bitte das Tablet quer halten',

  // dates
  'date.today': 'heute',
  'date.yesterday': 'gestern',

  // workshop (phase 2)
  'shop.title': 'Werkstatt',
  'shop.owned': 'Gekauft',
  'shop.back': 'Zurück',
  'shop.maxed': 'Maximal',
  'shop.power.name': 'Wurfkraft',
  'shop.power.desc': '+10 % Wurfgeschwindigkeit pro Stufe',
  'shop.tank.name': 'Luftdruck-Tank',
  'shop.tank.desc': '+25 Luftdruck pro Stufe: ein Sprung mehr, springt praller',
  'shop.quality.name': 'Reifenqualität',
  'shop.quality.desc': 'Praller, weniger Reibung. Ab Stufe 4: Runflat',
  'shop.ramp.name': 'Startrampe',
  'shop.ramp.desc': '+0,6 m höher und +1,5 m/s schneller pro Stufe',
  'shop.unlockAt': 'ab {stars}',
  'shop.turbo.name': 'Turbo-Kompressor',
  'shop.turbo.desc': 'Kompressor +0,8 m/s, Start +0,2 m/s pro Stufe',
  'shop.shock.name': 'Stoßdämpfer',
  'shop.shock.desc': 'Schlagloch und Rampe bremsen weniger, Start +0,2 m/s pro Stufe',
  'shop.spring.name': 'Sprungfeder',
  'shop.spring.desc': 'Sprung +0,4 m/s, 1 Luftdruck billiger, Start +0,2 m/s pro Stufe',
  'shop.radar.name': 'Helfer-Radar',
  'shop.radar.desc': '+5 % Helfer auf der Strecke, Start +0,2 m/s pro Stufe',
  'shop.racing.name': 'Rennreifen',
  'shop.racing.desc': '−10 % Rollwiderstand, Start +0,2 m/s pro Stufe',
  'shop.shades.name': 'Sonnenbrille',
  'shop.shades.desc': 'Weniger Luftwiderstand, Hindernisse bremsen weniger, Start +0,2 m/s pro Stufe',
  'shop.ai.name': 'KI-Tuning',
  'shop.ai.desc': 'Deep Rolling: alle anderen Upgrades +2 % stärker, Start +0,2 m/s pro Stufe',
  'shop.weights.name': 'Wuchtgewichte',
  'shop.weights.desc': 'Rundlauf: −5 % Rollwiderstand, −3 % Luftwiderstand, Start +0,2 m/s pro Stufe',
  'shop.matrix.name': 'Matrix 2.0',
  'shop.matrix.desc': 'Mehr Schwung, Tempo fürs Ausweichen und Timing, Start +0,2 m/s pro Stufe',
  'shop.oilcombo.name': 'Öl-Kombo',
  'shop.oilcombo.desc': 'Ölig auf Schanze oder Rampe: mehr Tempo. Öl +0,4 s, Start +0,2 m/s pro Stufe',
  'shop.reset': 'Fortschritt zurücksetzen',
  'shop.resetConfirm': 'Wirklich alles zurücksetzen? Münzen, Upgrades, Bestweite und Sterne gehen verloren.',
  'shop.resetYes': 'Ja, zurücksetzen',
  'shop.cancel': 'Abbrechen',
  'shop.prestigeBonus': '+{coins} % Münzen, +{power} % Wurfkraft',
  'shop.retread': 'Runderneuern ★',
  'shop.retreadConfirm': 'Alle Upgrades sind maximal! Wirklich runderneuern? Münzen und Upgrades gehen auf 0 zurück, die Bestweite bleibt. Dafür gibt es einen Stern, danach gilt dauerhaft: +{coins} % Münzen und +{power} % Wurfkraft.',
  'shop.retreadYes': 'Ja, runderneuern',

  // in-game events
  'event.runflat': 'Runflat!',
  'event.flat': 'Platten!',
  'event.takeoff': 'Abflug!',
  'event.slippery': 'Rutschig! {s} s',
  'event.up': 'Hoch!',
  'event.trick': 'Trick!',
  'event.perfect': 'Perfekt!',
  'event.dodge': 'Ausgewichen!',
  'event.chain': 'Kette ×{n}',
  'event.oilcombo': 'Öl-Kombo!',

  // object names
  'object.clamp': 'Reifenkralle',
  'object.pothole': 'Schlagloch',
  'object.ramp': 'Rampe',
  'object.nails': 'Nägel',
  'object.compressor': 'Kompressor',
  'object.skijump': 'Sprungschanze',
  'object.oil': 'Ölfleck',
  'object.lift': 'Hebebühne',

  // phase 3: world markers
  'marker.record': 'Rekord',

  // scenery zones (banner names)
  'banner.christmas': 'Frohe Weihnachten!',
  'banner.newYear': 'Frohes neues Jahr!',
  'zone.welcome': 'Willkommen in',
  'zone.city': 'Felgenhausen',
  'zone.tulips': 'Tulpenland',
  'zone.harbour': 'Hafen Ventil',
  'zone.mountains': 'Gipfelpass',
  'zone.sahara': 'Pyramidental',
  'zone.savanna': 'Giraffensavanne',
  'zone.arctic': 'Eisbärbucht',
  'zone.japan': 'Kirschblütental',
  'zone.jungle': 'Gummibaum-Dschungel',
  'zone.outback': 'Känguru-Outback',
  'zone.coast': 'Leuchtturmbucht',
};

const en = {
  'game.title': 'TyreToss Turbo',

  'menu.play': 'Play',
  'menu.leaderboard': 'Leaderboard',
  'menu.workshop': 'Workshop',
  'menu.soon': 'soon',
  'menu.hint': 'Drag, release, let Rolli fly!',
  'menu.language': 'Language',
  'menu.prestige': '{stars}', // retread stars under the coins (e.g. "★★★")

  'hud.airPressure': 'Air pressure',
  'hud.newThrow': 'Click for a new throw',
  'hud.best': 'Best',
  'hud.speedUnit': 'km/h',
  'hud.aim': '{angle}° · {power} %',
  'hud.controls': 'Space: jump · R: restart · Esc: menu',
  'hud.controlsTouch': 'Tap during the flight: jump',
  'hud.tooWeak': 'Drag further!',

  'result.distance': 'Distance',
  'result.rolled': 'Rolli rolled this far:',
  'result.coins': 'Coins',
  'result.best': 'Best distance',
  'result.newRecord': 'New best distance!',
  'result.pothole': 'Rolli got stuck in a pothole!',
  'result.again': 'Throw again',
  'result.totalLabel': 'Total',
  'result.menu': 'Menu',

  // name input overlay (HTML, top-10 leaderboard)
  'name.title': 'Top 10! Enter your name!',
  'name.label': 'Name (max. 16 chars)',
  'name.submit': 'Submit',
  'name.cancel': 'Skip',

  // about page (HTML overlay; the long story/release texts live in src/about.js)
  'about.title': 'About TyreToss',
  'about.story': 'Meet Rolli',
  'about.news': "What's new",
  'about.version': 'Version {version}',
  'about.back': 'Back',

  // progress backup (HTML overlay, src/systems/backupOverlay.js)
  'menu.backup': 'Saved game',
  'backup.title': 'Saved game',
  'backup.saveTitle': 'Save',
  'backup.saveHint': 'This code brings your progress to any other browser. Keep it safe!',
  'backup.copy': 'Copy code',
  'backup.download': 'Save as file',
  'backup.copied': 'Code copied.',
  'backup.copyFailed': 'Copying did not work. The code is selected, please copy it by hand.',
  'backup.downloaded': 'The download has started.',
  'backup.fileName': 'tyretoss-savegame',
  'backup.loadTitle': 'Load',
  'backup.loadHint': 'You see a comparison first. Nothing is replaced until you agree.',
  'backup.placeholder': 'Paste the code here',
  'backup.paste': 'Paste',
  'backup.pasteEmpty': 'The clipboard is empty. Copy the code first.',
  'backup.pasteFailed': 'The browser does not allow pasting. Use "Open file".',
  'backup.load': 'Load code',
  'backup.openFile': 'Open file',
  'backup.errorEmpty': 'Paste a code first.',
  'backup.errorInvalid': 'This code is invalid or incomplete. Your saved game stays as it is.',
  'backup.errorVersion': 'This code comes from a newer version of the game. Your saved game stays as it is.',
  'backup.errorSave': 'The browser could not store the saved game. Your old one stays.',
  'backup.confirmTitle': 'Replace saved game?',
  'backup.confirmHint': 'Your current saved game will be replaced by the backup, and so will the leaderboard in this browser.',
  'backup.now': 'Now',
  'backup.backup': 'Backup',
  'backup.coins': 'Coins',
  'backup.stars': 'Stars',
  'backup.upgrades': 'Upgrade levels',
  'backup.best': 'Best distance',
  'backup.name': 'Name',
  'backup.entries': 'Leaderboard entries',
  'backup.savedAt': 'Saved on',
  'backup.replace': 'Replace',
  'backup.cancel': 'Cancel',
  'backup.done': 'Saved game loaded. Have a good ride!',
  'backup.back': 'Back',

  // leaderboard
  'leaderboard.title': 'Leaderboard',
  'leaderboard.empty': 'No entries yet. Throw a tyre!',
  'leaderboard.back': 'Back',
  'leaderboard.name': 'Name',
  'leaderboard.distance': 'Distance',
  'leaderboard.date': 'Date',
  'leaderboard.rank': 'Rank {rank}!',
  'leaderboard.sourceAll': 'All players',
  'leaderboard.sourceLocal': 'This browser only',
  'leaderboard.tabTop': 'Top 10',
  'leaderboard.tabPlayers': 'Per player',
  'leaderboard.gapToFirst': '{distance} to 1st place',
  'detail.flightTime': 'Flight time',
  'detail.topSpeed': 'Top speed',
  'detail.tricks': 'Tricks',
  'detail.helpers': 'Helpers',
  'detail.bounces': 'Bounces',
  'detail.end': 'End',
  'detail.endStopped': 'rolled out',
  'detail.endPothole': 'pothole',
  'detail.endTimeout': 'time out',
  'detail.noStats': 'No details were saved for this entry.',
  'detail.seconds': '{s} s',
  'detail.close': 'Click to close',
  'detail.closeTouch': 'Tap to close',
  'detail.watch': 'Watch throw',
  'detail.watchLoading': 'Loading …',
  'detail.watchOld': 'This throw is from an older version of the game and can no longer be played back.',
  'detail.watchNone': 'There is no recording of this throw.',
  'replay.banner': 'Replay: {name}',
  'replay.controls': 'Click or Esc: back',
  'replay.controlsTouch': 'Tap: back',
  'touch.rotate': 'Please turn the tablet sideways',

  'date.today': 'today',
  'date.yesterday': 'yesterday',

  'shop.title': 'Workshop',
  'shop.owned': 'Owned',
  'shop.back': 'Back',
  'shop.maxed': 'Maxed',
  'shop.power.name': 'Throw power',
  'shop.power.desc': '+10 % launch speed per level',
  'shop.tank.name': 'Air tank',
  'shop.tank.desc': '+25 air pressure per level: one more jump, bouncier',
  'shop.quality.name': 'Tyre quality',
  'shop.quality.desc': 'Bouncier, less friction. Level 4+: runflat',
  'shop.ramp.name': 'Launch ramp',
  'shop.ramp.desc': '+0.6 m higher and +1.5 m/s faster per level',
  'shop.unlockAt': 'from {stars}',
  'shop.turbo.name': 'Turbo compressor',
  'shop.turbo.desc': 'Compressor +0.8 m/s, launch +0.2 m/s per level',
  'shop.shock.name': 'Shock absorbers',
  'shop.shock.desc': 'Potholes and ramps slow you less, launch +0.2 m/s per level',
  'shop.spring.name': 'Jump spring',
  'shop.spring.desc': 'Jump +0.4 m/s, 1 less air pressure, launch +0.2 m/s per level',
  'shop.radar.name': 'Helper radar',
  'shop.radar.desc': '+5 % helpers on the track, launch +0.2 m/s per level',
  'shop.racing.name': 'Racing tyres',
  'shop.racing.desc': '−10 % rolling resistance, launch +0.2 m/s per level',
  'shop.shades.name': 'Sunglasses',
  'shop.shades.desc': 'Less air drag, obstacles slow you less, launch +0.2 m/s per level',
  'shop.ai.name': 'AI Tuning',
  'shop.ai.desc': 'Deep Rolling: all other upgrades 2 % stronger, launch +0.2 m/s per level',
  'shop.weights.name': 'Balancing Weights',
  'shop.weights.desc': 'Smooth run: −5 % rolling resistance, −3 % air drag, launch +0.2 m/s per level',
  'shop.matrix.name': 'Matrix 2.0',
  'shop.matrix.desc': 'More momentum, speed for dodging and timing, launch +0.2 m/s per level',
  'shop.oilcombo.name': 'Oil Combo',
  'shop.oilcombo.desc': 'Slick onto a ski jump or ramp: more speed. Oil +0.4 s, launch +0.2 m/s per level',
  'shop.reset': 'Reset progress',
  'shop.resetConfirm': 'Really reset everything? Coins, upgrades, best distance and stars will be lost.',
  'shop.resetYes': 'Yes, reset',
  'shop.cancel': 'Cancel',
  'shop.prestigeBonus': '+{coins} % coins, +{power} % throw power',
  'shop.retread': 'Retread ★',
  'shop.retreadConfirm': 'All upgrades are maxed! Really retread? Coins and upgrades go back to 0 and your best distance stays. You get a star, and from then on: +{coins} % coins and +{power} % throw power, for good.',
  'shop.retreadYes': 'Yes, retread',

  // in-game events
  'event.runflat': 'Runflat!',
  'event.flat': 'Flat tyre!',
  'event.takeoff': 'Take-off!',
  'event.slippery': 'Slippery! {s} s',
  'event.up': 'Up!',
  'event.trick': 'Trick!',
  'event.perfect': 'Perfect!',
  'event.dodge': 'Dodged!',
  'event.chain': 'Chain ×{n}',
  'event.oilcombo': 'Oil combo!',

  'object.clamp': 'Tire claw',
  'object.pothole': 'Pothole',
  'object.ramp': 'Ramp',
  'object.nails': 'Nails',
  'object.compressor': 'Compressor',
  'object.skijump': 'Ski jump',
  'object.oil': 'Oil slick',
  'object.lift': 'Lift platform',

  // phase 3: world markers
  'marker.record': 'Record',

  // scenery zones (banner names)
  'banner.christmas': 'Merry Christmas!',
  'banner.newYear': 'Happy New Year!',
  'zone.welcome': 'Welcome to',
  'zone.city': 'Rimsby',
  'zone.tulips': 'Tulip Land',
  'zone.harbour': 'Valve Harbour',
  'zone.mountains': 'Summit Pass',
  'zone.sahara': 'Pyramid Valley',
  'zone.savanna': 'Giraffe Savanna',
  'zone.arctic': 'Polar Bear Bay',
  'zone.japan': 'Cherry Blossom Valley',
  'zone.jungle': 'Rubber Tree Jungle',
  'zone.outback': 'Kangaroo Outback',
  'zone.coast': 'Lighthouse Bay',
};

const dictionaries = { de, en };

// Exposed for the unit tests (key parity, no empty strings).
export function getDictionary(lang) {
  return dictionaries[lang];
}

let current = detectLanguage(null, null); // no window/navigator access at import time

export function setLanguage(lang) {
  if (lang === 'de' || lang === 'en') current = lang;
}

export function getLanguage() {
  return current;
}

// saved setting wins if it is "de" or "en"; else navigator language decides.
export function detectLanguage(saved, navigatorLanguage) {
  if (saved === 'de' || saved === 'en') return saved;
  if (typeof navigatorLanguage === 'string' && navigatorLanguage.toLowerCase().startsWith('de')) {
    return 'de';
  }
  return 'en';
}

// t('key') or t('key', { coins: 12 }); a missing key returns the key itself.
export function t(key, params) {
  const dict = dictionaries[current] || dictionaries.en;
  let text = dict[key];
  if (text === undefined) return key;
  if (params) {
    for (const name of Object.keys(params)) {
      text = text.split(`{${name}}`).join(String(params[name]));
    }
  }
  return text;
}

const distanceFormatter = {
  de: new Intl.NumberFormat('de-DE', { minimumFractionDigits: 1, maximumFractionDigits: 1 }),
  en: new Intl.NumberFormat('en-GB', { minimumFractionDigits: 1, maximumFractionDigits: 1 }),
};

export function formatDistance(m) {
  return `${distanceFormatter[current].format(m)} m`;
}

// A number with exactly one decimal ("33,5" in de, "33.5" in en).
export function formatDecimal(x) {
  return distanceFormatter[current].format(x);
}

// Integer metres for roadside signs ("50 m", "1.000 m" in de, "1,000 m" in en).
const meterFormatter = {
  de: new Intl.NumberFormat('de-DE', { maximumFractionDigits: 0 }),
  en: new Intl.NumberFormat('en-GB', { maximumFractionDigits: 0 }),
};

export function formatMeters(m) {
  return `${meterFormatter[current].format(m)} m`;
}

// Coins and prices as whole numbers with thousands separators
// ("2.399" in de, "2,399" in en).
const coinFormatter = {
  de: new Intl.NumberFormat('de-DE', { maximumFractionDigits: 0 }),
  en: new Intl.NumberFormat('en-GB', { maximumFractionDigits: 0 }),
};

export function formatCoins(n) {
  return coinFormatter[current].format(n);
}

const speedFormatter = {
  de: new Intl.NumberFormat('de-DE', { maximumFractionDigits: 0 }),
  en: new Intl.NumberFormat('en-GB', { maximumFractionDigits: 0 }),
};

export function formatSpeed(kmh) {
  return speedFormatter[current].format(kmh);
}

const dateFormatter = {
  de: new Intl.DateTimeFormat('de-DE'), // 10.12.2026
  en: new Intl.DateTimeFormat('en-US'), // 12/10/2026
};

export function formatDate(d) {
  return dateFormatter[current].format(d);
}

// Short date for the leaderboard: day and month only, no year. Same local
// calendar day as `now` -> 'date.today', the day before -> 'date.yesterday',
// otherwise "11.12." (de) / "12/11" (en). An invalid Date gives ''.
const shortDateFormatter = {
  de: new Intl.DateTimeFormat('de-DE', { day: '2-digit', month: '2-digit' }),
  en: new Intl.DateTimeFormat('en-US', { day: '2-digit', month: '2-digit' }),
};

// Local calendar day as a comparable number (year*10000 + month*100 + day).
function dayKey(d) {
  return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate();
}

export function formatShortDate(date, now = new Date()) {
  if (!(date instanceof Date) || Number.isNaN(date.getTime())) return '';
  const day = dayKey(date);
  if (day === dayKey(now)) return t('date.today');
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  if (day === dayKey(yesterday)) return t('date.yesterday');
  const text = shortDateFormatter[current].format(date);
  // de-DE with 2-digit day+month normally ends in a dot ("11.12."); enforce
  // it so the string never depends on the ICU version.
  return current === 'de' && !text.endsWith('.') ? `${text}.` : text;
}
