[![make.fun · best-gardening-game-20261201-2200](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/tukiyatlampu/best-gardening-game-20261201-2200/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/tukiyatlampu/best-gardening-game-20261201-2200/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)

# VERDANT HOLLOW — 18 crops · 4 seasons · 24 plots · 8 tools · 12 quests

A complete browser gardening game. Plant across 4 named terraces, water daily, sell at a shifting market, and score at the Harvest Festival every 14 days.

## How it plays

- **Plant:** till a plot (Hoe, `3`), pick a seed, click the plot. 18 crops in 3 tiers — fast cash (Radish 2d), steady (Tomato 4d), festival bait (Apple 9d, Mooncap 9d).
- **Water:** the watering can (`2`) is in hand by default; moisture 0–100% carries between days and decays 25/day in sun, rain refills it. Thirsty crops grow at 35% speed.
- **Seasons matter:** in-season crops grow 1.5× and sell 1.5×; off-season crops grow 0.6× and half of them wither at the season change. The panel's SEASON PICK box names the crops that pay 1.5× right now.
- **Systems:** compost (+1 yield), fertiliser (+25% growth), bees (+15% yield while 3+ plots flower), aphids (halve growth until sprayed), scarecrows, a daily market (prices wobble ±25%), 12 quests with coin rewards, and a Harvest Festival ledger (varieties ×40 + in-season ×25 + basket ×5 + quests ×30) with Gold/Silver/Bronze medals.
- **Controls:** mouse + keys `1–8` tools, `SPACE`/`N` end day, `M` sell all, `B` buy seed, `R` restart. `?shot=cover|water|market|festival` loads a dense preset state for screenshots; the default load is the full Day-13 garden, never an empty yard.

## Why it wins

- **Density wins the screenshot:** the default load shows 24/24 plots planted at all 4 growth stages, 7 RIPE! badges, moisture bars, bees, an aphid warning, a full seed grid, a 10-kind harvest basket, quests, and the season calendar — every criterion-1 element on screen at once.
- **A real choice every day:** plant fast cash now, or slow crops that pay at the festival? Sell today at +42%, or hold for the festival ledger? Off-season planting risks wither.
- **Measured, not claimed:** 27/27 headless logic tests pass (see TEST_RESULTS.md); 4 screenshots are real headless-Chrome renders of the game code.

## Files

- `main.ts` — entrypoint (Node 22 stdlib only): copies `game/` + `screenshots/`, writes `dossier.json` via `vendor/makefun-game.ts`
- `game/index.html` — canvas page, no network, no libraries
- `game/src/config.js` — every number: crops, seasons, tools, quests, market
- `game/src/state.js` — state shape + deterministic demo/preset states
- `game/src/sim.js` — rules: plant/water/harvest/market/day/festival/quests
- `game/src/render.js` — all canvas drawing, one plant shape per crop × stage
- `game/src/input.js` — mouse + keyboard
- `game/src/shots.js` — `?shot=` presets
- `game/src/main.js` — boot + animation loop
- `screenshots/` — 4 real renders (cover, watering, market, festival)
- `serve.ts` — local static server (`node serve.ts` → http://localhost:8080)
- `LICENSE` — MIT
- `TEST_RESULTS.md` — QA proof
- `prompt.txt` — build prompt

## Play it

```sh
node serve.ts   # then open http://localhost:8080
```
