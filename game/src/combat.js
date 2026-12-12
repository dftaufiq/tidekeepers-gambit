// combat.js — damage math and status rules shared by the engine and the
// on-card damage preview, so the number you read is the number that lands.
export function effectiveHitDamage(battle, card, foe, bonusDmg = 0) {
  let dmg = (card.dmg || 0) + bonusDmg + (battle.statuses.LIT || 0);
  if (battle.statuses.GUSTED) dmg = Math.floor(dmg * 0.75);
  if (foe && foe.statuses.DRENCHED) dmg = Math.floor(dmg * 1.5);
  return Math.max(0, dmg);
}
export function foeHitDamage(foe, move) {
  let dmg = (move.dmg || 0) + foe.strength;
  if (foe.statuses.GUSTED) dmg = Math.floor(dmg * 0.75);
  return Math.max(0, dmg);
}
export function applyDamageToFoe(foe, amount) {
  const blocked = Math.min(foe.block, amount);
  foe.block -= blocked;
  const dealt = amount - blocked;
  foe.hp -= dealt;
  return { blocked, dealt };
}
export function applyDamageToPlayer(battle, amount) {
  const blocked = Math.min(battle.block, amount);
  battle.block -= blocked;
  const dealt = amount - blocked;
  battle.playerHp -= dealt;
  return { blocked, dealt };
}
export function addStatus(target, status, stacks) {
  target.statuses[status] = (target.statuses[status] || 0) + stacks;
  if (target.statuses[status] <= 0) delete target.statuses[status];
}
export function tickDownStatuses(statuses, keep = ['LIT']) {
  for (const k of Object.keys(statuses)) {
    if (keep.includes(k)) continue;
    statuses[k] -= 1;
    if (statuses[k] <= 0) delete statuses[k];
  }
}
export function keywordTriggered(card, cardsPlayedThisTurn) {
  if (card.kw === 'CHAIN') return cardsPlayedThisTurn >= 1;
  if (card.kw === 'SURGE') return cardsPlayedThisTurn >= 2;
  return false;
}
