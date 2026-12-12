// enemies.js — 10 ghost-ship foe kinds. Every foe telegraphs its next move as an
// INTENT (attack / defend / buff / curse / summon) before it happens, so the
// player plans around it. Moves cycle in a seeded order per foe.
export const FOES = [
  { id: 'drowned-sailor', name: 'Drowned Sailor', icon: '🧟', hue: 160, hp: [24, 30], acts: [1, 2, 3], moves: [
    { kind: 'attack', label: 'Barnacle Swipe', dmg: 6 }, { kind: 'attack', label: 'Barnacle Swipe', dmg: 6 },
    { kind: 'curse', label: 'Cold Grasp', apply: { GUSTED: 1 } }] },
  { id: 'barnacle-hulk', name: 'Barnacle Hulk', icon: '🦀', hue: 20, hp: [38, 46], acts: [1, 2], moves: [
    { kind: 'defend', label: 'Shell Up', block: 10 }, { kind: 'attack', label: 'Claw Slam', dmg: 9 },
    { kind: 'attack', label: 'Claw Slam', dmg: 9 }] },
  { id: 'gull-wraith', name: 'Gull Wraith', icon: '🕊️', hue: 200, hp: [24, 30], acts: [1, 2, 3], moves: [
    { kind: 'attack', label: 'Dive Peck', dmg: 3, hits: 2 }, { kind: 'buff', label: 'Shriek', strength: 2 },
    { kind: 'attack', label: 'Dive Peck', dmg: 3, hits: 2 }] },
  { id: 'bilge-rat-king', name: 'Bilge Rat King', icon: '🐀', hue: 90, hp: [38, 46], acts: [1, 2], elite: true, moves: [
    { kind: 'summon', label: 'Call the Bilge', summon: 'drowned-sailor' }, { kind: 'attack', label: 'Gnawing Rush', dmg: 5, hits: 3 },
    { kind: 'curse', label: 'Filthy Bite', apply: { SALTED: 3 } }] },
  { id: 'fog-banshee', name: 'Fog Banshee', icon: '👻', hue: 265, hp: [32, 39], acts: [2, 3], moves: [
    { kind: 'curse', label: 'Wailing Fog', apply: { GUSTED: 2 } }, { kind: 'attack', label: 'Spectral Keen', dmg: 10 },
    { kind: 'defend', label: 'Mist Veil', block: 12 }] },
  { id: 'cannon-ghost', name: 'Cannon Ghost', icon: '💣', hue: 0, hp: [42, 50], acts: [2, 3], moves: [
    { kind: 'buff', label: 'Load Powder', strength: 3 }, { kind: 'heavy', label: 'BROADSIDE', dmg: 17 },
    { kind: 'attack', label: 'Grape Shot', dmg: 5, hits: 2 }] },
  { id: 'reef-serpent', name: 'Reef Serpent', icon: '🐍', hue: 140, hp: [52, 62], acts: [2, 3], elite: true, moves: [
    { kind: 'attack', label: 'Coil Crush', dmg: 8, hits: 2 }, { kind: 'curse', label: 'Salt Spit', apply: { SALTED: 4 } },
    { kind: 'defend', label: 'Reef Armor', block: 14 }] },
  { id: 'lantern-thief', name: 'Lantern Thief', icon: '🦑', hue: 300, hp: [40, 48], acts: [2, 3], moves: [
    { kind: 'curse', label: 'Douse the Light', apply: { GUSTED: 1 }, stealLit: 2 }, { kind: 'attack', label: 'Tentacle Lash', dmg: 7, hits: 2 },
    { kind: 'buff', label: 'Drink the Glow', strength: 2, heal: 8 }] },
  { id: 'admiral-wreck', name: 'Admiral of the Wreck', icon: '⚓', hue: 220, hp: [76, 84], acts: [1], boss: true, moves: [
    { kind: 'attack', label: 'Cutlass Arc', dmg: 11 }, { kind: 'summon', label: 'Crew, Rise!', summon: 'gull-wraith' },
    { kind: 'heavy', label: 'RAMMING SPEED', dmg: 19 }, { kind: 'defend', label: 'Wreck Bulwark', block: 16 }] },
  { id: 'drowned-bell', name: 'The Drowned Bell', icon: '🔔', hue: 45, hp: [110, 122], acts: [3], boss: true, finalBoss: true, moves: [
    { kind: 'curse', label: 'Toll of Sorrow', apply: { SALTED: 3, GUSTED: 1 } }, { kind: 'attack', label: 'Bell Shockwave', dmg: 9, hits: 2 },
    { kind: 'buff', label: 'Deep Resonance', strength: 3 }, { kind: 'heavy', label: 'FINAL TOLL', dmg: 23 }] },
  { id: 'storm-herald', name: 'Storm Herald', icon: '🌩️', hue: 240, hp: [88, 97], acts: [2], boss: true, moves: [
    { kind: 'attack', label: 'Lightning Lash', dmg: 8, hits: 2 }, { kind: 'curse', label: 'Headwind', apply: { GUSTED: 2 } },
    { kind: 'heavy', label: 'TEMPEST STRIKE', dmg: 21 }, { kind: 'buff', label: 'Gather Storm', strength: 2, block: 10 }] },
];
export const FOE_BY_ID = Object.fromEntries(FOES.map((f) => [f.id, f]));
export function spawnFoe(id, rng, actScale = 0) {
  const base = FOE_BY_ID[id];
  const hp = rng.int(base.hp[0], base.hp[1]) + actScale * 6;
  return {
    foeId: id, name: base.name, icon: base.icon, hue: base.hue, boss: !!base.boss,
    hp, maxHp: hp, block: 0, strength: 0, statuses: {}, moveIndex: rng.int(0, base.moves.length - 1),
    moves: base.moves, uid: 'foe-' + Math.floor(rng.next() * 1e9),
  };
}
export function currentIntent(foe) { return foe.moves[foe.moveIndex % foe.moves.length]; }
export function intentText(foe) {
  const m = currentIntent(foe);
  const dmg = (m.dmg || 0) + (m.dmg ? foe.strength : 0);
  if (m.kind === 'attack' || m.kind === 'heavy') return { big: `⚔ ${dmg}${m.hits > 1 ? '×' + m.hits : ''}`, label: m.label, kind: m.kind };
  if (m.kind === 'defend') return { big: `🛡 ${m.block}`, label: m.label, kind: m.kind };
  if (m.kind === 'buff') return { big: `⬆ +${m.strength || 0} STR`, label: m.label, kind: m.kind };
  if (m.kind === 'curse') return { big: '☠ CURSE', label: m.label, kind: m.kind };
  if (m.kind === 'summon') return { big: '✚ SUMMON', label: m.label, kind: m.kind };
  return { big: '?', label: m.label, kind: m.kind };
}
export function pickEncounter(rng, act, kind) {
  const pool = FOES.filter((f) => f.acts.includes(act) && !f.boss && (kind === 'elite' ? f.elite : !f.elite));
  const fallback = FOES.filter((f) => !f.boss && !f.elite);
  const src = pool.length ? pool : fallback;
  if (kind === 'elite') return [rng.pick(src).id];
  const n = rng.chance(0.45) ? 2 : 1;
  return Array.from({ length: n }, () => rng.pick(src).id);
}
export function bossForAct(act) { return act === 1 ? 'admiral-wreck' : act === 2 ? 'storm-herald' : 'drowned-bell'; }
