// LeaderboardScene: top 10 distances (rank, name, distance, date in the
// current language) with two views: the top list and the best throw per
// player. Opened from the menu or from the result screen; the Back button
// returns to whichever scene opened it. The entry that was just added
// (registry 'ttHighlightId') is highlighted.

import { CONFIG } from '../config.js';
import { storage } from '../systems/Storage.js';
import { t, formatDecimal, formatDistance, formatSpeed, formatShortDate } from '../i18n.js';
import { clampPrestige } from '../progress.js';
import { sound } from '../systems/Sound.js';
import { canWatch } from '../replayWatch.js';
import { hintKey } from '../systems/touch.js';

const OUTLINE = 0x1a1a1a;
const ROW_H = 42;
const ROWS_TOP = 204;

// Row cards and columns (x in px, canvas is 1280x720).
const CARD_X = 160;
const CARD_W = 960;
const RANK_X = 200; // medal circle / rank number
const NAME_X = 260;
const DIST_X = 900; // right-aligned
const DATE_X = 1100; // right-aligned
const CARD_EVEN_ALPHA = 0.35; // white cards, even ranks
const CARD_ODD_ALPHA = 0.18;

// Podium medals for ranks 1-3.
const MEDAL_R = 16;
const MEDAL_COLORS = { 1: 0xffd23f, 2: 0xc8ccd2, 3: 0xd08a4a };

// Prestige pill behind the name: fill per star count (1-9).
const PILL_H = 26;
const PILL_RADIUS = 13;

// Tabs (Top 10 / per player).
const TAB_Y = 140;
const TAB_W = 180;
const TAB_H = 40;
const TAB_RADIUS = 12;
const TAB_XS = { top: 540, players: 740 };
const TAB_ACTIVE_FILL = 0xffd23f;
const TAB_INACTIVE_FILL = 0xffffff;
const TAB_INACTIVE_ALPHA = 0.6;

const HIGHLIGHT_FILL = 0xffd23f;
const OWN_OUTLINE = 0xffffff;

// Detail card (click on a row): panel like the workshop confirm dialog.
const DETAIL_W = 560;
const DETAIL_H = 390; // room for the "watch throw" button
const DETAIL_FILL = 0xfff6e0;
const DETAIL_RADIUS = 18;

export default class LeaderboardScene extends Phaser.Scene {
  constructor() {
    super({ key: 'Leaderboard' });
  }

  create(data) {
    // Coming back from watching a throw: the same tab again. The start data
    // is cleared, Phaser would keep it for the next start without data.
    this.view = data && data.view === 'players' ? 'players' : 'top';
    this.sys.settings.data = {};
    this._loadId = 0; // stale-load guard: only the newest load may render
    this.detailLayer = null; // open detail card, if any
    sound.setMusicMood('calm'); // leaderboard music: calm and quiet
    sound.setMusicIntensity(0.3);
    this.buildBackground();
    this.buildTitle();
    this.rowsLayer = this.add.container(0, 0).setDepth(10);
    this.buildTabs();
    this.buildBackButton();
    // ESC closes the detail card when one is open.
    this.input.keyboard.on('keydown-ESC', () => this.closeDetail());
    // The card must not survive leaving the scene.
    this.events.once('shutdown', this.closeDetail, this);
    this.reload();
  }

  // Load the current view from storage and render it. Every load gets a fresh
  // id; a callback whose id is no longer the newest one is ignored (fast tab
  // switches, scene left while loading).
  reload() {
    const id = ++this._loadId;
    Promise.all([
      storage.loadLeaderboard({ view: this.view }),
      storage.loadPlayerName(),
    ]).then(([list, playerName]) => {
      if (id !== this._loadId) return; // superseded by a newer load
      if (!this.scene.isActive()) return; // scene left while loading
      this.renderRows(list || [], playerName);
      this.buildSourceLine(); // needs storage.lastSource, set by the load above
    });
  }

  buildBackground() {
    const sky = this.add.graphics().setDepth(-10);
    sky.fillGradientStyle(0x7ec8f0, 0x7ec8f0, 0xcfeeff, 0xcfeeff, 1);
    sky.fillRect(0, 0, 1280, 720);
  }

