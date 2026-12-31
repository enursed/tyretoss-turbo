// TyreToss Turbo - synthesised sound (phase 3). No audio files: everything is
// generated with oscillators and white noise through WebAudio. The system is
// a no-op until unlock() ran on the first user click, and a no-op while muted.
// It never throws: sound must not break the game.

import { mulberry32 } from '../random.js';
import {
  midiToFreq,
  chordNotes,
  nextSection,
  melodyForSection,
  drumPattern,
  bassLine,
  moodTempo,
} from './music.js';

// Background music sits quietly under the effects: its own gain bus, fixed
// level (no CONFIG dependency - the music must never break the tests).
const MUSIC_LEVEL = 0.35;

// Pitch factors for trick(): unison, whole tone, major third, fifth.
const TRICK_PITCH_STEPS = [1, 1.122, 1.26, 1.498];

// One short oscillator tone with an optional pitch sweep and volume envelope.
// `when` schedules at an absolute AudioContext time (music scheduler); without
// it the tone starts now (+ optional `delay`).
function tone(ctx, out, opts) {
  const t0 = opts.when !== undefined ? opts.when : ctx.currentTime + (opts.delay || 0);
  const dur = opts.dur;
  const osc = ctx.createOscillator();
  osc.type = opts.type || 'sine';
  osc.frequency.setValueAtTime(opts.freq, t0);
  if (opts.endFreq) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(1, opts.endFreq), t0 + dur);
  }
  const gain = ctx.createGain();
  const vol = opts.vol;
  gain.gain.setValueAtTime(0.0001, t0);
  gain.gain.exponentialRampToValueAtTime(vol, t0 + (opts.attack || 0.005));
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(gain);
  gain.connect(out);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

// One burst of white noise through a filter (whooshes, thuds, hisses).
// `when` schedules at an absolute time, otherwise now (+ optional `delay`).
function noiseBurst(ctx, out, noiseBuffer, opts) {
  const t0 = opts.when !== undefined ? opts.when : ctx.currentTime + (opts.delay || 0);
  const dur = opts.dur;
  const src = ctx.createBufferSource();
  src.buffer = noiseBuffer;
  src.loop = true;
  const filter = ctx.createBiquadFilter();
  filter.type = opts.filterType || 'bandpass';
  filter.frequency.setValueAtTime(opts.filterFreq, t0);
  if (opts.filterEndFreq) {
    filter.frequency.exponentialRampToValueAtTime(Math.max(20, opts.filterEndFreq), t0 + dur);
  }
  filter.Q.value = opts.q || 1;
  const gain = ctx.createGain();
  const vol = opts.vol;
  gain.gain.setValueAtTime(0.0001, t0);
  gain.gain.exponentialRampToValueAtTime(vol, t0 + (opts.attack || 0.01));
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(filter);
  filter.connect(gain);
  gain.connect(out);
  src.start(t0);
  src.stop(t0 + dur + 0.02);
}

// One chord hit for the music: every note as two detuned saw voices (+-6
// cents) through a single 900 Hz lowpass, soft 0.08 s attack.
function musicChord(ctx, out, when, freqs, dur) {
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 900;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, when);
  gain.gain.exponentialRampToValueAtTime(1, when + 0.08);
  gain.gain.exponentialRampToValueAtTime(0.0001, when + dur);
  filter.connect(gain);
  gain.connect(out);
  for (const f of freqs) {
    for (const detune of [-6, 6]) {
      const osc = ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.value = f;
      osc.detune.value = detune;
      const vg = ctx.createGain();
      vg.gain.value = 0.025; // per voice
      osc.connect(vg);
      vg.connect(filter);
      osc.start(when);
      osc.stop(when + dur + 0.02);
    }
  }
}

// One lead note for the music: square through a 2200 Hz lowpass, short
// attack, slight vibrato on longer notes only.
function musicLead(ctx, out, when, freq, dur, withVibrato) {
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 2200;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, when);
  gain.gain.exponentialRampToValueAtTime(0.04, when + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.0001, when + dur);
  filter.connect(gain);
  gain.connect(out);
  const osc = ctx.createOscillator();
  osc.type = 'square';
  osc.frequency.value = freq;
  osc.connect(filter);
  if (withVibrato) {
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 5;
    const depth = ctx.createGain();
    depth.gain.value = 4; // cents
    lfo.connect(depth);
    depth.connect(osc.detune);
    lfo.start(when);
    lfo.stop(when + dur + 0.02);
  }
  osc.start(when);
  osc.stop(when + dur + 0.02);
}

