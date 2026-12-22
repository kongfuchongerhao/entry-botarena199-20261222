// Built-in deterministic bots. A bot is { id, name, blurb, color, bid(view) }
// where view = { order, ordersLeft, capacityLeft, score, opponentCapacity,
// opponentScore, cost, rng } and bid returns an integer bid or null to pass.
// See the developer page in the arena for the full interface contract.

const clampBid = (bid, view) => {
  if (view.capacityLeft < view.order.size) return null;
  const b = Math.round(bid);
  if (b <= view.cost || b > view.order.ceiling) return null;
  return b;
};

export const BOTS = [
  {
    id: 'sprint', name: 'SPRINT', color: '#ffb347',
    blurb: 'Bids cost+1 or +2 to win volume before capacity runs dry.',
    bid(view) {
      const room = view.order.ceiling - view.cost;
      if (room < 1) return null;
      return clampBid(view.cost + (view.order.size >= 4 ? 2 : 1), view);
    },
  },
  {
    id: 'marge', name: 'MARGE', color: '#7fe0c3',
    blurb: 'Bids for margin: ceiling minus a point, skips thin orders.',
    bid(view) {
      if (view.order.ceiling - view.cost < 6) return null;
      return clampBid(view.order.ceiling - 1, view);
    },
  },
  {
    id: 'taktik-v1', name: 'TAKTIK v1', color: '#ff7a59',
    blurb: 'Adapts to capacity and orders left; first shipped version.',
    bid(view) {
      const pressure = view.capacityLeft / Math.max(1, view.ordersLeft);
      const room = view.order.ceiling - view.cost;
      if (room < 2) return null;
      const share = pressure > 1.2 ? 0.25 : pressure > 0.7 ? 0.45 : 0.7;
      return clampBid(view.cost + Math.max(1, Math.round(room * share)), view);
    },
  },
  {
    id: 'taktik-v2', name: 'TAKTIK v2', color: '#ffd166',
    blurb: 'v2: reads opponent capacity, dumps late, guards big orders.',
    bid(view) {
      const room = view.order.ceiling - view.cost;
      if (room < 2) return null;
      const late = view.ordersLeft <= 6;
      const oppDry = view.opponentCapacity < view.order.size;
      if (oppDry) return clampBid(view.order.ceiling, view); // unopposed: take it all
      if (late && view.capacityLeft >= view.order.size * 2) {
        return clampBid(view.cost + 1, view); // spend it or lose it
      }
      const pressure = view.capacityLeft / Math.max(1, view.ordersLeft);
      const share = pressure > 1.2 ? 0.18 : pressure > 0.7 ? 0.38 : 0.62;
      const guard = view.order.size >= 4 ? 1 : 0;
      return clampBid(view.cost + Math.max(1, Math.round(room * share)) + guard, view);
    },
  },
  {
    id: 'schild', name: 'SCHILD', color: '#8ecae6',
    blurb: 'Hoards capacity for fat orders, pounces when ceiling is rich.',
    bid(view) {
      const room = view.order.ceiling - view.cost;
      if (room < 4 && view.ordersLeft > 8) return null;
      if (room < 1) return null;
      return clampBid(view.cost + Math.ceil(room * 0.55), view);
    },
  },
  {
    id: 'zufall-fix', name: 'ZUFALL-FIX', color: '#e07be0',
    blurb: 'Seeded pseudo-random bids: same seed, same chaos, every time.',
    bid(view) {
      const room = view.order.ceiling - view.cost;
      if (room < 1 || view.rng() < 0.18) return null;
      return clampBid(view.cost + 1 + Math.floor(view.rng() * room), view);
    },
  },
];

export const botById = (id) => BOTS.find((b) => b.id === id) || BOTS[0];

// Round-robin league: every pair duels once (both seat orders inside the
// duel), 3 points a win, 1 a draw. Fixed seed set, so the table is stable.
export function runLeague(runDuel, seeds = [11, 23, 37]) {
  const table = new Map(BOTS.map((b) => [b.id, {
    id: b.id, name: b.name, color: b.color,
    w: 0, d: 0, l: 0, points: 0, scoreSum: 0, duels: 0,
  }]));
  const duels = [];
  for (let i = 0; i < BOTS.length; i++) {
    for (let j = i + 1; j < BOTS.length; j++) {
      for (const seed of seeds) {
        const log = runDuel(seed, BOTS[i], BOTS[j]);
        duels.push(log);
        const a = table.get(BOTS[i].id), b = table.get(BOTS[j].id);
        a.duels++; b.duels++;
        a.scoreSum += log.totalX; b.scoreSum += log.totalY;
        if (log.winner === 'draw') { a.d++; b.d++; a.points++; b.points++; }
        else if (log.winner === BOTS[i].id) { a.w++; b.l++; a.points += 3; }
        else { b.w++; a.l++; b.points += 3; }
      }
    }
  }
  const rows = [...table.values()]
    .map((r) => ({ ...r, avg: r.scoreSum / r.duels }))
    .sort((x, y) => y.points - x.points || y.avg - x.avg);
  return { rows, duels };
}

// Version comparison: X and Y face the same opponents on the same seeds;
// list every order whose winner or earnings changed between the two runs.
export function compareVersions(runDuel, botX, botY, opponents, seeds = [7, 19, 42, 101, 2026]) {
  const perOpponent = [];
  const changed = [];
  let totalX = 0, totalY = 0, winsX = 0, winsY = 0, draws = 0;
  for (const opp of opponents) {
    let sx = 0, sy = 0;
    for (const seed of seeds) {
      const lx = runDuel(seed, botX, opp);
      const ly = runDuel(seed, botY, opp);
      sx += lx.totalX; sy += ly.totalX;
      for (const leg of ['leg1', 'leg2']) {
        lx[leg].forEach((row, k) => {
          const other = ly[leg][k];
          const winX = leg === 'leg1' ? row.winner : flip(row.winner);
          const winY = leg === 'leg1' ? other.winner : flip(other.winner);
          if (winX !== winY || row.earned !== other.earned) {
            changed.push({
              opponent: opp.name, seed, leg: leg === 'leg1' ? 1 : 2,
              index: row.index, size: row.size, ceiling: row.ceiling,
              before: describe(row, leg), after: describe(other, leg),
            });
          }
        });
      }
    }
    perOpponent.push({ opponent: opp.name, color: opp.color, sx, sy, diff: sy - sx });
    totalX += sx; totalY += sy;
    if (sy > sx) winsY++; else if (sx > sy) winsX++; else draws++;
  }
  return { perOpponent, changed, totalX, totalY, winsX, winsY, draws, seeds };
}

const flip = (w) => (w === 'A' ? 'B' : w === 'B' ? 'A' : null);
const describe = (row, leg) => {
  const mine = leg === 'leg1' ? row.bidA : row.bidB;
  const won = leg === 'leg1' ? row.winner === 'A' : row.winner === 'B';
  return (mine === null ? 'pass' : 'bid ' + mine) + (won ? ' won +' + row.earned : ' lost');
};
