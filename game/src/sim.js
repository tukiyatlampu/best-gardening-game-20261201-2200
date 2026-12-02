// VERDANT HOLLOW — sim.js
// One job: the rules. Planting, watering, growth, harvest, market, day advance,
// quests, festival scoring. Pure functions over state; render.js never mutates.

import { CROPS, FESTIVAL, GAME, QUESTS, SEASONS, WEATHER, cropById, seasonById } from './config.js';
import { dayInSeason, makeRng, marketPrices, seasonOf } from './state.js';

export function stageOf(plot) {
  if (!plot.crop) return 'empty';
  if (plot.growth >= 1) return 'ripe';
  if (plot.growth >= 0.66) return 'flower';
  if (plot.growth >= 0.33) return 'bush';
  return 'sprout';
}

export function isRipe(plot) { return plot.crop !== null && plot.growth >= 1; }

// Season affinity: in-season crops grow 1.5x and sell 1.5x; off-season grow 0.6x.
export function affinity(state, crop) {
  return crop.season === seasonOf(state) ? 1.5 : 0.6;
}

export function sellPrice(state, crop) {
  const base = state.market[crop.id] ?? crop.price;
  const aff = crop.season === seasonOf(state) ? 1.5 : 1;
  return Math.max(1, Math.round(base * aff));
}

export function plantable(state, plot, cropId) {
  if (!state.started) return { ok: false, why: 'Press ENTER to start the season' };
  if (plot.crop) return { ok: false, why: 'Plot already planted' };
  if (!plot.tilled) return { ok: false, why: 'Till the soil first (Hoe, key 3)' };
  if ((state.seeds[cropId] ?? 0) <= 0) return { ok: false, why: `No ${cropById(cropId).name} seeds — buy at market` };
  return { ok: true };
}

export function plant(state, plot, cropId) {
  const check = plantable(state, plot, cropId);
  if (!check.ok) { state.message = check.why; return false; }
  state.seeds[cropId]--;
  plot.crop = cropId; plot.growth = 0; plot.moisture = Math.max(plot.moisture, 40);
  state.stats.planted++;
  state.log.unshift(`Planted ${cropById(cropId).name} — ${cropById(cropId).days} days to ripe`);
  checkQuests(state);
  return true;
}

export function water(state, plot) {
  if (!plot.crop && !plot.tilled) { state.message = 'Nothing to water — till first'; return false; }
  plot.moisture = 100;
  state.stats.watered++;
  state.log.unshift(plot.crop ? `Watered ${cropById(plot.crop).name} (100% moisture)` : 'Watered bare soil');
  checkQuests(state);
  return true;
}

export function till(state, plot) {
  if (plot.crop) { state.message = 'Already planted — cannot till'; return false; }
  plot.tilled = true; plot.moisture = Math.max(plot.moisture, 30);
  state.log.unshift('Tilled a plot — ready to plant');
  return true;
}

export function harvest(state, plot) {
  if (!isRipe(plot)) {
    state.message = plot.crop ? `${cropById(plot.crop).name} is not ripe yet (${Math.round(plot.growth * 100)}%)` : 'Nothing to harvest here';
    return 0;
  }
  const crop = cropById(plot.crop);
  let n = crop.yield;
  if (plot.composted) n += 1;
  if (state.bees >= 3) n = Math.round(n * 1.15); // bees pollinate: +15% yield
  state.harvest[crop.id] += n;
  state.score += n * 10;
  state.stats.harvested += n;
  state.log.unshift(`Harvested ${n}x ${crop.name} (+${n * 10} pts)`);
  plot.crop = null; plot.growth = 0; plot.composted = false; plot.fertilised = false;
  plot.moisture = 40;
  checkQuests(state);
  return n;
}

