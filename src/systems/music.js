// TyreToss Turbo - background music composition (pure helpers, no WebAudio,
// no Phaser). Sound.js turns these into scheduled notes; the tests here check
// the rules without any audio. All randomness comes from the rng() parameter
// (a function returning 0..1, e.g. mulberry32 from src/random.js), so every
// result is deterministic for a given seed.

// MIDI note number -> frequency in Hz (A4 = midi 69 = 440 Hz).
export function midiToFreq(m) {
  return 440 * 2 ** ((m - 69) / 12);
}

// Tonics of the three keys: C4, F4, G4 (MIDI 60, 65, 67).
export const KEYS = [60, 65, 67];

// Chord degrees (scale degrees of the major scale, 1-based) per section.
export const PROGRESSIONS = [
  [1, 5, 6, 4],
  [6, 4, 1, 5],
  [1, 6, 4, 5],
  [2, 5, 1, 6],
  [4, 1, 5, 6],
  [1, 4, 6, 5],
];

// Major scale offsets in semitones and the diatonic triad qualities.
const SCALE_OFFSETS = [0, 2, 4, 5, 7, 9, 11];
const TRIAD_INTERVALS = { major: [0, 4, 7], minor: [0, 3, 7], dim: [0, 3, 6] };
const DEGREE_QUALITIES = ['major', 'minor', 'minor', 'major', 'major', 'minor', 'dim'];

// The triad built on `degree` of the key rooted at keyTonic: [root, third,
// fifth] around the tonic octave. chordNotes(60, 1) = [60, 64, 67] (C major).
export function chordNotes(keyTonic, degree) {
  const d = ((degree - 1) % 7 + 7) % 7;
  const root = keyTonic + SCALE_OFFSETS[d];
  const intervals = TRIAD_INTERVALS[DEGREE_QUALITIES[d]];
  return intervals.map((iv) => root + iv);
}

// One new section after `prev` (or null for the first). Rules:
// - never the same progression twice in a row;
// - never two breakdowns in a row;
// - the key changes at least once within 3 sections (a section may carry an
//   internal `keyRun` counter - sections with the same key in a row; when it
//   reaches 3 a new key is forced, so no key lasts more than 3 sections);
// - type probabilities ~ groove 35 % / melody 50 % / breakdown 15 %;
// - bars: 8 for groove/melody (the 4-chord progression played twice),
//   4 for breakdown (one bar per chord).
export function nextSection(prev, rng) {
  let type;
  const r = rng();
  if (r < 0.35) type = 'groove';
  else if (r < 0.85) type = 'melody';
  else type = 'breakdown';
  if (prev && prev.type === 'breakdown' && type === 'breakdown') type = 'melody';

  // Progression: different from the previous one.
  let pi = Math.floor(rng() * PROGRESSIONS.length);
  if (pi >= PROGRESSIONS.length) pi = PROGRESSIONS.length - 1; // defensive
  if (prev) {
    const prevIdx = PROGRESSIONS.indexOf(prev.progression);
    if (pi === prevIdx) pi = (pi + 1) % PROGRESSIONS.length;
  }
  const progression = PROGRESSIONS[pi];

  // Key: usually the same, changed ~40 % of the time, forced after 3 in a row.
  let key = prev ? prev.key : KEYS[Math.floor(rng() * KEYS.length)];
  if (key === undefined) key = KEYS[0];
  const prevRun = prev && typeof prev.keyRun === 'number' ? prev.keyRun : 1;
  if (!prev || prevRun >= 3 || rng() < 0.4) {
    const others = KEYS.filter((k) => k !== key);
    key = others[Math.floor(rng() * others.length)];
  }
  const keyRun = prev && prev.key === key ? prevRun + 1 : 1;

  const bars = type === 'breakdown' ? 4 : 8;
  return { key, progression, type, bars, keyRun };
}

