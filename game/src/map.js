// map.js — branching node map for one act: rows of rooms, edges to the row
// above, one boss at the top. Node kinds: battle, elite, rest, shop, event, boss.
export const NODE_INFO = {
  battle: { icon: '⚔️', label: 'Battle' },
  elite: { icon: '💀', label: 'Elite' },
  rest: { icon: '🔥', label: 'Rest' },
  shop: { icon: '🛒', label: 'Shop' },
  event: { icon: '❓', label: 'Event' },
  boss: { icon: '👑', label: 'BOSS' },
  start: { icon: '🗼', label: 'Lighthouse' },
};
export function generateActMap(rng, act) {
  const rows = 6;
  const nodes = [];
  let id = 0;
  const mk = (row, col, kind) => { const n = { id: id++, row, col, kind, next: [], done: false }; nodes.push(n); return n; };
  const start = mk(-1, 1, 'start');
  const grid = [];
  for (let r = 0; r < rows; r++) {
    const count = r === 0 ? 3 : rng.int(2, 3);
    const cols = count === 3 ? [0, 1, 2] : (rng.chance(0.5) ? [0, 2] : [0, 1].map((c) => c + (rng.chance(0.5) ? 0 : 1)));
    const rowNodes = [...new Set(cols)].map((col) => {
      let kind = 'battle';
      const roll = rng.next();
      if (r >= 2 && roll < 0.16) kind = 'elite';
      else if (roll < 0.30) kind = 'event';
      else if (roll < 0.42) kind = 'shop';
      else if (r >= 3 && roll < 0.56) kind = 'rest';
      if (r === rows - 1) kind = rng.chance(0.6) ? 'rest' : 'shop';
      return mk(r, col, kind);
    });
    grid.push(rowNodes);
  }
  const boss = mk(rows, 1, 'boss');
  const link = (fromRow, toRow) => {
    for (const a of fromRow) {
      const sorted = [...toRow].sort((x, y) => Math.abs(x.col - a.col) - Math.abs(y.col - a.col));
      a.next.push(sorted[0].id);
      if (sorted[1] && rng.chance(0.55)) a.next.push(sorted[1].id);
    }
    for (const b of toRow) {
      if (!fromRow.some((a) => a.next.includes(b.id))) {
        const nearest = [...fromRow].sort((x, y) => Math.abs(x.col - b.col) - Math.abs(y.col - b.col))[0];
        nearest.next.push(b.id);
      }
    }
  };
  link([start], grid[0]);
  for (let r = 0; r < rows - 1; r++) link(grid[r], grid[r + 1]);
  link(grid[rows - 1], [boss]);
  return { act, nodes, startId: start.id, bossId: boss.id, rows };
}
export function nodeById(map, id) { return map.nodes.find((n) => n.id === id); }
export function reachableFrom(map, currentId) {
  const cur = nodeById(map, currentId);
  return cur ? cur.next : [];
}
