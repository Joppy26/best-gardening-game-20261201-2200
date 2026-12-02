// Every tuning number and colour for Sprout Hollow in one place. The playfield is a fixed
// 1280x720 logical area; the renderer scales it to the window, so no rule below depends on the
// screen size. No dashes are used anywhere in this file.

export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** The garden is 4 columns by 3 rows of beds. */
export const GARDEN = { cols: 4, rows: 3, x: 232, y: 96, bedWidth: 248, bedHeight: 168, gapX: 14, gapY: 14 };

/** The left panel holds the seed pouch, the watering can and the harvest basket. */
export const PANEL = { x: 0, y: 72, width: 216 };

/** The top bar holds the title, the coins and the season calendar. */
export const TOPBAR = { height: 72 };

/** Days in one season, and seasons in one full game. */
export const SEASON_DAYS = 7;
export const SEASON_COUNT = 4;
export const TOTAL_DAYS = SEASON_DAYS * SEASON_COUNT;

/** Coins the player starts with, and the goal that wins the season banner. */
export const START_COINS = 30;
export const GOAL_COINS = 400;

/** The watering can holds this many waters; watering one bed costs one. */
export const CAN_MAX = 6;

/** A bed counts as watered overnight when its moisture is at least this. */
export const WATERED_AT = 30;

/** Moisture a watering adds, and moisture lost overnight. */
export const WATER_ADD = 70;
export const MOISTURE_LOSS = 35;

/** Chance of overnight rain, which waters every bed for free. */
export const RAIN_CHANCE = 0.25;

/** Where the best coins total is kept between visits (this browser only). */
export const BEST_KEY = 'sprout-hollow.best-coins';

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

export const PALETTE = {
  topbar: '#fdf6e3',
  topbarEdge: '#d9c9a3',
  panel: '#f7efdc',
  panelEdge: '#d9c9a3',
  ink: '#3b2f23',
  muted: '#7a6a55',
  gold: '#e0a100',
  coin: '#f2c94c',
  soilDry: '#b98a5e',
  soilWet: '#7d5233',
  soilEdge: '#6b4a2f',
  sprout: '#4e9b47',
  leaf: '#3f8f3a',
  stem: '#2f7a2e',
  water: '#4aa8dd',
  well: '#7fb3d5',
  button: '#5da93f',
  buttonInk: '#ffffff',
  buttonEdge: '#3f7d2c',
  danger: '#c0392b',
  panelDark: '#2e4a2f',
};

export const SEASON_PALETTE = [
  { grass: '#8fce6e', grassDark: '#79bd58', sky: '#cdeeda', name: 'Spring', tint: '#7ec850' },
  { grass: '#69b34c', grassDark: '#58a03e', sky: '#e8f7c9', name: 'Summer', tint: '#e0a100' },
  { grass: '#c99a4e', grassDark: '#b3853f', sky: '#f7e3c0', name: 'Autumn', tint: '#c96a2b' },
  { grass: '#dfe7ea', grassDark: '#c9d4d8', sky: '#eef4f6', name: 'Winter', tint: '#5b8ba6' },
];
