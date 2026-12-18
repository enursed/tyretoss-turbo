// World tour order (pure, no Phaser, no storage). The home zone
// (CONFIG.ZONE_ORDER[0]) always comes first; the other zones come from a
// shuffled deck. Every throw travels on from where the last one stopped:
// the zones a throw reached are struck off the deck, and when the deck is
// used up a new one is shuffled. This is visual only - physics, track and
// replay never read it, so Math.random is fine for the shuffle.
//
// State: { deck: [the ZONE_ORDER keys after the home zone, shuffled], pos }
// pos = index of the next deck zone that a throw shows after the home zone.

function shuffled(keys, rand) {
  const a = keys.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// A new deck; avoidFirst (the last zone seen) is moved away from the front,
// so the next throw never shows the same country twice in a row.
export function newTour(cfg, rand = Math.random, avoidFirst = null) {
  const deck = shuffled(cfg.ZONE_ORDER.slice(1), rand);
  if (deck.length > 1 && deck[0] === avoidFirst) [deck[0], deck[1]] = [deck[1], deck[0]];
  return { deck, pos: 0 };
}

// A stored state is used only if its deck is exactly the current zone set
// (zones may be added or removed in a later version) and pos is in range.
export function validTour(state, cfg) {
  if (state === null || typeof state !== 'object' || !Array.isArray(state.deck)) return false;
  const want = cfg.ZONE_ORDER.slice(1);
  if (state.deck.length !== want.length) return false;
  if ([...state.deck].sort().join() !== [...want].sort().join()) return false;
  return Number.isInteger(state.pos) && state.pos >= 0 && state.pos < want.length;
}

// The zone order for one throw: home, then the deck from pos on, then the
// rest of the deck (already seen) so a very long throw still gets every zone.
export function tourOrder(state, cfg) {
  const { deck, pos } = state;
  return [cfg.ZONE_ORDER[0], ...deck.slice(pos), ...deck.slice(0, pos)];
}

// After a throw that reached zone index maxIndex (0 = only home): strike the
// reached deck zones off. A used-up deck is replaced by a new shuffled one.
export function advanceTour(state, maxIndex, cfg, rand = Math.random) {
  const seen = Math.min(Math.max(0, Math.floor(maxIndex)), state.deck.length);
  if (seen === 0) return state;
  const pos = state.pos + seen;
  if (pos < state.deck.length) return { deck: state.deck, pos };
  const order = tourOrder(state, cfg);
  return newTour(cfg, rand, order[seen]); // order[seen] = last zone seen
}