  buildTitle() {
    this.add
      .text(640, 56, t('leaderboard.title'), {
        fontFamily: '"Arial Black", Arial, sans-serif',
        fontSize: '52px',
        fontStyle: 'bold',
        color: '#ffffff',
        stroke: '#1a1a1a',
        strokeThickness: 10,
      })
      .setOrigin(0.5)
      .setDepth(10);
  }

  // The two view tabs. Built once, repainted on switch; clicking a tab
  // reloads the rows.
  buildTabs() {
    this.tabs = {};
    for (const view of ['top', 'players']) {
      const container = this.add.container(TAB_XS[view], TAB_Y).setDepth(10);
      const gfx = this.add.graphics();
      const text = this.add
        .text(0, 0, t(view === 'top' ? 'leaderboard.tabTop' : 'leaderboard.tabPlayers'), {
          fontFamily: 'Arial, sans-serif',
          fontSize: '20px',
          fontStyle: 'bold',
          color: '#1a1a1a',
        })
        .setOrigin(0.5);
      container.add([gfx, text]);
      container.setInteractive(
        new Phaser.Geom.Rectangle(-TAB_W / 2, -TAB_H / 2, TAB_W, TAB_H),
        Phaser.Geom.Rectangle.Contains,
      );
      container.on('pointerdown', () => {
        sound.unlock();
        sound.click();
        if (this.view === view) return;
        this.view = view;
        this.paintTabs();
        this.reload();
      });
      this.tabs[view] = { container, gfx };
    }
    this.paintTabs();
  }

  paintTabs() {
    for (const view of ['top', 'players']) {
      const { gfx } = this.tabs[view];
      const active = this.view === view;
      gfx.clear();
      if (active) {
        gfx.fillStyle(TAB_ACTIVE_FILL, 1);
      } else {
        gfx.fillStyle(TAB_INACTIVE_FILL, TAB_INACTIVE_ALPHA);
      }
      gfx.fillRoundedRect(-TAB_W / 2, -TAB_H / 2, TAB_W, TAB_H, TAB_RADIUS);
      gfx.lineStyle(3, OUTLINE, 1);
      gfx.strokeRoundedRect(-TAB_W / 2, -TAB_H / 2, TAB_W, TAB_H, TAB_RADIUS);
    }
  }

  // Small line under the tabs: where the list comes from (server or this
  // browser). Added to rowsLayer so it is cleared and redrawn together.
  buildSourceLine() {
    const key =
      storage.lastSource === 'server' ? 'leaderboard.sourceAll' : 'leaderboard.sourceLocal';
    this.rowsLayer.add(
      this.add
        .text(640, 98, t(key), {
          fontFamily: 'Arial, sans-serif',
          fontSize: '20px',
          fontStyle: 'bold',
          color: '#3a3a3a',
        })
        .setOrigin(0.5),
    );
  }

