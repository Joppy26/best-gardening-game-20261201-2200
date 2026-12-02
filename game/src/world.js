// The game's rules and state, with no drawing and no browser in it: the beds, the crops, the
// water, the seasons, the seed pouch, the harvest basket, the coins and the gardener. step()
// advances one fixed step and returns what happened as bit flags, so the caller can react with
// sound without the world knowing about screens. Nothing here allocates after createWorld
// returns, except the short lived particle list it reuses.

import {
  CAN_MAX,
  FIELD,
  GARDEN,
  GOAL_COINS,
  MOISTURE_LOSS,
  RAIN_CHANCE,
  SEASON_COUNT,
  SEASON_DAYS,
  START_COINS,
  TOTAL_DAYS,
  WATERED_AT,
  WATER_ADD,
} from './config.js';
import { CROPS, harvestValue, stageOf } from './plants.js';

export const EVENT_PLANT = 1;
export const EVENT_WATER = 2;
export const EVENT_HARVEST = 4;
export const EVENT_COIN = 8;
export const EVENT_ERROR = 16;
export const EVENT_DAY = 32;
export const EVENT_SEASON = 64;
export const EVENT_OVER = 128;
export const EVENT_CLICK = 256;

const BED_COUNT = GARDEN.cols * GARDEN.rows;
const GARDENER_SPEED = 460;

function bedRect(index) {
  const col = index % GARDEN.cols;
  const row = Math.floor(index / GARDEN.cols);
  return {
    x: GARDEN.x + col * (GARDEN.bedWidth + GARDEN.gapX),
    y: GARDEN.y + row * (GARDEN.bedHeight + GARDEN.gapY),
    width: GARDEN.bedWidth,
    height: GARDEN.bedHeight,
  };
}

