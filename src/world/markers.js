// TyreToss Turbo - roadside distance marker positions. No Phaser import:
// pure function, testable in tests/ (see tests/markers.test.js).

// All multiples of cfg.MARKER_SPACING_M inside the range (fromM, toM]:
// fromM itself is excluded, toM is included when it is a multiple.
// Result is sorted ascending. Empty array when fromM >= toM or no multiple
// falls inside the range.
//
// cfg is the CONFIG object (or anything with MARKER_SPACING_M).
export function markerPositions(fromM, toM, cfg) {
  const spacing = cfg.MARKER_SPACING_M;
  const out = [];
  if (fromM >= toM) return out;
  const first = Math.floor(fromM / spacing) + 1;
  const last = Math.ceil(toM / spacing);
  for (let i = first; i <= last; i += 1) {
    const m = i * spacing;
    if (m > fromM && m <= toM) out.push(m);
  }
  return out;
}