  renderRows(list, playerName = '') {
    this.closeDetail(); // an open card must not stay over the new list
    this.rowsLayer.removeAll(true);

    if (!list || list.length === 0) {
      this.rowsLayer.add(
        this.add
          .text(640, 400, t('leaderboard.empty'), {
            fontFamily: 'Arial, sans-serif',
            fontSize: '28px',
            fontStyle: 'bold',
            color: '#ffffff',
            stroke: '#1a1a1a',
            strokeThickness: 5,
          })
          .setOrigin(0.5),
      );
      return;
    }

    // column header
    const headerStyle = {
      fontFamily: 'Arial, sans-serif',
      fontSize: '20px',
      fontStyle: 'bold',
      color: '#1a1a1a',
    };
    const headerY = 184;
    this.rowsLayer.add(this.add.text(RANK_X, headerY, '#', headerStyle).setOrigin(0.5));
    this.rowsLayer.add(this.add.text(NAME_X, headerY, t('leaderboard.name'), headerStyle).setOrigin(0, 0.5));
    this.rowsLayer.add(this.add.text(DIST_X, headerY, t('leaderboard.distance'), headerStyle).setOrigin(1, 0.5));
    this.rowsLayer.add(this.add.text(DATE_X, headerY, t('leaderboard.date'), headerStyle).setOrigin(1, 0.5));

    const highlightId = this.game.registry.get('ttHighlightId');
    // Own entries are outlined in white; compare names trimmed + lowercased.
    const ownName = String(playerName || '').trim().toLowerCase();

    let highlightY = null; // gap line under the list, see below

    list.forEach((entry, i) => {
      const y = ROWS_TOP + i * ROW_H + ROW_H / 2;
      const isNew = highlightId !== undefined && entry.id === highlightId;
      if (isNew) highlightY = y;
      const isOwn =
        !isNew && ownName !== '' && String(entry.name || '').trim().toLowerCase() === ownName;

      // row card: yellow when highlighted, white otherwise (alternating alpha)
      const cardH = ROW_H - 6;
      const gfx = this.add.graphics();
      if (isNew) {
        gfx.fillStyle(HIGHLIGHT_FILL, 1);
        gfx.fillRoundedRect(CARD_X, y - cardH / 2, CARD_W, cardH, 10);
        gfx.lineStyle(3, OUTLINE, 1);
        gfx.strokeRoundedRect(CARD_X, y - cardH / 2, CARD_W, cardH, 10);
      } else {
        gfx.fillStyle(0xffffff, i % 2 === 0 ? CARD_EVEN_ALPHA : CARD_ODD_ALPHA);
        gfx.fillRoundedRect(CARD_X, y - cardH / 2, CARD_W, cardH, 10);
        if (isOwn) {
          gfx.lineStyle(3, OWN_OUTLINE, 1);
          gfx.strokeRoundedRect(CARD_X, y - cardH / 2, CARD_W, cardH, 10);
        }
      }
      this.rowsLayer.add(gfx);

      // rank: podium medal for 1-3, plain number otherwise
      if (i < 3) {
        const medal = this.add.graphics();
        medal.fillStyle(MEDAL_COLORS[i + 1], 1);
        medal.fillCircle(RANK_X, y, MEDAL_R);
        medal.lineStyle(3, OUTLINE, 1);
        medal.strokeCircle(RANK_X, y, MEDAL_R);
        this.rowsLayer.add(medal);
        this.rowsLayer.add(
          this.add
            .text(RANK_X, y, `${i + 1}`, {
              fontFamily: 'Arial, sans-serif',
              fontSize: '18px',
              fontStyle: 'bold',
              color: '#1a1a1a',
            })
            .setOrigin(0.5),
        );
      } else {
        this.rowsLayer.add(
          this.add
            .text(RANK_X, y, `${i + 1}.`, {
              fontFamily: 'Arial, sans-serif',
              fontSize: '22px',
              fontStyle: 'bold',
              color: '#ffffff',
              stroke: '#1a1a1a',
              strokeThickness: 4,
            })
            .setOrigin(0.5),
        );
      }

      const style = {
        fontFamily: 'Arial, sans-serif',
        fontSize: '24px',
        fontStyle: 'bold',
        color: isNew ? '#1a1a1a' : '#ffffff',
        stroke: isNew ? undefined : '#1a1a1a',
        strokeThickness: isNew ? 0 : 4,
      };
      const nameText = this.add.text(NAME_X, y, entry.name, style).setOrigin(0, 0.5);
      this.rowsLayer.add(nameText);

      // Prestige pill behind the name (entries from before v1.5.0 have none).
      const stars = clampPrestige(entry.prestige);
      if (stars > 0) {
        // The pill fits its own label, not the name.
        const label = this.add
          .text(0, y, `\u2605 ${stars}`, {
            fontFamily: 'Arial, sans-serif',
            fontSize: '18px',
            fontStyle: 'bold',
            color: '#1a1a1a',
          })
          .setOrigin(0.5);
        const pillW = label.width + 20;
        const pillX = nameText.x + nameText.width + 10;
        label.setX(pillX + pillW / 2);
        const pill = this.add.graphics();
        pill.fillStyle(CONFIG.PRESTIGE_PILL_COLORS[stars], 1);
        pill.fillRoundedRect(pillX, y - PILL_H / 2, pillW, PILL_H, PILL_RADIUS);
        pill.lineStyle(2, OUTLINE, 1);
        pill.strokeRoundedRect(pillX, y - PILL_H / 2, pillW, PILL_H, PILL_RADIUS);
        this.rowsLayer.add(pill);
        this.rowsLayer.add(label);
      }

      this.rowsLayer.add(this.add.text(DIST_X, y, formatDistance(entry.distance), style).setOrigin(1, 0.5));
      // A broken date (anything the server got via a hand-made POST) must not
      // stop the list from rendering: formatShortDate returns '' for one.
      const date = entry.date ? formatShortDate(new Date(entry.date)) : '';
      this.rowsLayer.add(this.add.text(DATE_X, y, date, style).setOrigin(1, 0.5));

      // The whole card area opens the detail card; the zone sits on top of
      // the row graphics and only covers this row's card.
      const zone = this.add
        .zone(CARD_X + CARD_W / 2, y, CARD_W, cardH)
        .setInteractive({ useHandCursor: true });
      zone.on('pointerdown', () => {
        sound.unlock();
        sound.click();
        this.showDetail(entry);
      });
      this.rowsLayer.add(zone);
    });

    // Line between the podium (ranks 1-3) and the rest of the list.
    const sepY = ROWS_TOP + 3 * ROW_H;
    const sep = this.add.graphics();
    sep.lineStyle(2, OUTLINE, 0.5);
    sep.lineBetween(CARD_X, sepY, CARD_X + CARD_W, sepY);
    this.rowsLayer.add(sep);

    // Gap to 1st place: only in the top view, only when the highlighted
    // entry is not the leader.
    if (this.view === 'top' && highlightY !== null && highlightY > ROWS_TOP + ROW_H / 2) {
      const gap = list[0].distance - list.find((e) => e.id === highlightId).distance;
      this.rowsLayer.add(
        this.add
          .text(640, 646, t('leaderboard.gapToFirst', { distance: formatDistance(gap) }), {
            fontFamily: 'Arial, sans-serif',
            fontSize: '22px',
            fontStyle: 'bold',
            color: '#ffffff',
            stroke: '#1a1a1a',
            strokeThickness: 5,
          })
          .setOrigin(0.5),
      );
    }
  }

