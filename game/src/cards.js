// cards.js — the 36-card pool. Keywords: CHAIN (bonus when not your first card this turn),
// SURGE (bonus as your 3rd+ card), WARD (block that grows with block you already hold),
// LANTERN (feeds LIT, your damage-up status). Statuses: SALTED (damage each turn),
// DRENCHED (takes +50% attack damage), GUSTED (deals -25% damage), LIT (+1 damage per stack).
export const STATUS_INFO = {
  SALTED: { icon: '🧂', label: 'SALTED', desc: 'takes that much damage each turn, then -1' },
  DRENCHED: { icon: '💧', label: 'DRENCHED', desc: 'takes +50% attack damage' },
  GUSTED: { icon: '🌬️', label: 'GUSTED', desc: 'deals -25% damage' },
  LIT: { icon: '🔆', label: 'LIT', desc: '+1 damage per stack' },
};
// Fields the combat engine reads: dmg, hits, aoe, block, draw, energy, heal,
// apply {status:n} to target, applyAll, self {status:n}, chain {…} / surge {…}
// bonus bundles, wardScale (extra block per 6 block held), exhaust, gold.
export const CARDS = [
  // ---- starter deck cards (also in the reward pool) ----
  { id: 'harpoon', name: 'Harpoon Throw', cost: 1, type: 'ATTACK', kw: 'CHAIN', icon: '🪝', hue: 199, dmg: 7, chain: { dmg: 4 }, text: 'Deal 7. CHAIN: +4 damage.' },
  { id: 'oilskin', name: 'Oilskin Coat', cost: 1, type: 'SKILL', kw: 'WARD', icon: '🧥', hue: 160, block: 6, wardScale: 1, text: 'Gain 6 Block. WARD: +1 per 6 Block held.' },
  { id: 'lampflare', name: 'Lamp Flare', cost: 1, type: 'ATTACK', kw: 'LANTERN', icon: '🏮', hue: 38, dmg: 5, apply: { SALTED: 2 }, text: 'Deal 5. Apply 2 SALTED.' },
  { id: 'tidepush', name: 'Tide Push', cost: 1, type: 'ATTACK', kw: 'SURGE', icon: '🌊', hue: 205, dmg: 7, surge: { draw: 1 }, text: 'Deal 7. SURGE: draw 1.' },
  // ---- attacks ----
  { id: 'galehook', name: 'Gale Hook', cost: 1, type: 'ATTACK', kw: 'CHAIN', icon: '🪝', hue: 190, dmg: 4, hits: 2, chain: { hits: 1 }, text: 'Deal 4 twice. CHAIN: one more hit.' },
  { id: 'breaker', name: 'Breaker Wave', cost: 2, type: 'ATTACK', kw: 'SURGE', icon: '🌊', hue: 212, dmg: 9, aoe: true, surge: { dmg: 5 }, text: 'Deal 9 to ALL foes. SURGE: +5.' },
  { id: 'saltlash', name: 'Salt Lash', cost: 1, type: 'ATTACK', kw: 'LANTERN', icon: '🧂', hue: 45, dmg: 3, apply: { SALTED: 4 }, text: 'Deal 3. Apply 4 SALTED.' },
  { id: 'drench', name: 'Drenching Squall', cost: 1, type: 'SKILL', kw: 'CHAIN', icon: '💧', hue: 200, applyAll: { DRENCHED: 2 }, chain: { draw: 1 }, text: 'ALL foes: 2 DRENCHED. CHAIN: draw 1.' },
  { id: 'crosswind', name: 'Crosswind Cut', cost: 1, type: 'ATTACK', kw: 'CHAIN', icon: '🍃', hue: 150, dmg: 8, apply: { GUSTED: 1 }, text: 'Deal 8. Apply 1 GUSTED.' },
  { id: 'anchorfall', name: 'Anchorfall', cost: 3, type: 'ATTACK', kw: 'SURGE', icon: '⚓', hue: 230, dmg: 24, surge: { energy: 1 }, text: 'Deal 24. SURGE: gain 1 Energy.' },
  { id: 'riptide', name: 'Riptide Combo', cost: 2, type: 'ATTACK', kw: 'CHAIN', icon: '🌀', hue: 195, dmg: 5, hits: 3, chain: { dmg: 2 }, text: 'Deal 5 three times. CHAIN: +2 each hit.' },
  { id: 'foghorn', name: 'Foghorn Blast', cost: 2, type: 'ATTACK', kw: 'WARD', icon: '📯', hue: 260, dmg: 10, aoe: true, applyAll: { GUSTED: 1 }, text: 'Deal 10 to ALL. ALL foes GUSTED 1.' },
  { id: 'keelhauler', name: 'Keelhauler', cost: 2, type: 'ATTACK', kw: 'LANTERN', icon: '🪢', hue: 20, dmg: 12, apply: { DRENCHED: 2 }, text: 'Deal 12. Apply 2 DRENCHED.' },
  { id: 'stormspear', name: 'Storm Spear', cost: 2, type: 'ATTACK', kw: 'SURGE', icon: '⚡', hue: 55, dmg: 11, surge: { dmg: 8 }, text: 'Deal 11. SURGE: +8 damage.' },
  { id: 'ebbknife', name: 'Ebb Knife', cost: 0, type: 'ATTACK', kw: 'CHAIN', icon: '🔪', hue: 175, dmg: 4, chain: { draw: 1 }, text: 'Deal 4. CHAIN: draw 1.' },
  { id: 'whirlpool', name: 'Whirlpool', cost: 2, type: 'ATTACK', kw: 'SURGE', icon: '🌀', hue: 215, dmg: 6, aoe: true, applyAll: { SALTED: 3 }, text: 'Deal 6 to ALL. ALL foes 3 SALTED.' },
  // ---- skills ----
  { id: 'bulwark', name: 'Harbor Bulwark', cost: 2, type: 'SKILL', kw: 'WARD', icon: '🧱', hue: 150, block: 14, wardScale: 2, text: 'Gain 14 Block. WARD: +2 per 6 held.' },
  { id: 'seawall', name: 'Seawall Stance', cost: 1, type: 'SKILL', kw: 'WARD', icon: '🌊', hue: 165, block: 8, chain: { block: 4 }, text: 'Gain 8 Block. CHAIN: +4 Block.' },
  { id: 'trimlamp', name: 'Trim the Lamp', cost: 1, type: 'SKILL', kw: 'LANTERN', icon: '🕯️', hue: 40, self: { LIT: 2 }, draw: 1, text: 'Gain 2 LIT. Draw 1.' },
  { id: 'brightbeam', name: 'Bright Beam', cost: 2, type: 'POWER', kw: 'LANTERN', icon: '🔦', hue: 48, self: { LIT: 3 }, exhaust: true, text: 'Gain 3 LIT. Exhaust.' },
  { id: 'secondwind', name: 'Second Wind', cost: 1, type: 'SKILL', kw: 'SURGE', icon: '💨', hue: 140, draw: 2, surge: { energy: 1 }, text: 'Draw 2. SURGE: gain 1 Energy.' },
  { id: 'rigging', name: 'Swift Rigging', cost: 0, type: 'SKILL', kw: 'CHAIN', icon: '⛵', hue: 185, energy: 1, chain: { draw: 1 }, exhaust: true, text: 'Gain 1 Energy. CHAIN: draw 1. Exhaust.' },
  { id: 'brinebath', name: 'Brine Bath', cost: 1, type: 'SKILL', kw: 'WARD', icon: '🛁', hue: 170, heal: 6, block: 4, text: 'Heal 6. Gain 4 Block.' },
  { id: 'chartcourse', name: 'Chart the Course', cost: 1, type: 'SKILL', kw: 'CHAIN', icon: '🧭', hue: 35, draw: 3, chain: { energy: 1 }, exhaust: true, text: 'Draw 3. CHAIN: +1 Energy. Exhaust.' },
  { id: 'gustveil', name: 'Gust Veil', cost: 1, type: 'SKILL', kw: 'WARD', icon: '🌬️', hue: 155, block: 6, applyAll: { GUSTED: 1 }, text: 'Gain 6 Block. ALL foes GUSTED 1.' },
  { id: 'lanternoil', name: 'Lantern Oil', cost: 0, type: 'SKILL', kw: 'LANTERN', icon: '🛢️', hue: 30, self: { LIT: 1 }, energy: 1, exhaust: true, text: 'Gain 1 LIT and 1 Energy. Exhaust.' },
  { id: ' undertow'.trim(), name: 'Undertow Trap', cost: 1, type: 'SKILL', kw: 'SURGE', icon: '🪤', hue: 220, apply: { DRENCHED: 3, SALTED: 2 }, surge: { draw: 1 }, text: 'Apply 3 DRENCHED, 2 SALTED. SURGE: draw 1.' },
  { id: 'mending', name: 'Mend the Nets', cost: 2, type: 'SKILL', kw: 'WARD', icon: '🕸️', hue: 130, heal: 10, draw: 1, text: 'Heal 10. Draw 1.' },
  // ---- powers & finishers ----
  { id: 'tideheart', name: 'Tideheart', cost: 2, type: 'POWER', kw: 'SURGE', icon: '💙', hue: 210, power: 'tideheart', exhaust: true, text: 'POWER: at turn start, gain 4 Block and draw 1 extra. Exhaust.' },
  { id: 'stormglass', name: 'Storm Glass', cost: 1, type: 'POWER', kw: 'CHAIN', icon: '🔮', hue: 275, power: 'stormglass', exhaust: true, text: 'POWER: your CHAIN bonuses also deal +3. Exhaust.' },
  { id: 'keepersoath', name: "Keeper's Oath", cost: 2, type: 'POWER', kw: 'WARD', icon: '🗼', hue: 45, power: 'oath', exhaust: true, text: 'POWER: Block no longer expires at turn start. Exhaust.' },
  { id: 'maelstrom', name: 'Maelstrom', cost: 3, type: 'ATTACK', kw: 'SURGE', icon: '🌪️', hue: 225, dmg: 8, hits: 2, aoe: true, surge: { hits: 1 }, text: 'Deal 8 twice to ALL. SURGE: one more wave.' },
  { id: 'dawnbell', name: 'Dawn Bell Toll', cost: 2, type: 'ATTACK', kw: 'LANTERN', icon: '🔔', hue: 50, dmg: 7, aoe: true, self: { LIT: 1 }, text: 'Deal 7 to ALL. Gain 1 LIT.' },
  { id: 'salvage', name: 'Salvage Rights', cost: 1, type: 'SKILL', kw: 'CHAIN', icon: '🪙', hue: 42, gold: 18, draw: 1, exhaust: true, text: 'Gain 18 gold. Draw 1. Exhaust.' },
  { id: 'ghostlight', name: 'Ghostlight Lure', cost: 1, type: 'ATTACK', kw: 'LANTERN', icon: '👻', hue: 280, dmg: 6, apply: { SALTED: 3, GUSTED: 1 }, text: 'Deal 6. Apply 3 SALTED, 1 GUSTED.' },
  { id: 'fullsail', name: 'Full Sail', cost: 2, type: 'SKILL', kw: 'SURGE', icon: '⛵', hue: 195, energy: 2, draw: 2, exhaust: true, text: 'Gain 2 Energy. Draw 2. Exhaust.' },
];
export const CARD_BY_ID = Object.fromEntries(CARDS.map((c) => [c.id, c]));
export const STARTER_DECK = ['harpoon', 'harpoon', 'harpoon', 'harpoon', 'oilskin', 'oilskin', 'oilskin', 'oilskin', 'lampflare', 'tidepush'];
export function cardInstance(id, uid) { return { ...CARD_BY_ID[id], uid, upgraded: false }; }
export function upgradedCopy(card) {
  const c = { ...card, upgraded: true, name: card.name + '+' };
  if (c.dmg) c.dmg += 3;
  if (c.block) c.block += 3;
  if (c.heal) c.heal += 3;
  if (c.cost > 0 && !c.dmg && !c.block) c.cost -= 1;
  c.text = c.text.replace(/\d+/, (m) => String(Number(m) + 3));
  return c;
}
