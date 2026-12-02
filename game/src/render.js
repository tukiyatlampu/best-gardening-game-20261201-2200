// VERDANT HOLLOW — render.js
// One job: draw everything on the canvas. Reads state, never mutates it.
// Layout 1280x800: top HUD, season calendar strip, 4 terraces (2x2), right panel,
// bottom bar. Plants are drawn per crop shape x growth stage, so every stage reads.

import { CROPS, FESTIVAL, GAME, QUESTS, SEASONS, TERRACES, TOOLS, cropById, seasonById, terraceById } from './config.js';
import { dayInSeason, questsDone, seasonOf } from './state.js';
import { isRipe, sellPrice, stageOf } from './sim.js';

const W = GAME.width, H = GAME.height;
const PANEL_X = 920, PANEL_W = 344;
const GARDEN = { x: 16, y: 100, w: 888, h: 616 };

// Terrace rectangles: 2x2 grid inside the garden area.
export function terraceRect(i) {
  const cols = 2, tw = (GARDEN.w - 12) / cols, th = (GARDEN.h - 12) / 2;
  const cx = i % cols, cy = Math.floor(i / cols);
  return { x: GARDEN.x + cx * (tw + 12), y: GARDEN.y + cy * (th + 12), w: tw, h: th };
}

// Plot rectangles: 3x2 inside a terrace, below its name header.
export function plotRect(terraceIndex, plotIndex) {
  const t = terraceRect(terraceIndex);
  const px = 3, py = 2, gap = 8, headH = 34;
  const pw = (t.w - 16 - (px - 1) * gap) / px;
  const ph = (t.h - headH - 16 - (py - 1) * gap) / py;
  const cx = plotIndex % px, cy = Math.floor(plotIndex / px);
  return {
    x: t.x + 8 + cx * (pw + gap), y: t.y + headH + 8 + cy * (ph + gap),
    w: pw, h: ph,
  };
}

export function plotAt(state, mx, my) {
  for (let ti = 0; ti < 4; ti++) {
    for (let pi = 0; pi < 6; pi++) {
      const r = plotRect(ti, pi);
      if (mx >= r.x && mx <= r.x + r.w && my >= r.y && my <= r.y + r.h) {
        return state.plots[ti * 6 + pi];
      }
    }
  }
  return null;
}

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, s, x, y, size, color, weight = '600', align = 'left') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px system-ui, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(s, x, y);
}