// Six one-bar rhythm patterns as [onset, dur] pairs in quarter beats
// (0.5 = eighth). 3-6 notes, quarters + eighths only, and each pattern sums
// to less than 4 beats, so there is always at least one rest. Every pattern
// has a note on the strong beats 0 and 2 of the bar.
const RHYTHM_PATTERNS = [
  [[0, 1], [1.5, 0.5], [2, 1], [3.5, 0.5]],
  [[0, 0.5], [0.5, 0.5], [1, 1], [2, 1], [3, 0.5]],
  [[0, 1], [1, 0.5], [2, 1], [3, 0.5]],
  [[0, 1], [2, 0.5], [2.5, 0.5], [3, 1]],
  [[0, 0.5], [1, 1], [2, 0.5], [2.5, 0.5], [3, 0.5], [3.5, 0.5]],
  [[0, 1], [1.5, 0.5], [2.5, 0.5], [3, 1]],
];

// Major pentatonic offsets (stepwise melody material).
const PENTATONIC = [0, 2, 4, 7, 9];

// Pick a chord tone of `chord` transposed into [lo, hi], preferring values
// within a fifth (7 semitones) of `prevMidi` so the melody never jumps far.
function chordToneIn(chord, lo, hi, prevMidi, rng) {
  const candidates = [];
  for (const tone of chord) {
    // shift the tone into the range, then collect every octave step inside
    let base = tone;
    while (base < lo) base += 12;
    while (base > hi) base -= 12;
    for (let m = base; m <= hi; m += 12) candidates.push(m);
  }
  const close = candidates.filter((m) => prevMidi === null || Math.abs(m - prevMidi) <= 7);
  if (close.length > 0) return close[Math.floor(rng() * close.length)];
  // Fallback (should not happen): take the candidate nearest to the last note.
  let best = candidates[0];
  for (const m of candidates) {
    if (Math.abs(m - prevMidi) < Math.abs(best - prevMidi)) best = m;
  }
  return best;
}

// A 2-bar melody motif: array of { beat, dur, midi } with beat/dur in quarter
// beats over the two bars (beat 0..7.5 on the eighth grid). Strong beats
// (bar-local 0 and 2 of each bar, i.e. absolute 0, 2, 4, 6) carry a chord
// tone of that bar; the other notes walk stepwise through the major
// pentatonic. Range: keyTonic+7 .. keyTonic+21, no jump bigger than a fifth.
export function makeMotif(keyTonic, progression, rng) {
  const lo = keyTonic + 7;
  const hi = keyTonic + 21;
  const notes = [];
  let prevMidi = null;

  for (let bar = 0; bar < 2; bar += 1) {
    const pattern = RHYTHM_PATTERNS[Math.floor(rng() * RHYTHM_PATTERNS.length)];
    const chord = chordNotes(keyTonic, progression[bar % progression.length]);
    for (let i = 0; i < pattern.length; i += 1) {
      const [onset, dur] = pattern[i];
      const strong = onset === 0 || onset === 2;
      let midi;
      if (strong) {
        midi = chordToneIn(chord, lo, hi, prevMidi, rng);
      } else {
        // stepwise walk in the major pentatonic inside [lo, hi]
        const steps = [];
        for (let oct = -1; oct <= 2; oct += 1) {
          for (const off of PENTATONIC) {
            const m = keyTonic + oct * 12 + off;
            if (m >= lo && m <= hi) steps.push(m);
          }
        }
        steps.sort((a, b) => a - b);
        if (prevMidi !== null) {
          // find the position of the nearest pentatonic step to the last note
          let idx = 0;
          let best = Infinity;
          for (let s = 0; s < steps.length; s += 1) {
            const d = Math.abs(steps[s] - prevMidi);
            if (d < best) {
              best = d;
              idx = s;
            }
          }
          // +-1 or +-2 scale steps (<= 5 semitones, always <= a fifth)
          const move = rng() < 0.5 ? -1 : 1;
          const span = rng() < 0.75 ? 1 : 2;
          let next = idx + move * span;
          if (next < 0) next = -next;
          if (next > steps.length - 1) next = 2 * (steps.length - 1) - next;
          midi = steps[Math.max(0, Math.min(steps.length - 1, next))];
        } else {
          midi = steps[Math.floor(rng() * steps.length)];
        }
      }
      notes.push({ beat: bar * 4 + onset, dur, midi });
      prevMidi = midi;
    }
  }
  return notes;
}

