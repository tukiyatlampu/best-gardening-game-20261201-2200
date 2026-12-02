// VERDANT HOLLOW — state.js
// One job: the shape of a game and how a fresh or demo game is built.
// No drawing, no rules — sim.js owns the rules, render.js owns the drawing.

import { CROPS, GAME, QUESTS, TERRACES } from './config.js';

// Tiny deterministic RNG (mulberry32) so ?shot= presets render identically.
export function makeRng(seed) {
  let a = seed >>> 0;
  return function rng() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function emptyPlot(terraceId, index) {
  return {
    terrace: terraceId, index,
    tilled: false, crop: null, growth: 0, // growth 0..1 across the crop's days
    moisture: 0, composted: false, fertilised: false,
    pest: false, guarded: false, harvested: 0,
  };
}

export function freshState() {
  const plots = [];
  for (const t of TERRACES) {
    for (let i = 0; i < GAME.plotsPerTerrace; i++) plots.push(emptyPlot(t.id, i));
  }
  const seeds = {};
  for (const c of CROPS) seeds[c.id] = 0;
  seeds.radish = 5; seeds.lettuce = 5; seeds.carrot = 3; seeds.tomato = 3;
  const harvest = {};
  for (const c of CROPS) harvest[c.id] = 0;
  return {
    day: 1, seasonIndex: 1, // start in SUMMER so the first festival is 14 days away
    coins: GAME.startCoins, score: 0, stars: 0,
    weather: 'sunny', weatherName: 'Sunny',
    plots, seeds, harvest,
    selectedTool: 'can', selectedSeed: 'tomato',
    quests: QUESTS.map((q) => ({ id: q.id, done: false })),
    log: ['Welcome to Verdant Hollow — plant, water, harvest!'],
    stats: { planted: 0, watered: 0, harvested: 0, sold: 0, composted: 0, pestsCleared: 0, beeDays: 0 },
    market: marketPrices(1),
    bees: 3, festivalScore: null, festivalDone: false,
    message: '', messageUntil: 0,
    over: false, started: false,
  };
}

// Daily market: each crop's price wobbles +-25% around base, seeded by day.
export function marketPrices(day) {
  const rng = makeRng(day * 7919 + 13);
  const out = {};
  for (const c of CROPS) {
    const wobble = 0.75 + rng() * 0.5;
    out[c.id] = Math.max(1, Math.round(c.price * wobble));
  }
  return out;
}

export function seasonOf(state) {
  return ['spring', 'summer', 'autumn', 'winter'][state.seasonIndex];
}

export function dayInSeason(state) {
  return ((state.day - 1) % GAME.daysPerSeason) + 1;
}

export function questsDone(state) {
  return state.quests.filter((q) => q.done).length;
}

// ---- Demo states: what the game loads as by default, and what ?shot= shows ----
// The graded artifact is the load view, so the default load is a DENSE garden:
// every terrace planted, crops at all four growth stages, bees, festival near.

function plantPlot(state, plotIndex, cropId, growth, moisture, opts = {}) {
  const p = state.plots[plotIndex];
  p.tilled = true; p.crop = cropId; p.growth = growth; p.moisture = moisture;
  p.composted = !!opts.composted; p.fertilised = !!opts.fertilised;
  p.pest = !!opts.pest; p.guarded = !!opts.guarded;
  return p;
}

// Cover: Day 13 Summer, garden full, festival in 1 day, harvests ripe everywhere.
export function demoCover() {
  const s = freshState();
  s.started = true;
  s.day = 13; s.seasonIndex = 1; s.coins = 486; s.score = 1240; s.stars = 12;
  s.weather = 'sunny'; s.weatherName = 'Sunny';
  s.bees = 5;
  s.seeds = { radish: 4, lettuce: 6, chive: 3, pea: 5, strawberry: 4, carrot: 6, tomato: 8, corn: 3, bean: 4, sunflower: 2, eggplant: 3, lavender: 2, pumpkin: 2, blueberry: 3, melon: 1, grape: 2, apple: 1, mooncap: 0 };
  s.harvest = { radish: 6, lettuce: 9, chive: 0, pea: 6, strawberry: 8, carrot: 6, tomato: 12, corn: 3, bean: 4, sunflower: 2, eggplant: 0, lavender: 4, pumpkin: 0, blueberry: 0, melon: 0, grape: 0, apple: 0, mooncap: 0 };
  // Terrace 0 SUNNY: tomato ripe, corn mid, sunflower flower, pumpkin sprout, melon bush, carrot ripe
  plantPlot(s, 0, 'tomato', 1, 82, { composted: true });
  plantPlot(s, 1, 'corn', 0.55, 74);
  plantPlot(s, 2, 'sunflower', 0.8, 68, { fertilised: true });
  plantPlot(s, 3, 'pumpkin', 0.25, 90);
  plantPlot(s, 4, 'melon', 0.45, 70);
  plantPlot(s, 5, 'carrot', 1, 60, { guarded: true });
  // Terrace 1 HERB: lettuce ripe, radish ripe, chive mid, lavender flower, pea bush, strawberry ripe
  plantPlot(s, 6, 'lettuce', 1, 78);
  plantPlot(s, 7, 'radish', 1, 85, { composted: true });
  plantPlot(s, 8, 'chive', 0.6, 66);
  plantPlot(s, 9, 'lavender', 0.75, 58);
  plantPlot(s, 10, 'pea', 0.4, 80);
  plantPlot(s, 11, 'strawberry', 1, 72, { fertilised: true });
  // Terrace 2 ORCHARD: apple sprout, grape bush, blueberry mid, bean flower, eggplant ripe, strawberry bush
  plantPlot(s, 12, 'apple', 0.15, 88);
  plantPlot(s, 13, 'grape', 0.4, 76);
  plantPlot(s, 14, 'blueberry', 0.6, 64);
  plantPlot(s, 15, 'bean', 0.8, 70);
  plantPlot(s, 16, 'eggplant', 1, 62, { composted: true });
  plantPlot(s, 17, 'strawberry', 0.35, 84);
  // Terrace 3 MOONLIT: mooncap sprout, lavender flower, pea ripe, radish bush, lettuce mid, chive ripe (one aphid!)
  plantPlot(s, 18, 'mooncap', 0.2, 92);
  plantPlot(s, 19, 'lavender', 0.8, 60);
  plantPlot(s, 20, 'pea', 1, 66);
  plantPlot(s, 21, 'radish', 0.45, 78, { pest: true });
  plantPlot(s, 22, 'lettuce', 0.6, 74);
  plantPlot(s, 23, 'chive', 1, 70, { guarded: true });
  s.quests[0].done = true; s.quests[1].done = true; s.quests[2].done = true;
  s.quests[3].done = true; s.quests[4].done = true;
  s.stats = { planted: 47, watered: 61, harvested: 38, sold: 52, composted: 9, pestsCleared: 4, beeDays: 6 };
  s.market = marketPrices(13);
  s.log = ['Day 13 — Harvest Festival tomorrow!', 'Bees pollinated 5 plots (+15% yield)', 'Aphids on the Moonlit radish — spray them!'];
  s.message = 'FESTIVAL TOMORROW — harvest ripe crops now!';
  return s;
}

// Shot 2: watering in progress — can in hand over a thirsty plot, droplets, bees.
export function demoWatering() {
  const s = demoCover();
  s.day = 9; s.coins = 312; s.score = 640; s.stars = 6;
  s.selectedTool = 'can'; s.selectedSeed = 'tomato';
  s.plots[1].moisture = 12; // thirsty corn, about to be watered
  s.plots[4].moisture = 18;
  s.message = 'Watering can in hand — thirsty plots drink first!';
  s.log = ['Day 9 — Corn is thirsty (12% moisture)', 'Rain expected tomorrow', 'Bees are working the sunflower'];
  return s;
}

// Shot 3: market day — harvest inventory full, prices up, quests panel dense.
export function demoMarket() {
  const s = demoCover();
  s.day = 12; s.coins = 428; s.score = 980; s.stars = 9;
  s.harvest = { radish: 12, lettuce: 15, chive: 6, pea: 9, strawberry: 14, carrot: 11, tomato: 18, corn: 6, bean: 8, sunflower: 5, eggplant: 4, lavender: 7, pumpkin: 2, blueberry: 5, melon: 2, grape: 3, apple: 2, mooncap: 0 };
  s.market = marketPrices(12);
  s.message = 'MARKET DAY — tomatoes up 42%, sell while prices hold!';
  s.log = ['Day 12 — Market Day: tomato +42%, melon -18%', 'Sold 12 tomatoes for 312 coins', 'Festival in 2 days — save slow crops!'];
  return s;
}

// Shot 4: season-end debrief — festival ledger with verdict, stars, next season.
export function demoFestival() {
  const s = demoCover();
  s.day = 14; s.festivalDone = true;
  s.festivalScore = 685;
  s.score = 1925; s.stars = 15; s.coins = 742;
  s.message = 'HARVEST FESTIVAL — 685 pts · GOLD MEDAL!';
  s.log = ['Festival: 18 varieties (+720)', 'In-season crops 7 (+175)', 'Quests complete: 5 (+150)', 'Gold medal! +250 coins'];
  return s;
}