export function applyTool(state, plot, toolId) {
  if (toolId === 'compost') {
    if (state.coins < 6) { state.message = 'Not enough coins for compost (6c)'; return false; }
    if (!plot.crop) { state.message = 'Compost needs a growing crop'; return false; }
    state.coins -= 6; plot.composted = true; state.stats.composted++;
    state.log.unshift('Compost fed the soil (+1 yield at harvest)');
  } else if (toolId === 'fert') {
    if (state.coins < 8) { state.message = 'Not enough coins for fertiliser (8c)'; return false; }
    if (!plot.crop) { state.message = 'Fertiliser needs a growing crop'; return false; }
    state.coins -= 8; plot.fertilised = true; plot.growth = Math.min(1, plot.growth + 0.25);
    state.log.unshift('Fertiliser boosted growth +25%');
  } else if (toolId === 'spray') {
    if (state.coins < 5) { state.message = 'Not enough coins for bug spray (5c)'; return false; }
    if (!plot.pest) { state.message = 'No aphids on this plot'; return false; }
    state.coins -= 5; plot.pest = false; state.stats.pestsCleared++;
    state.log.unshift('Aphids cleared — crop saved!');
  } else if (toolId === 'crow') {
    if (state.coins < 15) { state.message = 'Not enough coins for a scarecrow (15c)'; return false; }
    state.coins -= 15; plot.guarded = true;
    state.log.unshift('Scarecrow posted — birds keep away');
  }
  checkQuests(state);
  return true;
}

export function buySeeds(state, cropId, n = 1) {
  const crop = cropById(cropId);
  const cost = crop.seed * n;
  if (state.coins < cost) { state.message = `Need ${cost}c for ${n}x ${crop.name} seeds`; return false; }
  state.coins -= cost; state.seeds[cropId] += n;
  state.log.unshift(`Bought ${n}x ${crop.name} seeds (-${cost}c)`);
  return true;
}

export function sellCrop(state, cropId, n = 1) {
  const crop = cropById(cropId);
  if ((state.harvest[cropId] ?? 0) < n) { state.message = `No ${crop.name} in harvest basket`; return false; }
  const price = sellPrice(state, crop) * n;
  state.harvest[cropId] -= n; state.coins += price; state.score += price;
  state.stats.sold += n;
  state.log.unshift(`Sold ${n}x ${crop.name} for ${price}c`);
  checkQuests(state);
  return true;
}

export function sellAll(state) {
  let total = 0;
  for (const c of CROPS) {
    const n = state.harvest[c.id] ?? 0;
    if (n > 0) { total += sellPrice(state, c) * n; state.stats.sold += n; state.harvest[c.id] = 0; }
  }
  state.coins += total; state.score += total;
  state.log.unshift(total > 0 ? `Sold the whole basket for ${total}c` : 'Basket is empty — nothing to sell');
  checkQuests(state);
  return total;
}

// ---- Day advance: growth, moisture, weather, pests, season change, festival ----
export function endDay(state) {
  const rng = makeRng(state.day * 104729 + 7);
  // Pick tomorrow's weather.
  const bag = [];
  for (const w of WEATHER) for (let i = 0; i < w.weight; i++) bag.push(w);
  const w = bag[Math.floor(rng() * bag.length)];
  state.weather = w.id; state.weatherName = w.name;
  // Growth per plot.
  for (const p of state.plots) {
    if (!p.crop) { p.moisture = Math.max(0, Math.min(100, p.moisture + w.moisture * 0.4)); continue; }
    const crop = cropById(p.crop);
    const watered = p.moisture > 30;
    let rate = (watered ? 1 : 0.35) * affinity(state, crop);
    if (p.fertilised) rate *= 1.5;
    if (p.pest) rate *= 0.5;
    p.growth = Math.min(1, p.growth + rate / crop.days);
    p.moisture = Math.max(0, Math.min(100, p.moisture + w.moisture));
    if (p.pest) p.moisture = Math.max(0, p.moisture - 10);
  }
  // Aphids strike a random unguarded established crop (never before day 3).
  if (state.day >= 3 && rng() < 0.25) {
    const candidates = state.plots.filter((p) => p.crop && p.growth > 0.15 && !p.pest && !p.guarded);
    if (candidates.length > 0) {
      const victim = candidates[Math.floor(rng() * candidates.length)];
      victim.pest = true;
      state.log.unshift(`Aphids on the ${cropById(victim.crop).name}! Spray them (key 7)`);
    }
  }
  // Bees: happy while 3+ flowering plots exist.
  const flowering = state.plots.filter((p) => p.crop && p.growth >= 0.66).length;
  if (flowering >= 3) { state.stats.beeDays++; state.bees = Math.min(5, state.bees + 1); }
  else state.bees = Math.max(0, state.bees - 1);
  state.day++;
  state.market = marketPrices(state.day);
  // Season change every 7 days; off-season crops wither at the change.
  if (dayInSeason(state) === 1 && state.day > 1) {
    state.seasonIndex = (state.seasonIndex + 1) % 4;
    const season = seasonOf(state);
    let withered = 0;
    for (const p of state.plots) {
      if (p.crop && cropById(p.crop).season !== season && rng() < 0.5) {
        state.log.unshift(`${cropById(p.crop).name} withered in the ${seasonById(season).name} change`);
        p.crop = null; p.growth = 0; withered++;
      }
    }
    state.log.unshift(`Season changed — welcome to ${seasonById(season).name.toUpperCase()}${withered ? ` (${withered} off-season crops withered)` : ''}`);
  }
  // Festival on day 14, 28, ... (last day of every 2nd week).
  if (state.day % 14 === 0) runFestival(state);
  state.log.unshift(`Day ${state.day} — ${state.weatherName}, ${seasonById(seasonOf(state)).name}`);
  checkQuests(state);
}

