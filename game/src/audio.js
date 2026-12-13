// Tiny synthesized sound: no audio files, just oscillators and filtered noise
// shaped into splashes, reel clicks, a bite bell and coin chimes. The context
// is created lazily on the first user gesture (browser autoplay rules), and M
// mutes everything.
let ctx = null;
let muted = false;

export function setMuted(m) { muted = m; }
export function isMuted() { return muted; }

function ac() {
  if (muted || typeof window === 'undefined') return null;
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, { type = 'sine', gain = 0.12, slide = 0, delay = 0 } = {}) {
  const c = ac(); if (!c) return;
  const t0 = c.currentTime + delay;
  const o = c.createOscillator(); const g = c.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t0);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t0 + dur);
  g.gain.setValueAtTime(gain, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g).connect(c.destination); o.start(t0); o.stop(t0 + dur + 0.02);
}

function noise(dur, { gain = 0.15, freq = 900, q = 0.8, delay = 0, sweep = 0 } = {}) {
  const c = ac(); if (!c) return;
  const t0 = c.currentTime + delay;
  const len = Math.max(1, Math.floor(c.sampleRate * dur));
  const buf = c.createBuffer(1, len, c.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = c.createBufferSource(); src.buffer = buf;
  const f = c.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = q;
  f.frequency.setValueAtTime(freq, t0);
  if (sweep) f.frequency.exponentialRampToValueAtTime(Math.max(60, freq + sweep), t0 + dur);
  const g = c.createGain(); g.gain.setValueAtTime(gain, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(f).connect(g).connect(c.destination); src.start(t0);
}

export const sfx = {
  cast() { noise(0.35, { gain: 0.06, freq: 1600, sweep: -1100, q: 2 }); },
  splash(big = false) {
    noise(big ? 0.5 : 0.28, { gain: big ? 0.22 : 0.13, freq: 750, sweep: -450 });
    tone(big ? 180 : 260, 0.18, { type: 'sine', gain: 0.05, slide: -120 });
  },
  bite() { tone(1320, 0.12, { type: 'triangle', gain: 0.14 }); tone(1760, 0.2, { type: 'triangle', gain: 0.12, delay: 0.09 }); },
  hook() { noise(0.2, { gain: 0.18, freq: 1100, sweep: -700 }); tone(520, 0.15, { type: 'triangle', gain: 0.1, slide: 240 }); },
  reel() { tone(2100 + Math.random() * 500, 0.03, { type: 'square', gain: 0.018 }); },
  strain() { tone(90, 0.16, { type: 'sawtooth', gain: 0.035, slide: 40 }); },
  snap() { noise(0.12, { gain: 0.2, freq: 2600, q: 3 }); tone(700, 0.3, { type: 'triangle', gain: 0.08, slide: -520, delay: 0.03 }); },
  caught() { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.32, { type: 'triangle', gain: 0.11, delay: i * 0.09 })); },
  coin() { [1568, 2093].forEach((f, i) => tone(f, 0.22, { type: 'sine', gain: 0.09, delay: i * 0.07 })); },
  buy() { [784, 988, 1319].forEach((f, i) => tone(f, 0.25, { type: 'triangle', gain: 0.1, delay: i * 0.07 })); },
  denied() { tone(196, 0.22, { type: 'square', gain: 0.05 }); },
  bell() { tone(880, 1.1, { type: 'sine', gain: 0.12 }); tone(1320, 0.8, { type: 'sine', gain: 0.05 }); },
};
