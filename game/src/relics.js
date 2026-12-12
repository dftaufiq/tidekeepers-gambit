// relics.js — 12 working relics. Hooks are read by the combat engine by id.
export const RELICS = [
  { id: 'brass-key', name: 'Brass Keeper Key', icon: '🗝️', text: 'Start each battle with 8 Block.' },
  { id: 'storm-lantern', name: 'Storm Lantern', icon: '🏮', text: 'Start each battle with 1 LIT.' },
  { id: 'tide-chart', name: 'Tide Chart', icon: '🗺️', text: 'Draw 6 cards on turn 1 instead of 5.' },
  { id: 'salt-pouch', name: 'Salt Pouch', icon: '🧂', text: 'Your SALTED applies +1 extra stack.' },
  { id: 'gale-feather', name: 'Gale Feather', icon: '🪶', text: 'The first card you play each turn costs 0.' },
  { id: 'iron-anchor', name: 'Iron Anchor', icon: '⚓', text: '+12 Max HP. Heal 12 now.' },
  { id: 'pearl-compass', name: 'Pearl Compass', icon: '🧭', text: 'Gain 25% more gold from battles.' },
  { id: 'fog-bell', name: 'Pocket Fog Bell', icon: '🔔', text: 'Enemies start each battle with 1 GUSTED.' },
  { id: 'oil-flask', name: 'Endless Oil Flask', icon: '🛢️', text: 'Every 3rd card you play each turn gains 1 Energy (SURGE engine).' },
  { id: 'coral-crown', name: 'Coral Crown', icon: '👑', text: 'CHAIN bonuses deal +2 damage.' },
  { id: 'drowned-coin', name: 'Drowned Coin', icon: '🪙', text: 'Heal 4 HP after every battle.' },
  { id: 'ward-stone', name: 'Ward Stone', icon: '🪨', text: 'Gain 3 Block whenever you play a WARD card.' },
];
export const RELIC_BY_ID = Object.fromEntries(RELICS.map((r) => [r.id, r]));
