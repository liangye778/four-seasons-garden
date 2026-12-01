// Four Seasons Garden — staged scenes for screenshots.
// One file, one job: given a shot name (?shot=start|play|water|harvest),
// put the game into one fixed, good-looking state with no randomness left
// in it, so the same URL always renders the same picture. The live game
// never calls this; only the screenshot run does.
// Every shot shows the four things the bounty asks for on one screen:
// beds with crops at several stages, the watering can in hand, the seed
// and harvest inventory, and the season calendar.

import { CROPS } from './config.js';
import { createGame, startGame } from './state.js';
import { seedFromString } from './random.js';

// Plant a crop at an exact growth stage: progress is set as a fraction of
// the crop's growDays, which stageOf() turns into a visible stage.
function stagePlant(game, plotIndex, cropId, stage) {
  const crop = CROPS.find((c) => c.id === cropId);
  const plot = game.plots[plotIndex];
  plot.crop = cropId;
  plot.progress = (stage / 5) * crop.growDays + 0.01;
  plot.moisture = stage >= 4 ? 1 : 2;
  plot.weed = false;
}

export function applyShot(game, shot) {
  // Re-seed from the shot name so every run of the same shot is identical.
  game.rng = (function () {
    let a = seedFromString(shot) >>> 0;
    return function next() {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  })();

  if (shot === 'start') {
    // Title screen over a spring garden already growing at every stage.
    game.day = 1;
    game.coins = 30;
    stagePlant(game, 0, 'pea', 1);
    stagePlant(game, 1, 'pea', 2);
    stagePlant(game, 2, 'pea', 3);
    stagePlant(game, 3, 'pea', 4);
    stagePlant(game, 4, 'tomato', 2);
    stagePlant(game, 5, 'tomato', 3);
    stagePlant(game, 8, 'pumpkin', 1);
    stagePlant(game, 9, 'kale', 3);
    stagePlant(game, 12, 'kale', 4);
    game.phase = 'title';
    game.message = 'Plant in spring, water every day, harvest in season.';
    return;
  }

  startGame(game);
  game.tool = 'can';

  if (shot === 'play') {
    // A summer day in full swing: every stage visible, can in hand.
    game.day = 7;
    game.coins = 86;
    game.seeds = { pea: 3, tomato: 5, pumpkin: 2, kale: 1 };
    game.basket = { pea: 2, tomato: 1, pumpkin: 0, kale: 0 };
    stagePlant(game, 0, 'pea', 4);
    stagePlant(game, 1, 'pea', 2);
    stagePlant(game, 2, 'tomato', 3);
    stagePlant(game, 3, 'tomato', 4);
    stagePlant(game, 4, 'tomato', 1);
    stagePlant(game, 5, 'pumpkin', 2);
    stagePlant(game, 6, 'pea', 3);
    stagePlant(game, 8, 'tomato', 4);
    stagePlant(game, 9, 'pumpkin', 3);
    stagePlant(game, 10, 'kale', 2);
    stagePlant(game, 13, 'pea', 1);
    game.plots[7].weed = true;
    game.pouring = { plot: 2, until: 1e9 };
    game.message = 'Summer, day 2 — the tomatoes are nearly ripe. Water, then harvest!';
  } else if (shot === 'water') {
    // The watering moment: can tipping, droplets in the air, a ripe crop.
    game.day = 12;
    game.coins = 124;
    game.seeds = { pea: 2, tomato: 2, pumpkin: 4, kale: 2 };
    game.basket = { pea: 3, tomato: 2, pumpkin: 0, kale: 1 };
    stagePlant(game, 0, 'pumpkin', 3);
    stagePlant(game, 1, 'pumpkin', 4);
    stagePlant(game, 2, 'pumpkin', 2);
    stagePlant(game, 3, 'tomato', 4);
    stagePlant(game, 4, 'tomato', 3);
    stagePlant(game, 5, 'pumpkin', 1);
    stagePlant(game, 6, 'kale', 3);
    stagePlant(game, 8, 'pumpkin', 4);
    stagePlant(game, 9, 'tomato', 2);
    stagePlant(game, 10, 'pea', 4);
    game.pouring = { plot: 1, until: 1e9 };
    game.hoverPlot = 1;
    game.mouse = { x: 300, y: 300, inside: true };
    game.message = 'Autumn rain is coming — but the pumpkins still want a drink.';
  } else if (shot === 'harvest') {
    // Harvest festival: full basket, ripe pumpkins everywhere, coins high.
    game.day = 16;
    game.coins = 164;
    game.seeds = { pea: 1, tomato: 1, pumpkin: 2, kale: 5 };
    game.basket = { pea: 4, tomato: 3, pumpkin: 2, kale: 1 };
    stagePlant(game, 0, 'pumpkin', 4);
    stagePlant(game, 1, 'pumpkin', 4);
    stagePlant(game, 2, 'pumpkin', 3);
    stagePlant(game, 3, 'tomato', 4);
    stagePlant(game, 4, 'kale', 4);
    stagePlant(game, 5, 'pumpkin', 4);
    stagePlant(game, 6, 'tomato', 3);
    stagePlant(game, 8, 'kale', 2);
    stagePlant(game, 9, 'pumpkin', 1);
    stagePlant(game, 12, 'kale', 3);
    game.tool = 'hand';
    game.message = 'Harvest festival! The basket is full — sell it all and push for 200 coins.';
  } else {
    game.message = 'Unknown shot — playing the garden as-is.';
  }
}

export function createShotGame(shot) {
  const game = createGame(seedFromString(shot || 'play'));
  applyShot(game, shot || 'play');
  return game;
}
