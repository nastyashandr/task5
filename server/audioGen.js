const seedrandom = require('seedrandom');

const SCALES = {
  major: [0, 2, 4, 5, 7, 9, 11],
  minor: [0, 2, 3, 5, 7, 8, 10],
  dorian: [0, 2, 3, 5, 7, 9, 10],
  mixolydian: [0, 2, 4, 5, 7, 9, 10],
  pentatonic: [0, 2, 4, 7, 9],
  blues: [0, 3, 5, 6, 7, 10],
  harmonic_minor: [0, 2, 3, 5, 7, 8, 11]
};
const SCALE_NAMES = Object.keys(SCALES);

const PROGRESSIONS = [
  [0, 3, 4, 3], [0, 5, 3, 4], [0, 4, 5, 3], [0, 3, 0, 4], [5, 3, 0, 4], [0, 2, 3, 4],
  [0, 4, 3, 4], [0, 5, 3, 6], [6, 4, 5, 0], [0, 3, 2, 4], [0, 4, 5, 0], [2, 4, 5, 3]
];

const INSTRUMENTS = [
  { name: 'sine', wave: 0, amp: 0.4 },
  { name: 'saw', wave: 1, amp: 0.35 },
  { name: 'square', wave: 2, amp: 0.38 },
  { name: 'triangle', wave: 3, amp: 0.42 }
];

const DRUM_PATTERNS = [
  [1, 0, 0, 0, 1, 0, 0, 0],
  [1, 0, 0, 1, 0, 0, 1, 0],
  [1, 0, 1, 0, 1, 0, 1, 0],
  [1, 1, 0, 0, 1, 1, 0, 0],
  [1, 0, 0, 1, 1, 0, 0, 1],
  [1, 0, 1, 1, 0, 1, 0, 0]
];

const SAMPLE_RATE = 22050;
const CHANNELS = 1;
const BIT_DEPTH = 16;
const MAX_VAL = 32767;

function rng(seed, page, songId) {
  return seedrandom(`audio|${seed}|${page}|${songId}`);
}

function pick(arr, r) {
  return arr[Math.floor(r() * arr.length)];
}

function rngFloat(r, lo, hi) {
  return r() * (hi - lo) + lo;
}

function rngInt(r, lo, hi) {
  return Math.floor(rngFloat(r, lo, hi + 1));
}

function midiToFreq(note) {
  return 440 * Math.pow(2, (note - 69) / 12);
}

function buildScale(rootMidi, scaleIntervals) {
  return scaleIntervals.map(i => rootMidi + i);
}

function chordNotes(scale, degree) {
  const len = scale.length;
  return [
    scale[degree % len],
    scale[(degree + 2) % len],
    scale[(degree + 4) % len]
  ];
}

function adsr(t, dur, attack, decay, sustain, release) {
  if (t < attack) return t / attack;
  if (t < attack + decay) return 1 - (1 - sustain) * (t - attack) / decay;
  if (t < dur - release) return sustain;
  if (t < dur) return sustain * (1 - (t - (dur - release)) / release);
  return 0;
}

function oscillator(freq, t, wave) {
  const w = 2 * Math.PI * freq * t;
  switch (wave) {
    case 0: return Math.sin(w);
    case 1: return Math.sin(w) * 0.7 + Math.sin(2 * w) * 0.2 + Math.sin(3 * w) * 0.1;
    case 2: return Math.sin(w) * 0.8 + Math.sin(3 * w) * 0.2;
    case 3: return Math.sin(w) * 0.9 + Math.sin(3 * w) * 0.1;
    default: return Math.sin(w);
  }
}

function lowPass(samples, cutoff) {
  let prev = 0;
  return samples.map(s => { prev = cutoff * s + (1 - cutoff) * prev; return prev; });
}

function highPass(samples, cutoff) {
  let prev = 0;
  return samples.map(s => { const out = s - prev + cutoff * prev; prev = s; return out; });
}

