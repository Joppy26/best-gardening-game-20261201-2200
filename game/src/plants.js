// The crops and the seasons: every crop's name, look, schedule and price, and which season
// rewards it. All names are invented for this game; nothing is borrowed from another game.
// Growth runs through 5 visible stages: seed, sprout, growing, budding, mature.

export const CROPS = [
  {
    id: 'sunroot',
    name: 'Sunroot',
    key: '1',
    days: 2,
    seedPrice: 4,
    sellPrice: 9,
    season: 0,
    blurb: 'Quick and sunny',
    fruit: '#f08c1e',
    fruitDark: '#c96a10',
    flower: '#ffd94d',
    leaf: '#4e9b47',
  },
  {
    id: 'moonberry',
    name: 'Moonberry',
    key: '2',
    days: 3,
    seedPrice: 8,
    sellPrice: 20,
    season: 1,
    blurb: 'Sweet night berries',
    fruit: '#7a4fd0',
    fruitDark: '#5b34a8',
    flower: '#c9a7ff',
    leaf: '#3f8f6e',
  },
  {
    id: 'emberpepper',
    name: 'Ember Pepper',
    key: '3',
    days: 4,
    seedPrice: 12,
    sellPrice: 32,
    season: 2,
    blurb: 'Warm with a kick',
    fruit: '#d9382b',
    fruitDark: '#a91f16',
    flower: '#ff8a5c',
    leaf: '#2f7a2e',
  },
  {
    id: 'cloudmelon',
    name: 'Cloud Melon',
    key: '4',
    days: 5,
    seedPrice: 20,
    sellPrice: 55,
    season: 3,
    blurb: 'Big, slow, precious',
    fruit: '#a8d8a0',
    fruitDark: '#7fb877',
    flower: '#ffffff',
    leaf: '#3f8f3a',
  },
];

export const SEASONS = ['Spring', 'Summer', 'Autumn', 'Winter'];

/** The five growth stages, as a fraction of the crop's full growing time. */
export const STAGES = ['seed', 'sprout', 'growing', 'budding', 'mature'];

/** Stage of a crop from its progress (0 to 1). */
export function stageOf(progress) {
  if (progress >= 1) return 4;
  if (progress >= 0.75) return 3;
  if (progress >= 0.45) return 2;
  if (progress >= 0.15) return 1;
  return 0;
}

/** Stage name for a crop's progress, for the HUD and the morning report. */
export function stageName(progress) {
  return STAGES[stageOf(progress)];
}

/** Coins a harvest pays: double when the crop is picked in its own season. */
export function harvestValue(crop, seasonIndex) {
  return crop.season === seasonIndex ? crop.sellPrice * 2 : crop.sellPrice;
}

/** True when the crop is in its favourite season right now. */
export function inSeason(crop, seasonIndex) {
  return crop.season === seasonIndex;
}
