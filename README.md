# entry-botarena199-20261222

[![make.fun · u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b](https://make.fun/badge/u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b.svg)](https://make.fun/bounty/u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b?utm_source=github&utm_medium=readme&utm_campaign=u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b)
[![rank](https://make.fun/badge/u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b/kongfuchongerhao/entry-botarena199-20261222/rank.svg)](https://make.fun/bounty/u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b)
[![reward](https://make.fun/badge/u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b/kongfuchongerhao/entry-botarena199-20261222/reward.svg)](https://make.fun/bounty/u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b?utm_source=github&utm_medium=readme&utm_campaign=u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b)

**BOTARENA — sealed bids, swapped seats, every loss replayable move by move ·
30 orders × 2 legs, 6 deterministic bots, round-robin league, version diff**

A replayable duel arena for autonomous bots, built for the make.fun
"Build BotArena" bounty. Two bots fight over 30 delivery orders with hidden
integer bids; the same sequence is then played again with seats swapped.

## Rules implemented (exactly as briefed)

- 30 orders per sequence; each needs 1–5 capacity units, ceiling 8–28 points.
- Each bot starts each playing with 24 capacity units; cost is 3 points/unit.
- A bid is valid only above cost, not above the ceiling, with capacity left.
- Lowest valid bid wins; equal bids go to **seat A** (fixed priority, shown
  in the arena as `A ★tie`). No valid bid → the order goes to nobody.
- Winner spends the capacity and earns its own bid minus cost.
- The sequence is played twice with seats swapped; higher total wins,
  equal totals draw.

## Screens

1. **Arena** — pick bot A, bot B and a seed; play/pause/step both ways with
   sealed bids revealed, capacity, running score and the order queue.
2. **Replay** — open any duel by seed, step all 60 orders, each with a
   verdict line explaining why it was won or lost. Seed + log hash on top.
3. **League** — round-robin of all 6 bots (each pair, both seat orders,
   seeds 11/23/37): W/D/L, league points (3/1/0), average score.
4. **Version diff** — version X vs Y against the same three opponents on
   the same five seeds, with every order whose result changed listed.
5. **Developer** — the bot interface and JSON export/import of a full duel
   log; import re-verifies the log hash, so an edited log is caught.

Built-in bots: SPRINT (volume), MARGE (margin), TAKTIK v1 / v2 (adaptive;
v2 reads opponent capacity), SCHILD (hoard and pounce), ZUFALL-FIX
(seeded pseudo-random). All deterministic.

## Determinism

Same seed + same two bots = byte-identical duel log, every run, every
browser (mulberry32 PRNG, no clock, no network). The replay screen shows
the seed and an FNV-1a hash of the canonical log.

## Open it

Static files, no build step, no network. Serve the folder and open the app:

```
python3 -m http.server 8080 --directory game
# then http://localhost:8080
```

`main.ts` (Node 22) is the make.fun entrypoint: it copies `game/` and
`screenshots/` to `/output` (`MAKEFUN_OUTPUT_DIR` locally) and writes
`dossier.json` with the vendored make.fun game library.

## Add a bot

A bot is one function in `game/src/bots.js`:

```js
export const myBot = {
  id: 'my-bot', name: 'MY BOT', color: '#ffd166', blurb: '...',
  bid(view) {
    // view: { order {size, ceiling, cost}, ordersLeft, capacityLeft,
    //         score, opponentCapacity, opponentScore, cost, rng }
    // Return an integer bid, or null to pass.
    return view.cost + 2;
  },
};
```

Push it into `BOTS` and it joins the arena, league and version diff at once.

MIT licensed; see LICENSE. No network requests, no tracking, no external
fonts or scripts.