  // Detail card for one entry: name + stars, distance, date and the throw
  // stats (or the "no details" line for entries without stats). The dim
  // covers the whole screen and swallows clicks, so tabs and Back do
  // nothing while it is open; clicking anywhere closes it. Opening another
  // card closes the open one first.
  showDetail(entry) {
    this.closeDetail();
    const layer = this.add.container(0, 0).setDepth(50);
    this.detailLayer = layer;

    const dim = this.add.graphics();
    dim.fillStyle(0x000000, 0.55);
    dim.fillRect(0, 0, 1280, 720);
    dim.setInteractive(new Phaser.Geom.Rectangle(0, 0, 1280, 720), Phaser.Geom.Rectangle.Contains);
    dim.on('pointerdown', () => this.closeDetail()); // click anywhere closes
    layer.add(dim);

    const px = 640 - DETAIL_W / 2;
    const py = 360 - DETAIL_H / 2;
    const panel = this.add.graphics();
    panel.fillStyle(DETAIL_FILL, 1);
    panel.fillRoundedRect(px, py, DETAIL_W, DETAIL_H, DETAIL_RADIUS);
    panel.lineStyle(4, OUTLINE, 1);
    panel.strokeRoundedRect(px, py, DETAIL_W, DETAIL_H, DETAIL_RADIUS);
    layer.add(panel);

    // Name (bold 30 px) + prestige badge as in the row.
    const nameText = this.add
      .text(px + 30, py + 38, String(entry.name ?? ''), {
        fontFamily: '"Arial Black", Arial, sans-serif',
        fontSize: '30px',
        fontStyle: 'bold',
        color: '#1a1a1a',
      })
      .setOrigin(0, 0.5);
    layer.add(nameText);
    const stars = clampPrestige(entry.prestige);
    // Long names (16 wide letters) shrink so name + badge stay in the panel.
    const nameMaxW = DETAIL_W - 60 - (stars > 0 ? 70 : 0);
    for (let size = 30; nameText.width > nameMaxW && size > 16; size -= 2) {
      nameText.setFontSize(size - 2);
    }
    if (stars > 0) {
      const label = this.add
        .text(0, py + 38, `\u2605 ${stars}`, {
          fontFamily: 'Arial, sans-serif',
          fontSize: '18px',
          fontStyle: 'bold',
          color: '#1a1a1a',
        })
        .setOrigin(0.5);
      const pillW = label.width + 20;
      const pillX = nameText.x + nameText.width + 10;
      label.setX(pillX + pillW / 2);
      const pill = this.add.graphics();
      pill.fillStyle(CONFIG.PRESTIGE_PILL_COLORS[stars], 1);
      pill.fillRoundedRect(pillX, py + 38 - PILL_H / 2, pillW, PILL_H, PILL_RADIUS);
      pill.lineStyle(2, OUTLINE, 1);
      pill.strokeRoundedRect(pillX, py + 38 - PILL_H / 2, pillW, PILL_H, PILL_RADIUS);
      layer.add(pill);
      layer.add(label);
    }

    // Distance (big) + date.
    layer.add(
      this.add
        .text(px + 30, py + 86, formatDistance(entry.distance), {
          fontFamily: '"Arial Black", Arial, sans-serif',
          fontSize: '40px',
          fontStyle: 'bold',
          color: '#1a1a1a',
        })
        .setOrigin(0, 0.5),
    );
    const date = entry.date ? formatShortDate(new Date(entry.date)) : '';
    layer.add(
      this.add
        .text(px + 30, py + 122, date, {
          fontFamily: 'Arial, sans-serif',
          fontSize: '18px',
          fontStyle: 'bold',
          color: '#6b6b6b',
        })
        .setOrigin(0, 0.5),
    );

    const stats = entry && entry.stats;
    if (!stats || typeof stats !== 'object') {
      // Entries from before the throw records: no details available.
      layer.add(
        this.add
          .text(640, py + 210, t('detail.noStats'), {
            fontFamily: 'Arial, sans-serif',
            fontSize: '18px',
            fontStyle: 'bold',
            color: '#3a3a3a',
            align: 'center',
            wordWrap: { width: DETAIL_W - 60 },
          })
          .setOrigin(0.5),
      );
    } else {
      // Two-column list: label left, value right-aligned.
      const num = (v) => (Number.isFinite(Number(v)) ? Number(v) : 0);
      const rows = [
        [t('detail.flightTime'), t('detail.seconds', { s: formatDecimal(num(stats.steps) / 60) })],
        [t('detail.topSpeed'), `${formatSpeed(num(stats.topSpeed) * 3.6)} ${t('hud.speedUnit')}`],
        [t('detail.tricks'), `${Math.trunc(num(stats.tricks))}`],
        [t('detail.helpers'), `${Math.trunc(num(stats.helpers))}`],
        [t('detail.bounces'), `${Math.trunc(num(stats.bounces))}`],
        [t('detail.end'), this.endLabel(stats.endReason)],
      ];
      const labelStyle = {
        fontFamily: 'Arial, sans-serif',
        fontSize: '18px',
        fontStyle: 'bold',
        color: '#3a3a3a',
      };
      const valueStyle = {
        fontFamily: 'Arial, sans-serif',
        fontSize: '18px',
        fontStyle: 'bold',
        color: '#1a1a1a',
      };
      rows.forEach(([label, value], i) => {
        const ry = py + 158 + i * 26;
        layer.add(this.add.text(px + 30, ry, label, labelStyle).setOrigin(0, 0.5));
        layer.add(this.add.text(px + DETAIL_W - 30, ry, value, valueStyle).setOrigin(1, 0.5));
      });
      // Server entries keep the full throw record: it can be watched again.
      if (entry.id && storage.lastSource === 'server') this.addWatchButton(layer, entry, py + 330);
    }

    // Small grey hint at the panel bottom.
    layer.add(
      this.add
        .text(640, py + DETAIL_H - 20, t(hintKey('detail.close')), {
          fontFamily: 'Arial, sans-serif',
          fontSize: '14px',
          color: '#8a8a8a',
        })
        .setOrigin(0.5),
    );
  }

