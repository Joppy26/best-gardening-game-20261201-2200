// The screenshot scenes behind ?shot=cover|plant|harvest|autumn. Each one plays the real
// rules forward from a fresh world for a fixed number of days, with a fixed seed and a fixed
// script of planting, watering and harvesting, so the frame is what a real game looks like
// and the same seed always gives the same frame. The morning report is dismissed before the
// shot so the garden itself fills the frame.

import { CROPS } from './plants.js';
import { SCREEN_PLAY } from './render.js';

const ROTATION = ['sunroot', 'moonberry', 'emberpepper', 'cloudmelon'];
const BED_COUNT = 12;

/** A realistic starting pouch for the script: enough to begin, the rest is bought with coins. */
function stockSeeds(world) {
  world.state.seeds = { sunroot: 6, moonberry: 4, emberpepper: 3, cloudmelon: 2 };
  world.state.coins = 60;
}

/** Keep two seeds of a crop in the pouch, buying more with coins when it runs low. */
function buyIfEmpty(world, type) {
  const index = ROTATION.indexOf(type);
  if (index < 0) return;
  while (world.state.seeds[type] < 2 && world.state.coins >= CROPS[index].seedPrice) {
    world.buySeed(index);
  }
}

/** One morning of tending: harvest the ripe, plant the empty beds, water everything. */
function tend(world, plantTypes) {
  for (let index = 0; index < BED_COUNT; index += 1) {
    const bed = world.beds[index];
    if (bed.crop !== null && bed.crop.progress >= 1) world.actOnBed(index);
  }
  let pick = 0;
  for (let index = 0; index < BED_COUNT; index += 1) {
    if (world.beds[index].crop === null) {
      const type = plantTypes[pick % plantTypes.length];
      pick += 1;
      buyIfEmpty(world, type);
      world.selectTool(type);
      world.actOnBed(index);
    }
  }
  world.selectTool('can');
  for (let index = 0; index < BED_COUNT; index += 1) {
    const bed = world.beds[index];
    if (bed.crop !== null && bed.moisture < 90) {
      if (world.state.canWater <= 0) world.refillCan();
      world.actOnBed(index);
    }
  }
}

/** Water every planted bed, without harvesting or planting. */
function waterOnly(world) {
  world.selectTool('can');
  for (let index = 0; index < BED_COUNT; index += 1) {
    const bed = world.beds[index];
    if (bed.crop !== null && bed.crop.progress < 1 && bed.moisture < 90) {
      if (world.state.canWater <= 0) world.refillCan();
      world.actOnBed(index);
    }
  }
}

/** Finish the scene: can in hand, gardener beside the beds, report dismissed, particles cleared. */
function finish(world, x, y) {
  world.dismissReport();
  world.particles.length = 0;
  world.selectTool('can');
  world.gardener.x = x;
  world.gardener.y = y;
  world.gardener.watering = 0.45;
  world.gardener.hasTarget = false;
  return { screen: SCREEN_PLAY, best: 212 };
}

/**
 * Set `world` to the named scene (cover, plant, harvest, autumn; any other name is cover)
 * and return the screen to draw over it and the best score to show.
 */
export function stageShot(name, world) {
  world.reset();
  stockSeeds(world);
  if (name === 'plant') {
    const plan = ['sunroot', 'sunroot', 'moonberry', 'sunroot', 'moonberry', 'emberpepper', 'sunroot', 'moonberry'];
    for (let index = 0; index < 8; index += 1) {
      world.selectTool(plan[index]);
      world.actOnBed(index);
    }
    world.selectTool('can');
    for (const index of [0, 1, 2, 4, 6]) world.actOnBed(index);
    world.endDay();
    // Fresh seeds for the seed stage: planted this morning, not watered yet.
    for (const index of [8, 9, 10]) {
      const type = index === 10 ? 'moonberry' : 'sunroot';
      buyIfEmpty(world, type);
      world.selectTool(type);
      world.actOnBed(index);
    }
    return finish(world, 700, 430);
  }
  if (name === 'harvest') {
    for (let day = 1; day <= 11; day += 1) {
      tend(world, ROTATION);
      world.endDay();
    }
    tend(world, ['sunroot']);
    world.endDay();
    waterOnly(world);
    world.endDay();
    return finish(world, 760, 400);
  }
  if (name === 'autumn') {
    for (let day = 1; day <= 13; day += 1) {
      tend(world, ROTATION);
      world.endDay();
    }
    tend(world, ['emberpepper']);
    world.endDay();
    for (let day = 15; day <= 17; day += 1) {
      waterOnly(world);
      world.endDay();
    }
    return finish(world, 700, 430);
  }
  // Cover: a rich Summer morning, day 9, with ripe Sunroots and Moonberries beside younger crops.
  for (let day = 1; day <= 6; day += 1) {
    tend(world, ROTATION);
    world.endDay();
  }
  tend(world, ['sunroot']);
  world.endDay();
  waterOnly(world);
  world.endDay();
  return finish(world, 720, 420);
}
