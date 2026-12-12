// main.js — run state and every action: start a seeded run, chart the map,
// fight battles (play cards, read intents, end turns), draft rewards, shop,
// rest, weather events, and finish or fall across 3 acts.
import { CARDS, STARTER_DECK, cardInstance, upgradedCopy } from './cards.js';
import { spawnFoe, currentIntent, pickEncounter, bossForAct } from './enemies.js';
import { RELICS } from './relics.js';
import { generateActMap, nodeById, reachableFrom } from './map.js';
import { effectiveHitDamage, foeHitDamage, applyDamageToFoe, applyDamageToPlayer, addStatus, tickDownStatuses, keywordTriggered } from './combat.js';
import { makeRng, randomSeedWord } from './rng.js';
import { sfx, unlockAudio } from './audio.js';
import * as view from './render.js';
import { applyShotState } from './shots.js';

const stage = document.getElementById('stage');
let uidCounter = 1;
const nextUid = () => uidCounter++;

const state = {
  screen: 'title', seed: randomSeedWord(), rng: null, act: 1, map: null, currentNodeId: 0,
  player: null, battle: null, reward: null, shop: null, event: null, eventResult: '',
  selectedCard: null, overlay: null, removeMode: false, upgradeMode: false,
  stats: { wins: 0 }, demo: false,
  reachableIds() { return state.map ? reachableFrom(state.map, state.currentNodeId) : []; },
  cardCost(card) {
    if (state.battle && state.player.relics.includes('gale-feather') && state.battle.cardsPlayed === 0) return 0;
    return card.cost;
  },
};
function freshPlayer() {
  return {
    hp: 78, maxHp: 78, gold: 60,
    deck: STARTER_DECK.map((id) => cardInstance(id, nextUid())), relics: [],
  };
}
function logLine(text) { if (state.battle) state.battle.log.push(text); }
function floater(text, kind, x = 50, y = 34) {
  if (!state.battle) return;
  state.battle.floaters.push({ text, kind, x: x + (state.rng ? state.rng.int(-6, 6) : 0), y });
  if (!state.demo) setTimeout(() => { if (state.battle) { state.battle.floaters.shift(); render(); } }, 1200);
}
function hasRelic(id) { return state.player.relics.includes(id); }

function startRun(seed) {
  state.seed = (seed || randomSeedWord()).toUpperCase().trim() || randomSeedWord();
  state.rng = makeRng(state.seed);
  state.act = 1; state.player = freshPlayer(); state.stats = { wins: 0 };
  state.battle = null; state.selectedCard = null; state.overlay = null;
  enterAct(1);
}
function enterAct(act) {
  state.act = act;
  state.map = generateActMap(state.rng, act);
  state.currentNodeId = state.map.startId;
  nodeById(state.map, state.currentNodeId).done = true;
  state.screen = 'map';
  render();
}
function gainRelic(id) {
  if (hasRelic(id)) { state.player.gold += 40; return; }
  state.player.relics.push(id);
  if (id === 'iron-anchor') { state.player.maxHp += 12; state.player.hp += 12; }
}
function randomRelicId() {
  const owned = new Set(state.player.relics);
  const pool = RELICS.filter((r) => !owned.has(r.id));
  return pool.length ? state.rng.pick(pool).id : null;
}
function draftChoices(n = 3) {
  const pool = CARDS.filter((c) => !STARTER_DECK.includes(c.id) || state.rng.chance(0.3));
  return state.rng.shuffle(pool).slice(0, n).map((c) => cardInstance(c.id, nextUid()));
}

