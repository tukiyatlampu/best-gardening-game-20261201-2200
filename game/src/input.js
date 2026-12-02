// VERDANT HOLLOW — input.js
// One job: mouse + keyboard. Translates clicks/keys into sim calls and UI state.
// Never draws, never owns rules — it calls sim.js and mutates ui + state selection.

import { CROPS, TOOLS, cropById } from './config.js';
import { applyTool, buySeeds, endDay, harvest, plant, sellAll, till, water } from './sim.js';
import { plotAt } from './render.js';

export function createUi() {
  return { mouse: null, hoverPlot: null, shot: null, seed: 1 };
}

function toolAt(state, mx, my) {
  // Tools row in the right panel: 4 per row, 82x26 cells starting (932, 132).
  for (let i = 0; i < 8; i++) {
    const bx = 932 + (i % 4) * 82, by = 132 + Math.floor(i / 4) * 30;
    if (mx >= bx && mx <= bx + 78 && my >= by && my <= by + 26) return TOOLS[i].id;
  }
  return null;
}

function seedAt(mx, my) {
  // Seed grid in the right panel: 6 cols x 3 rows, 54x44 cells starting (932, 206).
  for (let row = 0; row < 3; row++) {
    for (let col = 0; col < 6; col++) {
      const bx = 932 + col * 54, by = 206 + row * 44;
      if (mx >= bx && mx <= bx + 50 && my >= by && my <= by + 40) return CROPS[row * 6 + col].id;
    }
  }
  return null;
}

function sellAllAt(state, ui, mx, my) {
  // Hot zone recorded by render.js when it draws the SELL ALL button.
  const r = ui.sellAllRect;
  if (r) return mx >= r.x && mx <= r.x + r.w && my >= r.y && my <= r.y + r.h;
  return mx >= 932 && mx <= 1052 && my >= 420 && my <= 480;
}

function endDayAt(mx, my) {
  return mx >= 1090 && mx <= 1264 && my >= 736 && my <= 788;
}

export function handleClick(state, ui, mx, my) {
  if (!state.started) { state.started = true; state.message = 'Season started — till a plot, then plant!'; return; }
  if (endDayAt(mx, my)) { endDay(state); return; }
  const tool = toolAt(state, mx, my);
  if (tool) { state.selectedTool = tool; state.message = `${TOOLS.find((t) => t.id === tool).name} in hand`; return; }
  const seed = seedAt(mx, my);
  if (seed) {
    state.selectedSeed = seed;
    if ((state.seeds[seed] ?? 0) <= 0) buySeeds(state, seed, 1);
    else state.message = `${cropById(seed).name} selected — click a tilled plot to plant`;
    return;
  }
  if (sellAllAt(state, ui, mx, my)) { sellAll(state); return; }
  const plot = plotAt(state, mx, my);
  if (!plot) return;
  useToolOnPlot(state, plot);
}

export function useToolOnPlot(state, plot) {
  const tool = state.selectedTool;
  if (tool === 'trowel') plant(state, plot, state.selectedSeed);
  else if (tool === 'can') water(state, plot);
  else if (tool === 'hoe') till(state, plot);
  else if (tool === 'shears') harvest(state, plot);
  else applyTool(state, plot, tool);
}

export function handleKey(state, ui, key) {
  const k = key.toLowerCase();
  if (k === 'enter' || k === ' ') {
    if (!state.started) { state.started = true; state.message = 'Season started — till a plot, then plant!'; }
    else if (k === ' ') endDay(state);
    return;
  }
  if (!state.started) return;
  const tool = TOOLS.find((t) => t.key === k);
  if (tool) { state.selectedTool = tool.id; state.message = `${tool.name} in hand`; return; }
  if (k === 'm') { sellAll(state); return; }
  if (k === 'b') { buySeeds(state, state.selectedSeed, 1); return; }
  if (k === 'r') {
    // Restart handled by main.js (needs fresh state); signal via ui flag.
    ui.restart = true;
    return;
  }
  if (k === 'n') { endDay(state); return; }
}

export function handleMove(state, ui, mx, my) {
  ui.mouse = { x: mx, y: my };
  ui.hoverPlot = plotAt(state, mx, my);
}
