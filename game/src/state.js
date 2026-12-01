// Four Seasons Garden — game state and rules.
// One file, one job: the whole simulation. No drawing and no input here,
// only plain data and the rules that change it: planting, watering, growth,
// weeds, harvest, selling, the day/season clock and the win condition.
// render.js reads this state; input.js calls these functions.

import {
  BEDS, PLOTS_PER_BED, CROPS, START_COINS, START_SEEDS, COIN_GOAL,
  IN_SEASON_SELL_BONUS, WEED_CHANCE, seasonOfDay, cropById,
} from './config.js';
import { makeRng } from './random.js';

export function emptyPlot() {
  return { crop: null, progress: 0, moisture: 0, weed: false };
}

export function createGame(seed) {
  const rng = makeRng(seed >>> 0);
  const plots = [];
  for (let b = 0; b < BEDS; b++) {
    for (let p = 0; p < PLOTS_PER_BED; p++) plots.push(emptyPlot());
  }
  return {
    rng,
    plots,
    day: 1,
    coins: START_COINS,
    seeds: { ...START_SEEDS },
    basket: { pea: 0, tomato: 0, pumpkin: 0, kale: 0 },
    harvestedTotal: 0,
    soldTotal: 0,
    tool: 'can', // the watering can is in hand from the first moment
    selectedCrop: 'pea',
    hoverPlot: -1,
    mouse: { x: -1, y: -1, inside: false },
    phase: 'title', // title | play | won | lost
    message: 'Welcome to Four Seasons Garden! Pick a seed, plant it, water it, harvest it.',
    messageAge: 0,
    pouring: null, // { plot, until } while the can is tipping over a plot
    sparkles: [], // { x, y, born, life } floating glints on ripe crops
    muted: false,
    stats: { planted: 0, watered: 0, harvested: 0, weedsPulled: 0 },
  };
}

export function seasonInfo(game) {
  return seasonOfDay(game.day);
}

export function stageOf(plot) {
  if (!plot.crop) return -1;
  const crop = cropById(plot.crop);
  const ratio = Math.min(1, plot.progress / crop.growDays);
  return Math.min(4, Math.floor(ratio * 5));
}

export function isRipe(plot) {
  return plot.crop !== null && stageOf(plot) >= 4;
}

export function plotAt(game, bed, index) {
  return game.plots[bed * PLOTS_PER_BED + index];
}

function setMessage(game, text) {
  game.message = text;
  game.messageAge = 0;
}

// Plant the selected seed in an empty, weed-free plot.
export function plantSeed(game, plotIndex, sfx) {
  const plot = game.plots[plotIndex];
  if (!plot) return false;
  if (plot.weed) { setMessage(game, 'A weed is in the way — click it to pull it out first.'); sfx?.('error'); return false; }
  if (plot.crop) { setMessage(game, 'Something is already growing here.'); sfx?.('error'); return false; }
  const crop = cropById(game.selectedCrop);
  if (game.seeds[crop.id] <= 0) {
    setMessage(game, `Out of ${crop.name} seeds — buy more in the seed box (right).`);
    sfx?.('error');
    return false;
  }
  game.seeds[crop.id] -= 1;
  plot.crop = crop.id;
  plot.progress = 0;
  plot.moisture = 0;
  game.stats.planted += 1;
  setMessage(game, `Planted ${crop.name}. Water it so it can grow!`);
  sfx?.('plant');
  return true;
}

// Tip the can over a plot: the soil holds water into the next day.
export function waterPlot(game, plotIndex, sfx, now) {
  const plot = game.plots[plotIndex];
  if (!plot) return false;
  if (plot.weed) { setMessage(game, 'Pull the weed first — water feeds weeds too.'); sfx?.('error'); return false; }
  if (!plot.crop) { setMessage(game, 'Nothing planted here yet. Pick a seed and plant first.'); sfx?.('error'); return false; }
  if (plot.moisture >= 2) { setMessage(game, 'This soil is already soaked.'); return false; }
  plot.moisture = 2;
  game.pouring = { plot: plotIndex, until: (now ?? 0) + 650 };
  game.stats.watered += 1;
  setMessage(game, 'Watered! Moist soil carries into tomorrow.');
  sfx?.('water');
  return true;
}

// Pull a weed out of a plot.
export function pullWeed(game, plotIndex, sfx) {
  const plot = game.plots[plotIndex];
  if (!plot || !plot.weed) return false;
  plot.weed = false;
  game.stats.weedsPulled += 1;
  setMessage(game, 'Weed pulled. The bed breathes again.');
  sfx?.('weed');
  return true;
}