// ---------- battle ----------
function startBattle(kind) {
  const rng = state.rng;
  const foeIds = kind === 'boss' ? [bossForAct(state.act)] : pickEncounter(rng, state.act, kind);
  const foes = foeIds.map((id) => spawnFoe(id, rng, state.act - 1));
  const b = {
    kind, foes, hand: [], drawPile: rng.shuffle(state.player.deck), discard: [], exhausted: [],
    energy: 3, maxEnergy: 3, block: 0, statuses: {}, playerHp: state.player.hp,
    turn: 0, cardsPlayed: 0, powers: new Set(), log: [], floaters: [], banner: '',
    selectedFoe: 0, title: kind === 'boss' ? '👑 Boss — ' + foes[0].name : kind === 'elite' ? '💀 Elite ambush!' : '⚔️ Ghost ships close in!',
  };
  state.battle = b;
  if (hasRelic('brass-key')) b.block += 8;
  if (hasRelic('storm-lantern')) b.statuses.LIT = 1;
  if (hasRelic('fog-bell')) foes.forEach((f) => addStatus(f, 'GUSTED', 1));
  state.screen = 'battle';
  logLine('The tide turns. Read the intents, Keeper.');
  beginPlayerTurn(true);
}
function drawCards(n) {
  const b = state.battle;
  for (let i = 0; i < n; i++) {
    if (!b.drawPile.length) {
      if (!b.discard.length) break;
      b.drawPile = state.rng.shuffle(b.discard); b.discard = [];
      logLine('Discard shuffled back into the deck.');
    }
    if (b.hand.length < 10) b.hand.push(b.drawPile.pop());
  }
}
function beginPlayerTurn(first = false) {
  const b = state.battle;
  b.turn += 1; b.cardsPlayed = 0; b.energy = b.maxEnergy; b.banner = '';
  if (!b.powers.has('oath') && !first) b.block = 0;
  if (b.powers.has('tideheart')) { b.block += 4; drawCards(1); }
  drawCards(first && hasRelic('tide-chart') ? 6 : 5);
  state.selectedCard = null;
  if (b.selectedFoe >= b.foes.length) b.selectedFoe = 0;
  render();
}
function needsTarget(card) { return !card.aoe && (card.dmg || card.apply); }
function tryPlayCard(index) {
  const b = state.battle;
  const card = b.hand[index];
  if (!card) return;
  if (state.cardCost(card) > b.energy) { b.banner = '⚡ Not enough Energy!'; sfx.hurt(); render(); return; }
  if (needsTarget(card) && b.foes.length > 1 && state.selectedCard !== index) {
    state.selectedCard = index; render(); return;
  }
  playCard(index, b.selectedFoe);
}
function playCard(index, foeIndex) {
  const b = state.battle;
  const card = b.hand[index];
  if (!card) return;
  const cost = state.cardCost(card);
  if (cost > b.energy) return;
  b.energy -= cost;
  b.hand.splice(index, 1);
  state.selectedCard = null;
  const triggered = keywordTriggered(card, b.cardsPlayed);
  const bonus = triggered ? (card.kw === 'CHAIN' ? card.chain : card.surge) : null;
  const foe = b.foes[Math.min(foeIndex, b.foes.length - 1)];
  sfx.playCard();
  let comboText = '';
  if (card.dmg) {
    const targets = card.aoe ? [...b.foes] : [foe];
    const hits = (card.hits || 1) + (bonus && bonus.hits ? bonus.hits : 0);
    let bonusDmg = bonus && bonus.dmg ? bonus.dmg : 0;
    if (triggered && card.kw === 'CHAIN' && hasRelic('coral-crown')) bonusDmg += 2;
    if (triggered && card.kw === 'CHAIN' && b.powers.has('stormglass')) bonusDmg += 3;
    for (const t of targets) {
      let total = 0;
      for (let h = 0; h < hits; h++) total += applyDamageToFoe(t, effectiveHitDamage(b, card, t, bonusDmg)).dealt;
      floater('-' + total, 'dmg', 38 + b.foes.indexOf(t) * 26, 30);
      logLine(`${card.name} hits ${t.name} for ${total}.`);
    }
    sfx.hit();
  }
  const applyTo = (t, bundle) => {
    for (const [status, n] of Object.entries(bundle || {})) {
      const stacks = n + (status === 'SALTED' && hasRelic('salt-pouch') ? 1 : 0);
      addStatus(t, status, stacks);
      floater(`${status} +${stacks}`, 'status', 50, 22);
    }
  };
  if (card.apply) applyTo(foe, card.apply);
  if (card.applyAll) b.foes.forEach((f) => applyTo(f, card.applyAll));
  let blockGain = (card.block || 0) + (bonus && bonus.block ? bonus.block : 0);
  if (card.wardScale) blockGain += card.wardScale * Math.floor(b.block / 6);
  if (card.kw === 'WARD' && hasRelic('ward-stone')) blockGain += 3;
  if (blockGain) { b.block += blockGain; floater('🛡 +' + blockGain, 'block', 18, 46); sfx.block(); }
  if (card.self) for (const [s, n] of Object.entries(card.self)) addStatus(b, s, n);
  if (card.heal) { b.playerHp = Math.min(state.player.maxHp, b.playerHp + card.heal); floater('+' + card.heal + ' HP', 'heal', 18, 40); }
  if (card.gold) state.player.gold += card.gold;
  if (card.power) { b.powers.add(card.power); logLine(`${card.name} takes hold for the battle.`); }
  const energyGain = (card.energy || 0) + (bonus && bonus.energy ? bonus.energy : 0);
  if (energyGain) b.energy += energyGain;
  const drawGain = (card.draw || 0) + (bonus && bonus.draw ? bonus.draw : 0);
  b.cardsPlayed += 1;
  if (hasRelic('oil-flask') && b.cardsPlayed % 3 === 0) { b.energy += 1; comboText = '🛢️ Oil Flask: +1 Energy'; }
  if (drawGain) drawCards(drawGain);
  if (triggered) comboText = `${card.kw === 'CHAIN' ? '🔗 CHAIN' : '🌊 SURGE'}! ${card.name} combo`;
  if (comboText) { b.banner = comboText; sfx.combo(); }
  (card.exhaust ? b.exhausted : b.discard).push(card);
  cleanupFoes();
  if (!checkBattleEnd()) render();
}
function cleanupFoes() {
  const b = state.battle;
  for (const f of b.foes.filter((x) => x.hp <= 0)) logLine(`💥 ${f.name} breaks apart into sea-foam!`);
  b.foes = b.foes.filter((f) => f.hp > 0);
  if (b.selectedFoe >= b.foes.length) b.selectedFoe = Math.max(0, b.foes.length - 1);
}
function endTurn() {
  const b = state.battle;
  if (!b || state.screen !== 'battle') return;
  state.selectedCard = null;
  b.discard.push(...b.hand); b.hand = [];
  // SALTED ticks on foes at the start of their turn.
  for (const foe of [...b.foes]) {
    if (foe.statuses.SALTED) {
      const dealt = applyDamageToFoe(foe, foe.statuses.SALTED).dealt;
      floater('🧂 -' + dealt, 'status', 50, 26);
      logLine(`Salt eats at ${foe.name} for ${dealt}.`);
    }
  }
  cleanupFoes();
  if (checkBattleEnd()) return;
  for (const foe of [...b.foes]) {
    foe.block = 0;
    const move = currentIntent(foe);
    if (move.kind === 'attack' || move.kind === 'heavy') {
      let total = 0;
      for (let h = 0; h < (move.hits || 1); h++) total += applyDamageToPlayer(b, foeHitDamage(foe, move)).dealt;
      floater(total ? '-' + total : 'BLOCKED', total ? 'hurt' : 'block', 18, 42);
      logLine(`${foe.name} uses ${move.label}: ${total} damage to you.`);
      if (total) sfx.hurt(); else sfx.block();
    } else if (move.kind === 'defend') {
      foe.block += move.block; logLine(`${foe.name} uses ${move.label}: +${move.block} Block.`);
    } else if (move.kind === 'buff') {
      foe.strength += move.strength || 0;
      if (move.block) foe.block += move.block;
      if (move.heal) foe.hp = Math.min(foe.maxHp, foe.hp + move.heal);
      logLine(`${foe.name} uses ${move.label}: stronger now.`);
    } else if (move.kind === 'curse') {
      for (const [s, n] of Object.entries(move.apply || {})) addStatus(b, s, n);
      if (move.stealLit && b.statuses.LIT) { b.statuses.LIT = Math.max(0, b.statuses.LIT - move.stealLit); if (!b.statuses.LIT) delete b.statuses.LIT; }
      logLine(`${foe.name} uses ${move.label}: a curse settles on you.`);
      floater('☠ CURSED', 'status', 18, 36);
    } else if (move.kind === 'summon') {
      if (b.foes.length < 3) { b.foes.push(spawnFoe(move.summon, state.rng, state.act - 1)); logLine(`${foe.name} calls a shipmate from the deep!`); }
      else logLine(`${foe.name} calls out — but the sea is already crowded.`);
    }
    foe.moveIndex += 1;
    tickDownStatuses(foe.statuses, []);
    if (b.playerHp <= 0) break;
  }
  if (b.statuses.SALTED) {
    const dealt = applyDamageToPlayer(b, b.statuses.SALTED).dealt;
    logLine(`Salt burns you for ${dealt}.`);
  }
  tickDownStatuses(b.statuses);
  state.player.hp = Math.max(0, b.playerHp);
  if (checkBattleEnd()) return;
  beginPlayerTurn();
}
function checkBattleEnd() {
  const b = state.battle;
  if (!b) return false;
  if (b.playerHp <= 0) {
    state.player.hp = 0; state.screen = 'over'; sfx.bell(); render(); return true;
  }
  if (!b.foes.length) {
    state.stats.wins += 1;
    state.player.hp = Math.min(state.player.maxHp, b.playerHp + (hasRelic('drowned-coin') ? 4 : 0));
    let gold = b.kind === 'boss' ? 90 : b.kind === 'elite' ? 55 : state.rng.int(18, 32);
    if (hasRelic('pearl-compass')) gold = Math.floor(gold * 1.25);
    state.player.gold += gold;
    const relic = (b.kind === 'elite' || b.kind === 'boss') ? randomRelicId() : null;
    if (relic) gainRelic(relic);
    state.reward = {
      title: b.kind === 'boss' ? `Act ${state.act} boss sunk!` : 'The sea goes quiet…',
      gold, relic, cards: draftChoices(3), afterBoss: b.kind === 'boss',
    };
    state.battle = null; state.screen = 'reward'; sfx.reward(); render(); return true;
  }
  return false;
}

