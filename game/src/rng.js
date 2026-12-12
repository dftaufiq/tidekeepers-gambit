// rng.js — seeded randomness so every run is reproducible from its seed word.
export function hashSeedWord(word) {
  let h = 2166136261;
  for (let i = 0; i < word.length; i++) { h ^= word.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
export function makeRng(seedWord) {
  let s = hashSeedWord(String(seedWord)) || 1;
  const next = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  return {
    next,
    int: (lo, hi) => lo + Math.floor(next() * (hi - lo + 1)),
    pick: (arr) => arr[Math.floor(next() * arr.length)],
    shuffle: (arr) => { const a = [...arr]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(next() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; },
    chance: (p) => next() < p,
  };
}
export function randomSeedWord() {
  const a = ['BRINE', 'GALE', 'LANTERN', 'SHOAL', 'KEEL', 'MIST', 'TIDE', 'REEF', 'SQUALL', 'HARBOR'];
  const b = ['WATCH', 'BELL', 'ROPE', 'FLAME', 'CHART', 'ANCHOR', 'SIGNAL', 'CURRENT'];
  return a[Math.floor(Math.random() * a.length)] + '-' + b[Math.floor(Math.random() * b.length)] + '-' + Math.floor(Math.random() * 900 + 100);
}
