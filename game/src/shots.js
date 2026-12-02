// VERDANT HOLLOW — shots.js
// One job: screenshot presets. ?shot=cover|water|market|festival picks a dense,
// deterministic game state; ?seed= shifts the market/weather deterministically.
// The default load (no ?shot=) is the cover state: a full garden, never empty.

import { demoCover, demoFestival, demoMarket, demoWatering, freshState } from './state.js';

export const SHOTS = {
  cover: { state: demoCover, label: '1-cover: full garden, Day 14 Summer, festival tomorrow' },
  water: { state: demoWatering, label: '2-water: watering can in hand over thirsty corn' },
  market: { state: demoMarket, label: '3-market: full basket, market prices, quests' },
  festival: { state: demoFestival, label: '4-festival: Harvest Festival debrief ledger' },
};

export function stateForQuery(query) {
  const params = new URLSearchParams(query);
  const shot = params.get('shot');
  const seed = parseInt(params.get('seed') || '1', 10);
  if (shot && SHOTS[shot]) {
    const s = SHOTS[shot].state();
    s.shotSeed = seed;
    return { state: s, shot };
  }
  if (params.get('fresh') === '1') return { state: freshState(), shot: null };
  const s = demoCover();
  s.shotSeed = seed;
  return { state: s, shot: 'cover' };
}