// ---------- map rooms ----------
function enterNode(id) {
  const node = nodeById(state.map, id);
  state.currentNodeId = id; node.done = true;
  state.removeMode = false; state.upgradeMode = false; state.eventResult = '';
  if (node.kind === 'battle' || node.kind === 'elite' || node.kind === 'boss') startBattle(node.kind);
  else if (node.kind === 'shop') {
    state.shop = {
      cards: draftChoices(4).map((card) => ({ card, price: state.rng.int(45, 85), sold: false })),
      relic: (() => { const r = randomRelicId(); return r ? { id: r, price: 150, sold: false } : null; })(),
    };
    state.screen = 'shop'; render();
  } else if (node.kind === 'rest') { state.screen = 'rest'; render(); }
  else if (node.kind === 'event') { state.event = rollEvent(); state.screen = 'event'; render(); }
}
const EVENTS = [
  { icon: '🐚', title: 'A Singing Conch', text: 'The conch hums tomorrow\'s weather. Listening costs nothing. Believing it might.',
    choices: [
      { label: 'Listen closely', hint: 'Gain a random relic, lose 6 HP', run: () => { state.player.hp = Math.max(1, state.player.hp - 6); const r = randomRelicId(); if (r) gainRelic(r); return 'The song names a drowned treasure — and takes a little warmth as payment.'; } },
      { label: 'Sell it to the gulls', hint: 'Gain 55 gold', run: () => { state.player.gold += 55; return 'The gulls pay in shipwreck coin. Fair trade.'; } },
      { label: 'Throw it back', hint: 'Heal 10 HP', run: () => { state.player.hp = Math.min(state.player.maxHp, state.player.hp + 10); return 'The sea approves. Your shoulders unclench.'; } },
    ] },
  { icon: '🛶', title: 'The Empty Lifeboat', text: 'A lifeboat bumps the rocks, stocked, dry, and ominously unoccupied. A lantern still burns in it.',
    choices: [
      { label: 'Take the supplies', hint: 'Add a random card to your deck', run: () => { const c = draftChoices(1)[0]; state.player.deck.push(c); return `You salvage a chart: ${c.name} joins your deck.`; } },
      { label: 'Take the lantern oil', hint: 'Heal 14 HP', run: () => { state.player.hp = Math.min(state.player.maxHp, state.player.hp + 14); return 'Warm light, warm hands. You rest a while.'; } },
      { label: 'Push it back out', hint: 'Gain 35 gold', run: () => { state.player.gold += 35; return 'Something in the fog leaves coin on the rocks. Payment, or bait.'; } },
    ] },
  { icon: '🗿', title: 'The Tide Shrine', text: 'A shrine of stacked stones. Keepers before you left offerings — and warnings scratched in shell.',
    choices: [
      { label: 'Offer 40 gold', hint: 'Upgrade a random card', run: () => {
        if (state.player.gold < 40) return 'You cannot afford the offering. The stones wait.';
        state.player.gold -= 40;
        const i = state.rng.int(0, state.player.deck.length - 1);
        if (!state.player.deck[i].upgraded) state.player.deck[i] = upgradedCopy(state.player.deck[i]);
        return `The tide sharpens ${state.player.deck[i].name}.`;
      } },
      { label: 'Rest in its lee', hint: 'Heal 12 HP', run: () => { state.player.hp = Math.min(state.player.maxHp, state.player.hp + 12); return 'Stone shelter, gull-quiet, twelve hit points of peace.'; } },
      { label: 'Take an offering', hint: 'Gain 70 gold, lose 8 HP', run: () => { state.player.gold += 70; state.player.hp = Math.max(1, state.player.hp - 8); return 'The shrine keeps its accounts. So does the tide.'; } },
    ] },
];
function rollEvent() { return state.rng.pick(EVENTS); }
function afterReward() {
  if (state.reward && state.reward.afterBoss) {
    if (state.act >= 3) { state.screen = 'win'; sfx.bell(); render(); return; }
    state.player.hp = Math.min(state.player.maxHp, state.player.hp + 18);
    enterAct(state.act + 1);
    return;
  }
  state.screen = 'map'; render();
}

