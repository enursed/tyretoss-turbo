// Zone texture draw functions, one file per zone. BootScene draws
// `far-<key>`, `mid-<key>` (+ `-lights`), `near-<key>` (+ `-lights`) and
// `verge-<key>` for every key in CONFIG.ZONE_ORDER from this table.
// Each zone exports { far(g, w, h), mid(g, w, h, lights), near(g, w, h, lights), verge(g, w, h) }.

import { city } from './city.js';
import { tulips } from './tulips.js';
import { harbour } from './harbour.js';
import { mountains } from './mountains.js';
import { sahara } from './sahara.js';
import { savanna } from './savanna.js';
import { arctic } from './arctic.js';
import { japan } from './japan.js';
import { jungle } from './jungle.js';
import { outback } from './outback.js';
import { coast } from './coast.js';

export const ZONE_DRAW = {
  city, tulips, harbour, mountains, sahara, savanna, arctic, japan, jungle, outback, coast,
};
