// BotArena duel engine: sealed-bid delivery orders, exactly as briefed.
// 30 orders per sequence, played twice with seats swapped. Each bot starts
// each playing with 24 capacity units. Cost is 3 points per capacity unit.
// A bid is valid only above cost, not above the ceiling, with capacity to
// cover the order. Lowest valid bid wins; equal bids go to seat A (fixed
// priority, shown in the arena). Winner spends capacity, earns bid - cost.
// An order with no valid bid goes to nobody. Fully deterministic per seed.

export const ORDERS_PER_SEQUENCE = 30;
export const START_CAPACITY = 24;
export const COST_PER_UNIT = 3;

// mulberry32: small deterministic PRNG, same stream in every browser.
export function seededRng(seed) {
  let a = seed >>> 0;
  return function next() {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// The 30 orders of a seed: size 1..5 units, ceiling 8..28 points. Some
// ceilings sit at or below cost on purpose: those orders can go unfilled.
export function ordersForSeed(seed) {
  const rng = seededRng(seed * 2654435761);
  const orders = [];
  for (let i = 0; i < ORDERS_PER_SEQUENCE; i++) {
    const size = 1 + Math.floor(rng() * 5);
    const ceiling = 8 + Math.floor(rng() * 21);
    orders.push({ index: i, size, ceiling, cost: size * COST_PER_UNIT });
  }
  return orders;
}

export function bidIsValid(bid, order, capacityLeft) {
  return Number.isInteger(bid) && bid > order.cost && bid <= order.ceiling
    && capacityLeft >= order.size;
}

// Why a bid did not count, for the replay screen's verdict line.
export function bidVerdict(bid, order, capacityLeft) {
  if (bid === null || bid === undefined) return 'passed';
  if (!Number.isInteger(bid)) return 'not an integer';
  if (capacityLeft < order.size) return 'not enough capacity';
  if (bid <= order.cost) return 'at or below cost ' + order.cost;
  if (bid > order.ceiling) return 'above ceiling ' + order.ceiling;
  return 'valid';
}

// One playing of the sequence: seatA bot vs seatB bot, fresh capacity.
function playLeg(orders, botA, botB, seed, leg) {
  const rngA = seededRng(seed ^ 0x9e3779b9 ^ (leg * 0x85ebca6b));
  const rngB = seededRng(seed ^ 0xc2b2ae35 ^ (leg * 0x27d4eb2f));
  const state = {
    capA: START_CAPACITY, capB: START_CAPACITY, scoreA: 0, scoreB: 0,
  };
  const rows = [];
  for (const order of orders) {
    const view = (cap, score, oppCap, oppScore, rng) => ({
      order, ordersLeft: ORDERS_PER_SEQUENCE - order.index,
      capacityLeft: cap, score, opponentCapacity: oppCap,
      opponentScore: oppScore, cost: order.cost, rng,
    });
    const bidA = botA.bid(view(state.capA, state.scoreA, state.capB, state.scoreB, rngA));
    const bidB = botB.bid(view(state.capB, state.scoreB, state.capA, state.scoreA, rngB));
    const okA = bidIsValid(bidA, order, state.capA);
    const okB = bidIsValid(bidB, order, state.capB);
    let winner = null;
    if (okA && okB) winner = bidA <= bidB ? 'A' : 'B'; // tie: seat A priority
    else if (okA) winner = 'A';
    else if (okB) winner = 'B';
    let earned = 0;
    if (winner === 'A') {
      earned = bidA - order.cost;
      state.capA -= order.size; state.scoreA += earned;
    } else if (winner === 'B') {
      earned = bidB - order.cost;
      state.capB -= order.size; state.scoreB += earned;
    }
    rows.push({
      leg, index: order.index, size: order.size, ceiling: order.ceiling,
      cost: order.cost, bidA: bidA ?? null, bidB: bidB ?? null,
      verdictA: bidVerdict(bidA, order, state.capA + (winner === 'A' ? order.size : 0)),
      verdictB: bidVerdict(bidB, order, state.capB + (winner === 'B' ? order.size : 0)),
      winner, earned,
      capA: state.capA, capB: state.capB,
      scoreA: state.scoreA, scoreB: state.scoreB,
    });
  }
  return { rows, scoreA: state.scoreA, scoreB: state.scoreB };
}

// A full duel: same sequence twice, seats swapped, totals decide.
export function runDuel(seed, botX, botY) {
  const orders = ordersForSeed(seed);
  const leg1 = playLeg(orders, botX, botY, seed, 1);
  const leg2 = playLeg(orders, botY, botX, seed, 2);
  const totalX = leg1.scoreA + leg2.scoreB;
  const totalY = leg1.scoreB + leg2.scoreA;
  const log = {
    app: 'botarena', version: 1, seed,
    botX: botX.id, botY: botY.id, seatPriority: 'A',
    orders, leg1: leg1.rows, leg2: leg2.rows,
    totalX, totalY,
    winner: totalX > totalY ? botX.id : totalY > totalX ? botY.id : 'draw',
  };
  log.hash = hashLog(log);
  return log;
}

// FNV-1a over the canonical log text: short, stable, shown on replay.
export function hashLog(log) {
  const { hash, ...rest } = log;
  const text = JSON.stringify(rest);
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(16).padStart(8, '0');
}

export function exportLogJson(log) {
  return JSON.stringify(log, null, 1);
}

// Import re-runs nothing: it verifies the hash, so a tampered log shows.
export function importLogJson(text) {
  const log = JSON.parse(text);
  if (log.app !== 'botarena') throw new Error('not a BotArena log');
  const ok = hashLog(log) === log.hash;
  return { log, hashOk: ok };
}