function noteToSamples(freq, durationSec, volume, waveType, a, d, s, rel) {
  const n = Math.ceil(durationSec * SAMPLE_RATE);
  const buf = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const t = i / SAMPLE_RATE;
    const env = adsr(t, durationSec, a, d, s, rel);
    buf[i] = oscillator(freq, t, waveType) * env * volume;
  }
  return buf;
}

function addKick(buf, offset, vol) {
  const dur = 0.15 * SAMPLE_RATE | 0;
  for (let i = 0; i < dur && offset + i < buf.length; i++) {
    const t = i / SAMPLE_RATE;
    const env = Math.exp(-t * 35);
    const freq = 55 * Math.exp(-t * 25);
    buf[offset + i] += Math.sin(2 * Math.PI * freq * t) * env * vol;
  }
}

function addSnare(buf, offset, vol, r) {
  const dur = 0.12 * SAMPLE_RATE | 0;
  for (let i = 0; i < dur && offset + i < buf.length; i++) {
    const t = i / SAMPLE_RATE;
    const env = Math.exp(-t * 35);
    const noise = (r() * 2 - 1);
    const tone = Math.sin(2 * Math.PI * 180 * t) * 0.5;
    buf[offset + i] += (noise * 0.6 + tone * 0.4) * env * vol;
  }
}

function addHihat(buf, offset, vol, r) {
  const dur = 0.06 * SAMPLE_RATE | 0;
  for (let i = 0; i < dur && offset + i < buf.length; i++) {
    const t = i / SAMPLE_RATE;
    const env = Math.exp(-t * 60);
    const noise = (r() * 2 - 1);
    buf[offset + i] += noise * env * vol * 0.4;
  }
}

function addRide(buf, offset, vol) {
  const dur = 0.25 * SAMPLE_RATE | 0;
  for (let i = 0; i < dur && offset + i < buf.length; i++) {
    const t = i / SAMPLE_RATE;
    const env = Math.exp(-t * 15);
    const freq = 480 + Math.sin(t * Math.PI * 10) * 20;
    buf[offset + i] += Math.sin(2 * Math.PI * freq * t) * env * vol * 0.3;
  }
}

function writeWav(samples) {
  const dataLen = samples.length * 2;
  const buf = Buffer.alloc(44 + dataLen);
  buf.write('RIFF', 0);
  buf.writeUInt32LE(36 + dataLen, 4);
  buf.write('WAVE', 8);
  buf.write('fmt ', 12);
  buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(1, 20);
  buf.writeUInt16LE(CHANNELS, 22);
  buf.writeUInt32LE(SAMPLE_RATE, 24);
  buf.writeUInt32LE(SAMPLE_RATE * CHANNELS * (BIT_DEPTH / 8), 28);
  buf.writeUInt16LE(CHANNELS * (BIT_DEPTH / 8), 32);
  buf.writeUInt16LE(BIT_DEPTH, 34);
  buf.write('data', 36);
  buf.writeUInt32LE(dataLen, 40);
  for (let i = 0; i < samples.length; i++) {
    const v = Math.max(-1, Math.min(1, samples[i]));
    buf.writeInt16LE(Math.round(v * MAX_VAL), 44 + i * 2);
  }
  return buf;
}

