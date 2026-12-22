// BotArena shell: arena, replay, league, version diff, developer screens.

import { runDuel, exportLogJson, importLogJson, ORDERS_PER_SEQUENCE, START_CAPACITY } from './engine.js';
import { BOTS, botById, runLeague, compareVersions } from './bots.js';
import { drawArena } from './arena.js';

const $ = (sel) => document.querySelector(sel);
const state = {
  screen: 'arena', seed: 2026, botX: 'taktik-v2', botY: 'sprint',
  log: null, step: 0, playing: false, timer: null,
  replaySeed: 2026, replayStep: 0,
  cmpX: 'taktik-v1', cmpY: 'taktik-v2',
};
const FOOT = '30 orders × 2 legs (seats swapped) · 24 capacity each leg · cost 3/unit · '
  + 'lowest valid bid wins · tie → seat A · 6 built-in bots · league 15 pairs × 3 seeds · '
  + 'version diff vs 3 opponents × 5 seeds · same seed + bots = same log, always';
$('#footline').textContent = FOOT;

function newDuel() {
  state.log = runDuel(state.seed, botById(state.botX), botById(state.botY));
  state.step = 0; state.playing = false;
  $('#seedHash').textContent = 'seed ' + state.seed + ' · #' + state.log.hash;
}
const rows = () => [...state.log.leg1, ...state.log.leg2];
const seatBots = (leg) => leg === 1
  ? [botById(state.log.botX), botById(state.log.botY)]
  : [botById(state.log.botY), botById(state.log.botX)];

function botCard(bot, seat, cap, score, row, side) {
  const bid = side === 'A' ? row?.bidA : row?.bidB;
  const verdict = side === 'A' ? row?.verdictA : row?.verdictB;
  const won = row && row.winner === side;
  return `<div class="card"><h2 style="color:${bot.color}">${bot.name}</h2>
    <div class="blurb">seat ${seat} · ${bot.blurb}</div>
    <div class="score mono">${score}<small style="font-size:16px;color:#c98f5f"> pts</small></div>
    <div class="mono" style="font-size:13px">capacity ${cap} / ${START_CAPACITY} units</div>
    <div class="bar"><i style="width:${cap / START_CAPACITY * 100}%;background:${bot.color}"></i></div>
    <div class="bidcard ${won ? 'won' : ''}"><div class="lab mono">SEALED BID</div>
      <div class="bid mono" style="color:${bot.color}">${!row ? '—' : bid === null || bid === undefined ? 'PASS' : bid}</div>
      <div class="mono" style="font-size:12.5px">${row ? verdict + (won ? ' · WON +' + row.earned : '') : 'waiting'}</div></div></div>`;
}

function queueStrip(step) {
  return '<div class="queue">' + rows().map((r, i) => {
    const cls = i < step ? 'done-' + (r.winner ? r.winner.toLowerCase() : 'none')
      : i === step ? 'now' : '';
    return `<i class="${cls}" title="leg ${r.leg} order ${r.index + 1}">${r.size}u</i>`;
  }).join('') + '</div>';
}

function logLines(step) {
  const out = [];
  rows().slice(0, step).slice(-7).forEach((r) => {
    const [a, b] = seatBots(r.leg);
    const win = r.winner ? (r.winner === 'A' ? a : b).name + ' +' + r.earned : 'nobody';
    out.push(`<div><span class="dim">L${r.leg} #${String(r.index + 1).padStart(2, '0')}</span> `
      + `${r.size}u ≤${r.ceiling} · ${a.name} ${r.bidA ?? 'pass'} vs ${b.name} ${r.bidB ?? 'pass'} `
      + `→ <span class="win">${win}</span> <span class="dim">(${r.scoreA}–${r.scoreB})</span></div>`);
  });
  return out.join('') || '<div class="dim">press play or step: bids stay sealed until both are in</div>';
}