export function runFestival(state) {
  const varieties = new Set(state.plots.filter((p) => p.crop).map((p) => p.crop)).size
    + new Set(Object.keys(state.harvest).filter((k) => state.harvest[k] > 0)).size;
  const inSeason = state.plots.filter((p) => p.crop && cropById(p.crop).season === seasonOf(state)).length;
  const totalYield = Object.values(state.harvest).reduce((a, b) => a + b, 0);
  const q = state.quests.filter((x) => x.done).length;
  const score = varieties * FESTIVAL.varietyPts + inSeason * FESTIVAL.seasonPts
    + totalYield * FESTIVAL.yieldPts + q * FESTIVAL.questPts;
  state.festivalScore = score;
  state.festivalDone = true;
  const medal = score >= 600 ? 'GOLD MEDAL' : score >= 400 ? 'SILVER MEDAL' : 'BRONZE MEDAL';
  const bonus = score >= 600 ? 250 : score >= 400 ? 120 : 50;
  state.coins += bonus; state.score += score; state.stars += score >= 600 ? 3 : score >= 400 ? 2 : 1;
  state.message = `${FESTIVAL.name} — ${score} pts · ${medal}! +${bonus}c`;
  state.log.unshift(`Festival: ${varieties} varieties, ${inSeason} in-season, ${totalYield} harvested — ${score} pts, ${medal}`);
}

// ---- Quests: each checks the live stats; completing one pays coins + score ----
const QUEST_CHECKS = {
  q1: (s) => s.stats.planted >= 3,
  q2: (s) => s.stats.watered >= 6,
  q3: (s) => s.stats.harvested >= 5,
  q4: (s) => s.stats.sold >= 10,
  q5: (s) => {
    const counts = {};
    for (const p of s.plots) if (p.crop) counts[p.terrace] = (counts[p.terrace] || 0) + 1;
    return Object.values(counts).some((n) => n >= 6);
  },
  q6: (s) => s.stats.beeDays >= 3,
  q7: (s) => s.stats.composted >= 4,
  q8: (s) => s.stats.pestsCleared >= 3,
  q9: (s) => s.plots.filter((p) => p.crop && p.growth >= 1 && cropById(p.crop).season === seasonOf(s)).length >= 4
    || s.stats.harvested >= 20,
  q10: (s) => ['strawberry', 'blueberry', 'grape', 'apple', 'melon'].reduce((a, id) => a + (s.harvest[id] || 0), 0) >= 3,
  q11: (s) => CROPS.filter((c) => c.days >= 7).some((c) => (s.harvest[c.id] || 0) > 0),
  q12: (s) => (s.festivalScore ?? 0) >= 500,
};

export function checkQuests(state) {
  for (const q of QUESTS) {
    const entry = state.quests.find((x) => x.id === q.id);
    if (entry && !entry.done && QUEST_CHECKS[q.id] && QUEST_CHECKS[q.id](state)) {
      entry.done = true;
      state.coins += q.reward; state.score += q.reward * 2;
      state.log.unshift(`Quest complete: ${q.name} (+${q.reward}c)`);
    }
  }
}

export { SEASONS };
