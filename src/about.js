// Long-form texts for the About page (opened from the menu's version label).
// EXCEPTION to the i18n rule: these long story/release-note texts live here
// with de and en side by side, instead of in src/i18n.js. Short UI strings
// (title, headings, version line, back button) still come from t().
// Phaser-free and DOM-free on purpose, so tests can import them.

import { ORIGIN } from './credits.js';

// The second paragraph (where Rolli comes from, with the original team) lives
// in src/credits.js, so the public edition can swap it (bin/publish-public).
export const ABOUT_STORY = {
  de: [
    'Hallo, ich bin Rolli, der rollige Reifen!',
    ORIGIN.de,
    'Ganz still war es um mich nie: 2019 hat das Team „Hotwheels“ an den FedEx Days ein Jump & Roll mit mir gebaut, in dem ich meiner geliebten Alufelge hinterherrolle. Und eine Zeit lang war ich sogar ein Bot, der bei der Teamplanung geholfen hat.',
    'Jetzt bin ich in TyreToss Turbo zurück. Nicht wegen eines neuen Namens, sondern als Hommage, als Erinnerung und aus Respekt vor dem Original. Jemand wollte mich wieder rollen sehen und das Spiel einfach mal wieder spielen.',
    'Also: Zieh mich zurück, lass los und schau, wie weit ich komme!',
  ],
  en: [
    'Hi, I am Rolli, the rolling tyre!',
    ORIGIN.en,
    'It was never really quiet around me: in 2019 the team "Hotwheels" built a jump & roll game with me at the FedEx Days, in which I roll after my beloved alloy rim. And for a while I was even a bot that helped with team planning.',
    'Now I am back in TyreToss Turbo. Not for the sake of a new name, but as a homage, a memory and out of respect for the original. Someone wanted to see me roll again and simply play the game once more.',
    'So: pull me back, let go and see how far I get!',
  ],
};