  // "Watch throw": loads the record, checks that this version still plays
  // it out the same (canWatch) and starts the Game scene in replay mode.
  addWatchButton(layer, entry, y) {
    const w = 240;
    const h = 44;
    const bg = this.add.graphics();
    const paint = (fill) => {
      bg.clear();
      bg.fillStyle(fill, 1);
      bg.fillRoundedRect(640 - w / 2, y - h / 2, w, h, 12);
      bg.lineStyle(3, OUTLINE, 1);
      bg.strokeRoundedRect(640 - w / 2, y - h / 2, w, h, 12);
    };
    paint(0x5cb85c);
    const label = this.add
      .text(640, y, `\u25B6 ${t('detail.watch')}`, {
        fontFamily: 'Arial, sans-serif',
        fontSize: '20px',
        fontStyle: 'bold',
        color: '#ffffff',
        stroke: '#1a1a1a',
        strokeThickness: 4,
      })
      .setOrigin(0.5);
    const zone = this.add.zone(640, y, w, h).setInteractive({ useHandCursor: true });
    layer.add([bg, label, zone]);
    let busy = false;
    zone.on('pointerover', () => !busy && paint(0x6fcf6f));
    zone.on('pointerout', () => !busy && paint(0x5cb85c));
    zone.on('pointerdown', (pointer, lx, ly, event) => {
      if (event && event.stopPropagation) event.stopPropagation(); // not a "close" click
      if (busy) return;
      busy = true;
      paint(0x9a9a9a);
      label.setText(t('detail.watchLoading'));
      const openLayer = this.detailLayer;
      storage.loadThrowRecord(entry.id).then((found) => {
        if (!this.scene.isActive() || this.detailLayer !== openLayer) return; // card closed meanwhile
        let problem = null;
        if (!found) problem = t('detail.watchNone');
        else if (!canWatch(found.record, found.distance)) problem = t('detail.watchOld');
        if (problem) {
          zone.disableInteractive();
          bg.clear();
          label
            .setText(problem)
            .setStyle({ fontSize: '15px', color: '#3a3a3a', stroke: '#fff6e0', strokeThickness: 0, align: 'center' })
            .setWordWrapWidth(DETAIL_W - 60);
          return;
        }
        sound.unlock();
        this.scene.start('Game', {
          replay: {
            record: found.record,
            name: found.name,
            distance: found.distance,
            returnTo: 'Leaderboard',
            returnData: { view: this.view },
          },
        });
      });
    });
  }