class SoundSystem {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.noiseBuffer = null;
    this.brownBuffer = null; // soft, deep noise for the wind/rolling layers
    this.muted = false;
    this._motion = null; // { wind, roll } looping layers while the tyre moves
    // Background music state (see src/systems/music.js for the composition).
    this.musicEnabled = false; // set from the settings on boot
    this.musicGain = null; // music bus: instruments -> musicGain -> master
    this._musicTimer = null; // setInterval lookahead scheduler
    this._musicRng = null; // mulberry32 stream for sections/motifs
    this._section = null; // current section from nextSection()
    this._melody = []; // notes of the current section
    this._barInSection = 0;
    this._stepInBar = 0;
    this._nextStepTime = 0; // AudioContext time of the next 16th
    this._barSixteenth = 60 / 96 / 4;
    this._mood = 'calm'; // active mood (applied at bar lines)
    this._intensity = 0.3; // active intensity (applied at bar lines)
    this._musicMood = 'calm'; // requested mood
    this._musicIntensity = 0.3; // requested intensity
    this._barChord = [];
    this._barDrums = null;
    this._barBass = [];
    this._barMelody = [];
    this._visBound = false;
  }

  // Create/resume the AudioContext. Call from the first user click.
  unlock() {
    try {
      if (this.ctx) {
        // 'interrupted': iOS after a call or the lock screen
        if (this.ctx.state !== 'running') this.ctx.resume().catch(() => {});
        return;
      }
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.5;
      this.master.connect(this.ctx.destination);
      // Music bus: everything musical goes through here so it can be faded,
      // ducked and switched independently of the effects.
      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = 0.0001;
      this.musicGain.connect(this.master);
      this._bindVisibility();
      // Pre-render one second of white noise, reused by all noise bursts.
      const len = this.ctx.sampleRate;
      this.noiseBuffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = this.noiseBuffer.getChannelData(0);
      for (let i = 0; i < len; i += 1) data[i] = Math.random() * 2 - 1;
      // Four seconds of brown noise (integrated white noise): deep and soft,
      // no hiss, and the loop is long enough not to be heard repeating.
      const blen = this.ctx.sampleRate * 4;
      this.brownBuffer = this.ctx.createBuffer(1, blen, this.ctx.sampleRate);
      const bdata = this.brownBuffer.getChannelData(0);
      let last = 0;
      for (let i = 0; i < blen; i += 1) {
        last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02;
        bdata[i] = last * 3.5;
      }
      // First click: start the background music if the player wants it.
      this._startMusic();
    } catch (e) {
      this.ctx = null;
      this.master = null;
      this.musicGain = null;
    }
  }

  // Start the audio as early as the browser allows. Browsers block sound
  // until the first user interaction, so this (1) tries right away - Chrome
  // lets sites with enough engagement start without one - and (2) unlocks on
  // the first click/tap/key ANYWHERE on the page, not only on our buttons.
  // Call once, after the settings (mute, music) are restored.
  armAutoStart() {
    if (this._autoStartArmed || typeof document === 'undefined') return;
    this._autoStartArmed = true;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      // Probe without creating a blocked context: navigator.userActivation
      // says whether a gesture already happened (e.g. a reload).
      const active = navigator.userActivation && navigator.userActivation.hasBeenActive;
      if (AC && active) this.unlock();
      else if (AC && navigator.getAutoplayPolicy && navigator.getAutoplayPolicy('audiocontext') === 'allowed') this.unlock();
    } catch (e) {
      // wait for the first gesture
    }
    const onGesture = () => {
      this.unlock();
      if (this.ctx && this.ctx.state === 'running') {
        for (const type of ['pointerdown', 'keydown', 'touchend']) {
          document.removeEventListener(type, onGesture, true);
        }
      }
    };
    for (const type of ['pointerdown', 'keydown', 'touchend']) {
      document.addEventListener(type, onGesture, true);
    }
  }

  setMuted(muted) {
    this.muted = !!muted;
    if (this.muted) {
      this.stopMotion();
      this._stopMusic(true);
    } else {
      this._startMusic();
    }
  }

  // Run a sound builder only when possible, never throwing.
  _play(build) {
    if (!this.ctx || !this.master || this.muted) return;
    try {
      build(this.ctx, this.master, this.noiseBuffer);
    } catch (e) {
      // silence is better than a crash
    }
  }

  // ---- UI sounds ----------------------------------------------------------

  click() {
    this._play((ctx, out) => {
      tone(ctx, out, { type: 'square', freq: 660, endFreq: 440, dur: 0.06, vol: 0.12 });
    });
  }

  buyChime() {
    this._play((ctx, out) => {
      tone(ctx, out, { type: 'sine', freq: 523, dur: 0.12, vol: 0.15 });
      tone(ctx, out, { type: 'sine', freq: 784, dur: 0.14, vol: 0.15, delay: 0.1 });
      tone(ctx, out, { type: 'sine', freq: 1047, dur: 0.22, vol: 0.15, delay: 0.2 });
    });
  }

  coinTick() {
    this._play((ctx, out) => {
      tone(ctx, out, { type: 'sine', freq: 1400, endFreq: 1800, dur: 0.035, vol: 0.05 });
    });
  }

  // The "kaching" after the coin counter finishes.
  kaching() {
    this.duckMusic(0.5);
    this._play((ctx, out, buf) => {
      tone(ctx, out, { type: 'square', freq: 1568, dur: 0.08, vol: 0.07 });
      tone(ctx, out, { type: 'sine', freq: 2093, dur: 0.25, vol: 0.1, delay: 0.06 });
      noiseBurst(ctx, out, buf, { dur: 0.15, vol: 0.05, filterFreq: 5000, q: 1.5 });
    });
  }

  // New personal best: a short rising fanfare.
  fanfare() {
    this.duckMusic(1.2);
    this._play((ctx, out) => {
      tone(ctx, out, { type: 'triangle', freq: 523, dur: 0.14, vol: 0.12 });
      tone(ctx, out, { type: 'triangle', freq: 659, dur: 0.14, vol: 0.12, delay: 0.12 });
      tone(ctx, out, { type: 'triangle', freq: 784, dur: 0.14, vol: 0.12, delay: 0.24 });
      tone(ctx, out, { type: 'triangle', freq: 1047, dur: 0.4, vol: 0.12, delay: 0.36 });
    });
  }

  // A top-10 throw made the leaderboard: little ascending jingle.
  rankJingle() {
    this.duckMusic(0.8);
    this._play((ctx, out) => {
      tone(ctx, out, { type: 'sine', freq: 784, dur: 0.18, vol: 0.1 });
      tone(ctx, out, { type: 'sine', freq: 988, dur: 0.18, vol: 0.1, delay: 0.08 });
      tone(ctx, out, { type: 'sine', freq: 1175, dur: 0.18, vol: 0.1, delay: 0.16 });
    });
  }

  // Retread done: warm chord with a soft noise sweep.
  retreadChord() {
    this.duckMusic(0.8);
    this._play((ctx, out, buf) => {
      tone(ctx, out, { type: 'sine', freq: 262, dur: 0.8, vol: 0.08 });
      tone(ctx, out, { type: 'sine', freq: 330, dur: 0.8, vol: 0.08 });
      tone(ctx, out, { type: 'sine', freq: 392, dur: 0.8, vol: 0.08 });
      tone(ctx, out, { type: 'sine', freq: 523, dur: 0.8, vol: 0.08 });
      noiseBurst(ctx, out, buf, {
        dur: 0.6,
        vol: 0.08,
        filterFreq: 2000,
        filterEndFreq: 200,
        filterType: 'lowpass',
      });
    });
  }

  // "No" - a purchase is too expensive or the item is still locked.
  denied() {
    this._play((ctx, out) => {
      tone(ctx, out, { type: 'square', freq: 150, dur: 0.12, vol: 0.08 });
      tone(ctx, out, { type: 'square', freq: 110, dur: 0.14, vol: 0.08, delay: 0.1 });
    });
  }

  // ---- throw sounds -------------------------------------------------------

  // Ratchet click while the player drags: one per power step (0..10).
  aimTick(step) {
    const freq = 300 + 60 * step;
    this._play((ctx, out) => {
      tone(ctx, out, { type: 'square', freq, endFreq: freq * 0.8, dur: 0.03, vol: 0.05 });
    });
  }

  // Twang of the slingshot when the tyre is released.
  twang() {
    this._play((ctx, out) => {
      tone(ctx, out, { type: 'triangle', freq: 140, endFreq: 90, dur: 0.18, vol: 0.15 });
      tone(ctx, out, { type: 'sine', freq: 280, endFreq: 180, dur: 0.12, vol: 0.06 });
    });
  }

  // Whoosh when the tyre leaves the slingshot; louder with more power.
  whoosh(power) {
    this._play((ctx, out, buf) => {
      noiseBurst(ctx, out, buf, {
        dur: 0.35,
        vol: 0.1 + 0.15 * power,
        filterFreq: 400,
        filterEndFreq: 2400,
        q: 0.8,
      });
    });
  }

  // Boing when the player jumps.
  boing() {
    this._play((ctx, out) => {
      tone(ctx, out, { type: 'triangle', freq: 200, endFreq: 520, dur: 0.18, vol: 0.2 });
      tone(ctx, out, { type: 'sine', freq: 100, endFreq: 260, dur: 0.18, vol: 0.15 });
    });
  }

  // Trick jump: the boing plus one soft sparkle on top. Heard many times per
  // session, so it stays quiet and varies: each trick picks a random pitch
  // step, so repeats never sound identical (the old two loud 1.3/1.8 kHz
  // tones grated after long play).
  trick() {
    const k = TRICK_PITCH_STEPS[Math.floor(Math.random() * TRICK_PITCH_STEPS.length)];
    this._play((ctx, out) => {
      tone(ctx, out, { type: 'triangle', freq: 200 * k, endFreq: 520 * k, dur: 0.18, vol: 0.18 });
      tone(ctx, out, { type: 'sine', freq: 100 * k, endFreq: 260 * k, dur: 0.18, vol: 0.13 });
      tone(ctx, out, { type: 'sine', freq: 880 * k, dur: 0.12, vol: 0.035, delay: 0.07 });
    });
  }

  // Thud of a ground bounce; louder and richer with the impact speed (m/s).
  bounce(impact) {
    this._play((ctx, out, buf) => {
      const v = 0.08 + Math.min(0.17, impact * 0.012);
      tone(ctx, out, { type: 'sine', freq: 110, endFreq: 55, dur: 0.12, vol: v });
      noiseBurst(ctx, out, buf, { dur: 0.08, vol: v / 2, filterFreq: 400, filterType: 'lowpass' });
    });
  }

  // Thud-thud-thud as the tyre rolls to a standstill after a throw.
  settle() {
    this._play((ctx, out) => {
      tone(ctx, out, { type: 'triangle', freq: 180, dur: 0.09, vol: 0.1 });
      tone(ctx, out, { type: 'triangle', freq: 150, dur: 0.09, vol: 0.1, delay: 0.12 });
      tone(ctx, out, { type: 'triangle', freq: 120, dur: 0.12, vol: 0.1, delay: 0.26 });
    });
  }

  // Jump not possible: softer companion to the energy-bar flash.
  noAir() {
    this._play((ctx, out, buf) => {
      noiseBurst(ctx, out, buf, { dur: 0.12, vol: 0.05, filterFreq: 700, q: 1 });
      tone(ctx, out, { type: 'sine', freq: 220, endFreq: 160, dur: 0.08, vol: 0.05 });
    });
  }

  // Every SOUND_MILESTONE_M metres; brighter when a whole kilometre is passed.
  milestone(big) {
    this.duckMusic(0.5);
    this._play((ctx, out) => {
      tone(ctx, out, { type: 'sine', freq: 880, dur: 0.25, vol: 0.08 });
      tone(ctx, out, { type: 'sine', freq: 1320, dur: 0.25, vol: 0.08, delay: 0.08 });
      if (big) {
        tone(ctx, out, { type: 'sine', freq: 1760, dur: 0.3, vol: 0.08, delay: 0.16 });
      }
    });
  }

  // ---- continuous layers while the tyre moves ------------------------------

  // Two looping noise layers: band-passed "wind" for the flight, low-passed
  // "roll" for the rolling rumble. Both start silent (gain 0.0001);
  // updateMotion() shapes them. No-op when already running or not possible.
  startMotion() {
    if (this._motion) return;
    if (!this.ctx || !this.master || this.muted || !this.brownBuffer) return;
    try {
      const layer = (filterType, filterFreq) => {
        const src = this.ctx.createBufferSource();
        src.buffer = this.brownBuffer;
        src.loop = true;
        const filter = this.ctx.createBiquadFilter();
        filter.type = filterType;
        filter.Q.value = 0.5;
        filter.frequency.value = filterFreq;
        const gain = this.ctx.createGain();
        gain.gain.value = 0.0001;
        src.connect(filter);
        filter.connect(gain);
        gain.connect(this.master);
        src.start();
        return { src, filter, gain };
      };
      const wind = layer('bandpass', 250);
      const roll = layer('lowpass', 90);
      // Gusts: a slow LFO moves the wind filter up and down by +-80 Hz.
      const lfo = this.ctx.createOscillator();
      lfo.frequency.value = 0.35;
      const lfoDepth = this.ctx.createGain();
      lfoDepth.gain.value = 80;
      lfo.connect(lfoDepth);
      lfoDepth.connect(wind.filter.frequency);
      lfo.start();
      this._motion = { wind, roll, lfo };
    } catch (e) {
      this._motion = null;
    }
  }

  // Shape the layers for the current phase and speed (m/s). 'flying': a soft
  // wind rises with speed; 'rolling': a low rumble rises with speed; anything
  // else: both silent. Kept quiet on purpose - background, not an effect.
  updateMotion(phase, speed) {
    if (!this._motion) return;
    try {
      const t = this.ctx.currentTime;
      const { wind, roll } = this._motion;
      if (phase === 'flying') {
        wind.filter.frequency.setTargetAtTime(Math.min(900, 250 + speed * 10), t, 0.15);
        wind.gain.gain.setTargetAtTime(Math.max(0.0001, Math.min(0.025, speed * 0.0006)), t, 0.15);
        roll.gain.gain.setTargetAtTime(0.0001, t, 0.1);
      } else if (phase === 'rolling') {
        roll.filter.frequency.setTargetAtTime(Math.min(300, 90 + speed * 4), t, 0.15);
        roll.gain.gain.setTargetAtTime(Math.min(0.035, 0.008 + speed * 0.0012), t, 0.15);
        wind.gain.gain.setTargetAtTime(0.0001, t, 0.1);
      } else {
        wind.gain.gain.setTargetAtTime(0.0001, t, 0.1);
        roll.gain.gain.setTargetAtTime(0.0001, t, 0.1);
      }
    } catch (e) {
      // ignore
    }
  }

  // Fade both layers out and stop them (throw end, reset, mute, scene change).
  stopMotion() {
    if (!this._motion) return;
    const { wind, roll, lfo } = this._motion;
    this._motion = null;
    try {
      const t = this.ctx.currentTime;
      wind.gain.gain.setTargetAtTime(0.0001, t, 0.05);
      roll.gain.gain.setTargetAtTime(0.0001, t, 0.05);
      wind.src.stop(t + 0.3);
      roll.src.stop(t + 0.3);
      lfo.stop(t + 0.3);
    } catch (e) {
      // ignore
    }
  }

  // ---- background music -----------------------------------------------------

  // Start the lookahead scheduler (and fade the music bus in). No-op when not
  // possible: no context, music disabled, muted or already running.
  _startMusic() {
    if (!this.ctx || !this.musicGain || this.muted || !this.musicEnabled) return;
    if (this._musicTimer) return;
    try {
      const t = this.ctx.currentTime;
      // Fresh composition per session; kept across stop/start (tab hidden).
      if (!this._musicRng) {
        this._musicRng = mulberry32((Date.now() ^ Math.floor(Math.random() * 0x7fffffff)) >>> 0);
        this._section = nextSection(null, this._musicRng);
        this._melody = melodyForSection(this._section, this._musicRng);
        this._barInSection = 0;
      }
      this._mood = this._musicMood;
      this._intensity = this._musicIntensity;
      this._stepInBar = 0;
      // Reset the step clock: never try to catch up on missed steps.
      this._nextStepTime = t + 0.05;
      this.musicGain.gain.cancelScheduledValues(t);
      this.musicGain.gain.setValueAtTime(Math.max(0.0001, this.musicGain.gain.value), t);
      this.musicGain.gain.linearRampToValueAtTime(MUSIC_LEVEL, t + 0.3);
      this._musicTimer = setInterval(() => this._musicTick(), 25);
    } catch (e) {
      this._musicTimer = null;
    }
  }

  // Stop the scheduler; with `fade` the bus fades out over 0.3 s first.
  _stopMusic(fade) {
    if (this._musicTimer) {
      clearInterval(this._musicTimer);
      this._musicTimer = null;
    }
    if (fade && this.ctx && this.musicGain) {
      try {
        const t = this.ctx.currentTime;
        const g = this.musicGain.gain;
        g.cancelScheduledValues(t);
        g.setValueAtTime(Math.max(0.0001, g.value), t);
        g.linearRampToValueAtTime(0.0001, t + 0.3);
      } catch (e) {
        // ignore
      }
    }
  }

  // Pause/resume with the tab: silent while hidden, fresh clock when back.
  _bindVisibility() {
    if (this._visBound || typeof document === 'undefined') return;
    this._visBound = true;
    document.addEventListener('visibilitychange', () => {
      try {
        if (document.hidden) {
          this._stopMusic(true);
          this.updateMotion('paused', 0); // the game stands still, its next frame brings the wind back
        } else {
          this._startMusic();
        }
      } catch (e) {
        // ignore
      }
    });
  }

  // Scheduler tick: schedule every 16th that falls inside the lookahead.
  _musicTick() {
    const ctx = this.ctx;
    if (!ctx || !this.musicGain || !this._musicTimer || !this._section) return;
    try {
      while (this._nextStepTime < ctx.currentTime + 0.12) {
        if (this._stepInBar === 0) this._startMusicBar();
        this._scheduleMusicStep(this._nextStepTime);
        this._nextStepTime += this._barSixteenth;
        this._stepInBar += 1;
        if (this._stepInBar === 16) {
          this._stepInBar = 0;
          this._barInSection += 1;
          if (this._barInSection >= this._section.bars) {
            this._barInSection = 0;
            this._section = nextSection(this._section, this._musicRng);
            this._melody = melodyForSection(this._section, this._musicRng);
          }
        }
      }
    } catch (e) {
      // silence is better than a crash
    }
  }

  // Bar line: apply the pending mood/intensity (tempo changes here too) and
  // prepare drums, bass, chord and melody for this bar.
  _startMusicBar() {
    if (this._musicMood !== this._mood) this._mood = this._musicMood;
    if (this._musicIntensity !== this._intensity) this._intensity = this._musicIntensity;
    const tempo = moodTempo(this._mood);
    this._barSixteenth = 60 / tempo / 4;
    const degree = this._section.progression[this._barInSection % this._section.progression.length];
    this._barChord = chordNotes(this._section.key, degree);
    // Section type: a breakdown has no drums, only 'melody' sections a lead.
    const type = this._section.type;
    this._barDrums = type === 'breakdown' ? { kick: [], snare: [], hat: [] } : drumPattern(this._mood, this._intensity);
    this._barBass = bassLine(this._mood, this._barChord[0]);
    this._barMelody = type === 'melody' ? this._melody.filter((n) => n.bar === this._barInSection) : [];
  }

  // Schedule every instrument that sounds on 16th `s` at time `t`.
  _scheduleMusicStep(t) {
    const ctx = this.ctx;
    const out = this.musicGain;
    const s = this._stepInBar;
    const sixteenth = this._barSixteenth;
    const beatSec = 60 / moodTempo(this._mood);

    // Melody: notes start where their (eighth-grid) beat lands.
    for (const n of this._barMelody) {
      if (Math.round(n.beat * 4) === s) {
        musicLead(ctx, out, t, midiToFreq(n.midi), n.dur * beatSec, n.dur >= 1);
      }
    }
    // Drums.
    if (this._barDrums.kick.indexOf(s) >= 0) {
      tone(ctx, out, { type: 'sine', freq: 120, endFreq: 45, dur: 0.12, vol: 0.14, when: t, attack: 0.002 });
    }
    if (this._barDrums.snare.indexOf(s) >= 0) {
      const rim = this._mood === 'calm' && s === 12; // soft rim instead of a snare hit
      noiseBurst(ctx, out, this.noiseBuffer, {
        when: t,
        dur: 0.1,
        vol: rim ? 0.03 : 0.05,
        filterType: 'bandpass',
        filterFreq: 1800,
      });
    }
    if (this._barDrums.hat.indexOf(s) >= 0) {
      const idx = this._barDrums.hat.indexOf(s);
      noiseBurst(ctx, out, this.noiseBuffer, {
        when: t,
        dur: 0.03,
        vol: idx % 2 === 0 ? 0.015 : 0.009, // every second hat quieter
        filterType: 'highpass',
        filterFreq: 7000,
      });
    }
    // Bass.
    for (const b of this._barBass) {
      if (b.step === s) {
        tone(ctx, out, {
          type: 'triangle',
          freq: midiToFreq(b.midi),
          dur: b.dur * sixteenth,
          vol: 0.12,
          when: t,
          attack: 0.01,
        });
      }
    }
    // Chords: calm holds two beats on beats 1 and 3, flight stabs off-beats.
    const chordFreqs = this._barChord.map(midiToFreq);
    if (this._mood === 'calm') {
      if (s === 0 || s === 8) musicChord(ctx, out, t, chordFreqs, sixteenth * 8);
    } else if (s === 2 || s === 6 || s === 10 || s === 14) {
      musicChord(ctx, out, t, chordFreqs, sixteenth * 1.5);
    }
  }

  // Switch the music on/off. Off fades the bus to 0 over 0.3 s and stops the
  // scheduler; on fades it back in and restarts it (when unlocked and audible).
  setMusicEnabled(on) {
    this.musicEnabled = !!on;
    try {
      if (!this.ctx || !this.musicGain) return; // applies on unlock()
      const t = this.ctx.currentTime;
      const g = this.musicGain.gain;
      g.cancelScheduledValues(t);
      g.setValueAtTime(Math.max(0.0001, g.value), t);
      if (this.musicEnabled) {
        g.linearRampToValueAtTime(MUSIC_LEVEL, t + 0.3);
        this._startMusic();
      } else {
        g.linearRampToValueAtTime(0.0001, t + 0.3);
        this._stopMusic(false);
      }
    } catch (e) {
      // ignore
    }
  }

  // Mood takes effect at the next bar line (tempo and patterns change there).
  setMusicMood(mood) {
    if (mood === 'calm' || mood === 'flight') this._musicMood = mood;
  }

  // Loudness of the current bar (0..1): drums get busier, chords stab harder.
  setMusicIntensity(x) {
    const v = Math.max(0, Math.min(1, Number(x) || 0));
    this._musicIntensity = v;
  }

  // Dip the music to 25 % under a jingle, then rise back over 0.4 s.
  duckMusic(seconds) {
    if (!this.ctx || !this.musicGain || !this.musicEnabled || this.muted) return;
    try {
      const t = this.ctx.currentTime;
      const g = this.musicGain.gain;
      g.cancelScheduledValues(t);
      g.setValueAtTime(Math.max(0.0001, g.value), t);
      g.linearRampToValueAtTime(MUSIC_LEVEL * 0.25, t + 0.05);
      const back = t + 0.05 + Math.max(0, seconds || 0);
      g.setValueAtTime(MUSIC_LEVEL * 0.25, back);
      g.linearRampToValueAtTime(MUSIC_LEVEL, back + 0.4);
    } catch (e) {
      // ignore
    }
  }

  // ---- object events (same names as apply() in src/world/objectTypes.js) --

  playEvent(name) {
    switch (name) {
      case 'bells':
        // Santa's sleigh: a few soft, high bells
        this._play((ctx, out) => {
          for (let i = 0; i < 8; i += 1) {
            const delay = i * 0.17;
            tone(ctx, out, { type: 'sine', freq: i % 2 === 0 ? 2093 : 2637, dur: 0.22, vol: 0.035, delay });
            tone(ctx, out, { type: 'sine', freq: i % 2 === 0 ? 4186 : 5274, dur: 0.12, vol: 0.012, delay });
          }
        });
        break;
      case 'firework':
        // far away: a dull thump and a short crackle
        this._play((ctx, out, buf) => {
          tone(ctx, out, { type: 'sine', freq: 95, endFreq: 45, dur: 0.28, vol: 0.07 });
          noiseBurst(ctx, out, buf, { dur: 0.3, vol: 0.045, filterFreq: 420, filterType: 'lowpass' });
          noiseBurst(ctx, out, buf, { dur: 0.35, vol: 0.012, filterFreq: 3400, q: 1.2, delay: 0.15 });
        });
        break;
      case 'dodge':
        // a soft whoosh past the ear
        this._play((ctx, out, buf) => {
          noiseBurst(ctx, out, buf, { dur: 0.16, vol: 0.09, filterFreq: 1500, q: 1.5 });
          tone(ctx, out, { type: 'sine', freq: 900, endFreq: 420, dur: 0.16, vol: 0.04 });
        });
        break;
      case 'clamp':
        // metallic clang
        this._play((ctx, out, buf) => {
          tone(ctx, out, { type: 'square', freq: 320, endFreq: 180, dur: 0.12, vol: 0.16 });
          noiseBurst(ctx, out, buf, { dur: 0.08, vol: 0.12, filterFreq: 2600, q: 2 });
        });
        break;
      case 'pothole-end':
        // deep thud, the throw is over
        this._play((ctx, out, buf) => {
          tone(ctx, out, { type: 'sine', freq: 120, endFreq: 40, dur: 0.5, vol: 0.3 });
          noiseBurst(ctx, out, buf, { dur: 0.3, vol: 0.15, filterFreq: 300, filterType: 'lowpass' });
        });
        break;
      case 'pothole-bump':
        // short low bump
        this._play((ctx, out, buf) => {
          tone(ctx, out, { type: 'sine', freq: 150, endFreq: 70, dur: 0.15, vol: 0.2 });
          noiseBurst(ctx, out, buf, { dur: 0.1, vol: 0.08, filterFreq: 500, filterType: 'lowpass' });
        });
        break;
      case 'ramp':
        // quick rising sweep
        this._play((ctx, out) => {
          tone(ctx, out, { type: 'triangle', freq: 240, endFreq: 620, dur: 0.16, vol: 0.16 });
        });
        break;
      case 'runflat':
        // soft pff - the nails had no effect
        this._play((ctx, out, buf) => {
          noiseBurst(ctx, out, buf, { dur: 0.25, vol: 0.06, filterFreq: 900, q: 0.6 });
        });
        break;
      case 'nails':
        // sharp rattling
        this._play((ctx, out, buf) => {
          noiseBurst(ctx, out, buf, { dur: 0.18, vol: 0.14, filterFreq: 3200, q: 3 });
          tone(ctx, out, { type: 'square', freq: 900, endFreq: 500, dur: 0.1, vol: 0.08 });
        });
        break;
      case 'compressor':
        // pumping air, speed up
        this._play((ctx, out, buf) => {
          tone(ctx, out, { type: 'sine', freq: 180, endFreq: 440, dur: 0.25, vol: 0.18 });
          noiseBurst(ctx, out, buf, { dur: 0.25, vol: 0.08, filterFreq: 1800, filterEndFreq: 600 });
        });
        break;
      case 'skijump':
        // big boing
        this._play((ctx, out) => {
          tone(ctx, out, { type: 'triangle', freq: 160, endFreq: 700, dur: 0.3, vol: 0.22 });
          tone(ctx, out, { type: 'sine', freq: 80, endFreq: 350, dur: 0.3, vol: 0.16 });
        });
        break;
      case 'oil':
        // slippery downward slide
        this._play((ctx, out) => {
          tone(ctx, out, { type: 'sine', freq: 700, endFreq: 180, dur: 0.35, vol: 0.12 });
        });
        break;
      case 'lift':
        // rising swoosh
        this._play((ctx, out, buf) => {
          tone(ctx, out, { type: 'triangle', freq: 300, endFreq: 900, dur: 0.3, vol: 0.18 });
          noiseBurst(ctx, out, buf, { dur: 0.3, vol: 0.1, filterFreq: 800, filterEndFreq: 3000 });
        });
        break;
      default:
        break; // unknown event: silence
    }
  }
}

// Shared instance used by all scenes.
export const sound = new SoundSystem();