export function createWorld(random) {
  const gardener = { x: 0, y: 0, tx: 0, ty: 0, hasTarget: false, watering: 0, facing: 1 };
  const beds = [];
  for (let index = 0; index < BED_COUNT; index += 1) {
    beds.push({ crop: null, moisture: 0 });
  }
  const particles = [];
  const state = {
    day: 1,
    coins: START_COINS,
    earned: 0,
    earnedToday: 0,
    harvested: 0,
    seeds: { sunroot: 3, moonberry: 2, emberpepper: 1, cloudmelon: 0 },
    basket: { sunroot: 0, moonberry: 0, emberpepper: 0, cloudmelon: 0 },
    canWater: CAN_MAX,
    selected: 'sunroot',
    goalReached: false,
    over: false,
    message: 'Welcome to Sprout Hollow. Plant a seed, water it, harvest it.',
    messageTime: 6,
    report: null,
    elapsed: 0,
  };

  function seasonIndex() {
    return Math.min(SEASON_COUNT - 1, Math.floor((state.day - 1) / SEASON_DAYS));
  }

  function dayInSeason() {
    return ((state.day - 1) % SEASON_DAYS) + 1;
  }

  function setMessage(text, seconds) {
    state.message = text;
    state.messageTime = seconds ?? 3.5;
  }

  function reset() {
    state.day = 1;
    state.coins = START_COINS;
    state.earned = 0;
    state.earnedToday = 0;
    state.harvested = 0;
    state.seeds = { sunroot: 3, moonberry: 2, emberpepper: 1, cloudmelon: 0 };
    state.basket = { sunroot: 0, moonberry: 0, emberpepper: 0, cloudmelon: 0 };
    state.canWater = CAN_MAX;
    state.selected = 'sunroot';
    state.goalReached = false;
    state.over = false;
    state.report = null;
    state.elapsed = 0;
    particles.length = 0;
    for (const bed of beds) {
      bed.crop = null;
      bed.moisture = 0;
    }
    gardener.x = GARDEN.x + (GARDEN.cols * (GARDEN.bedWidth + GARDEN.gapX)) / 2;
    gardener.y = GARDEN.y + (GARDEN.rows * (GARDEN.bedHeight + GARDEN.gapY)) / 2;
    gardener.tx = gardener.x;
    gardener.ty = gardener.y;
    gardener.hasTarget = false;
    gardener.watering = 0;
    setMessage('Welcome to Sprout Hollow. Plant a seed, water it, harvest it.', 6);
  }

  function bedAt(x, y) {
    for (let index = 0; index < BED_COUNT; index += 1) {
      const r = bedRect(index);
      if (x >= r.x && x < r.x + r.width && y >= r.y && y < r.y + r.height) return index;
    }
    return -1;
  }

  function cropDef(id) {
    for (const crop of CROPS) if (crop.id === id) return crop;
    return null;
  }

  function spawnDroplets(x, y) {
    for (let index = 0; index < 12; index += 1) {
      particles.push({
        kind: 'drop',
        x: x + (random() - 0.5) * 70,
        y,
        vx: (random() - 0.5) * 30,
        vy: 160 + random() * 120,
        life: 0.55,
        max: 0.55,
        text: '',
      });
    }
  }

  function spawnFloat(x, y, text) {
    particles.push({ kind: 'text', x, y, vx: 0, vy: -46, life: 1.1, max: 1.1, text });
  }

  function selectTool(tool) {
    state.selected = tool;
    return EVENT_CLICK;
  }

  function buySeed(index) {
    const crop = CROPS[index];
    if (!crop) return EVENT_ERROR;
    if (state.coins < crop.seedPrice) {
      setMessage(`Not enough coins for ${crop.name} seeds. Harvest something first.`);
      return EVENT_ERROR;
    }
    state.coins -= crop.seedPrice;
    state.seeds[crop.id] += 1;
    state.selected = crop.id;
    setMessage(`Bought 1 ${crop.name} seed for ${crop.seedPrice} coins.`);
    return EVENT_COIN;
  }

  function refillCan() {
    if (state.canWater === CAN_MAX) {
      setMessage('The watering can is already full.');
      return EVENT_ERROR;
    }
    state.canWater = CAN_MAX;
    setMessage('Can refilled at the well. Fresh and cold.');
    return EVENT_CLICK;
  }

  /** Plant, water or harvest the bed, following the selected tool. */
  function actOnBed(index) {
    const bed = beds[index];
    const rect = bedRect(index);
    const cx = rect.x + rect.width / 2;
    const cy = rect.y + rect.height / 2;
    if (bed.crop !== null && bed.crop.progress >= 1) {
      const crop = cropDef(bed.crop.type);
      const value = harvestValue(crop, seasonIndex());
      state.coins += value;
      state.earned += value;
      state.earnedToday += value;
      state.harvested += 1;
      state.basket[crop.id] += 1;
      bed.crop = null;
      spawnFloat(cx, cy - 30, `+${value}`);
      const bonus = crop.season === seasonIndex() ? ' In season, double pay!' : '';
      setMessage(`Harvested ${crop.name} for ${value} coins.${bonus}`);
      if (!state.goalReached && state.earned >= GOAL_COINS) {
        state.goalReached = true;
        setMessage(`Goal reached! ${GOAL_COINS} coins earned. Keep growing!`, 5);
      }
      return EVENT_HARVEST | EVENT_COIN;
    }
    if (state.selected === 'can') {
      if (state.canWater <= 0) {
        setMessage('The can is empty. Press R or click the can to refill at the well.');
        return EVENT_ERROR;
      }
      if (bed.moisture >= 100) {
        setMessage('This bed is soaked already.');
        return EVENT_ERROR;
      }
      state.canWater -= 1;
      bed.moisture = Math.min(100, bed.moisture + WATER_ADD);
      gardener.watering = 0.45;
      spawnDroplets(cx + 26, cy - 34);
      setMessage(bed.crop === null ? 'Watered the soil. Ready for seeds.' : 'Watered. The crop will drink overnight.');
      return EVENT_WATER;
    }
    const crop = cropDef(state.selected);
    if (!crop) return EVENT_ERROR;
    if (bed.crop !== null) {
      setMessage('Something already grows here. Water it, or wait for harvest.');
      return EVENT_ERROR;
    }
    if (state.seeds[crop.id] <= 0) {
      setMessage(`No ${crop.name} seeds left. Buy more in the seed pouch.`);
      return EVENT_ERROR;
    }
    state.seeds[crop.id] -= 1;
    bed.crop = { type: crop.id, progress: 0 };
    setMessage(`Planted ${crop.name}. Water it so it grows tonight.`);
    return EVENT_PLANT;
  }

  /** Run the night: crops drink and grow, moisture fades, maybe it rains, a new day dawns. */
  function endDay() {
    if (state.over) return EVENT_OVER;
    const seasonBefore = seasonIndex();
    const rained = random() < RAIN_CHANCE;
    let grew = 0;
    let matured = 0;
    let thirsty = 0;
    for (const bed of beds) {
      if (bed.crop === null) {
        bed.moisture = Math.max(0, bed.moisture - MOISTURE_LOSS);
        continue;
      }
      const watered = rained || bed.moisture >= WATERED_AT;
      if (watered) {
        const crop = cropDef(bed.crop.type);
        const before = stageOf(bed.crop.progress);
        bed.crop.progress = Math.min(1, bed.crop.progress + 1 / crop.days);
        grew += 1;
        if (before < 4 && stageOf(bed.crop.progress) === 4) matured += 1;
      } else {
        thirsty += 1;
      }
      bed.moisture = rained ? 100 : Math.max(0, bed.moisture - MOISTURE_LOSS);
    }
    state.earnedToday = 0;
    state.day += 1;
    state.canWater = CAN_MAX;
    const lines = [];
    if (rained) lines.push('Rain fell overnight. Every bed is soaked.');
    if (grew > 0) lines.push(`${grew} crop${grew === 1 ? '' : 's'} grew overnight.`);
    if (matured > 0) lines.push(`${matured} crop${matured === 1 ? '' : 's'} ripened. Harvest them!`);
    if (thirsty > 0) lines.push(`${thirsty} crop${thirsty === 1 ? '' : 's'} stayed thirsty. Water before nightfall.`);
    if (grew === 0 && matured === 0 && thirsty === 0 && !rained) lines.push('A quiet night. Nothing was planted yet.');
    let events = EVENT_DAY;
    if (state.day > TOTAL_DAYS) {
      state.over = true;
      state.report = null;
      return events | EVENT_OVER;
    }
    const seasonAfter = seasonIndex();
    if (seasonAfter !== seasonBefore) {
      lines.unshift(`A new season begins: ${['Spring', 'Summer', 'Autumn', 'Winter'][seasonAfter]}.`);
      events |= EVENT_SEASON;
    }
    state.report = { day: state.day, season: seasonAfter, lines };
    return events;
  }

  function dismissReport() {
    state.report = null;
  }

  /** A show garden for the title screen: crops at every stage, nothing spent, nothing scored. */
  function demoGarden() {
    reset();
    const stages = [0, 1, 2, 3, 4, 2, 4, 1, 3, 4, 0, 2];
    const types = ['sunroot', 'moonberry', 'emberpepper', 'cloudmelon'];
    for (let index = 0; index < BED_COUNT; index += 1) {
      const stage = stages[index];
      beds[index].crop = { type: types[index % types.length], progress: stage === 4 ? 1 : stage * 0.25 };
      beds[index].moisture = stage >= 3 ? 80 : 45;
    }
    state.coins = 86;
    state.earned = 86;
    state.seeds = { sunroot: 4, moonberry: 3, emberpepper: 2, cloudmelon: 1 };
    state.basket = { sunroot: 3, moonberry: 2, emberpepper: 1, cloudmelon: 0 };
    state.harvested = 6;
    gardener.x = GARDEN.x + 620;
    gardener.y = GARDEN.y + 320;
    gardener.watering = 0.4;
  }

  /** One fixed step: walk the gardener, fade the message, age the particles. */
  function step(dt, move) {
    state.elapsed += dt;
    if (state.messageTime > 0) state.messageTime = Math.max(0, state.messageTime - dt);
    if (gardener.watering > 0) gardener.watering = Math.max(0, gardener.watering - dt);
    let dx = 0;
    let dy = 0;
    if (move && (move.dx !== 0 || move.dy !== 0)) {
      dx = move.dx;
      dy = move.dy;
      gardener.hasTarget = false;
    } else if (gardener.hasTarget) {
      const ox = gardener.tx - gardener.x;
      const oy = gardener.ty - gardener.y;
      const dist = Math.sqrt(ox * ox + oy * oy);
      if (dist < 6) {
        gardener.hasTarget = false;
      } else {
        dx = ox / dist;
        dy = oy / dist;
      }
    }
    if (dx !== 0 || dy !== 0) {
      const len = Math.sqrt(dx * dx + dy * dy) || 1;
      gardener.x += (dx / len) * GARDENER_SPEED * dt;
      gardener.y += (dy / len) * GARDENER_SPEED * dt;
      if (dx !== 0) gardener.facing = dx > 0 ? 1 : -1;
    }
    gardener.x = Math.min(FIELD.width - 24, Math.max(GARDEN.x - 8, gardener.x));
    gardener.y = Math.min(FIELD.height - 24, Math.max(TOPBAR_HEIGHT_GUARD, gardener.y));
    for (let index = particles.length - 1; index >= 0; index -= 1) {
      const p = particles[index];
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.life <= 0) particles.splice(index, 1);
    }
    return 0;
  }

  reset();
  return {
    state,
    beds,
    gardener,
    particles,
    seasonIndex,
    dayInSeason,
    bedRect,
    bedAt,
    cropDef,
    selectTool,
    buySeed,
    refillCan,
    actOnBed,
    endDay,
    dismissReport,
    demoGarden,
    setMessage,
    step,
    reset,
  };
}

/** The gardener never walks over the top bar. */
const TOPBAR_HEIGHT_GUARD = 84;
