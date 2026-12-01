// Four Seasons Garden — all drawing.
// One file, one job: everything the player sees, drawn on one canvas with
// plain canvas paths (no image files, no fonts to download). The layout
// numbers come from config.js; input.js asks this file for the same hit
// rectangles it draws, so a click and a button can never disagree.
// The palette is the game's own: warm soil, grass green, and one strong
// colour per season.

import { CROPS, SEASONS, LAYOUT, VIEW, COIN_GOAL, cropById, seasonOfDay, STAGE_NAMES } from './config.js';
import { stageOf, isRipe, seasonInfo, basketValue } from './state.js';

const FONT = '"Noto Sans CJK SC", "Noto Sans", system-ui, sans-serif';

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, s, x, y, size, color, weight = 'normal', align = 'left') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(s, x, y);
}

function button(ctx, r, label, opts = {}) {
  const { fill = '#fff8e7', border = '#8a6b46', color = '#4a3520', size = 15, weight = 'bold', disabled = false } = opts;
  ctx.fillStyle = disabled ? '#d8d2c4' : fill;
  ctx.strokeStyle = border;
  ctx.lineWidth = 2;
  roundRect(ctx, r.x, r.y, r.w, r.h, 9);
  ctx.fill();
  ctx.stroke();
  text(ctx, label, r.x + r.w / 2, r.y + r.h / 2 + 1, size, disabled ? '#9a938a' : color, weight, 'center');
}

// ---- hit areas: the single source of truth for clickable rectangles ----
export function hitAreas(game) {
  const areas = {
    endDay: { x: 1072, y: 10, w: 118, h: 36 },
    sound: { x: 1198, y: 10, w: 58, h: 36 },
    start: { x: 340, y: 378, w: 300, h: 44 },
    again: { x: 490, y: 420, w: 300, h: 56 },
    seedRows: [],
    buyButtons: [],
    sellAll: { x: 1064, y: 496, w: 176, h: 40 },
    tools: {
      seed: { x: 840, y: 580, w: 124, h: 44 },
      can: { x: 976, y: 580, w: 124, h: 44 },
      hand: { x: 1112, y: 580, w: 128, h: 44 },
    },
    plots: [],
  };
  for (let i = 0; i < CROPS.length; i++) {
    const y = LAYOUT.seeds.y + 30 + i * 40;
    areas.seedRows.push({ x: LAYOUT.seeds.x, y, w: 400, h: 38 });
    areas.buyButtons.push({ x: 1152, y: y + 5, w: 72, h: 28 });
  }
  const g = LAYOUT.garden;
  for (let b = 0; b < 4; b++) {
    for (let c = 0; c < 4; c++) {
      areas.plots.push({
        x: g.x + c * (LAYOUT.plot.w + LAYOUT.plot.gapX),
        y: g.y + b * (LAYOUT.plot.h + LAYOUT.plot.gapY),
        w: LAYOUT.plot.w,
        h: LAYOUT.plot.h,
      });
    }
  }
  return areas;
}

// ---- the garden ----