// ---------- actions ----------
const actions = {
  'start': () => { unlockAudio(); startRun(document.getElementById('seed-input')?.value); },
  'restart': () => { state.screen = 'title'; state.seed = randomSeedWord(); state.battle = null; state.overlay = null; render(); },
  'node': (el) => enterNode(Number(el.dataset.i)),
  'card': (el) => tryPlayCard(Number(el.dataset.i)),
  'foe': (el) => {
    const i = Number(el.dataset.i);
    if (state.selectedCard !== null) playCard(state.selectedCard, i);
    else { state.battle.selectedFoe = i; render(); }
  },
  'end-turn': () => endTurn(),
  'reward-card': (el) => { state.player.deck.push(state.reward.cards[Number(el.dataset.i)]); sfx.reward(); afterReward(); },
  'reward-skip': () => afterReward(),
  'shop-card': (el) => {
    const item = state.shop.cards[Number(el.dataset.i)];
    if (item.sold || state.player.gold < item.price) return;
    state.player.gold -= item.price; item.sold = true; state.player.deck.push(item.card); sfx.reward(); render();
  },
  'shop-relic': () => {
    const r = state.shop.relic;
    if (!r || r.sold || state.player.gold < r.price) return;
    state.player.gold -= r.price; r.sold = true; gainRelic(r.id); sfx.reward(); render();
  },
  'shop-heal': () => {
    if (state.player.gold < 40) return;
    state.player.gold -= 40; state.player.hp = Math.min(state.player.maxHp, state.player.hp + 20); render();
  },
  'shop-remove': () => { state.removeMode = !state.removeMode; render(); },
  'remove-card': (el) => {
    if (state.player.gold < 50 || state.player.deck.length <= 5) return;
    state.player.gold -= 50; state.player.deck.splice(Number(el.dataset.i), 1); state.removeMode = false; render();
  },
  'rest-heal': () => {
    state.player.hp = Math.min(state.player.maxHp, state.player.hp + Math.floor(state.player.maxHp * 0.3));
    state.screen = 'map'; render();
  },
  'rest-upgrade-mode': () => { state.upgradeMode = true; render(); },
  'upgrade-card': (el) => {
    const i = Number(el.dataset.i);
    if (state.player.deck[i].upgraded) return;
    state.player.deck[i] = upgradedCopy(state.player.deck[i]);
    state.upgradeMode = false; state.screen = 'map'; sfx.reward(); render();
  },
  'event-choice': (el) => {
    if (state.eventResult) return;
    state.eventResult = state.event.choices[Number(el.dataset.i)].run();
    render();
  },
  'leave': () => { state.screen = 'map'; state.removeMode = false; render(); },
  'view-deck': () => { state.overlay = 'deck'; render(); },
  'close-overlay': () => { state.overlay = null; render(); },
};
stage.addEventListener('click', (e) => {
  unlockAudio();
  const el = e.target.closest('[data-act]');
  if (el && actions[el.dataset.act]) actions[el.dataset.act](el);
});
document.addEventListener('keydown', (e) => {
  if (state.screen === 'title' && e.key === 'Enter') { actions.start(); return; }
  if (e.key === 'Escape') { state.selectedCard = null; state.overlay = null; render(); return; }
  if (state.screen !== 'battle') return;
  if (e.key === 'e' || e.key === 'E' || e.key === ' ') { e.preventDefault(); endTurn(); }
  const n = Number(e.key);
  if (n >= 1 && n <= 9) tryPlayCard(n - 1);
});
function fitStage() {
  const scale = Math.min(window.innerWidth / 1280, window.innerHeight / 720);
  stage.style.transform = `translate(-50%, -50%) scale(${scale})`;
}
window.addEventListener('resize', fitStage);

function render() {
  let html = '';
  if (state.screen === 'title') html = view.titleHtml(state);
  else if (state.screen === 'map') html = view.mapHtml(state);
  else if (state.screen === 'battle') html = view.battleHtml(state);
  else if (state.screen === 'reward') html = view.rewardHtml(state);
  else if (state.screen === 'shop') html = view.shopHtml(state);
  else if (state.screen === 'rest') html = view.restHtml(state);
  else if (state.screen === 'event') html = view.eventHtml(state);
  else if (state.screen === 'win') html = view.endHtml(state, true);
  else if (state.screen === 'over') html = view.endHtml(state, false);
  if (state.overlay) html += view.deckOverlayHtml(state);
  stage.innerHTML = html;
  stage.classList.toggle('demo', !!state.demo);
  document.getElementById('status').textContent = `Tidekeeper's Gambit — ${state.screen}, act ${state.act}`;
}
// Hooks the screenshot/demo states and the local self-test use to reach rich,
// deterministic scenes through the game's own code paths.
export const engine = { state, startRun, enterNode, startBattle, playCard, endTurn, render, draftChoices, gainRelic, nextUid, cardInstance };
applyShotState(engine);
fitStage();
render();