function leaf(ctx, x, y, len, angle, color) {
  ctx.save();
  ctx.translate(x, y); ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(0, -len / 2, len * 0.28, len / 2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// ---- Plant drawing: shape x stage. Every crop recognisable at every stage. ----
function drawPlant(ctx, crop, stage, x, y, s, t) {
  const cx = x, base = y;
  const sprout = crop.sprout, ripe = crop.ripe;
  ctx.lineCap = 'round';
  if (stage === 'sprout') {
    ctx.strokeStyle = '#3f7a2e'; ctx.lineWidth = 2 * s;
    ctx.beginPath(); ctx.moveTo(cx, base); ctx.lineTo(cx, base - 14 * s); ctx.stroke();
    leaf(ctx, cx, base - 12 * s, 12 * s, -0.7, sprout);
    leaf(ctx, cx, base - 12 * s, 12 * s, 0.7, sprout);
    return;
  }
  if (stage === 'bush') {
    ctx.strokeStyle = '#3f7a2e'; ctx.lineWidth = 2.5 * s;
    ctx.beginPath(); ctx.moveTo(cx, base); ctx.lineTo(cx, base - 22 * s); ctx.stroke();
    leaf(ctx, cx, base - 10 * s, 16 * s, -0.9, sprout);
    leaf(ctx, cx, base - 10 * s, 16 * s, 0.9, sprout);
    leaf(ctx, cx, base - 20 * s, 15 * s, -0.4, sprout);
    leaf(ctx, cx, base - 20 * s, 15 * s, 0.4, sprout);
    ctx.fillStyle = sprout;
    ctx.beginPath(); ctx.arc(cx, base - 24 * s, 7 * s, 0, Math.PI * 2); ctx.fill();
    return;
  }
  // flower + ripe share a grown plant; ripe adds fruit.
  const tall = crop.shape === 'stalk' || crop.shape === 'tree';
  const stemH = tall ? 44 * s : 30 * s;
  ctx.strokeStyle = '#3f7a2e'; ctx.lineWidth = 3 * s;
  ctx.beginPath(); ctx.moveTo(cx, base); ctx.lineTo(cx, base - stemH); ctx.stroke();
  leaf(ctx, cx, base - 12 * s, 16 * s, -0.8, sprout);
  leaf(ctx, cx, base - 18 * s, 16 * s, 0.8, sprout);
  if (crop.shape === 'vine') {
    ctx.strokeStyle = '#4a7a2e'; ctx.lineWidth = 2 * s;
    ctx.beginPath();
    for (let i = 0; i <= 6; i++) {
      const px = cx + Math.sin(i * 1.2 + t * 0.001) * 8 * s;
      const py = base - (i / 6) * stemH;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.stroke();
  }
  if (crop.shape === 'tree') {
    ctx.fillStyle = '#5a3a22';
    ctx.fillRect(cx - 3 * s, base - stemH, 6 * s, stemH);
    ctx.fillStyle = sprout;
    ctx.beginPath(); ctx.arc(cx, base - stemH - 8 * s, 16 * s, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(cx - 12 * s, base - stemH + 2 * s, 10 * s, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(cx + 12 * s, base - stemH + 2 * s, 10 * s, 0, Math.PI * 2); ctx.fill();
  }
  if (crop.shape === 'shroom') {
    ctx.fillStyle = '#e8e0d0';
    ctx.fillRect(cx - 3 * s, base - 16 * s, 6 * s, 16 * s);
    ctx.fillStyle = ripe;
    ctx.beginPath(); ctx.arc(cx, base - 16 * s, 13 * s, Math.PI, 0); ctx.fill();
    ctx.fillStyle = '#7fb8d4';
    ctx.beginPath(); ctx.arc(cx - 5 * s, base - 22 * s, 2 * s, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(cx + 5 * s, base - 20 * s, 2 * s, 0, Math.PI * 2); ctx.fill();
    return;
  }
  // Flower head.
  const hy = base - stemH;
  if (stage === 'flower' || stage === 'ripe') {
    ctx.fillStyle = ripe;
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(cx + Math.cos(a) * 7 * s, hy + Math.sin(a) * 7 * s, 5 * s, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#f2c14e';
    ctx.beginPath(); ctx.arc(cx, hy, 4.5 * s, 0, Math.PI * 2); ctx.fill();
  }
  if (stage === 'ripe') {
    // Fruit dots in the crop's ripe colour.
    ctx.fillStyle = ripe;
    const spots = crop.shape === 'root'
      ? [[-8, -6], [8, -8], [0, -14]]
      : crop.shape === 'leaf'
        ? [[-10, -10], [10, -12], [0, -20]]
        : [[-11, -14], [11, -16], [0, -8], [-5, -22], [6, -24]];
    for (const [dx, dy] of spots) {
      ctx.beginPath(); ctx.arc(cx + dx * s, base + dy * s, 5.5 * s, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.55)';
      ctx.beginPath(); ctx.arc(cx + dx * s - 1.5 * s, base + dy * s - 1.5 * s, 1.6 * s, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = ripe;
    }
    if (crop.shape === 'root') {
      ctx.fillStyle = ripe;
      ctx.beginPath(); ctx.moveTo(cx - 5 * s, base - 2 * s); ctx.lineTo(cx + 5 * s, base - 2 * s);
      ctx.lineTo(cx, base + 10 * s); ctx.closePath(); ctx.fill();
    }
    // Ripe sparkle.
    const tw = 0.6 + 0.4 * Math.sin(t * 0.006);
    ctx.fillStyle = `rgba(255,240,150,${tw})`;
    ctx.beginPath(); ctx.arc(cx + 16 * s, base - 30 * s, 2.5 * s, 0, Math.PI * 2); ctx.fill();
  }
}

function drawCan(ctx, x, y, s, tilt) {
  ctx.save();
  ctx.translate(x, y); ctx.rotate(tilt);
  ctx.fillStyle = '#3f7fa8';
  rr(ctx, -14 * s, -10 * s, 28 * s, 18 * s, 4 * s); ctx.fill();
  ctx.fillStyle = '#2f6a8f';
  ctx.beginPath(); ctx.moveTo(12 * s, -6 * s); ctx.lineTo(26 * s, -16 * s); ctx.lineTo(26 * s, -10 * s); ctx.lineTo(13 * s, 0); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#2f6a8f'; ctx.lineWidth = 3 * s;
  ctx.beginPath(); ctx.arc(-14 * s, -1 * s, 8 * s, Math.PI * 0.5, Math.PI * 1.5); ctx.stroke();
  ctx.fillStyle = '#7fb8d4';
  ctx.fillRect(24 * s, -18 * s, 4 * s, 4 * s);
  ctx.restore();
}

function drawBee(ctx, x, y, s) {
  ctx.fillStyle = '#f2c14e';
  ctx.beginPath(); ctx.ellipse(x, y, 5 * s, 3.5 * s, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#222'; ctx.lineWidth = 1.2 * s;
  ctx.beginPath(); ctx.moveTo(x - 1 * s, y - 3 * s); ctx.lineTo(x - 1 * s, y + 3 * s); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x + 2 * s, y - 3 * s); ctx.lineTo(x + 2 * s, y + 3 * s); ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.8)';
  ctx.beginPath(); ctx.ellipse(x - 1 * s, y - 5 * s, 3 * s, 2 * s, -0.5, 0, Math.PI * 2); ctx.fill();
}

// ---- Main render ----
export function render(ctx, state, ui, t) {
  ctx.clearRect(0, 0, W, H);
  const season = seasonById(seasonOf(state));
  // Sky / grass background.
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, season.sky); sky.addColorStop(1, '#e8f2d8');
  ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);

  drawTopBar(ctx, state, season);
  drawCalendar(ctx, state);
  drawGarden(ctx, state, ui, t);
  drawPanel(ctx, state, ui, t);
  drawBottomBar(ctx, state, ui);
  if (state.festivalDone && ui.shot === 'festival') drawFestivalOverlay(ctx, state);
  if (!state.started) drawStartOverlay(ctx, state);
  if (ui.hoverPlot) drawHover(ctx, state, ui, t);
  drawCursorTool(ctx, state, ui, t);
}

function drawTopBar(ctx, state, season) {
  ctx.fillStyle = '#2e4a22';
  ctx.fillRect(0, 0, W, 58);
  ctx.fillStyle = '#f2c14e';
  ctx.fillRect(0, 58, W, 3);
  text(ctx, GAME.title, 16, 34, 26, '#f7e8b0', '800');
  text(ctx, GAME.subtitle, 268, 34, 12, '#b8d8a0');
  const festivalIn = 14 - (state.day % 14 || 14);
  const festivalLabel = festivalIn === 0 ? 'FESTIVAL TODAY' : `FESTIVAL ${festivalIn}d`;
  const items = [
    [`🪙 ${state.coins}c`, '#f2c14e'],
    [`DAY ${state.day} · ${season.name}`, season.color],
    [`${state.weatherName}`, '#cfe8f2'],
    [`SCORE ${state.score}`, '#ffffff'],
    [`★ ${state.stars}`, '#ffd94d'],
    [`QUESTS ${questsDone(state)}/12`, '#9be15d'],
    [festivalLabel, '#ff9d6b'],
  ];
  let x = W - 16;
  for (const [label, color] of items) {
    ctx.font = '700 13px system-ui, sans-serif';
    const w = ctx.measureText(label).width + 18;
    x -= w + 8;
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    rr(ctx, x, 12, w, 32, 8); ctx.fill();
    text(ctx, label, x + 9, 34, 13, color, '700');
  }
}

function drawCalendar(ctx, state) {
  ctx.fillStyle = '#fff8e0';
  ctx.fillRect(0, 61, W, 34);
  text(ctx, 'SEASON CALENDAR', 16, 84, 11, '#6b4a2f', '800');
  const x0 = 150, total = W - 170;
  const seasonW = total / 4;
  for (let i = 0; i < 4; i++) {
    const s = SEASONS[i];
    ctx.fillStyle = s.color;
    ctx.fillRect(x0 + i * seasonW, 66, seasonW - 2, 24);
    text(ctx, s.name, x0 + i * seasonW + 8, 83, 11, '#22301a', '800');
  }
  // Day marker across the 28-day year.
  const dayPos = x0 + ((state.day - 1) % 28) / 28 * total;
  ctx.fillStyle = '#d42a2a';
  ctx.beginPath();
  ctx.moveTo(dayPos, 66); ctx.lineTo(dayPos - 6, 58); ctx.lineTo(dayPos + 6, 58); ctx.closePath(); ctx.fill();
  ctx.fillRect(dayPos - 1.5, 66, 3, 24);
  text(ctx, `DAY ${state.day} OF 28 · ${seasonOf(state).toUpperCase()} ${dayInSeason(state)}/7`, x0 + total - 4, 84, 10, '#d42a2a', '800', 'right');
}

function drawGarden(ctx, state, ui, t) {
  // Garden bed frame.
  ctx.fillStyle = 'rgba(46,74,34,0.10)';
  rr(ctx, GARDEN.x - 6, GARDEN.y - 6, GARDEN.w + 12, GARDEN.h + 12, 12); ctx.fill();
  for (let ti = 0; ti < 4; ti++) {
    const terr = TERRACES[ti];
    const r = terraceRect(ti);
    ctx.fillStyle = terr.grass;
    rr(ctx, r.x, r.y, r.w, r.h, 10); ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    ctx.fillRect(r.x, r.y, r.w, 30);
    text(ctx, terr.name, r.x + 10, r.y + 20, 13, '#ffffff', '800');
    text(ctx, terr.blurb, r.x + r.w - 10, r.y + 20, 10, '#e8f2d8', '600', 'right');
    for (let pi = 0; pi < 6; pi++) {
      const p = state.plots[ti * 6 + pi];
      drawPlot(ctx, state, p, plotRect(ti, pi), t);
    }
  }
  // Bees drift over the garden.
  for (let i = 0; i < state.bees; i++) {
    const bx = GARDEN.x + 60 + ((i * 173 + t * 0.03) % (GARDEN.w - 120));
    const by = GARDEN.y + 40 + 60 * Math.sin((t * 0.001 + i * 2.1)) + i * 47;
    drawBee(ctx, bx, by, 1);
  }
  // (The banner message lives in the bottom bar, so it never covers a terrace name.)
}

function drawPlot(ctx, state, p, r, t) {
  const terr = terraceById(p.terrace);
  ctx.fillStyle = p.tilled ? terr.soil : '#6b7a4a';
  rr(ctx, r.x, r.y, r.w, r.h, 8); ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.25)'; ctx.lineWidth = 1;
  rr(ctx, r.x, r.y, r.w, r.h, 8); ctx.stroke();
  // Soil furrows.
  ctx.strokeStyle = 'rgba(0,0,0,0.15)';
  for (let i = 1; i <= 2; i++) {
    ctx.beginPath(); ctx.moveTo(r.x + 8, r.y + (r.h / 3) * i); ctx.lineTo(r.x + r.w - 8, r.y + (r.h / 3) * i); ctx.stroke();
  }
  if (!p.tilled) {
    text(ctx, 'UNTILLED', r.x + r.w / 2, r.y + r.h / 2 + 4, 10, 'rgba(255,255,255,0.65)', '700', 'center');
    return;
  }
  if (!p.crop) {
    text(ctx, 'READY', r.x + r.w / 2, r.y + r.h / 2 + 4, 10, 'rgba(255,255,255,0.75)', '700', 'center');
  } else {
    const crop = cropById(p.crop);
    drawPlant(ctx, crop, stageOf(p), r.x + r.w / 2, r.y + r.h - 16, 1.05, t);
    text(ctx, crop.name.toUpperCase(), r.x + r.w / 2, r.y + 13, 9, '#ffffff', '800', 'center');
    if (isRipe(p)) {
      ctx.fillStyle = '#ffd94d';
      rr(ctx, r.x + r.w - 52, r.y + 4, 48, 16, 4); ctx.fill();
      text(ctx, 'RIPE!', r.x + r.w - 28, r.y + 16, 10, '#7a4a00', '800', 'center');
    } else {
      text(ctx, `${Math.round(p.growth * 100)}%`, r.x + r.w - 8, r.y + 16, 10, '#ffe9a8', '700', 'right');
    }
    if (p.pest) {
      ctx.fillStyle = '#d42a2a';
      ctx.beginPath(); ctx.arc(r.x + 12, r.y + 12, 9, 0, Math.PI * 2); ctx.fill();
      text(ctx, '!', r.x + 12, r.y + 16, 12, '#ffffff', '800', 'center');
    }
    if (p.guarded) text(ctx, '⛺ guarded', r.x + 8, r.y + 28, 8, '#cfe8f2');
    if (p.composted) text(ctx, '+compost', r.x + r.w - 8, r.y + 28, 8, '#d8f2b0', '700', 'right');
  }
  // Moisture bar at the plot bottom.
  const bw = r.w - 16;
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.fillRect(r.x + 8, r.y + r.h - 10, bw, 5);
  ctx.fillStyle = p.moisture > 60 ? '#4da6d4' : p.moisture > 30 ? '#7fb8d4' : '#d47a4a';
  ctx.fillRect(r.x + 8, r.y + r.h - 10, bw * (p.moisture / 100), 5);
  text(ctx, `💧${Math.round(p.moisture)}%`, r.x + 8, r.y + r.h - 14, 8, '#ffffff', '700');
}

function drawPanel(ctx, state, ui, t) {
  const x = PANEL_X, w = PANEL_W;
  ctx.fillStyle = '#f7efdc';
  rr(ctx, x, 100, w, 616, 12); ctx.fill();
  ctx.strokeStyle = '#c9b489'; ctx.lineWidth = 1;
  rr(ctx, x, 100, w, 616, 12); ctx.stroke();
  let y = 100;
  // Tools.
  y += 22;
  text(ctx, 'TOOLS — click or press 1–8', x + 12, y, 11, '#6b4a2f', '800');
  y += 10;
  const toolNames = ['🪏 Trowel', '💧 Can', '⛏ Hoe', '✂ Shears', '🌿 Compost 6c', '✨ Fert 8c', '🐛 Spray 5c', '⛺ Crow 15c'];
  for (let i = 0; i < 8; i++) {
    const bx = x + 12 + (i % 4) * 82, by = y + Math.floor(i / 4) * 30;
    const sel = state.selectedTool === TOOLS[i].id;
    ctx.fillStyle = sel ? '#2e4a22' : '#ffffff';
    rr(ctx, bx, by, 78, 26, 6); ctx.fill();
    ctx.strokeStyle = sel ? '#f2c14e' : '#c9b489'; ctx.lineWidth = sel ? 2 : 1;
    rr(ctx, bx, by, 78, 26, 6); ctx.stroke();
    text(ctx, toolNames[i], bx + 39, by + 17, 10, sel ? '#ffe9a8' : '#4a3a22', '700', 'center');
  }
  y += 66;
  // Seed inventory.
  text(ctx, `SEEDS — click a seed, then a plot (selected: ${cropById(state.selectedSeed).name})`, x + 12, y, 11, '#6b4a2f', '800');
  y += 8;
  const seedRows = 3;
  for (let row = 0; row < seedRows; row++) {
    for (let col = 0; col < 6; col++) {
      const c = CROPS[row * 6 + col];
      const bx = x + 12 + col * 54, by = y + row * 44;
      const sel = state.selectedSeed === c.id;
      ctx.fillStyle = sel ? '#fff3c4' : '#ffffff';
      rr(ctx, bx, by, 50, 40, 6); ctx.fill();
      ctx.strokeStyle = sel ? '#d42a2a' : '#c9b489'; ctx.lineWidth = sel ? 2 : 1;
      rr(ctx, bx, by, 50, 40, 6); ctx.stroke();
      ctx.fillStyle = c.ripe;
      ctx.beginPath(); ctx.arc(bx + 25, by + 12, 7, 0, Math.PI * 2); ctx.fill();
      text(ctx, c.name, bx + 25, by + 28, 8, '#4a3a22', '700', 'center');
      text(ctx, `x${state.seeds[c.id]} · ${c.seed}c`, bx + 25, by + 37, 8, '#6b4a2f', '600', 'center');
    }
  }
  y += 3 * 44 + 8;
  // Season pick: the plant-now-vs-season choice, visible in the screenshot.
  const seasonCrops = CROPS.filter((c) => c.season === seasonOf(state)).slice(0, 6).map((c) => c.name);
  const nextSeason = SEASONS[(SEASONS.findIndex((s) => s.id === seasonOf(state)) + 1) % 4];
  ctx.fillStyle = '#fff3c4';
  rr(ctx, x + 12, y, w - 24, 30, 6); ctx.fill();
  ctx.strokeStyle = '#d4a017'; ctx.lineWidth = 1;
  rr(ctx, x + 12, y, w - 24, 30, 6); ctx.stroke();
  text(ctx, `☀ ${seasonOf(state).toUpperCase()} PAYS 1.5×: ${seasonCrops.slice(0, 4).join(' · ')}`, x + 20, y + 12, 10, '#7a4a00', '800');
  text(ctx, `${nextSeason.name} withers off-season crops — plant now!`, x + 20, y + 25, 10, '#7a4a00', '600');
  y += 38;
  // Harvest basket + market.
  text(ctx, 'HARVEST BASKET — click SELL ALL when ripe', x + 12, y, 11, '#6b4a2f', '800');
  y += 8;
  const held = CROPS.filter((c) => (state.harvest[c.id] ?? 0) > 0);
  if (held.length === 0) {
    text(ctx, 'Basket empty — harvest ripe crops first.', x + 12, y + 14, 11, '#8a7a5a');
    y += 26;
  } else {
    const show = held.slice(0, 6);
    for (const c of show) {
      const price = sellPrice(state, c);
      text(ctx, `${c.name} x${state.harvest[c.id]}`, x + 12, y + 14, 11, '#4a3a22', '700');
      text(ctx, `${price}c each${c.season === seasonOf(state) ? ' ★IN SEASON x1.5' : ''}`, x + w - 12, y + 14, 11, '#2e7a22', '700', 'right');
      y += 18;
    }
    if (held.length > 6) { text(ctx, `+ ${held.length - 6} more kinds…`, x + 12, y + 14, 10, '#8a7a5a'); y += 18; }
    y += 6;
  }
  ctx.fillStyle = '#2e7a22';
  rr(ctx, x + 12, y, 120, 26, 6); ctx.fill();
  ui.sellAllRect = { x: x + 12, y, w: 120, h: 26 };
  text(ctx, 'SELL ALL (M)', x + 72, y + 17, 11, '#ffffff', '800', 'center');
  ctx.fillStyle = '#6b4a2f';
  rr(ctx, x + 140, y, 180, 26, 6); ctx.fill();
  text(ctx, `BASKET VALUE: ${CROPS.reduce((a, c) => a + (state.harvest[c.id] || 0) * sellPrice(state, c), 0)}c`, x + 230, y + 17, 11, '#ffe9a8', '800', 'center');
  y += 38;
  // Quests.
  text(ctx, `QUESTS ${questsDone(state)}/12 — rewards in coins`, x + 12, y, 11, '#6b4a2f', '800');
  y += 6;
  const shown = QUESTS.slice(0, 4);
  for (let i = 0; i < shown.length; i++) {
    const q = shown[i];
    const done = state.quests.find((e) => e.id === q.id)?.done;
    text(ctx, done ? '✓' : '○', x + 12, y + 16, 12, done ? '#2e7a22' : '#8a7a5a', '800');
    text(ctx, `${q.name} — ${q.goal}`, x + 30, y + 16, 11, done ? '#8a9a7a' : '#4a3a22', done ? '600' : '700');
    text(ctx, `+${q.reward}c`, x + w - 12, y + 16, 11, '#b07a00', '700', 'right');
    y += 18;
  }
  text(ctx, `+ ${12 - 4} more quests — Festival Ready pays 80c`, x + 12, y + 14, 10, '#8a7a5a');
  y += 20;
  // Log.
  text(ctx, 'GARDEN LOG', x + 12, y, 11, '#6b4a2f', '800');
  y += 6;
  for (const line of state.log.slice(0, 3)) {
    text(ctx, `· ${line}`, x + 12, y + 14, 10, '#5a4a32', '600');
    y += 15;
  }
}

function drawBottomBar(ctx, state, ui) {
  ctx.fillStyle = '#2e4a22';
  ctx.fillRect(0, H - 76, W, 76);
  const tool = TOOLS.find((t) => t.id === state.selectedTool);
  const seed = cropById(state.selectedSeed);
  text(ctx, `IN HAND: ${tool.name}  ·  SEED: ${seed.name} (${seed.days}d, ${seed.seed}c, sells ${sellPrice(state, seed)}c${seed.season === seasonOf(state) ? ' ★in season' : ''})`, 16, H - 48, 13, '#ffe9a8', '700');
  if (state.message) text(ctx, state.message, 16, H - 26, 12, '#ffd94d', '800');
  else text(ctx, 'Click plot: plant / water / harvest by tool  ·  1–8 tools  ·  SPACE end day  ·  M sell all  ·  R restart  ·  B buy seed', 16, H - 26, 11, '#b8d8a0');
  ctx.fillStyle = '#f2c14e';
  rr(ctx, W - 190, H - 64, 174, 52, 10); ctx.fill();
  text(ctx, 'END DAY ⏎', W - 103, H - 32, 16, '#2e2a10', '800', 'center');
}

function drawHover(ctx, state, ui, t) {
  const p = ui.hoverPlot;
  if (!p.crop && !p.tilled) return;
  const ti = TERRACES.findIndex((x) => x.id === p.terrace);
  const r = plotRect(ti, p.index);
  ctx.strokeStyle = '#ffd94d'; ctx.lineWidth = 3;
  rr(ctx, r.x - 2, r.y - 2, r.w + 4, r.h + 4, 10); ctx.stroke();
  // Watering droplets when the can is in hand.
  if (state.selectedTool === 'can') {
    ctx.fillStyle = '#7fb8d4';
    for (let i = 0; i < 5; i++) {
      const dx = ((t * 0.05 + i * 13) % 40) - 20;
      const dy = ((t * 0.12 + i * 17) % 30);
      ctx.beginPath(); ctx.arc(r.x + r.w / 2 + dx, r.y + 10 + dy, 2.5, 0, Math.PI * 2); ctx.fill();
    }
  }
}

function drawCursorTool(ctx, state, ui, t) {
  if (!ui.mouse) return;
  if (state.selectedTool === 'can') {
    drawCan(ctx, ui.mouse.x - 8, ui.mouse.y - 14, 1, -0.35 + Math.sin(t * 0.002) * 0.05);
  }
}

function drawFestivalOverlay(ctx, state) {
  ctx.fillStyle = 'rgba(20,26,12,0.72)';
  ctx.fillRect(0, 0, W, H);
  const x = 300, y = 130, w = 680, h = 480;
  ctx.fillStyle = '#fff8e0';
  rr(ctx, x, y, w, h, 16); ctx.fill();
  ctx.strokeStyle = '#f2c14e'; ctx.lineWidth = 4;
  rr(ctx, x, y, w, h, 16); ctx.stroke();
  text(ctx, '🌻 HARVEST FESTIVAL — SEASON DEBRIEF 🌻', x + w / 2, y + 44, 22, '#6b4a2f', '800', 'center');
  text(ctx, `${state.festivalScore} POINTS · ${state.festivalScore >= 600 ? 'GOLD MEDAL' : state.festivalScore >= 400 ? 'SILVER MEDAL' : 'BRONZE MEDAL'}`, x + w / 2, y + 76, 16, '#b07a00', '800', 'center');
  const varieties = new Set(state.plots.filter((p) => p.crop).map((p) => p.crop)).size;
  const inSeason = state.plots.filter((p) => p.crop && cropById(p.crop).season === seasonOf(state)).length;
  const totalYield = Object.values(state.harvest).reduce((a, b) => a + b, 0);
  const q = questsDone(state);
  const rows = [
    ['Varieties grown', `${varieties} × 40`, varieties * 40],
    ['In-season crops', `${inSeason} × 25`, inSeason * 25],
    ['Crops in basket', `${totalYield} × 5`, totalYield * 5],
    ['Quests complete', `${q} × 30`, q * 30],
  ];
  let ry = y + 120;
  for (const [label, calc, pts] of rows) {
    text(ctx, label, x + 40, ry, 15, '#4a3a22', '700');
    text(ctx, calc, x + w - 160, ry, 15, '#6b4a2f', '600', 'right');
    text(ctx, `+${pts}`, x + w - 40, ry, 15, '#2e7a22', '800', 'right');
    ry += 36;
  }
  ctx.strokeStyle = '#c9b489';
  ctx.beginPath(); ctx.moveTo(x + 40, ry); ctx.lineTo(x + w - 40, ry); ctx.stroke();
  ry += 40;
  text(ctx, 'TOTAL', x + 40, ry, 18, '#6b4a2f', '800');
  text(ctx, `${state.festivalScore} pts`, x + w - 40, ry, 18, '#b07a00', '800', 'right');
  ry += 44;
  text(ctx, 'Next season starts tomorrow — slow crops (Pumpkin, Apple, Mooncap) pay most at the next festival.', x + w / 2, ry, 12, '#5a4a32', '600', 'center');
  ry += 30;
  text(ctx, 'Press ENTER to keep gardening · R to restart the year', x + w / 2, ry, 12, '#2e4a22', '700', 'center');
}

function drawStartOverlay(ctx, state) {
  ctx.fillStyle = 'rgba(20,26,12,0.66)';
  ctx.fillRect(0, 0, W, H);
  const x = 340, y = 220, w = 600, h = 330;
  ctx.fillStyle = '#fff8e0';
  rr(ctx, x, y, w, h, 16); ctx.fill();
  ctx.strokeStyle = '#f2c14e'; ctx.lineWidth = 4;
  rr(ctx, x, y, w, h, 16); ctx.stroke();
  text(ctx, GAME.title, x + w / 2, y + 56, 34, '#2e4a22', '800', 'center');
  text(ctx, GAME.subtitle, x + w / 2, y + 86, 14, '#6b4a2f', '700', 'center');
  text(ctx, 'Plant 18 crops across 4 terraces · water daily · sell at market', x + w / 2, y + 130, 13, '#4a3a22', '600', 'center');
  text(ctx, 'In-season crops grow 1.5× and sell 1.5× — plan for the festival!', x + w / 2, y + 156, 13, '#4a3a22', '600', 'center');
  text(ctx, 'Bees boost yield · aphids eat growth · compost pays at harvest', x + w / 2, y + 182, 13, '#4a3a22', '600', 'center');
  ctx.fillStyle = '#2e4a22';
  rr(ctx, x + w / 2 - 130, y + 210, 260, 48, 10); ctx.fill();
  text(ctx, 'PRESS ENTER TO START', x + w / 2, y + 241, 16, '#ffe9a8', '800', 'center');
  text(ctx, 'Mouse + keys 1–8 · SPACE end day · M sell all', x + w / 2, y + 286, 11, '#8a7a5a', '600', 'center');
}