// Player-friendly release notes, NEWEST FIRST. One entry per version.
export const RELEASE_NOTES = [
  {
    version: '1.19.4',
    date: '2026-12-31',
    de: [
      'Auf sehr weiten Würfen rolle ich jetzt flüssiger.',
      'Viele kleine Fehler sind weg: Esc überspringt nicht mehr die Frage nach deinem Namen, und du kannst die Maus auch neben dem Spielfeld loslassen.',
      'Die Landschaft ist aufgeräumt: Nachts leuchtet nur noch, was leuchten soll.',
    ],
    en: [
      'I now roll more smoothly on very long throws.',
      'Many small bugs are gone: Esc no longer skips the question for your name, and you can let go of the mouse beside the game.',
      'The landscape is tidied up: at night only the things that should glow do.',
    ],
  },
  {
    version: '1.19.3',
    date: '2026-12-31',
    de: ['Deine Sterne stehen jetzt überall als Schild mit Zahl, auch im Startmenü und in der Werkstatt. So musst du sie nicht mehr zählen.'],
    en: ['Your stars are now shown as a badge with a number everywhere, also in the start menu and the workshop. No more counting.'],
  },
  {
    version: '1.19.2',
    date: '2026-12-26',
    de: ['Auf dem Startbildschirm deines Handys habe ich jetzt mein eigenes Symbol.'],
    en: ['I now have my own icon on the home screen of your phone.'],
  },
  {
    version: '1.19.1',
    date: '2026-12-24',
    de: [
      'Auf Handys und Tablets rolle und fliege ich jetzt viel flüssiger.',
      'Deinen Spielstand holst du mit dem neuen Knopf „Einfügen“ ganz ohne Tippen zurück.',
      'Auf dem quer gehaltenen Handy verdeckt die Tastatur die Namenseingabe nicht mehr.',
    ],
    en: [
      'On phones and tablets I now roll and fly much more smoothly.',
      'The new "Paste" button brings back your saved game without any typing.',
      'On a phone held sideways, the keyboard no longer covers the name field.',
    ],
  },
  {
    version: '1.19.0',
    date: '2026-12-24',
    de: [
      'Frohe Weihnachten! Im Dezember stehen überall geschmückte Bäume und Geschenke, und nachts fliegt der Weihnachtsmann vorbei.',
      'An Silvester und Neujahr gibt es ein Feuerwerk am Himmel.',
      'Das Nordlicht in der Eisbärbucht leuchtet jetzt viel schöner.',
    ],
    en: [
      'Merry Christmas! In December there are decorated trees and presents everywhere, and Santa flies by at night.',
      "On New Year's Eve and New Year's Day there are fireworks in the sky.",
      'The northern lights in Polar Bear Bay now glow much more beautifully.',
    ],
  },
  {
    version: '1.18.0',
    date: '2026-12-22',
    de: [
      'Neuer Runderneuerungs-Stern: Der 9. Stern schaltet gleich zwei Dinge in der Werkstatt frei.',
      'Matrix 2.0 belohnt knappes Ausweichen, gutes Timing und Schwung. Mit der Öl-Kombo geht es ölig über Schanze und Rampe noch weiter.',
      'Fliegst du höher als 100 Meter, siehst du jetzt links im Himmel deine Höhe.',
    ],
    en: [
      'New retread star: the 9th star unlocks two things at once in the workshop.',
      'Matrix 2.0 rewards close dodges, good timing and momentum. With the oil combo you go even further when you hit a ski jump or ramp while slick.',
      'Fly higher than 100 metres and you now see your height on the left of the sky.',
    ],
  },
  {
    version: '1.17.1',
    date: '2026-12-22',
    de: ['Deine Sterne bleiben im Menü jetzt immer sichtbar, auch wenn du aus der Werkstatt zurückkommst.'],
    en: ['Your stars now always stay visible in the menu, even when you come back from the workshop.'],
  },
  {
    version: '1.17.0',
    date: '2026-12-22',
    de: [
      'Nimm deinen Spielstand mit: Unter „Spielstand“ unten links im Menü kannst du ihn als Code kopieren oder als Datei speichern und in einem anderen Browser wieder laden.',
    ],
    en: [
      'Take your game with you: under "Saved game" at the bottom left of the menu you can copy it as a code or save it as a file and load it in another browser.',
    ],
  },
  {
    version: '1.16.6',
    date: '2026-12-18',
    de: ['Im Vollbild auf Tablet und Handy erscheint die Namenseingabe für die Bestenliste jetzt wieder vorne.'],
    en: ['In fullscreen on tablets and phones the name input for the leaderboard now shows in front again.'],
  },
  {
    version: '1.16.5',
    date: '2026-12-18',
    de: [
      'TyreToss Turbo lässt sich jetzt auch auf dem Tablet spielen: Im Flug tippen zum Hüpfen, dazu Knöpfe für Neustart, Menü und Vollbild.',
      'In der Werkstatt lässt sich die Liste mit dem Finger verschieben.',
    ],
    en: [
      'TyreToss Turbo now works on tablets too: tap during the flight to jump, plus buttons for restart, menu and fullscreen.',
      'In the workshop you can move the list with your finger.',
    ],
  },
  {
    version: '1.16.4',
    date: '2026-12-18',
    de: [
      'Am Himmel ist wieder was los: Vögel, Flugzeuge, Zeppeline und Ballons tauchen jetzt auch bei weiten Würfen regelmäßig auf und fliegen sichtbar.',
      'Die Vögel sind jetzt Möwen und flattern erschrocken davon, wenn Rolli ihnen zu nahe kommt.',
    ],
    en: [
      'The sky is busy again: birds, planes, zeppelins and balloons now show up regularly, even on long throws, and you can see them fly.',
      'The birds are now gulls and flap away in fright when Rolli gets too close.',
    ],
  },
  {
    version: '1.16.3',
    date: '2026-12-18',
    de: [
      'Die großen Wolken ganz vorne sind oben nicht mehr gerade abgeschnitten.',
    ],
    en: [
      'The big clouds at the front are no longer cut off flat at the top.',
    ],
  },
  {
    version: '1.16.2',
    date: '2026-12-18',
    de: [
      'Die tiefe Sonne und der tiefe Mond bleiben jetzt am Horizont, wenn Rolli hoch fliegt. Vorher stieg die untergehende Sonne mit nach oben.',
    ],
    en: [
      'A low sun and moon now stay at the horizon when Rolli flies high. Before, the setting sun rose with him.',
    ],
  },
  {
    version: '1.16.1',
    date: '2026-12-18',
    de: [
      'Neue Steinschleuder: Rolli sitzt beim Zielen in zwei Gummibändern und wird mit der Maus nach hinten gezogen. Beim Loslassen schnalzen die Bänder nach vorn.',
      'Eine Punktlinie zeigt jetzt Richtung und Kraft des Wurfs statt des Pfeils.',
    ],
    en: [
      'New slingshot: while aiming, Rolli sits in two rubber bands and is pulled back with the mouse. On release the bands snap forward.',
      'A dotted line now shows the direction and power of the throw instead of the arrow.',
    ],
  },
  {
    version: '1.16.0',
    date: '2026-12-17',
    de: [
      'Neuer Runderneuerungs-Stern: Mit dem 8. Stern gibt es in der Werkstatt Wuchtgewichte.',
      'Ein ausgewuchtetes Rad läuft runder: Jede Stufe senkt den Rollwiderstand um 5 % und den Luftwiderstand um 3 %, und der Start wird schneller.',
      'Mit 8 Sternen hat Rolli eine orange Felge.',
    ],
    en: [
      'New retread star: the 8th star unlocks balancing weights in the workshop.',
      'A balanced wheel runs smoother: every level lowers rolling resistance by 5 % and air drag by 3 %, and the launch gets faster.',
      "With 8 stars Rolli's rim turns orange.",
    ],
  },
  {
    version: '1.15.1',
    date: '2026-12-17',
    de: [
      'Das Sterne-Abzeichen in der Bestenliste war bei 6 und 7 Sternen schwarz und nicht lesbar. Jetzt hat es eine helle Farbe wie die anderen.',
    ],
    en: [
      'The star badge in the leaderboard was black and unreadable for 6 and 7 stars. It now has a light colour like the others.',
    ],
  },
  {
    version: '1.15.0',
    date: '2026-12-16',
    de: [
      'Neuer Runderneuerungs-Stern: Mit dem 7. Stern gibt es in der Werkstatt das KI-Tuning.',
      'Die KI optimiert ja alles, also auch Rollis Upgrades: Jede Stufe macht alle anderen Upgrades 2 % stärker, und der Start wird schneller.',
      'Mit 7 Sternen leuchtet Rollis Felge neon-pink.',
    ],
    en: [
      'New retread star: the 7th star unlocks AI Tuning in the workshop.',
      "AI optimises everything, so why not Rolli's upgrades: every level makes all other upgrades 2 % stronger, and the launch gets faster.",
      "With 7 stars Rolli's rim glows neon pink.",
    ],
  },
  {
    version: '1.14.0',
    date: '2026-12-16',
    de: [
      'Neuer Runderneuerungs-Stern: Mit dem 6. Stern gibt es in der Werkstatt eine coole Sonnenbrille für Rolli.',
      'Die Sonnenbrille senkt den Luftwiderstand, Klemmen, Schlaglöcher und Rampen bremsen Rolli weniger, und der Start wird schneller.',
      'Ab der ersten Stufe trägt Rolli die Brille im Spiel und im Menü.',
      'Die Werkstatt-Liste lässt sich jetzt scrollen: mit dem Mausrad, den Pfeiltasten oder der Scrollleiste.',
    ],
    en: [
      'New retread star: the 6th star unlocks cool sunglasses for Rolli in the workshop.',
      'The sunglasses lower the air drag, clamps, potholes and ramps slow Rolli less, and the launch gets faster.',
      'From the first level on, Rolli wears them in the game and in the menu.',
      'The workshop list scrolls now: use the mouse wheel, the arrow keys or the scrollbar.',
    ],
  },
  {
    version: '1.13.0',
    date: '2026-12-16',
    de: [
      'Rolli, die Abschussrampe und die Hindernisse werfen jetzt einen dezenten Schatten auf die Straße.',
      'Fliegt Rolli hoch, wird sein Schatten kleiner und blasser. So siehst du besser, wie hoch er gerade ist.',
      'Die Schatten richten sich nach der Sonne: morgens fallen sie nach rechts, abends nach links, nachts sind sie kaum zu sehen.',
    ],
    en: [
      'Rolli, the launcher and the obstacles now cast a subtle shadow on the road.',
      'When Rolli flies high, his shadow gets smaller and paler, so you can see better how high he is.',
      'The shadows follow the sun: to the right in the morning, to the left in the evening, and barely visible at night.',
    ],
  },
  {
    version: '1.12.1',
    date: '2026-12-16',
    de: [
      'Nach einem weiten Wurf bis in ein anderes Land hat „Nochmal werfen“ das Spiel eingefroren. Das ist behoben.',
      'Würfe aus der Version 1.11.0 kannst du dir in der Bestenliste wieder ansehen.',
    ],
    en: [
      'After a long throw into another country, "Throw again" froze the game. This is fixed.',
      'Throws from version 1.11.0 can be watched again from the leaderboard.',
    ],
  },
  {
    version: '1.12.0',
    date: '2026-12-16',
    de: [
      'Weltreise: Jeder Wurf startet in Felgenhausen und fliegt weiter durch Holland, die Alpen, die Sahara, die Arktis, Japan und mehr - mit Dingen am Straßenrand, die zu jedem Land passen, und einem Himmel voller Vögel, Ballons und Sternschnuppen.',
      'Wiederholung: In der Bestenliste kannst du dir die Würfe der anderen noch einmal ansehen.',
      'Rolli hat wieder ein Gesicht und ist größer, alle Hindernisse sind neu gezeichnet, und Öl bleibt jetzt am Reifen, solange er rollt.',
    ],
    en: [
      'World tour: every throw starts in Felgenhausen and travels on through Holland, the Alps, the Sahara, the arctic, Japan and more - with roadside things that fit each country and a sky full of birds, balloons and shooting stars.',
      'Replays: watch the throws of other players again from the leaderboard.',
      'Rolli has a face again and is bigger, all obstacles are redrawn, and oil now stays on the tyre while it rolls.',
    ],
  },
  {
    version: '1.11.0',
    date: '2026-12-15',
    de: [
      'Hintergrundmusik: ruhig im Menü, flotter während des Wurfs, und sie wiederholt sich nicht. Mit dem Noten-Knopf oder der Taste N schaltest du nur die Musik aus.',
      'Neue Münzen: Überall zeigt eine goldene Münze deine Münzen an, und nach dem Wurf fliegen sie in den Zähler.',
    ],
    en: [
      'Background music: calm in the menu, livelier during a throw, and it never repeats. The note button or the N key turns off just the music.',
      'New coins: a golden coin now shows your coins everywhere, and after a throw they fly into the counter.',
    ],
  },
  {
    version: '1.10.0',
    date: '2026-12-14',
    de: [
      'Klick auf einen Eintrag in der Bestenliste zeigt Details zum Wurf: Flugzeit, Höchsttempo, Tricks, Helfer, Aufpraller und wie er endete.',
      'Fairer Wettbewerb: Würfe werden jetzt so gespeichert, dass sie sich genau nachspielen lassen.',
      'Der Trick-Ton ist leiser und klingt jedes Mal ein bisschen anders.',
    ],
    en: [
      'Click an entry in the leaderboard to see details of the throw: flight time, top speed, tricks, helpers, bounces and how it ended.',
      'Fair play: throws are now saved so they can be replayed exactly.',
      'The trick sound is quieter and a little different every time.',
    ],
  },
  {
    version: '1.9.0',
    date: '2026-12-14',
    de: [
      'Neue Töne: Rolli klackt beim Spannen, prallt hörbar auf, rauscht durch die Luft, rollt brummend aus und es gibt einen Gong alle 500 m. Für Rekord und Top 10 gibt es eine Fanfare.',
      'Neue Bestenliste: Medaillen für die ersten drei, farbige Sterne-Abzeichen und eine zweite Ansicht mit dem besten Wurf pro Spieler.',
      'Die Münzen werden nicht mehr neu gezählt, wenn du aus der Werkstatt zurückkommst.',
    ],
    en: [
      'New sounds: Rolli clicks while you pull, bounces audibly, rushes through the air, rumbles to a stop, and a gong rings every 500 m. A record or a top 10 place gets a fanfare.',
      'New leaderboard: medals for the top three, coloured star badges and a second view with the best throw per player.',
      'Coins are no longer counted again when you come back from the workshop.',
    ],
  },
  {
    version: '1.8.0',
    date: '2026-12-14',
    de: [
      'Fairere Bestenliste: Jeder Wurf bekommt beim Abwurf eine Art Startnummer vom Server. Nur Würfe mit gültiger Startnummer kommen in die gemeinsame Bestenliste, und das Datum setzt jetzt der Server.',
      'Bitte die Seite einmal neu laden, falls das Spiel schon länger offen war.',
    ],
    en: [
      'Fairer leaderboard: every throw gets a kind of start number from the server at launch. Only throws with a valid start number make it onto the shared leaderboard, and the server now sets the date.',
      'Please reload the page once if the game has been open for a while.',
    ],
  },
  {
    version: '1.7.0',
    date: '2026-12-14',
    de: [
      'Trick-Sprung: Drück die Leertaste kurz nachdem Rolli eine Schanze, Rampe oder Hebebühne berührt hat. Dann kommt ein voller Sprung oben drauf, und „Trick!“ erscheint.',
    ],
    en: [
      'Trick jump: press Space right after Rolli touches a ski jump, ramp or lift. A full jump is added on top, and "Trick!" appears.',
    ],
  },
  {
    version: '1.6.1',
    date: '2026-12-14',
    de: [
      'Die Luftdruck-Anzeige zeigt jetzt einen Strich pro Sprung. Luft, die für einen ganzen Sprung nicht mehr reicht, ist blass dargestellt.',
    ],
    en: [
      'The air pressure bar now shows one mark per jump. Air that is no longer enough for a whole jump is shown faded.',
    ],
  },
  {
    version: '1.6.0',
    date: '2026-12-14',
    de: [
      'Neue Werkstatt-Teile: Jeder Stern schaltet ein neues Upgrade frei, vom Turbo-Kompressor über Stoßdämpfer, Sprungfeder und Helfer-Radar bis zum Rennreifen. Jede Stufe macht Rolli außerdem beim Start schneller.',
      'Die Werkstatt zeigt alle neun Upgrades auf einen Blick, noch gesperrte grau mit den Sternen, die du dafür brauchst.',
    ],
    en: [
      'New workshop parts: every star unlocks a new upgrade, from the turbo compressor, shock absorbers, jump spring and helper radar up to racing tyres. Every level also makes Rolli faster at launch.',
      'The workshop shows all nine upgrades at a glance, locked ones in grey with the stars you need for them.',
    ],
  },
  {
    version: '1.5.0',
    date: '2026-12-11',
    de: [
      'Runderneuerung: Ist die Werkstatt voll ausgebaut, kannst du Rolli runderneuern. Münzen und Upgrades gehen auf 0, dafür gibt es einen Stern: dauerhaft +25 % Münzen und +5 % Wurfkraft, bis zu 5 Sterne.',
      'Jeder Stern färbt Rollis Felge neu, und in der Bestenliste stehen die Sterne hinter deinem Namen.',
    ],
    en: [
      'Retread: once the workshop is fully upgraded, you can retread Rolli. Coins and upgrades go back to 0, and you get a star: +25 % coins and +5 % throw power for good, up to 5 stars.',
      'Every star gives Rolli a new rim colour, and the leaderboard shows your stars behind your name.',
    ],
  },
  {
    version: '1.4.0',
    date: '2026-12-11',
    de: [
      'Jedes Hindernis und jeder Helfer zeigt beim Treffer seinen Namen und wie viel schneller oder langsamer Rolli wird: rot für Hindernisse, grün für Helfer.',
    ],
    en: [
      'Every obstacle and helper now shows its name when Rolli hits it, plus how much faster or slower he gets: red for obstacles, green for helpers.',
    ],
  },
  {
    version: '1.3.2',
    date: '2026-12-11',
    de: [
      'Der Zurück-Knopf der Über-Seite führt wieder ins Menü statt in die Werkstatt.',
    ],
    en: [
      'The Back button on the About page takes you to the menu again, not to the workshop.',
    ],
  },
  {
    version: '1.3.1',
    date: '2026-12-11',
    de: [
      'Rollis Geschichte auf der Über-Seite stimmt jetzt mit den Unterlagen der FedEx Days überein.',
    ],
    en: [
      "Rolli's story on the About page now matches the FedEx Days records.",
    ],
  },
  {
    version: '1.3.0',
    date: '2026-12-11',
    de: [
      'Über-Seite: Ein Klick auf die Versionsnummer im Menü, und Rolli erzählt die Geschichte von TyreToss.',
      'Der Reifen heißt wieder Rolli, wie im Original.',
    ],
    en: [
      'About page: click the version number in the menu and Rolli tells the story of TyreToss.',
      'The tyre is called Rolli again, as in the original.',
    ],
  },
  {
    version: '1.2.0',
    date: '2026-12-11',
    de: [
      'Gemeinsame Bestenliste: Alle Spieler landen jetzt in einer Liste auf dem Server.',
      'Ölflecken, Schlaglöcher, Nagelstreifen und die Kette der Reifenkralle liegen jetzt über die ganze Straße.',
      'Schlaglöcher zeigen Risse statt schwarzer Löcher.',
    ],
    en: [
      'Shared leaderboard: all players now share one list on the server.',
      'Oil slicks, potholes, nail strips and the chain of the tyre claw now cover the whole road.',
      'Potholes show cracks instead of black holes.',
    ],
  },
  {
    version: '1.1.2',
    date: '2026-12-11',
    de: ['Das „O“ im TURBO-Logo ist nicht mehr abgeschnitten.'],
    en: ['The "O" in the TURBO logo is no longer cut off.'],
  },
  {
    version: '1.1.1',
    date: '2026-12-11',
    de: ['Die „3“ im Browser-Symbol ist wieder ganz zu sehen.'],
    en: ['The "3" in the browser tab icon is fully visible again.'],
  },
  {
    version: '1.1.0',
    date: '2026-12-10',
    de: [
      'Überarbeitete Upgrades: Mehr Luftdruck lässt Rolli höher springen, die Rampe gibt mehr Startgeschwindigkeit.',
      'Neue Preise: Bis alles ausgebaut ist, dauert es etwa 80 Würfe.',
      'Größerer Reifen auf der hinteren Fahrspur, und er liegt vor dem Wurf sichtbar in der Abschussrampe.',
    ],
    en: [
      'Reworked upgrades: more air pressure makes Rolli jump higher, the ramp adds launch speed.',
      'New prices: maxing everything takes about 80 throws.',
      'A bigger tyre in the far lane, visible in the launcher before the throw.',
    ],
  },
  {
    version: '1.0.0',
    date: '2026-12-10',
    de: [
      'TyreToss Turbo ist da: Rolli mit der Maus schleudern, mit der Leertaste springen.',
      'Acht Hindernisse und Helfer auf der Straße, Münzen und eine Werkstatt mit vier Upgrades.',
      'Bestenliste, Sound, Deutsch und Englisch.',
    ],
    en: [
      'TyreToss Turbo is here: fling Rolli with the mouse, jump with Space.',
      'Eight obstacles and helpers on the road, coins and a workshop with four upgrades.',
      'Leaderboard, sound, German and English.',
    ],
  },
];
