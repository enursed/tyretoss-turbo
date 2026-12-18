// Floating label for an object hit: event name -> i18n name key, tone
// (obstacle = 'bad', helper = 'good') and the change of the FORWARD speed in
// km/h. Pure function, no Phaser, no i18n lookups (only keys are returned).

const NAME_BY_EVENT = {
  clamp: 'object.clamp',
  'pothole-bump': 'object.pothole',
  'pothole-end': 'object.pothole',
  ramp: 'object.ramp',
  nails: 'object.nails',
  runflat: 'object.nails',
  compressor: 'object.compressor',
  skijump: 'object.skijump',
  oil: 'object.oil',
  lift: 'object.lift',
};

const TONE_BY_EVENT = {
  clamp: 'bad',
  'pothole-bump': 'bad',
  'pothole-end': 'bad',
  ramp: 'bad',
  nails: 'bad',
  runflat: 'good',
  compressor: 'good',
  skijump: 'good',
  oil: 'good',
  lift: 'good',
};

// Second line when the speed change rounds to 0 km/h (or never for
// pothole-end): a short hint instead of a number.
const DETAIL_BY_EVENT = {
  nails: 'event.flat',
  runflat: 'event.runflat',
  skijump: 'event.takeoff',
  oil: 'event.slippery',
  lift: 'event.up',
};

export function objectLabel(event, vxBefore, vxAfter) {
  const nameKey = NAME_BY_EVENT[event];
  if (!nameKey) return null; // unknown event: no label
  // Forward speed change only, rounded to whole km/h. 0 (or a pothole-end,
  // where the tyre stops and the result screen explains it) -> null.
  let deltaKmh = null;
  if (event !== 'pothole-end') {
    const rounded = Math.round((vxAfter - vxBefore) * 3.6);
    if (rounded !== 0) deltaKmh = rounded;
  }
  const detailKey = deltaKmh === null ? DETAIL_BY_EVENT[event] ?? null : null;
  return { nameKey, tone: TONE_BY_EVENT[event], deltaKmh, detailKey };
}