// Pick a ripe crop into the basket.
export function harvestPlot(game, plotIndex, sfx) {
  const plot = game.plots[plotIndex];
  if (!plot) return false;
  if (plot.weed) return pullWeed(game, plotIndex, sfx);
  if (!plot.crop) { setMessage(game, 'Nothing to harvest here.'); sfx?.('error'); return false; }
  if (!isRipe(plot)) {
    const crop = cropById(plot.crop);
    setMessage(game, `${crop.name} is not ripe yet — keep watering it.`);
    sfx?.('error');
    return false;
  }
  const crop = cropById(plot.crop);
  game.basket[crop.id] += 1;
  game.harvestedTotal += 1;
  game.stats.harvested += 1;
  plot.crop = null;
  plot.progress = 0;
  plot.moisture = 1; // the bed stays a little damp after a harvest
  setMessage(game, `Harvested a ${crop.name}! Sell it in the basket when its season pays best.`);
  sfx?.('harvest');
  return true;
}

// Buy one seed of a crop with coins.
export function buySeed(game, cropId, sfx) {
  const crop = cropById(cropId);
  if (game.coins < crop.seedCost) {
    setMessage(game, `Not enough coins for ${crop.name} seeds — sell some harvest first.`);
    sfx?.('error');
    return false;
  }
  game.coins -= crop.seedCost;
  game.seeds[cropId] += 1;
  setMessage(game, `Bought 1 ${crop.name} seed for ${crop.seedCost} coins.`);
  sfx?.('coin');
  return true;
}

// Sell the whole basket. Crops sold in their own season pay a premium.
export function sellBasket(game, sfx) {
  const { season } = seasonInfo(game);
  let total = 0;
  let count = 0;
  const lines = [];
  for (const crop of CROPS) {
    const n = game.basket[crop.id];
    if (n <= 0) continue;
    const inSeason = crop.season === season.id;
    const price = Math.round(crop.sellPrice * (inSeason ? IN_SEASON_SELL_BONUS : 1));
    total += n * price;
    count += n;
    lines.push(`${n}× ${crop.name} @ ${price}`);
    game.basket[crop.id] = 0;
  }
  if (count === 0) {
    setMessage(game, 'The basket is empty — harvest something ripe first.');
    sfx?.('error');
    return false;
  }
  game.coins += total;
  game.soldTotal += total;
  setMessage(game, `Sold ${count} harvest for ${total} coins (${lines.join(', ')}).`);
  sfx?.('sell');
  return true;
}

// End the day: watered crops grow, soil dries a little, weeds may sprout,
// the season may turn, and the year may end.
export function endDay(game, sfx) {
  if (game.phase !== 'play') return false;
  const { season, index } = seasonInfo(game);
  for (const plot of game.plots) {
    if (plot.crop && !plot.weed && plot.moisture > 0) {
      const crop = cropById(plot.crop);
      const inSeason = crop.season === season.id;
      plot.progress += inSeason ? 1 : 0.5;
      plot.moisture = Math.max(0, plot.moisture - 1);
    } else if (plot.moisture > 0) {
      plot.moisture = Math.max(0, plot.moisture - 1);
    }
  }
  // Weeds: a dry roll per plot, seeded so screenshots replay identically.
  for (const plot of game.plots) {
    if (!plot.weed && game.rng() < WEED_CHANCE) plot.weed = true;
  }
  game.day += 1;
  const next = seasonOfDay(game.day);
  if (game.day > 20) {
    game.phase = game.coins >= COIN_GOAL ? 'won' : 'lost';
    setMessage(game, game.phase === 'won'
      ? `A full year, ${game.coins} coins — the garden paid for itself!`
      : `The year ended at ${game.coins} coins (goal ${COIN_GOAL}). The soil remembers — try again!`);
    sfx?.(game.phase === 'won' ? 'win' : 'lose');
    return true;
  }
  if (next.index !== index) {
    setMessage(game, `${next.season.name} arrives! ${next.season.id === 'winter' ? 'Only Frost Kale loves the cold now.' : `Time to plant ${CROPS.find((c) => c.season === next.season.id).name}.`}`);
  } else {
    setMessage(game, `Day ${game.day} — ${next.season.name}, day ${next.dayInSeason} of ${next.season.days}. Water what you planted!`);
  }
  sfx?.('day');
  return true;
}

export function startGame(game) {
  game.phase = 'play';
  setMessage(game, 'Day 1 — Spring. Plant Sweet Peas, water them, and watch them grow.');
}

export function basketValue(game) {
  const { season } = seasonInfo(game);
  let total = 0;
  for (const crop of CROPS) {
    const inSeason = crop.season === season.id;
    total += game.basket[crop.id] * Math.round(crop.sellPrice * (inSeason ? IN_SEASON_SELL_BONUS : 1));
  }
  return total;
}