  endLabel(reason) {
    if (reason === 'stopped') return t('detail.endStopped');
    if (reason === 'pothole') return t('detail.endPothole');
    if (reason === 'timeout') return t('detail.endTimeout');
    return '';
  }

  closeDetail() {
    if (this.detailLayer) {
      this.detailLayer.destroy();
      this.detailLayer = null;
    }
  }

  buildBackButton() {
    const w = 220;
    const h = 48;
    const container = this.add.container(640, 690).setDepth(10);
    const gfx = this.add.graphics();
    gfx.fillStyle(0x3fae4e, 1);
    gfx.fillRoundedRect(-w / 2, -h / 2, w, h, 16);
    gfx.lineStyle(4, OUTLINE, 1);
    gfx.strokeRoundedRect(-w / 2, -h / 2, w, h, 16);
    const text = this.add
      .text(0, 0, t('leaderboard.back'), {
        fontFamily: '"Arial Black", Arial, sans-serif',
        fontSize: '26px',
        fontStyle: 'bold',
        color: '#ffffff',
        stroke: '#1a1a1a',
        strokeThickness: 5,
      })
      .setOrigin(0.5);
    container.add([gfx, text]);
    container.setInteractive(new Phaser.Geom.Rectangle(-w / 2, -h / 2, w, h), Phaser.Geom.Rectangle.Contains);
    container.on('pointerover', () => this.tweens.add({ targets: container, scale: 1.07, duration: 120 }));
    container.on('pointerout', () => this.tweens.add({ targets: container, scale: 1, duration: 120 }));
    container.on('pointerdown', () => this.goBack());
  }

  goBack() {
    // back to the scene that opened us (result screen or menu)
    if (this.game.registry.get('ttLeaderboardFrom') === 'Result' && this.game.registry.get('ttLastResult')) {
      this.game.registry.set('ttHighlightId', undefined);
      this.scene.start('Result');
    } else {
      this.game.registry.set('ttHighlightId', undefined);
      this.scene.start('Menu');
    }
  }
}
