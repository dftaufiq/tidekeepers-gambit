// shots.js — deterministic demo scenes for screenshots (?shot=cover|map|combo|
// reward). Each scene is reached through the game's own engine, then dressed
// to a rich mid-run state so the render shows the real board at its best.
import { spawnFoe } from './enemies.js';
import { generateActMap } from './map.js';

function richRun(engine, act = 2) {
  const { state } = engine;
  engine.startRun('LANTERN-WATCH-7');
  state.act = act;
  state.map = generateActMap(state.rng, act);
  const mid = state.map.nodes.find((n) => n.row === 2 && n.col === 1) || state.map.nodes[4];
  state.map.nodes.forEach((n) => { if (n.row < 2) n.done = true; });
  state.currentNodeId = mid.id; mid.done = true;
  state.player.hp = 54; state.player.maxHp = 84; state.player.gold = 137;
  ['harpoon', 'breaker', 'trimlamp', 'bulwark', 'riptide', 'drench', 'stormspear', 'seawall']
    .forEach((id) => state.player.deck.push(engine.cardInstance(id, engine.nextUid())));
  ['storm-lantern', 'brass-key', 'tide-chart', 'coral-crown'].forEach((id) => engine.gainRelic(id));
  state.stats.wins = 7;
  return state;
}
function richBattle(engine, foeIds, handIds, banner) {
  const state = richRun(engine, 2);
  engine.startBattle('battle');
  const b = state.battle;
  b.foes = foeIds.map((id) => spawnFoe(id, state.rng, 1));
  // Telegraph the scariest move each foe owns, so the cover reads at a glance.
  b.foes.forEach((f) => {
    const heavy = f.moves.findIndex((m) => m.kind === 'heavy' || (m.dmg || 0) >= 12);
    if (heavy >= 0) f.moveIndex = heavy;
  });
  if (b.foes[0].foeId === 'cannon-ghost') b.foes[0].strength = 2;
  b.foes[0].hp = Math.floor(b.foes[0].maxHp * 0.62);
  b.foes[0].statuses = { DRENCHED: 2, SALTED: 3 };
  if (b.foes[1]) { b.foes[1].block = 8; b.foes[1].strength = 2; }
  b.hand = handIds.map((id) => engine.cardInstance(id, engine.nextUid()));
  b.energy = 3; b.block = 11; b.statuses = { LIT: 2 }; b.turn = 4; b.cardsPlayed = 2;
  b.playerHp = 54; b.selectedFoe = 0; b.banner = banner;
  b.title = '⚔️ Act 2 — the Squall Line ambush';
  b.log = [
    'Drenching Squall: all foes DRENCHED.',
    'Harpoon Throw CHAINs for 15 into the Cannon Ghost.',
    'Salt eats at the Cannon Ghost for 3.',
    'You brace behind 11 Block. Intent: BROADSIDE incoming!',
    'Trim the Lamp: you are LIT +2.',
  ];
  b.floaters = [
    { text: '-15', kind: 'dmg', x: 42, y: 30 },
    { text: '🛡 +11', kind: 'block', x: 50, y: 56 },
  ];
  return state;
}
export function applyShotState(engine) {
  const q = new URLSearchParams(location.search);
  const shot = q.get('shot');
  if (!shot) return;
  engine.state.demo = true;
  if (shot === 'cover') {
    richBattle(engine, ['cannon-ghost', 'fog-banshee'],
      ['harpoon', 'breaker', 'oilskin', 'stormspear', 'trimlamp', 'tidepush'],
      '🔗 CHAIN! Harpoon combo +4');
  } else if (shot === 'combo') {
    const state = richBattle(engine, ['reef-serpent', 'gull-wraith'],
      ['riptide', 'drench', 'seawall', 'lampflare', 'ebbknife', 'anchorfall'],
      '🌊 SURGE! 3rd card — bonus live');
    state.battle.title = '💀 Elite — Reef Serpent blocks the channel';
    state.battle.floaters = [
      { text: '-21', kind: 'dmg', x: 44, y: 28 },
      { text: 'DRENCHED +2', kind: 'status', x: 70, y: 20 },
      { text: '🛡 +12', kind: 'block', x: 50, y: 56 },
    ];
  } else if (shot === 'map') {
    const state = richRun(engine, 2);
    state.screen = 'map';
  } else if (shot === 'reward') {
    const state = richRun(engine, 2);
    state.reward = {
      title: 'Elite sunk — the Reef Serpent!',
      gold: 69, relic: 'oil-flask', afterBoss: false,
      cards: ['maelstrom', 'keepersoath', 'ghostlight'].map((id) => engine.cardInstance(id, engine.nextUid())),
    };
    engine.gainRelic('oil-flask');
    state.screen = 'reward';
  }
}
