// WebAudio oscillator sound effects — no assets, fully offline.
let ctx = null, muted = false;
function ac() {
  if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { return null; } }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}
export function setMuted(m) { muted = m; }
export function isMuted() { return muted; }
function tone(freq, dur, type = 'sine', gain = 0.08, slide = 0, delay = 0) {
  if (muted) return;
  const a = ac(); if (!a) return;
  const t = a.currentTime + delay;
  const o = a.createOscillator(), g = a.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur);
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(a.destination);
  o.start(t); o.stop(t + dur + 0.02);
}
export const sfx = {
  click: () => tone(660, 0.06, 'triangle', 0.04),
  draw: () => tone(420, 0.09, 'sine', 0.035, 240),
  play: () => { tone(300, 0.12, 'triangle', 0.07, 180); tone(600, 0.1, 'sine', 0.04, 0, 0.05); },
  summon: () => { tone(220, 0.18, 'sawtooth', 0.03, 220); tone(440, 0.16, 'triangle', 0.05, 0, 0.06); },
  attack: () => tone(180, 0.14, 'square', 0.05, -110),
  hit: () => tone(120, 0.16, 'sawtooth', 0.06, -60),
  spell: () => { tone(880, 0.2, 'sine', 0.05, -420); tone(1320, 0.14, 'sine', 0.03, -600, 0.04); },
  heal: () => { tone(523, 0.16, 'sine', 0.05); tone(784, 0.2, 'sine', 0.05, 0, 0.09); },
  power: () => tone(392, 0.18, 'triangle', 0.06, 392),
  turn: () => tone(494, 0.1, 'triangle', 0.04),
  win: () => [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.32, 'triangle', 0.07, 0, i * 0.13)),
  lose: () => [392, 330, 262, 196].forEach((f, i) => tone(f, 0.34, 'triangle', 0.06, 0, i * 0.15)),
  coin: () => { tone(988, 0.08, 'square', 0.03); tone(1319, 0.16, 'square', 0.03, 0, 0.07); },
};
