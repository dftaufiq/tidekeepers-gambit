// render.js — every screen as HTML: title, branching map, battle (hand of
// cards, telegraphed intents, energy, piles, mini-map), reward, shop, rest,
// event and run-end. Pure view: state in, markup out; main.js owns actions.
import { STATUS_INFO, CARDS } from './cards.js';
import { RELIC_BY_ID, RELICS } from './relics.js';
import { NODE_INFO, nodeById } from './map.js';
import { intentText, currentIntent } from './enemies.js';
import { effectiveHitDamage, foeHitDamage } from './combat.js';

// Projected damage the telegraphed intents will deal through your Block —
// the planning number the whole turn revolves around.
export function incomingHtml(state) {
  const b = state.battle;
  let total = 0;
  const lines = b.foes.map((f) => {
    const m = currentIntent(f);
    const dmg = (m.dmg ? foeHitDamage(f, m) * (m.hits || 1) : 0);
    total += dmg;
    const t = intentText(f);
    return `<div class="intent-line"><span>${f.icon} ${esc(f.name)}</span><b class="intent-${t.kind}-text">${t.big}</b></div>`;
  }).join('');
  const through = Math.max(0, total - b.block);
  return `${lines}<div class="incoming-total">⚔ ${total} incoming vs 🛡 ${b.block} Block
    → <b class="${through ? 'bad' : 'good'}">${through ? '-' + through + ' HP' : 'FULLY BLOCKED'}</b></div>`;
}

export const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const KW_COLOR = { CHAIN: '#ffb340', SURGE: '#4dd8ff', WARD: '#5ee08a', LANTERN: '#ffe066' };

