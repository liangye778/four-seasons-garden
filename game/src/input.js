// Four Seasons Garden — mouse and keyboard input.
// One file, one job: translate clicks and keys into calls on state.js.
// It asks render.js for the hit rectangles, so the clickable area is
// always exactly the rectangle that was drawn.

import { CROPS } from './config.js';
import { hitAreas } from './render.js';
import {
  plantSeed, waterPlot, harvestPlot, buySeed, sellBasket, endDay,
  startGame, pullWeed, createGame,
} from './state.js';
import { playSound, ensureAudio, setMuted } from './audio.js';

function inside(r, x, y) {
  return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
}

export function attachInput(canvas, game, sfx) {
  const areas = () => hitAreas(game);

  function canvasPoint(event) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    return {
      x: (event.clientX - rect.left) * scaleX,
      y: (event.clientY - rect.top) * scaleY,
    };
  }

  function refreshHover(point) {
    game.mouse.x = point.x;
    game.mouse.y = point.y;
    game.mouse.inside = true;
    game.hoverPlot = -1;
    const a = areas();
    for (let i = 0; i < a.plots.length; i++) {
      if (inside(a.plots[i], point.x, point.y)) { game.hoverPlot = i; break; }
    }
  }

  canvas.addEventListener('pointermove', (event) => {
    refreshHover(canvasPoint(event));
  });
  canvas.addEventListener('pointerleave', () => {
    game.mouse.inside = false;
    game.hoverPlot = -1;
  });

  canvas.addEventListener('pointerdown', (event) => {
    ensureAudio();
    const p = canvasPoint(event);
    refreshHover(p);
    const a = areas();

    if (game.phase === 'title') {
      if (inside(a.start, p.x, p.y)) { startGame(game); sfx('day'); }
      return;
    }
    if (game.phase === 'won' || game.phase === 'lost') {
      if (inside(a.again, p.x, p.y)) {
        const fresh = createGame((Math.random() * 1e9) | 0);
        Object.assign(game, fresh);
        game.phase = 'play';
      }
      return;
    }

    // header buttons
    if (inside(a.endDay, p.x, p.y)) { endDay(game, sfx); return; }
    if (inside(a.sound, p.x, p.y)) {
      game.muted = !game.muted;
      setMuted(game.muted);
      return;
    }
    // seed rows: select the crop (and switch to the seed tool)
    for (let i = 0; i < a.seedRows.length; i++) {
      if (inside(a.buyButtons[i], p.x, p.y)) { buySeed(game, CROPS[i].id, sfx); return; }
      if (inside(a.seedRows[i], p.x, p.y)) {
        game.selectedCrop = CROPS[i].id;
        game.tool = 'seed';
        return;
      }
    }
    if (inside(a.sellAll, p.x, p.y)) { sellBasket(game, sfx); return; }
    // tool buttons
    if (inside(a.tools.seed, p.x, p.y)) { game.tool = 'seed'; return; }
    if (inside(a.tools.can, p.x, p.y)) { game.tool = 'can'; return; }
    if (inside(a.tools.hand, p.x, p.y)) { game.tool = 'hand'; return; }
    // garden plots: the active tool decides the action
    for (let i = 0; i < a.plots.length; i++) {
      if (!inside(a.plots[i], p.x, p.y)) continue;
      const plot = game.plots[i];
      if (plot.weed) { pullWeed(game, i, sfx); return; }
      if (game.tool === 'seed') plantSeed(game, i, sfx);
      else if (game.tool === 'can') waterPlot(game, i, sfx, performance.now());
      else harvestPlot(game, i, sfx);
      return;
    }
  });

  window.addEventListener('keydown', (event) => {
    if (game.phase === 'title' && (event.key === 'Enter' || event.key === ' ')) {
      startGame(game);
      sfx('day');
      return;
    }
    if (game.phase !== 'play') return;
    const idx = ['1', '2', '3', '4'].indexOf(event.key);
    if (idx >= 0) { game.selectedCrop = CROPS[idx].id; game.tool = 'seed'; return; }
    if (event.key === 'w' || event.key === 'W') { game.tool = 'can'; return; }
    if (event.key === 'h' || event.key === 'H') { game.tool = 'hand'; return; }
    if (event.key === ' ') { event.preventDefault(); endDay(game, sfx); return; }
    if (event.key === 'm' || event.key === 'M') {
      game.muted = !game.muted;
      setMuted(game.muted);
    }
  });
}
