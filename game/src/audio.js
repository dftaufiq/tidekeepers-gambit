// audio.js — tiny WebAudio bleeps, synthesized locally, no sound files.
let ctx = null;
export function unlockAudio() {
  if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { ctx = null; } }
  if (ctx && ctx.state === 'suspended') ctx.resume();
}
function tone(freq, dur, type = 'sine', gain = 0.05, slide = 0) {
  if (!ctx) return;
  const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime;
  o.type = type; o.frequency.setValueAtTime(freq, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), t + dur);
  g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + dur);
}
export const sfx = {
  playCard: () => tone(620, 0.09, 'triangle', 0.04, 240),
  hit: () => tone(160, 0.14, 'sawtooth', 0.05, -90),
  block: () => tone(320, 0.1, 'square', 0.03),
  hurt: () => tone(110, 0.2, 'sawtooth', 0.06, -50),
  combo: () => { tone(880, 0.1, 'triangle', 0.05); setTimeout(() => tone(1320, 0.14, 'triangle', 0.05), 70); },
  reward: () => { tone(660, 0.12, 'triangle', 0.05); setTimeout(() => tone(990, 0.18, 'triangle', 0.05), 90); },
  bell: () => tone(523, 0.5, 'sine', 0.06),
};