export function statusChips(statuses) {
  const keys = Object.keys(statuses || {});
  if (!keys.length) return '';
  return '<span class="chips">' + keys.map((k) =>
    `<span class="chip" title="${STATUS_INFO[k].label}: ${STATUS_INFO[k].desc}">${STATUS_INFO[k].icon} ${STATUS_INFO[k].label} ${statuses[k]}</span>`).join('') + '</span>';
}
export function hpBar(hp, max, cls = '') {
  const pct = Math.max(0, Math.min(100, (hp / max) * 100));
  return `<div class="hpbar ${cls}"><div class="hpfill" style="width:${pct}%"></div><span>${hp} / ${max}</span></div>`;
}
export function cardHtml(card, opts = {}) {
  const { playable = true, selected = false, preview = null, act = '', index = null, price = null, small = false } = opts;
  const cost = opts.costOverride ?? card.cost;
  return `<button class="card ${playable ? '' : 'unplayable'} ${selected ? 'selected' : ''} ${small ? 'small' : ''}"
    style="--hue:${card.hue};--kw:${KW_COLOR[card.kw]}" ${act ? `data-act="${act}"` : ''} ${index !== null ? `data-i="${index}"` : ''}
    aria-label="${esc(card.name)}, cost ${cost}. ${esc(card.text)}">
    <span class="card-cost">${cost}</span>
    <span class="card-kw">${card.kw}</span>
    <span class="card-icon">${card.icon}</span>
    <span class="card-name">${esc(card.name)}</span>
    <span class="card-type">${card.type}${card.exhaust ? ' · EXHAUST' : ''}</span>
    <span class="card-text">${esc(card.text)}</span>
    ${preview !== null ? `<span class="card-preview">→ ${preview} dmg</span>` : ''}
    ${price !== null ? `<span class="card-price">🪙 ${price}</span>` : ''}
  </button>`;
}
function relicRow(state) {
  if (!state.player.relics.length) return '<span class="dim">no relics yet</span>';
  return state.player.relics.map((id) => {
    const r = RELIC_BY_ID[id];
    return `<span class="relic" title="${esc(r.name)} — ${esc(r.text)}">${r.icon}</span>`;
  }).join('');
}
export function topBar(state) {
  const p = state.player;
  return `<header class="topbar">
    <span class="logo">🗼 TIDEKEEPER'S GAMBIT</span>
    <span class="pill">ACT ${state.act} / 3</span>
    <span class="pill seed" title="Run seed — same seed, same sea">🌱 ${esc(state.seed)}</span>
    <span class="pill hp">❤️ ${p.hp}/${p.maxHp}</span>
    <span class="pill gold">🪙 ${p.gold}</span>
    <span class="pill">🂠 Deck ${p.deck.length}</span>
    <span class="relics">${relicRow(state)}</span>
    <span class="spacer"></span>
    <button class="mini-btn" data-act="view-deck">View Deck</button>
    <button class="mini-btn" data-act="restart">New Run</button>
  </header>`;
}
function miniMapHtml(state) {
  const map = state.map;
  const rows = [];
  const allRows = [...new Set(map.nodes.map((n) => n.row))].sort((a, b) => b - a);
  for (const r of allRows) {
    const nodes = map.nodes.filter((n) => n.row === r).sort((a, b) => a.col - b.col);
    rows.push('<div class="mini-row">' + [0, 1, 2].map((col) => {
      const n = nodes.find((x) => x.col === col);
      if (!n) return '<span class="mini-node ghost"></span>';
      const here = n.id === state.currentNodeId;
      const cls = here ? 'here' : n.done ? 'done' : n.kind === 'boss' ? 'boss' : '';
      return `<span class="mini-node ${cls}" title="${NODE_INFO[n.kind].label}">${NODE_INFO[n.kind].icon}</span>`;
    }).join('<span class="mini-link">─</span>') + '</div>');
    if (r > -1) rows.push('<div class="mini-vlink">│ │ │</div>');
  }
  return `<div class="minimap"><div class="panel-title">🗺️ ACT ${state.act} — ROAD TO THE BOSS</div>${rows.join('')}
    <div class="mini-legend">⚔ battle · 💀 elite · 🔥 rest · 🛒 shop · ❓ event · 👑 boss</div></div>`;
}
function foeHtml(state, foe, i) {
  const b = state.battle;
  const intent = intentText(foe);
  const selected = b.selectedFoe === i;
  const targeting = state.selectedCard !== null;
  return `<button class="foe ${selected ? 'selected' : ''} ${targeting ? 'targetable' : ''} ${foe.boss ? 'boss' : ''}"
      style="--hue:${foe.hue}" data-act="foe" data-i="${i}" aria-label="${esc(foe.name)}, ${foe.hp} HP, intends ${esc(intent.label)} ${esc(intent.big)}">
    <span class="intent intent-${intent.kind}"><span class="intent-big">${intent.big}</span><span class="intent-label">${esc(intent.label)}</span></span>
    <span class="foe-icon">${foe.icon}</span>
    <span class="foe-name">${esc(foe.name)}${foe.boss ? ' 👑' : ''}</span>
    ${hpBar(foe.hp, foe.maxHp, 'foe-hp')}
    <span class="foe-meta">${foe.block ? `🛡 Block ${foe.block} · ` : ''}${foe.strength ? `⬆ STR +${foe.strength} · ` : ''}${statusChips(foe.statuses)}</span>
  </button>`;
}
export function battleHtml(state) {
  const b = state.battle, p = state.player;
  const selFoe = b.foes[b.selectedFoe] || b.foes[0];
  const hand = b.hand.map((card, i) => {
    const cost = state.cardCost(card, i);
    const preview = card.dmg ? effectiveHitDamage(b, card, selFoe) * (card.hits || 1) : null;
    return cardHtml(card, {
      index: i, act: 'card', costOverride: cost,
      playable: cost <= b.energy, selected: state.selectedCard === i, preview,
    });
  }).join('');
  const floaters = b.floaters.map((f) =>
    `<span class="floater ${f.kind}" style="left:${f.x}%;top:${f.y}%">${esc(f.text)}</span>`).join('');
  return `${topBar(state)}
  <main class="battle">
    <aside class="left-col">
      ${miniMapHtml(state)}
      <div class="keeper panel">
        <div class="panel-title">🗼 THE TIDEKEEPER</div>
        <div class="keeper-icon">🧙‍♂️🏮</div>
        ${hpBar(b.playerHp, p.maxHp)}
        <div class="keeper-meta">🛡 Block <b>${b.block}</b> ${statusChips(b.statuses)}</div>
        <div class="energy-orb" title="Energy — refills each turn">⚡ ${b.energy}<small>/${b.maxEnergy} ENERGY</small></div>
      </div>
    </aside>
    <section class="arena">
      <div class="arena-head">
        <span class="turn-pill">TURN ${b.turn}</span>
        <span class="arena-title">${esc(b.title)}</span>
        ${b.banner ? `<span class="combo-banner">${esc(b.banner)}</span>` : ''}
      </div>
      <div class="foes">${b.foes.map((f, i) => foeHtml(state, f, i)).join('')}</div>
      <div class="sea" aria-hidden="true">🌊 🌊 🌊 &nbsp; the tide is ${b.turn % 2 ? 'rising' : 'falling'} — CHAIN pays after your 1st card, SURGE on your 3rd+ &nbsp; 🌊 🌊 🌊</div>
      ${floaters}
      <div class="hand-row">
        <div class="hand ${b.hand.length > 6 ? 'compact' : ''}">${hand || '<div class="empty-hand">Hand empty — end your turn.</div>'}</div>
      </div>
      <div class="hand-hint">${state.selectedCard !== null ? '🎯 Now click a foe to strike it (Esc to cancel).' : 'Click a card to play it · keys 1–9 play · E ends turn · click a foe to aim previews.'}</div>
    </section>
    <aside class="right-col">
      <div class="panel incoming-panel">
        <div class="panel-title">⚠️ INCOMING NEXT TURN</div>
        ${incomingHtml(state)}
      </div>
      <div class="piles-row">
        <div class="pile" title="Draw pile"><span class="pile-num">${b.drawPile.length}</span><span>🂠 DRAW PILE</span></div>
        <div class="pile" title="Discard pile"><span class="pile-num">${b.discard.length}</span><span>♻ DISCARD</span></div>
      </div>
      <div class="panel log-panel">
        <div class="panel-title">📜 BATTLE LOG</div>
        <div class="log">${b.log.slice(-7).map((l) => `<div>${esc(l)}</div>`).join('')}</div>
      </div>
      <div class="panel kw-panel">
        <div class="panel-title">🔑 KEYWORDS</div>
        <div><b style="color:${KW_COLOR.CHAIN}">CHAIN</b> bonus if not 1st card · <b style="color:${KW_COLOR.SURGE}">SURGE</b> bonus as 3rd+ card<br>
        <b style="color:${KW_COLOR.WARD}">WARD</b> block grows with block · <b style="color:${KW_COLOR.LANTERN}">LANTERN</b> feeds 🔆 LIT (+dmg)</div>
      </div>
      <button class="end-turn" data-act="end-turn">END TURN ⏭<small>foes then act on their intents</small></button>
    </aside>
  </main>`;
}
export function mapHtml(state) {
  const map = state.map;
  const reachable = new Set(state.reachableIds());
  const W = 760, H = 516;
  const pos = (n) => ({ x: 130 + n.col * 250, y: H - 52 - (n.row + 1) * 60 });
  const edges = map.nodes.flatMap((n) => n.next.map((id) => {
    const a = pos(n), b = pos(nodeById(map, id));
    const live = n.id === state.currentNodeId;
    return `<line x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}" class="edge ${live ? 'live' : ''}"/>`;
  })).join('');
  const nodes = map.nodes.map((n) => {
    const { x, y } = pos(n);
    const cls = n.id === state.currentNodeId ? 'here' : reachable.has(n.id) ? 'open' : n.done ? 'done' : '';
    return `<button class="map-node ${cls} ${n.kind}" style="left:${x - 34}px;top:${y - 34}px" ${reachable.has(n.id) ? `data-act="node" data-i="${n.id}"` : 'disabled'}
      aria-label="${NODE_INFO[n.kind].label} node"><span class="map-icon">${NODE_INFO[n.kind].icon}</span><span>${NODE_INFO[n.kind].label}</span></button>`;
  }).join('');
  return `${topBar(state)}
  <main class="map-screen">
    <section class="map-board">
      <h1>Act ${state.act} — ${['the Shallows', 'the Squall Line', 'the Drowned Deep'][state.act - 1]}</h1>
      <p class="sub">Pick a glowing room. Every road ends at the 👑 boss — clear all 3 acts to relight the coast.</p>
      <div class="map-canvas" style="width:${W}px;height:${H}px">
        <svg width="${W}" height="${H}">${edges}</svg>${nodes}
      </div>
    </section>
    <aside class="map-side">
      <div class="panel"><div class="panel-title">🧭 YOUR RUN</div>
        <div>Seed <b>${esc(state.seed)}</b> · Act <b>${state.act}/3</b><br>❤️ ${state.player.hp}/${state.player.maxHp} · 🪙 ${state.player.gold} gold<br>
        🂠 ${state.player.deck.length} cards · ${state.player.relics.length} relics<br>Battles won: <b>${state.stats.wins}</b></div></div>
      <div class="panel"><div class="panel-title">🏺 RELICS</div>
        ${state.player.relics.length ? state.player.relics.map((id) => { const r = RELIC_BY_ID[id]; return `<div class="relic-line">${r.icon} <b>${esc(r.name)}</b><small>${esc(r.text)}</small></div>`; }).join('') : '<div class="dim">Elites and bosses drop relics.</div>'}</div>
      <div class="panel"><div class="panel-title">🗺️ ROOM GUIDE</div>
        <div>⚔ Battle — win a card + gold<br>💀 Elite — harder, drops a relic<br>🔥 Rest — heal or upgrade a card<br>🛒 Shop — buy cards, relics, healing<br>❓ Event — a strange choice at sea<br>👑 Boss — ends the act</div></div>
    </aside>
  </main>`;
}
export function rewardHtml(state) {
  const r = state.reward;
  return `${topBar(state)}
  <main class="center-screen">
    <h1>🏆 ${esc(r.title)}</h1>
    <p class="sub">Spoils: <b>🪙 +${r.gold} gold</b>${r.relic ? ` · new relic <b>${RELIC_BY_ID[r.relic].icon} ${esc(RELIC_BY_ID[r.relic].name)}</b> — ${esc(RELIC_BY_ID[r.relic].text)}` : ''}</p>
    <h2>Choose 1 card for your deck (${state.player.deck.length} cards)</h2>
    <div class="choice-row">${r.cards.map((c, i) => cardHtml(c, { act: 'reward-card', index: i })).join('')}</div>
    <button class="big-btn ghost" data-act="reward-skip">Skip — keep the deck lean</button>
    <div class="reward-foot">
      <span>🗺️ Act ${state.act}/3 — road to the 👑 boss</span><span>❤️ ${state.player.hp}/${state.player.maxHp}</span>
      <span>🪙 ${state.player.gold} gold</span><span>🂠 ${state.player.deck.length} cards</span>
      <span>🏺 ${state.player.relics.length} relics ${state.player.relics.map((id) => RELIC_BY_ID[id].icon).join(' ')}</span>
      <span>⚔️ ${state.stats.wins} battles won</span>
    </div>
  </main>`;
}
export function shopHtml(state) {
  const s = state.shop;
  return `${topBar(state)}
  <main class="center-screen shop">
    <h1>🛒 The Driftwood Trader</h1>
    <p class="sub">You hold <b>🪙 ${state.player.gold}</b>. Cards join your deck at once; the trader leaves when you do.</p>
    <div class="choice-row">${s.cards.map((item, i) => item.sold
      ? '<div class="sold-slot">SOLD</div>'
      : cardHtml(item.card, { act: 'shop-card', index: i, price: item.price, playable: state.player.gold >= item.price })).join('')}</div>
    <div class="shop-row">
      ${s.relic && !s.relic.sold ? `<button class="shop-item" data-act="shop-relic" ${state.player.gold < s.relic.price ? 'disabled' : ''}>${RELIC_BY_ID[s.relic.id].icon} <b>${esc(RELIC_BY_ID[s.relic.id].name)}</b><small>${esc(RELIC_BY_ID[s.relic.id].text)}</small><b>🪙 ${s.relic.price}</b></button>` : '<div class="sold-slot wide">RELIC SOLD</div>'}
      <button class="shop-item" data-act="shop-heal" ${state.player.gold < 40 || state.player.hp >= state.player.maxHp ? 'disabled' : ''}>🍲 <b>Hot Chowder</b><small>Heal 20 HP</small><b>🪙 40</b></button>
      <button class="shop-item" data-act="shop-remove" ${state.player.gold < 50 ? 'disabled' : ''}>✂️ <b>Cut a Card</b><small>Remove 1 card from your deck</small><b>🪙 50</b></button>
    </div>
    ${state.removeMode ? `<h2>Click a card to cut it from your deck</h2><div class="deck-grid">${state.player.deck.map((c, i) => cardHtml(c, { act: 'remove-card', index: i, small: true })).join('')}</div>` : ''}
    <button class="big-btn" data-act="leave">Sail On →</button>
  </main>`;
}
export function restHtml(state) {
  return `${topBar(state)}
  <main class="center-screen">
    <h1>🔥 A Quiet Cove</h1>
    <p class="sub">The lamp is trimmed, the kettle sings. Choose one: rest, or sharpen a card forever.</p>
    <div class="choice-row">
      <button class="choice-card" data-act="rest-heal"><span class="big-icon">🍲</span><b>Rest &amp; Eat</b><small>Heal ${Math.floor(state.player.maxHp * 0.3)} HP (now ${state.player.hp}/${state.player.maxHp})</small></button>
      <button class="choice-card" data-act="rest-upgrade-mode"><span class="big-icon">🔨</span><b>Sharpen a Card</b><small>Upgrade 1 card: +3 damage/block/heal, or -1 cost</small></button>
    </div>
    ${state.upgradeMode ? `<h2>Click a card to upgrade it</h2><div class="deck-grid">${state.player.deck.map((c, i) => cardHtml(c, { act: 'upgrade-card', index: i, small: true, playable: !c.upgraded })).join('')}</div>` : ''}
  </main>`;
}
export function eventHtml(state) {
  const e = state.event;
  return `${topBar(state)}
  <main class="center-screen">
    <div class="event-icon">${e.icon}</div>
    <h1>${esc(e.title)}</h1>
    <p class="sub wide">${esc(e.text)}</p>
    ${state.eventResult ? '' : `<div class="choice-row">${e.choices.map((c, i) =>
      `<button class="choice-card" data-act="event-choice" data-i="${i}"><b>${esc(c.label)}</b><small>${esc(c.hint)}</small></button>`).join('')}</div>`}
    ${state.eventResult ? `<p class="event-result">${esc(state.eventResult)}</p><button class="big-btn" data-act="leave">Sail On →</button>` : ''}
  </main>`;
}
export function titleHtml(state) {
  return `<main class="title-screen">
    <div class="title-art" aria-hidden="true"><span class="moon">🌕</span><span class="lighthouse">🗼</span><span class="beam"></span><span class="ghost-ship">⛵</span><span class="waves">🌊🌊🌊🌊🌊🌊🌊🌊🌊🌊🌊🌊</span></div>
    <div class="title-copy">
      <h1>TIDEKEEPER'S<br>GAMBIT</h1>
      <p class="tagline">You keep the last lighthouse on a haunted coast. Ghost ships ride the tide in —
      read their <b>intents</b>, chain your <b>currents, gales and lantern-light</b>, and relight all 3 acts.</p>
      <div class="content-counts">
        <span><b>${CARDS.length}</b> cards</span><span><b>11</b> foe kinds</span><span><b>${RELICS.length}</b> relics</span>
        <span><b>3</b> acts + bosses</span><span><b>4</b> statuses</span><span><b>4</b> keywords</span>
      </div>
      <label class="seed-label">Run seed <input id="seed-input" value="${esc(state.seed)}" maxlength="24" aria-label="Run seed"></label>
      <button class="big-btn start-btn" data-act="start">⚓ Begin the Watch</button>
      <div class="howto">
        <b>How to play:</b> each turn you draw 5 cards with ⚡3 Energy. Click a card to play it (aim attacks by clicking a foe first).
        Foes telegraph their next move — block the ⚔, punish the ⬆. <b>CHAIN</b> pays after your 1st card, <b>SURGE</b> on your 3rd+.
        Win battles to draft cards, take relics from 💀 elites, and chart the branching map to each 👑 boss.
      </div>
    </div>
  </main>`;
}
export function endHtml(state, won) {
  return `${topBar(state)}
  <main class="center-screen end-screen">
    <div class="event-icon">${won ? '🌅' : '🌑'}</div>
    <h1>${won ? 'THE COAST IS LIT AGAIN' : 'THE LAMP GOES DARK'}</h1>
    <p class="sub wide">${won
      ? 'The Drowned Bell cracks, the ghost fleet turns for open water, and every harbor from here to the Shallows answers your light.'
      : `The tide takes the ${state.act === 1 ? 'Shallows' : state.act === 2 ? 'Squall Line' : 'Drowned Deep'} watch. Another keeper, another seed, another night.`}</p>
    <div class="run-stats">
      <span>Seed <b>${esc(state.seed)}</b></span><span>Act reached <b>${state.act}/3</b></span>
      <span>Battles won <b>${state.stats.wins}</b></span><span>Cards in deck <b>${state.player.deck.length}</b></span>
      <span>Relics <b>${state.player.relics.length}</b></span><span>Gold <b>🪙 ${state.player.gold}</b></span>
    </div>
    <button class="big-btn" data-act="restart">🗼 New Run, New Seed</button>
  </main>`;
}
export function deckOverlayHtml(state) {
  const title = state.overlay === 'draw' ? '🂠 Draw Pile' : state.overlay === 'discard' ? '♻ Discard Pile' : `🂠 Your Deck (${state.player.deck.length})`;
  const cards = state.overlay === 'draw' && state.battle ? state.battle.drawPile
    : state.overlay === 'discard' && state.battle ? state.battle.discard : state.player.deck;
  return `<div class="overlay"><div class="overlay-box">
    <h2>${title}</h2>
    <div class="deck-grid">${cards.map((c) => cardHtml(c, { small: true })).join('') || '<p class="dim">Empty.</p>'}</div>
    <button class="big-btn" data-act="close-overlay">Close</button>
  </div></div>`;
}