function generateAudio({ seed, page, songId }) {
  const r = rng(seed, page, songId);

  const bpm = rngInt(r, 70, 160);
  const beat = 60 / bpm;
  const totalBeats = rngInt(r, 16, 24);
  const totalSec = totalBeats * beat;
  const totalSamp = Math.ceil(totalSec * SAMPLE_RATE);

  const scaleName = pick(SCALE_NAMES, r);
  const scale = SCALES[scaleName];
  const rootMidi = rngInt(r, 48, 64);
  const fullScale = buildScale(rootMidi, scale);
  const prog = pick(PROGRESSIONS, r);

  const instrument = pick(INSTRUMENTS, r);
  const waveType = instrument.wave;
  const melVol = rngFloat(r, 0.3, 0.5);
  const bassVol = rngFloat(r, 0.25, 0.4);
  const chordVol = rngFloat(r, 0.1, 0.2);
  const drumVol = rngFloat(r, 0.4, 0.65);

  const drumR = seedrandom(`drum|${seed}|${page}|${songId}`);
  const drumPattern = pick(DRUM_PATTERNS, r);
  const patternLength = drumPattern.length;

  const mix = new Float32Array(totalSamp);
  const chordsPerProg = prog.length;
  const beatsPerChord = totalBeats / chordsPerProg;

  for (let beat_i = 0; beat_i < totalBeats; beat_i++) {
    const chordDeg = prog[Math.floor(beat_i / beatsPerChord) % chordsPerProg];
    const notes = chordNotes(fullScale, chordDeg);
    const beatStart = Math.round(beat_i * beat * SAMPLE_RATE);

    const bassFreq = midiToFreq(notes[0] - 12);
    const bassSamp = noteToSamples(bassFreq, beat * 0.85, bassVol, 0, 0.01, 0.05, 0.6, 0.1);
    for (let i = 0; i < bassSamp.length && beatStart + i < totalSamp; i++) {
      mix[beatStart + i] += bassSamp[i];
    }

    if (beat_i % 4 === 0 || beat_i % 4 === 2) {
      for (const note of notes) {
        const freq = midiToFreq(note);
        const chordDur = beatsPerChord * beat * 0.9;
        const smp = noteToSamples(freq, chordDur, chordVol, waveType, 0.03, 0.08, 0.55, 0.15);
        for (let i = 0; i < smp.length && beatStart + i < totalSamp; i++) {
          mix[beatStart + i] += smp[i];
        }
      }
    }

    const drumBeat = beat_i % patternLength;
    if (drumPattern[drumBeat] === 1) {
      addKick(mix, beatStart, drumVol);
    }
    if (drumPattern[(drumBeat + patternLength / 2) % patternLength] === 1 && drumBeat % 2 === 1) {
      addSnare(mix, beatStart + Math.round(beat * SAMPLE_RATE * 0.5), drumVol * 0.8, drumR);
    }
    addHihat(mix, beatStart, drumVol * 0.35, drumR);
    addHihat(mix, beatStart + Math.round(beat * SAMPLE_RATE * 0.5), drumVol * 0.35, drumR);

    if (beat_i % 8 === 7) {
      addRide(mix, beatStart + Math.round(beat * SAMPLE_RATE * 0.75), drumVol * 0.5);
    }
  }

  const melR = seedrandom(`mel|${seed}|${page}|${songId}`);
  const sixteenthDur = beat / 4;
  const sixteenths = totalBeats * 4;
  let lastDeg = rngInt(melR, 0, fullScale.length - 1);
  let lastTime = 0;

  for (let s = 0; s < sixteenths; s++) {
    if (melR() < 0.4) continue;
    const stepChoices = [-2, -1, -1, 0, 1, 1, 2, 3];
    const step = stepChoices[Math.floor(melR() * stepChoices.length)];
    lastDeg = Math.max(0, Math.min(fullScale.length - 1, lastDeg + step));
    let noteMidi = fullScale[lastDeg];
    if (melR() < 0.1) noteMidi += 12;
    if (melR() < 0.05) noteMidi -= 12;
    const freq = midiToFreq(noteMidi);
    const noteDur = melR() < 0.5 ? sixteenthDur * 0.9 : sixteenthDur * 1.9;
    const onset = Math.round(s * sixteenthDur * SAMPLE_RATE);
    if (onset > lastTime + SAMPLE_RATE * 0.02) {
      const smp = noteToSamples(freq, noteDur, melVol, waveType, 0.005, 0.02, 0.7, 0.06);
      for (let i = 0; i < smp.length && onset + i < totalSamp; i++) {
        mix[onset + i] += smp[i];
      }
      lastTime = onset;
    }
  }

  let filtered = lowPass(Array.from(mix), 0.75);
  filtered = highPass(filtered, 0.98);
  let peak = 0;
  for (let i = 0; i < filtered.length; i++) {
    if (Math.abs(filtered[i]) > peak) peak = Math.abs(filtered[i]);
  }
  const norm = peak > 0 ? 0.9 / peak : 1;
  const final = new Float32Array(filtered.map(v => v * norm));

  return writeWav(final);
}

module.exports = { generateAudio };