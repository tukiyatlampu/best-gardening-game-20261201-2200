// VERDANT HOLLOW — main.js
// One job: boot the game. Pick the state (?shot= preset or dense cover default),
// wire canvas input, run the animation loop, expose a tiny test hook.

import { GAME } from './config.js';
import { freshState } from './state.js';
import { render } from './render.js';
import { createUi, handleClick, handleKey, handleMove } from './input.js';
import { stateForQuery } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');

function fitCanvas() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = GAME.width * dpr;
  canvas.height = GAME.height * dpr;
  canvas.style.width = '100vw';
  canvas.style.height = '100vh';
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

fitCanvas();
window.addEventListener('resize', fitCanvas);

const { state, shot } = stateForQuery(window.location.search);
const ui = createUi();
ui.shot = shot;

let current = state;

function scalePos(e) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (e.clientX - rect.left) * (GAME.width / rect.width),
    y: (e.clientY - rect.top) * (GAME.height / rect.height),
  };
}

canvas.addEventListener('click', (e) => {
  const p = scalePos(e);
  handleClick(current, ui, p.x, p.y);
  if (ui.restart) {
    ui.restart = false;
    const fresh = freshState();
    current.plots = fresh.plots; current.seeds = fresh.seeds; current.harvest = fresh.harvest;
    Object.assign(current, fresh);
    current.started = false;
  }
  announce();
});

canvas.addEventListener('mousemove', (e) => {
  const p = scalePos(e);
  handleMove(current, ui, p.x, p.y);
});

window.addEventListener('keydown', (e) => {
  if ([' ', 'ArrowUp', 'ArrowDown'].includes(e.key)) e.preventDefault();
  handleKey(current, ui, e.key);
  if (ui.restart) {
    ui.restart = false;
    const fresh = freshState();
    Object.assign(current, fresh);
    current.started = false;
  }
  announce();
});

function announce() {
  const ripe = current.plots.filter((p) => p.crop && p.growth >= 1).length;
  status.textContent = `Day ${current.day}, ${current.coins} coins, ${ripe} ripe crops, score ${current.score}.`;
}

// Animation loop: plants sway, bees drift, droplets fall. Purely visual.
function frame(t) {
  render(ctx, current, ui, t);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
announce();

// Test hook for headless QA: window.__verdant exposes state + sim for assertions.
window.__verdant = { get state() { return current; }, ui };