// The melody of a whole section. For 8 bars: motif, motif with the last bar
// varied (call and response), a new motif, then the first motif again.
// For 4 bars (breakdown): motif + varied motif. Every note gets its absolute
// bar index; `beat` stays bar-local (0..3.5).
export function melodyForSection(section, rng) {
  const { key, progression, bars } = section;
  const motifA = makeMotif(key, progression, rng);
  const motifB = makeMotif(key, progression, rng);

  // Response: the second bar keeps its rhythm and its strong-beat chord
  // tones; the weak notes move to the neighbouring pentatonic tone below
  // (above at the bottom of the range). Stays in key - a plain -2 semitones
  // would leave it (C - 2 = B flat).
  const lo = key + 7;
  const hi = key + 21;
  const penta = [];
  for (let oct = -1; oct <= 2; oct += 1) {
    for (const off of PENTATONIC) {
      const m = key + oct * 12 + off;
      if (m >= lo && m <= hi) penta.push(m);
    }
  }
  penta.sort((a, b) => a - b);
  const motifAVaried = motifA.map((n) => {
    const local = n.beat - 4;
    if (local < 0 || local === 0 || local === 2) return { ...n };
    const below = penta.filter((m) => m < n.midi);
    const above = penta.filter((m) => m > n.midi);
    const midi = below.length > 0 ? below[below.length - 1] : above.length > 0 ? above[0] : n.midi;
    return { ...n, midi };
  });

  const motifs = bars === 4 ? [motifA, motifAVaried] : [motifA, motifAVaried, motifB, motifA];
  const notes = [];
  motifs.forEach((motif, i) => {
    const barOffset = i * 2;
    for (const n of motif) {
      notes.push({ ...n, bar: barOffset + Math.floor(n.beat / 4), beat: n.beat % 4 });
    }
  });
  return notes;
}

// One bar of drums as step indexes (0..15, sixteenths).
// calm: kick on 1 and 3, no snare on beat 2, a soft rim on step 12 counts as
// the snare; hats only on the even eighths (steps 0, 4, 8, 12) when the
// intensity is above 0.3.
// flight: kick on 0, 8, 10 (plus 6 above intensity 0.7), snare on 4 and 12,
// hats on every eighth, plus every sixteenth above intensity 0.6.
export function drumPattern(mood, intensity) {
  if (mood === 'flight') {
    const kick = [0, 8, 10];
    if (intensity > 0.7) kick.push(6);
    kick.sort((a, b) => a - b);
    const hat = [];
    for (let s = 0; s < 16; s += 1) {
      if (s % 2 === 0 || intensity > 0.6) hat.push(s);
    }
    return { kick, snare: [4, 12], hat };
  }
  // calm
  const hat = intensity > 0.3 ? [0, 4, 8, 12] : [];
  return { kick: [0, 8], snare: [12], hat };
}

// One bar of bass as { step, dur, midi } with step/dur in sixteenths.
// The bass sits two octaves below the chord root.
// calm: root on beats 1 and 3 (steps 0 and 8), each held 6 sixteenths.
// flight: eighth notes alternating root and root+12, fifth on step 14.
export function bassLine(mood, chordRoot) {
  const bassMidi = chordRoot - 24;
  if (mood === 'flight') {
    const notes = [];
    for (let i = 0; i < 7; i += 1) {
      notes.push({ step: i * 2, dur: 2, midi: bassMidi + (i % 2 === 1 ? 12 : 0) });
    }
    notes.push({ step: 14, dur: 2, midi: bassMidi + 7 });
    return notes;
  }
  // calm
  return [
    { step: 0, dur: 6, midi: bassMidi },
    { step: 8, dur: 6, midi: bassMidi },
  ];
}

// Tempo in BPM per mood.
export function moodTempo(mood) {
  return mood === 'flight' ? 118 : 96;
}