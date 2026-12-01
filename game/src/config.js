// Four Seasons Garden — game configuration.
// One file, one job: every number that tunes the game lives here so the
// balance (costs, growth times, season lengths, the coin goal) can be read
// and changed in a single place. No other module hard-codes these values.

export const VIEW = { width: 1280, height: 720 };

// Four seasons, five days each: a full year is 20 days.
export const SEASONS = [
  { id: 'spring', name: 'Spring', cn: '春', color: '#7ec850', light: '#e8f7d9', days: 5 },
  { id: 'summer', name: 'Summer', cn: '夏', color: '#f2a541', light: '#fdf0d5', days: 5 },
  { id: 'autumn', name: 'Autumn', cn: '秋', color: '#d97b29', light: '#fbe8d3', days: 5 },
  { id: 'winter', name: 'Winter', cn: '冬', color: '#6fa8c9', light: '#dceefb', days: 5 },
];
export const DAYS_PER_SEASON = 5;
export const YEAR_DAYS = 20;

// Four original crops, one for each season. A crop grows at full speed in
// its own season and at half speed outside it; selling in its own season
// pays a premium, so the choice is always "plant now, or wait for the
// season that rewards it".
export const CROPS = [
  {
    id: 'pea', name: 'Sweet Pea', cn: '甜豌豆', season: 'spring',
    seedCost: 2, sellPrice: 5, growDays: 2,
    leaf: '#58a83c', stem: '#3f7d2c', fruit: '#e87aa1', fruitName: 'pods',
    blurb: 'Fast and cheerful. Pays back in two watered days.',
  },
  {
    id: 'tomato', name: 'Ruby Tomato', cn: '红宝石番茄', season: 'summer',
    seedCost: 4, sellPrice: 10, growDays: 3,
    leaf: '#3e8e2f', stem: '#2f6b22', fruit: '#e23b2e', fruitName: 'tomatoes',
    blurb: 'A summer bush heavy with red fruit.',
  },
  {
    id: 'pumpkin', name: 'Amber Pumpkin', cn: '琥珀南瓜', season: 'autumn',
    seedCost: 6, sellPrice: 18, growDays: 4,
    leaf: '#4d8a2f', stem: '#3a6b22', fruit: '#f08c1e', fruitName: 'pumpkins',
    blurb: 'Slow, huge, and worth the wait in autumn.',
  },
  {
    id: 'kale', name: 'Frost Kale', cn: '霜叶甘蓝', season: 'winter',
    seedCost: 3, sellPrice: 8, growDays: 3,
    leaf: '#5b8fb0', stem: '#3f6d8a', fruit: '#bfe3f0', fruitName: 'leaves',
    blurb: 'The only crop that loves the cold.',
  },
];

export const STAGE_COUNT = 5; // 0 seed, 1 sprout, 2 seedling, 3 growing, 4 ripe
export const STAGE_NAMES = ['Seed', 'Sprout', 'Seedling', 'Growing', 'Ripe!'];

// The garden: four beds, four plots each.
export const BEDS = 4;
export const PLOTS_PER_BED = 4;

// Economy and goals.
export const START_COINS = 30;
export const START_SEEDS = { pea: 4, tomato: 2, pumpkin: 2, kale: 2 };
export const COIN_GOAL = 200; // reach this by the end of day 20 to win
export const IN_SEASON_SELL_BONUS = 1.5;
export const WEED_CHANCE = 0.12; // per plot, rolled at each day's end

// Tool ids.
export const TOOLS = { seed: 'seed', can: 'can', hand: 'hand' };

// Layout of the 1280x720 canvas, shared by render and input so a click and
// a drawing always agree about where a plot, button or panel is.
export const LAYOUT = {
  header: { x: 0, y: 0, w: 1280, h: 56 },
  garden: { x: 24, y: 72, w: 776, h: 480 },
  plot: { w: 182, h: 108, gapX: 14, gapY: 12 },
  gardener: { x: 40, y: 576, w: 220, h: 128 },
  pond: { x: 660, y: 576, w: 140, h: 128 },
  panel: { x: 824, y: 72, w: 432, h: 632 },
  calendar: { x: 840, y: 84, w: 400, h: 132 },
  seeds: { x: 840, y: 228, w: 400, h: 190 },
  basket: { x: 840, y: 430, w: 400, h: 130 },
  tools: { x: 840, y: 572, w: 400, h: 60 },
  footer: { x: 24, y: 668, w: 1232, h: 40 },
};

export function cropById(id) {
  return CROPS.find((c) => c.id === id);
}

export function seasonOfDay(day) {
  // day is 1-based; returns { season, dayInSeason }.
  const index = Math.min(SEASONS.length - 1, Math.floor((day - 1) / DAYS_PER_SEASON));
  return { season: SEASONS[index], dayInSeason: ((day - 1) % DAYS_PER_SEASON) + 1, index };
}
