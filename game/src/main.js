// Four Seasons Garden — bootstrap and game loop.
// One file, one job: wire the canvas, the state, the input and the
// renderer together, then run the animation loop. A ?shot= URL parameter
// switches to a frozen staged scene for screenshots; without it the game
// starts on its title screen and plays live.

import { VIEW } from './config.js';
import { createGame } from './state.js';
import { drawGame } from './render.js';
import { attachInput } from './input.js';
import { playSound, setMuted } from './audio.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW.width;
canvas.height = VIEW.height;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = params.get('seed');
const seed = seedParam ? Number(seedParam) : (Date.now() % 2147483647);

const game = createGame(seed);
window.__garden = game; // playtest hook: lets an automated browser read the state
let frozenTime = 0;

if (shot) {
  // Screenshot mode: a fixed scene, a fixed clock, one frame. The render
  // time is pinned so sparkles, sway and droplets never move between runs.
  game.shotMode = true;
  applyShot(game, shot);
  frozenTime = 1.2;
  drawGame(ctx, game, frozenTime, 1000);
  document.title = `Four Seasons Garden — shot ${shot}`;
} else {
  setMuted(false);
  attachInput(canvas, game, playSound);
  let last = performance.now();
  function frame(now) {
    const t = now / 1000;
    game.messageAge += now - last;
    last = now;
    drawGame(ctx, game, t, now);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