function drawSoil(ctx, r, moisture, weed) {
  const wet = moisture > 0;
  ctx.fillStyle = wet ? '#5d3f24' : '#8a5f36';
  roundRect(ctx, r.x + 4, r.y + 6, r.w - 8, r.h - 12, 10);
  ctx.fill();
  // furrow lines
  ctx.strokeStyle = wet ? '#4a3018' : '#6f4a26';
  ctx.lineWidth = 2;
  for (let i = 1; i <= 2; i++) {
    const y = r.y + 6 + (i * (r.h - 12)) / 3;
    ctx.beginPath();
    ctx.moveTo(r.x + 14, y);
    ctx.lineTo(r.x + r.w - 14, y);
    ctx.stroke();
  }
  if (wet) {
    // moisture sheen: little blue drops along the bottom edge
    ctx.fillStyle = '#7ec8e8';
    for (let i = 0; i < 3; i++) {
      const x = r.x + 30 + i * 56;
      ctx.beginPath();
      ctx.arc(x, r.y + r.h - 20, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  if (weed) {
    // a weed is a scraggly grey-green tuft with a warning ring
    ctx.strokeStyle = '#7a8a5a';
    ctx.lineWidth = 3;
    for (let k = -2; k <= 2; k++) {
      ctx.beginPath();
      ctx.moveTo(r.x + r.w / 2, r.y + r.h - 26);
      ctx.quadraticCurveTo(r.x + r.w / 2 + k * 9, r.y + r.h - 52, r.x + r.w / 2 + k * 13, r.y + r.h - 62);
      ctx.stroke();
    }
    text(ctx, 'weed!', r.x + r.w / 2, r.y + 20, 12, '#fff', 'bold', 'center');
  }
}

function leaf(ctx, x, y, len, angle, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(0, -len / 2, len * 0.32, len / 2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// One crop, drawn procedurally at its growth stage. Every crop keeps its
// own silhouette at every stage so it reads at a glance when shrunk.
export function drawCrop(ctx, crop, stage, cx, baseY, t) {
  const sway = Math.sin(t * 1.4 + cx * 0.05) * (stage >= 2 ? 2 : 0.5);
  ctx.save();
  ctx.translate(cx + sway, baseY);
  ctx.strokeStyle = crop.stem;
  ctx.fillStyle = crop.stem;
  ctx.lineWidth = 3;
  if (stage === 0) {
    // a seed mound with the first two leaves breaking the soil
    ctx.fillStyle = '#6b4a26';
    ctx.beginPath();
    ctx.ellipse(0, -2, 13, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    leaf(ctx, -4, -6, 12, -0.7, crop.leaf);
    leaf(ctx, 4, -6, 12, 0.7, crop.leaf);
  } else if (stage === 1) {
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -18); ctx.stroke();
    leaf(ctx, -3, -12, 16, -0.9, crop.leaf);
    leaf(ctx, 3, -12, 16, 0.9, crop.leaf);
    leaf(ctx, 0, -20, 13, 0, crop.leaf);
  } else if (stage === 2) {
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -30); ctx.stroke();
    leaf(ctx, -6, -14, 20, -1.0, crop.leaf);
    leaf(ctx, 6, -14, 20, 1.0, crop.leaf);
    leaf(ctx, -4, -26, 18, -0.5, crop.leaf);
    leaf(ctx, 4, -26, 18, 0.5, crop.leaf);
    // buds
    ctx.fillStyle = crop.fruit;
    ctx.beginPath(); ctx.arc(-8, -30, 3, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(8, -30, 3, 0, Math.PI * 2); ctx.fill();
  } else if (stage === 3) {
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -42); ctx.stroke();
    leaf(ctx, -10, -16, 26, -1.1, crop.leaf);
    leaf(ctx, 10, -16, 26, 1.1, crop.leaf);
    leaf(ctx, -8, -32, 22, -0.6, crop.leaf);
    leaf(ctx, 8, -32, 22, 0.6, crop.leaf);
    leaf(ctx, 0, -44, 18, 0, crop.leaf);
    drawFruit(ctx, crop, -14, -34, 5);
    drawFruit(ctx, crop, 14, -30, 5);
    drawFruit(ctx, crop, 0, -40, 4);
  } else {
    // ripe: full plant, big fruit, sparkles
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -50); ctx.stroke();
    leaf(ctx, -13, -18, 30, -1.1, crop.leaf);
    leaf(ctx, 13, -18, 30, 1.1, crop.leaf);
    leaf(ctx, -10, -36, 26, -0.6, crop.leaf);
    leaf(ctx, 10, -36, 26, 0.6, crop.leaf);
    leaf(ctx, 0, -54, 20, 0, crop.leaf);
    if (crop.id === 'pumpkin') {
      drawFruit(ctx, crop, -16, -8, 11);
      drawFruit(ctx, crop, 15, -6, 9);
    } else if (crop.id === 'pea') {
      drawFruit(ctx, crop, -16, -44, 6);
      drawFruit(ctx, crop, 16, -40, 6);
      drawFruit(ctx, crop, 0, -52, 5);
    } else {
      drawFruit(ctx, crop, -17, -26, 8);
      drawFruit(ctx, crop, 16, -34, 8);
      drawFruit(ctx, crop, 0, -20, 7);
    }
  }
  ctx.restore();
}

function drawFruit(ctx, crop, x, y, r) {
  ctx.fillStyle = crop.fruit;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  ctx.beginPath();
  ctx.arc(x - r * 0.3, y - r * 0.3, r * 0.28, 0, Math.PI * 2);
  ctx.fill();
}

function drawSparkle(ctx, x, y, t) {
  const p = (t % 1.6) / 1.6;
  const a = p < 0.5 ? p * 2 : 2 - p * 2;
  ctx.save();
  ctx.globalAlpha = Math.max(0, a) * 0.9;
  ctx.strokeStyle = '#ffe066';
  ctx.lineWidth = 2;
  const s = 4 + p * 3;
  ctx.beginPath();
  ctx.moveTo(x - s, y); ctx.lineTo(x + s, y);
  ctx.moveTo(x, y - s); ctx.lineTo(x, y + s);
  ctx.stroke();
  ctx.restore();
}

// The gardener, standing by the beds with the watering can in hand. When
// the can is the active tool the can tips and droplets fall.
function drawGardener(ctx, game, t, now) {
  const g = LAYOUT.gardener;
  const pouring = game.pouring && now < game.pouring.until;
  const cx = g.x + 60;
  const baseY = g.y + g.h - 14;
  // ground shadow
  ctx.fillStyle = 'rgba(0,0,0,0.12)';
  ctx.beginPath(); ctx.ellipse(cx, baseY + 4, 46, 8, 0, 0, Math.PI * 2); ctx.fill();
  // legs
  ctx.strokeStyle = '#5a4632';
  ctx.lineWidth = 9;
  ctx.beginPath(); ctx.moveTo(cx - 8, baseY - 34); ctx.lineTo(cx - 12, baseY); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(cx + 8, baseY - 34); ctx.lineTo(cx + 12, baseY); ctx.stroke();
  // body: green apron over a cream shirt
  ctx.fillStyle = '#f2e6c8';
  roundRect(ctx, cx - 20, baseY - 78, 40, 46, 10); ctx.fill();
  ctx.fillStyle = '#4d8a3a';
  roundRect(ctx, cx - 17, baseY - 62, 34, 32, 8); ctx.fill();
  // head + straw hat
  ctx.fillStyle = '#f6c89f';
  ctx.beginPath(); ctx.arc(cx, baseY - 92, 15, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#e8b64c';
  ctx.beginPath(); ctx.ellipse(cx, baseY - 102, 26, 7, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#d9a441';
  roundRect(ctx, cx - 12, baseY - 116, 24, 14, 6); ctx.fill();
  // smile
  ctx.strokeStyle = '#7a4a2a';
  ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.arc(cx + 2, baseY - 90, 5, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
  // arm + the watering can, held out toward the beds
  const armAngle = pouring ? -0.55 : -0.25;
  const handX = cx + 26 + Math.cos(armAngle) * 14;
  const handY = baseY - 62 + Math.sin(armAngle) * 14;
  ctx.strokeStyle = '#f2e6c8';
  ctx.lineWidth = 8;
  ctx.beginPath(); ctx.moveTo(cx + 12, baseY - 66); ctx.lineTo(handX, handY); ctx.stroke();
  drawCan(ctx, handX, handY, pouring ? -0.5 : -0.12, t);
  if (pouring) {
    // droplets arcing from the spout down to the beds; in screenshot mode
    // the pour is frozen mid-air so the frame is identical every time
    ctx.fillStyle = '#7ec8e8';
    const pourBase = game.shotMode ? 0.35 : (now - (game.pouring.until - 650)) / 650;
    for (let i = 0; i < 7; i++) {
      const p = (pourBase + i / 7) % 1;
      const dx = handX + 34 + p * 60;
      const dy = handY + 8 + p * p * 90;
      ctx.beginPath(); ctx.arc(dx, dy, 3.4, 0, Math.PI * 2); ctx.fill();
    }
  }
  text(ctx, 'Gardener Mei', g.x + 172, g.y + 26, 14, '#4a3520', 'bold');
  text(ctx, game.tool === 'can' ? 'can in hand — ready to water' : 'click the can tool to water', g.x + 172, g.y + 48, 12, '#6b5a44');
  text(ctx, 'Tip: watered soil stays moist', g.x + 172, g.y + 68, 12, '#6b5a44');
  text(ctx, 'into the next day.', g.x + 172, g.y + 86, 12, '#6b5a44');
}

// A watering can, drawn once and reused for the gardener and the cursor.
export function drawCan(ctx, x, y, tilt, t) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt);
  ctx.fillStyle = '#3f7fb8';
  roundRect(ctx, -16, -12, 32, 24, 6); ctx.fill();
  ctx.fillStyle = '#356a9c';
  roundRect(ctx, -16, 8, 32, 6, 3); ctx.fill();
  // spout
  ctx.strokeStyle = '#3f7fb8';
  ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(14, -4); ctx.lineTo(30, -14); ctx.stroke();
  ctx.fillStyle = '#7ec8e8';
  ctx.beginPath(); ctx.arc(31, -15, 4, 0, Math.PI * 2); ctx.fill();
  // handle
  ctx.strokeStyle = '#356a9c';
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(-18, 0, 9, Math.PI * 0.5, Math.PI * 1.5); ctx.stroke();
  ctx.restore();
  void t;
}

function drawPond(ctx, t) {
  const p = LAYOUT.pond;
  ctx.fillStyle = '#8ecfe8';
  roundRect(ctx, p.x, p.y, p.w, p.h, 16); ctx.fill();
  ctx.fillStyle = '#6fb8d8';
  ctx.beginPath(); ctx.ellipse(p.x + 46, p.y + 44, 34, 10, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(p.x + 92, p.y + 84, 40, 11, 0, 0, Math.PI * 2); ctx.fill();
  // lily pads
  ctx.fillStyle = '#4d8a3a';
  ctx.beginPath(); ctx.arc(p.x + 34, p.y + 88, 12, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#e87aa1';
  ctx.beginPath(); ctx.arc(p.x + 34, p.y + 82, 4, 0, Math.PI * 2); ctx.fill();
  // ripples
  ctx.strokeStyle = 'rgba(255,255,255,0.7)';
  ctx.lineWidth = 2;
  const rp = (t * 0.6) % 1;
  ctx.beginPath(); ctx.ellipse(p.x + 92, p.y + 40, 10 + rp * 16, 4 + rp * 6, 0, 0, Math.PI * 2); ctx.stroke();
  text(ctx, 'The pond', p.x + p.w / 2, p.y + 18, 13, '#24506b', 'bold', 'center');
  text(ctx, 'rain keeps it full', p.x + p.w / 2, p.y + 112, 11, '#24506b', 'center');
}

// ---- header ----

function drawHeader(ctx, game, areas) {
  const h = LAYOUT.header;
  const { season, dayInSeason } = seasonInfo(game);
  ctx.fillStyle = '#3d6b2f';
  ctx.fillRect(h.x, h.y, h.w, h.h);
  // title leaf
  ctx.fillStyle = '#8fd06a';
  ctx.beginPath(); ctx.ellipse(34, 28, 12, 7, -0.6, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#6db84e';
  ctx.beginPath(); ctx.ellipse(34, 28, 7, 11, 0.5, 0, Math.PI * 2); ctx.fill();
  text(ctx, 'Four Seasons Garden  ·  四季花园', 56, 29, 22, '#fff', 'bold');
  // coins
  ctx.fillStyle = '#f7c948';
  ctx.beginPath(); ctx.arc(560, 28, 11, 0, Math.PI * 2); ctx.fill();
  text(ctx, '¢', 560, 29, 14, '#7a5a00', 'bold', 'center');
  text(ctx, `${game.coins} coins`, 578, 29, 17, '#fff', 'bold');
  // day + season chip
  ctx.fillStyle = season.color;
  roundRect(ctx, 700, 12, 190, 32, 16); ctx.fill();
  text(ctx, `${season.name} ${season.cn} · Day ${game.day} (${dayInSeason}/${season.days})`, 795, 29, 15, '#fff', 'bold', 'center');
  // goal progress
  const pct = Math.min(1, game.coins / COIN_GOAL);
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  roundRect(ctx, 906, 18, 140, 20, 10); ctx.fill();
  ctx.fillStyle = '#f7c948';
  roundRect(ctx, 906, 18, Math.max(20, 140 * pct), 20, 10); ctx.fill();
  text(ctx, `Goal ${COIN_GOAL}`, 976, 29, 12, '#5a4300', 'bold', 'center');
  button(ctx, areas.endDay, 'End Day', { fill: '#f7c948', border: '#a67c00', color: '#5a4300' });
  button(ctx, areas.sound, game.muted ? 'Muted' : 'Sound', { fill: '#e8f0e0', size: 13 });
}

// ---- right panel: calendar, seeds, basket, tools ----

function drawCalendar(ctx, game) {
  const c = LAYOUT.calendar;
  text(ctx, 'Season Calendar  ·  四季日历', c.x, c.y + 4, 15, '#4a3520', 'bold');
  const cardW = 94;
  const gap = 8;
  for (let i = 0; i < SEASONS.length; i++) {
    const s = SEASONS[i];
    const x = c.x + i * (cardW + gap);
    const y = c.y + 18;
    const current = seasonInfo(game).index === i;
    ctx.fillStyle = current ? s.color : '#f4efe4';
    ctx.strokeStyle = current ? '#2f4d1e' : '#c9bd9f';
    ctx.lineWidth = current ? 3 : 1.5;
    roundRect(ctx, x, y, cardW, 104, 10); ctx.fill(); ctx.stroke();
    text(ctx, `${s.name} ${s.cn}`, x + cardW / 2, y + 18, 14, current ? '#fff' : '#5a4632', 'bold', 'center');
    if (current) text(ctx, '● NOW', x + cardW / 2, y + 38, 11, '#fff', 'bold', 'center');
    // five day dots
    for (let d = 0; d < s.days; d++) {
      const dx = x + 16 + d * 16;
      const dy = y + 62;
      const done = current ? d < seasonInfo(game).dayInSeason : i < seasonInfo(game).index;
      const isToday = current && d === seasonInfo(game).dayInSeason - 1;
      ctx.fillStyle = isToday ? '#fff' : done ? s.color : '#d8cdb4';
      ctx.strokeStyle = current ? '#fff' : '#b3a586';
      ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.arc(dx, dy, isToday ? 7 : 5.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }
    const fav = CROPS.find((cr) => cr.season === s.id);
    text(ctx, fav ? `best: ${fav.name.split(' ').pop()}` : '', x + cardW / 2, y + 88, 10.5, current ? '#fff' : '#7a6a52', 'normal', 'center');
  }
}

function drawSeeds(ctx, game, areas) {
  const s = LAYOUT.seeds;
  text(ctx, 'Seed Box  ·  种子 (click a row to plant it)', s.x, s.y + 4, 15, '#4a3520', 'bold');
  for (let i = 0; i < CROPS.length; i++) {
    const crop = CROPS[i];
    const r = areas.seedRows[i];
    const selected = game.selectedCrop === crop.id && game.tool === 'seed';
    const inSeason = crop.season === seasonInfo(game).season.id;
    ctx.fillStyle = selected ? '#fff3c4' : '#fbf7ec';
    ctx.strokeStyle = selected ? '#c98f1b' : '#d8cdb4';
    ctx.lineWidth = selected ? 2.5 : 1.5;
    roundRect(ctx, r.x, r.y, r.w, r.h, 8); ctx.fill(); ctx.stroke();
    // seed colour chip: a mini sprout
    drawCrop(ctx, crop, 1, r.x + 26, r.y + 30, 0);
    text(ctx, `${inSeason ? '★ ' : ''}${crop.name} ${crop.cn}`, r.x + 48, r.y + 13, 14, '#3d2f1d', 'bold');
    text(ctx, `${crop.growDays}d · seed ${crop.seedCost}¢ · sell ${crop.sellPrice}¢${inSeason ? ' (in season)' : ''}`, r.x + 48, r.y + 29, 11, inSeason ? '#b3541e' : '#7a6a52');
    text(ctx, `× ${game.seeds[crop.id]}`, r.x + 272, r.y + 19, 16, '#3d2f1d', 'bold', 'center');
    button(ctx, areas.buyButtons[i], `Buy ${crop.seedCost}¢`, { size: 12, fill: '#e8f0e0' });
  }
}

function drawBasket(ctx, game, areas) {
  const b = LAYOUT.basket;
  text(ctx, 'Harvest Basket  ·  收成', b.x, b.y + 4, 15, '#4a3520', 'bold');
  let x = b.x;
  let any = false;
  for (const crop of CROPS) {
    const n = game.basket[crop.id];
    if (n > 0) any = true;
    ctx.fillStyle = '#fbf7ec';
    ctx.strokeStyle = '#d8cdb4';
    ctx.lineWidth = 1.5;
    roundRect(ctx, x, b.y + 18, 92, 62, 8); ctx.fill(); ctx.stroke();
    drawCrop(ctx, crop, 2, x + 22, b.y + 70, 0);
    text(ctx, `× ${n}`, x + 64, b.y + 49, 16, n > 0 ? '#3d2f1d' : '#b3a586', 'bold', 'center');
    x += 100;
  }
  if (!any) text(ctx, 'Nothing harvested yet — ripe crops glow!', b.x + 4, b.y + 100, 11.5, '#8a7a5e');
  else {
    const value = basketValue(game);
    text(ctx, `Basket value: ${value}¢`, b.x + 4, b.y + 100, 13, '#3d2f1d', 'bold');
  }
  const value = basketValue(game);
  button(ctx, areas.sellAll, `Sell All (+${value}¢)`, { fill: '#7ec850', border: '#3d6b2f', color: '#1e3d12', disabled: value <= 0 });
}

function drawTools(ctx, game, areas) {
  const t = LAYOUT.tools;
  text(ctx, 'Tools  ·  工具', t.x, t.y + 2, 13, '#4a3520', 'bold');
  const defs = [
    ['seed', 'Seed (1-4)'],
    ['can', 'Watering Can (W)'],
    ['hand', 'Harvest Hand (H)'],
  ];
  for (const [id, label] of defs) {
    const r = areas.tools[id];
    const active = game.tool === id;
    button(ctx, r, label, {
      fill: active ? '#ffd94d' : '#fbf7ec',
      border: active ? '#a67c00' : '#c9bd9f',
      size: 13,
    });
  }
}

// ---- footer, overlays, cursor ----

function drawFooter(ctx, game) {
  const f = LAYOUT.footer;
  ctx.fillStyle = '#efe7d3';
  roundRect(ctx, f.x, f.y, f.w, f.h, 10); ctx.fill();
  text(ctx, game.message, f.x + 14, f.y + 20, 14, '#4a3520');
  const hints = 'Click a plot to use the tool  ·  1-4 seeds · W can · H hand · Space end day · M sound';
  text(ctx, hints, f.x + f.w - 14, f.y + 20, 12, '#8a7a5e', 'normal', 'right');
}

function drawGardenFrame(ctx, game, areas, t, now) {
  const g = LAYOUT.garden;
  ctx.fillStyle = '#a8c686';
  roundRect(ctx, g.x - 10, g.y - 10, g.w + 20, g.h + 20, 14); ctx.fill();
  // wooden bed frames
  for (let b = 0; b < 4; b++) {
    const y = g.y + b * (LAYOUT.plot.h + LAYOUT.plot.gapY);
    ctx.fillStyle = '#a97c50';
    roundRect(ctx, g.x - 4, y - 2, 4 * LAYOUT.plot.w + 3 * LAYOUT.plot.gapX + 8, LAYOUT.plot.h + 4, 8);
    ctx.fill();
  }
  for (let i = 0; i < game.plots.length; i++) {
    const r = areas.plots[i];
    const plot = game.plots[i];
    drawSoil(ctx, r, plot.moisture, plot.weed);
    if (plot.crop && !plot.weed) {
      const crop = cropById(plot.crop);
      const stage = stageOf(plot);
      drawCrop(ctx, crop, stage, r.x + r.w / 2, r.y + r.h - 22, t);
      if (isRipe(plot)) {
        drawSparkle(ctx, r.x + r.w / 2 - 24, r.y + 26 + Math.sin(t * 2) * 2, t + i);
        drawSparkle(ctx, r.x + r.w / 2 + 26, r.y + 40 - Math.sin(t * 2) * 2, t + i * 2);
        text(ctx, 'RIPE!', r.x + r.w / 2, r.y + 16, 12, '#fff', 'bold', 'center');
      } else {
        text(ctx, STAGE_NAMES[stage], r.x + r.w / 2, r.y + 16, 11, 'rgba(255,255,255,0.85)', 'bold', 'center');
      }
      // moisture pips
      for (let m = 0; m < 2; m++) {
        ctx.fillStyle = m < plot.moisture ? '#7ec8e8' : 'rgba(255,255,255,0.35)';
        ctx.beginPath(); ctx.arc(r.x + r.w - 22 + m * 12, r.y + 16, 4, 0, Math.PI * 2); ctx.fill();
      }
    }
    if (game.hoverPlot === i && game.phase === 'play') {
      ctx.strokeStyle = '#ffe066';
      ctx.lineWidth = 3;
      roundRect(ctx, r.x + 2, r.y + 4, r.w - 4, r.h - 8, 10); ctx.stroke();
    }
  }
  void now;
}

function drawTitleOverlay(ctx, game, areas) {
  // A slim card over the garden's left half only: the title stays readable
  // while the beds, the calendar and the seed box stay visible around it.
  ctx.fillStyle = 'rgba(30, 50, 20, 0.28)';
  ctx.fillRect(0, 56, VIEW.width, 664);
  ctx.fillStyle = '#fff8e7';
  roundRect(ctx, 180, 140, 620, 290, 18); ctx.fill();
  ctx.strokeStyle = '#8a6b46';
  ctx.lineWidth = 3;
  roundRect(ctx, 180, 140, 620, 290, 18); ctx.stroke();
  text(ctx, 'Four Seasons Garden', 490, 190, 38, '#3d6b2f', 'bold', 'center');
  text(ctx, '四 季 花 园', 490, 230, 22, '#b3541e', 'bold', 'center');
  text(ctx, 'Plant in spring, water every day, harvest in season —', 490, 280, 15, '#4a3520', 'normal', 'center');
  text(ctx, 'and earn 200 coins before the year ends.', 490, 304, 15, '#4a3520', 'normal', 'center');
  text(ctx, 'Sweet Pea loves spring · Ruby Tomato loves summer', 490, 338, 13, '#6b5a44', 'normal', 'center');
  text(ctx, 'Amber Pumpkin loves autumn · Frost Kale loves winter', 490, 360, 13, '#6b5a44', 'normal', 'center');
  button(ctx, areas.start, 'Start Gardening', { fill: '#7ec850', border: '#3d6b2f', color: '#1e3d12', size: 19 });
}

function drawEndOverlay(ctx, game, areas) {
  const won = game.phase === 'won';
  ctx.fillStyle = 'rgba(30, 50, 20, 0.5)';
  ctx.fillRect(0, 56, VIEW.width, 664);
  ctx.fillStyle = '#fff8e7';
  roundRect(ctx, 340, 150, 600, 300, 18); ctx.fill();
  ctx.strokeStyle = '#8a6b46';
  ctx.lineWidth = 3;
  roundRect(ctx, 340, 150, 600, 300, 18); ctx.stroke();
  text(ctx, won ? 'Harvest Festival!' : 'The Year Ends…', 640, 210, 36, won ? '#3d6b2f' : '#8a5a2a', 'bold', 'center');
  text(ctx, won ? '丰收节快乐！' : '明年再来！', 640, 252, 22, '#b3541e', 'bold', 'center');
  text(ctx, `Coins: ${game.coins}  (goal ${COIN_GOAL})   ·   Harvested: ${game.harvestedTotal}   ·   Sold: ${game.soldTotal}¢`, 640, 306, 16, '#4a3520', 'normal', 'center');
  text(ctx, `Planted ${game.stats.planted} · Watered ${game.stats.watered} · Weeds pulled ${game.stats.weedsPulled}`, 640, 336, 14, '#6b5a44', 'normal', 'center');
  text(ctx, won ? 'Your garden paid for itself. The village eats well this winter.' : 'The soil remembers every seed. Plant smarter next year.', 640, 372, 14, '#6b5a44', 'normal', 'center');
  button(ctx, areas.again, 'Play Again', { fill: '#7ec850', border: '#3d6b2f', color: '#1e3d12', size: 18 });
}

// ---- main entry ----

export function drawGame(ctx, game, t, now) {
  const areas = hitAreas(game);
  const { season } = seasonInfo(game);
  // sky / grass background tints with the season
  ctx.fillStyle = season.light;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  drawHeader(ctx, game, areas);
  drawGardenFrame(ctx, game, areas, t, now);
  drawGardener(ctx, game, t, now);
  drawPond(ctx, t);
  // right panel
  ctx.fillStyle = '#f4efe0';
  roundRect(ctx, LAYOUT.panel.x - 8, LAYOUT.panel.y - 8, LAYOUT.panel.w + 16, LAYOUT.panel.h + 16, 14);
  ctx.fill();
  ctx.strokeStyle = '#c9bd9f';
  ctx.lineWidth = 2;
  roundRect(ctx, LAYOUT.panel.x - 8, LAYOUT.panel.y - 8, LAYOUT.panel.w + 16, LAYOUT.panel.h + 16, 14);
  ctx.stroke();
  drawCalendar(ctx, game);
  drawSeeds(ctx, game, areas);
  drawBasket(ctx, game, areas);
  drawTools(ctx, game, areas);
  drawFooter(ctx, game);
  // cursor: the watering can follows the mouse when it is the active tool
  if (game.tool === 'can' && game.mouse.inside && game.phase === 'play') {
    drawCan(ctx, game.mouse.x, game.mouse.y - 6, -0.35, t);
  }
  if (game.phase === 'title') drawTitleOverlay(ctx, game, areas);
  if (game.phase === 'won' || game.phase === 'lost') drawEndOverlay(ctx, game, areas);
  return areas;
}