function renderArena() {
  const step = state.step, all = rows();
  const row = step > 0 ? all[step - 1] : null;
  const cur = all[Math.min(step, all.length - 1)];
  const leg = cur.leg;
  const [a, b] = seatBots(leg);
  const capA = row && row.leg === leg ? row.capA : START_CAPACITY;
  const capB = row && row.leg === leg ? row.capB : START_CAPACITY;
  const legScore = (side) => all.slice(0, step).filter((r) => r.leg === leg)
    .reduce((s, r) => s + (r.winner === side ? r.earned : 0), 0);
  const done = step >= all.length;
  const opts = (sel) => BOTS.map((x) =>
    `<option value="${x.id}" ${x.id === sel ? 'selected' : ''}>${x.name}</option>`).join('');
  $('#screen').innerHTML = `
  <div class="grid">
    ${botCard(a, 'A ★tie', capA, legScore('A'), row && row.leg === leg ? row : null, 'A')}
    <div><canvas id="cv" width="680" height="320"></canvas>
      <div class="orderline mono"><span>LEG ${leg}/2 · ORDER <b>${Math.min(cur.index + 1, 30)}/30</b></span>
      <span>${cur.size} units · ceiling <b>${cur.ceiling}</b> · cost ${cur.cost}</span>
      <span>running <b>${all.slice(0, step).reduce((s, r) => s + ((r.leg === 1 ? r.winner === 'A' : r.winner === 'B') ? r.earned : 0), 0)}</b>–<b>${all.slice(0, step).reduce((s, r) => s + ((r.leg === 1 ? r.winner === 'B' : r.winner === 'A') ? r.earned : 0), 0)}</b></span></div>
      ${queueStrip(step)}
      ${done ? `<div class="verdict">${state.log.winner === 'draw' ? 'DRAW'
        : botById(state.log.winner).name + ' TAKES THE DUEL'} · ${state.log.totalX}–${state.log.totalY}
        · seed ${state.seed} · log #${state.log.hash} — open REPLAY to step it back</div>` : ''}
    </div>
    ${botCard(b, 'B', capB, legScore('B'), row && row.leg === leg ? row : null, 'B')}
  </div>
  <div class="bottom">
    <div class="card log">${logLines(step)}</div>
    <div class="card ctl"><span class="lab">DUEL SETUP · BOT X / BOT Y / SEED</span>
      <select id="selX">${opts(state.botX)}</select><select id="selY">${opts(state.botY)}</select>
      <input id="seedIn" type="number" value="${state.seed}" style="width:90px">
      <button id="btnNew">NEW DUEL</button>
      <span class="lab">PLAYBACK</span>
      <button id="btnBack">⏮ STEP</button><button id="btnPlay">${state.playing ? '⏸ PAUSE' : '▶ PLAY'}</button>
      <button id="btnStep">STEP ⏭</button><button id="btnEnd">⏩ END</button>
    </div>
  </div>`;
  const ctx = $('#cv').getContext('2d');
  drawArena(ctx, 680, 320, {
    colorA: a.color, colorB: b.color, nameA: a.name, nameB: b.name,
    orderSize: cur.size, ceiling: cur.ceiling, crateDrop: done ? 1 : 0.55,
    poseA: row?.winner === 'A' ? 'win' : row?.winner === 'B' ? 'lose' : 'idle',
    poseB: row?.winner === 'B' ? 'win' : row?.winner === 'A' ? 'lose' : 'idle',
    flash: row?.winner ? (row.winner === 'A' ? a.color : b.color) : null,
  });
  $('#btnStep').onclick = () => { state.step = Math.min(all.length, step + 1); render(); };
  $('#btnBack').onclick = () => { state.step = Math.max(0, step - 1); render(); };
  $('#btnEnd').onclick = () => { state.step = all.length; render(); };
  $('#btnPlay').onclick = () => {
    state.playing = !state.playing;
    clearInterval(state.timer);
    if (state.playing) state.timer = setInterval(() => {
      if (state.step >= all.length) { state.playing = false; clearInterval(state.timer); }
      else state.step++;
      render();
    }, 650);
    render();
  };
  $('#btnNew').onclick = () => {
    state.botX = $('#selX').value; state.botY = $('#selY').value;
    state.seed = Number($('#seedIn').value) || 1;
    newDuel(); render();
  };
}

function renderReplay() {
  const log = runDuel(state.replaySeed, botById(state.botX), botById(state.botY));
  const all = [...log.leg1, ...log.leg2];
  const step = Math.min(state.replayStep, all.length);
  const row = step > 0 ? all[step - 1] : null;
  $('#seedHash').textContent = 'seed ' + state.replaySeed + ' · #' + log.hash;
  const why = !row ? 'step forward: every order explains itself'
    : row.winner === null
      ? `Order went to nobody: ${row.verdictA} / ${row.verdictB}. No valid bid, no winner.`
      : `${(row.winner === 'A' ? seatBots(row.leg)[0] : seatBots(row.leg)[1]).name} won: `
        + (row.bidA === row.bidB ? 'equal bids, seat A priority decides. '
          : 'lowest valid bid takes it. ')
        + `Paid ${row.winner === 'A' ? row.bidA : row.bidB}, cost ${row.cost}, `
        + `earned +${row.earned}, capacity now ${row.capA} vs ${row.capB}.`;
  $('#screen').innerHTML = `
  <div class="verdict mono" style="font-size:30px">REPLAY · SEED ${state.replaySeed} · LOG #${log.hash}
    <span style="font-size:16px">same seed + bots = this exact log, every run</span></div>
  <div class="grid">
    ${botCard(seatBots(row?.leg ?? 1)[0], 'A ★tie', row?.capA ?? START_CAPACITY, row?.scoreA ?? 0, row, 'A')}
    <div><canvas id="cv" width="680" height="320"></canvas>
      <div class="orderline mono"><span>STEP <b>${step}/60</b></span>
      <span>${row ? `leg ${row.leg} · order ${row.index + 1}/30 · ${row.size}u ≤${row.ceiling}` : 'duel loaded'}</span></div>
      ${queueStrip(step)}</div>
    ${botCard(seatBots(row?.leg ?? 1)[1], 'B', row?.capB ?? START_CAPACITY, row?.scoreB ?? 0, row, 'B')}
  </div>
  <div class="verdict">${why}</div>
  <div class="ctl"><span class="lab">OPEN BY SEED · ${botById(state.botX).name} vs ${botById(state.botY).name}</span>
    <input id="repSeed" type="number" value="${state.replaySeed}" style="width:90px">
    <button id="repOpen">OPEN</button><button id="repBack">⏮</button>
    <button id="repStep">STEP ⏭</button><button id="repEnd">⏩ END</button></div>`;
  const [a, b] = seatBots(row?.leg ?? 1);
  drawArena($("#cv").getContext("2d"), 680, 320, {
    colorA: a.color, colorB: b.color, nameA: a.name, nameB: b.name,
    orderSize: row?.size ?? 3, ceiling: row?.ceiling ?? 20, crateDrop: 0.8,
    poseA: row?.winner === 'A' ? 'win' : row?.winner === 'B' ? 'lose' : 'idle',
    poseB: row?.winner === 'B' ? 'win' : row?.winner === 'A' ? 'lose' : 'idle',
    flash: row?.winner ? (row.winner === 'A' ? a.color : b.color) : null,
  });
  $('#repOpen').onclick = () => { state.replaySeed = Number($('#repSeed').value) || 1; state.replayStep = 0; render(); };
  $('#repStep').onclick = () => { state.replayStep = Math.min(60, step + 1); render(); };
  $('#repBack').onclick = () => { state.replayStep = Math.max(0, step - 1); render(); };
  $('#repEnd').onclick = () => { state.replayStep = 60; render(); };
}

function renderLeague() {
  const { rows: table } = runLeague(runDuel);
  $('#screen').innerHTML = `
  <div class="verdict">ROUND-ROBIN LEAGUE · every pair, both seat orders, seeds 11/23/37 · 3 pts win · 1 draw</div>
  <table><tr><th># BOT</th><th>W</th><th>D</th><th>L</th><th>LEAGUE PTS</th><th>AVG SCORE</th><th>DUELS</th></tr>
  ${table.map((r, i) => `<tr><td style="color:${r.color}">${i + 1}. ${r.name}</td>
    <td>${r.w}</td><td>${r.d}</td><td>${r.l}</td><td><b>${r.points}</b></td>
    <td>${r.avg.toFixed(1)}</td><td>${r.duels}</td></tr>`).join('')}</table>
  <div class="verdict" style="font-size:16px">Deterministic table: fixed seeds, no clock, no network.
    Change a bot, re-run, and the diff is the bot — never the dice.</div>`;
}

function renderCompare() {
  const opponents = ['sprint', 'marge', 'schild'].map(botById);
  const cmp = compareVersions(runDuel, botById(state.cmpX), botById(state.cmpY), opponents);
  const opts = (sel) => BOTS.map((x) =>
    `<option value="${x.id}" ${x.id === sel ? 'selected' : ''}>${x.name}</option>`).join('');
  $('#screen').innerHTML = `
  <div class="verdict">VERSION DIFF · ${botById(state.cmpX).name} → ${botById(state.cmpY).name}
    vs SPRINT / MARGE / SCHILD · seeds ${cmp.seeds.join('/')} ·
    total ${cmp.totalX} → ${cmp.totalY} (${cmp.totalY - cmp.totalX >= 0 ? '+' : ''}${cmp.totalY - cmp.totalX})</div>
  <table><tr><th>OPPONENT</th><th>${botById(state.cmpX).name}</th><th>${botById(state.cmpY).name}</th><th>DIFF</th></tr>
  ${cmp.perOpponent.map((r) => `<tr><td style="color:${r.color}">${r.opponent}</td>
    <td>${r.sx}</td><td>${r.sy}</td><td><b>${r.diff >= 0 ? '+' : ''}${r.diff}</b></td></tr>`).join('')}</table>
  <div class="card" style="margin-top:12px"><div class="lab mono">ORDERS WHERE THE RESULT CHANGED (${cmp.changed.length})</div>
  <div class="log" style="height:190px">${cmp.changed.slice(0, 11).map((c) =>
    `<div><span class="dim">vs ${c.opponent} seed ${c.seed} L${c.leg} #${c.index + 1}</span> `
    + `${c.size}u ≤${c.ceiling} · was ${c.before} → now <span class="win">${c.after}</span></div>`).join('')}
  </div></div>
  <div class="ctl" style="margin-top:10px"><span class="lab">COMPARE VERSIONS</span>
    <select id="cmpX">${opts(state.cmpX)}</select><select id="cmpY">${opts(state.cmpY)}</select>
    <button id="cmpGo">RUN DIFF</button></div>`;
  $('#cmpGo').onclick = () => { state.cmpX = $('#cmpX').value; state.cmpY = $('#cmpY').value; render(); };
}

function renderDev() {
  $('#screen').innerHTML = `
  <div class="grid" style="grid-template-columns:1fr 1fr">
    <div class="card"><h2 style="color:#ffd166">BOT INTERFACE</h2>
    <pre>// A bot is one function. It sees only what
// the rules allow: the order, both capacities,
// both scores, orders left, and a seeded rng.
export const myBot = {
  id: 'my-bot', name: 'MY BOT',
  bid(view) {
    // view.order { size, ceiling, cost }
    // view.capacityLeft, view.opponentCapacity
    // view.score, view.opponentScore
    // view.ordersLeft, view.rng()
    // Return an integer bid, or null to pass.
    // Valid: cost &lt; bid &lt;= ceiling,
    // capacityLeft &gt;= order.size.
    return view.cost + 2;
  },
};
// Drop it into src/bots.js BOTS and it joins
// the arena, league and version diff at once.</pre></div>
    <div class="card"><h2 style="color:#7fe0c3">DUEL LOG · JSON</h2>
    <div class="mono" style="font-size:13px;margin:6px 0">seed ${state.seed} · hash #${state.log.hash}
      · export, edit a bid, re-import: the hash catches it.</div>
    <textarea id="logText">${exportLogJson(state.log)}</textarea>
    <div class="ctl" style="margin-top:8px">
      <button id="btnExport">EXPORT CURRENT DUEL</button>
      <button id="btnImport">IMPORT + VERIFY HASH</button>
      <span id="importMsg" class="mono"></span></div></div>
  </div>`;
  $('#btnExport').onclick = () => { $('#logText').value = exportLogJson(state.log); };
  $('#btnImport').onclick = () => {
    try {
      const { log, hashOk } = importLogJson($('#logText').value);
      $('#importMsg').textContent = hashOk
        ? '✓ hash #' + log.hash + ' verified · ' + log.botX + ' vs ' + log.botY
        : '✗ HASH MISMATCH — log was edited';
      $('#importMsg').style.color = hashOk ? '#7fe0c3' : '#ff7a59';
    } catch (e) { $('#importMsg').textContent = '✗ ' + e.message; }
  };
}

function render() {
  document.querySelectorAll('#tabs button').forEach((b) =>
    b.classList.toggle('on', b.dataset.screen === state.screen));
  ({ arena: renderArena, replay: renderReplay, league: renderLeague,
     compare: renderCompare, dev: renderDev })[state.screen]();
}
document.querySelectorAll('#tabs button').forEach((b) =>
  b.onclick = () => { state.screen = b.dataset.screen; render(); });

// Screenshot staging: walk the real engine to a peak moment per shot.
const q = new URLSearchParams(location.search);
if (window.__SHOT) q.set('shot', window.__SHOT);
newDuel();
if (q.get('shot') === '1') { state.step = 20; }
if (q.get('shot') === '2') { state.screen = 'replay'; state.replayStep = 43; }
if (q.get('shot') === '3') { state.screen = 'league'; }
if (q.get('shot') === '4') { state.screen = 'compare'; }
render();
