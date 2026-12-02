// Drawing only: the world's state and the current screen in, pixels out. The 1280x720
// playfield is scaled to fit the window and centred, the margin filled with the backdrop
// colour. Everything is flat canvas shapes and text: soil, leaves, fruit, the gardener with
// the watering can in hand, the seed pouch, the harvest basket and the season calendar.

import { CAN_MAX, FIELD, FONT, GARDEN, GOAL_COINS, PALETTE, PANEL, SEASON_PALETTE, TOPBAR } from './config.js';
import { CROPS, SEASONS, inSeason, stageOf } from './plants.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

/** Clickable rectangles, in field coordinates, shared with the loop's hit test. */
export const END_DAY_BUTTON = { x: 1104, y: 14, width: 152, height: 44 };
export const CAN_ROW = { x: 16, y: 456, width: 192, height: 62 };
export const REPORT_PANEL = { x: 340, y: 170, width: 600, height: 380 };

function seedRow(index) {
  return { x: 16, y: 116 + index * 86, width: 192, height: 78 };
}
function buyButton(index) {
  const row = seedRow(index);
  return { x: row.x + 118, y: row.y + 46, width: 66, height: 24 };
}

function inside(rect, x, y) {
  return x >= rect.x && x < rect.x + rect.width && y >= rect.y && y < rect.y + rect.height;
}

/** What a click at field position (x, y) hits: a UI control, a bed, or nothing. */
export function uiHit(x, y, world) {
  if (inside(END_DAY_BUTTON, x, y)) return { kind: 'endday' };
  if (inside(CAN_ROW, x, y)) return { kind: 'can' };
  for (let index = 0; index < CROPS.length; index += 1) {
    if (inside(buyButton(index), x, y)) return { kind: 'buy', index };
    if (inside(seedRow(index), x, y)) return { kind: 'seed', index };
  }
  const bed = world.bedAt(x, y);
  if (bed >= 0) return { kind: 'bed', index: bed };
  return { kind: 'none' };
}

const PANEL_WIDTH = 600;

function roundRect(context, x, y, width, height, radius) {
  context.beginPath();
  context.moveTo(x + radius, y);
  context.lineTo(x + width - radius, y);
  context.arcTo(x + width, y, x + width, y + radius, radius);
  context.lineTo(x + width, y + height - radius);
  context.arcTo(x + width, y + height, x + width - radius, y + height, radius);
  context.lineTo(x + radius, y + height);
  context.arcTo(x, y + height, x, y + height - radius, radius);
  context.lineTo(x, y + radius);
  context.arcTo(x, y, x + radius, y, radius);
  context.closePath();
}

export function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / FIELD.width, height / FIELD.height);
    view.x = (width - FIELD.width * view.scale) / 2;
    view.y = (height - FIELD.height * view.scale) / 2;
  }

  const fonts = new Map();
  function text(value, x, y, size, color, align, bold) {
    const key = `${size}${bold ? 'b' : ''}`;
    if (!fonts.has(key)) fonts.set(key, `${bold ? '700 ' : ''}${size}px ${FONT}`);
    context.font = fonts.get(key);
    context.fillStyle = color;
    context.textAlign = align;
    context.textBaseline = 'alphabetic';
    context.fillText(value, x, y);
  }

  function drawCrop(cx, cy, crop, stage, time) {
    const leaf = crop.leaf;
    if (stage === 0) {
      context.fillStyle = crop.fruitDark;
      for (let index = 0; index < 3; index += 1) {
        context.beginPath();
        context.arc(cx - 16 + index * 16, cy + 8, 4, 0, Math.PI * 2);
        context.fill();
      }
      return;
    }
    // Stem.
    context.strokeStyle = PALETTE.stem;
    context.lineWidth = 5;
    context.beginPath();
    context.moveTo(cx, cy + 22);
    context.lineTo(cx, cy - 18 - stage * 8);
    context.stroke();
    // Leaves, bigger with each stage.
    const spread = 14 + stage * 6;
    context.fillStyle = leaf;
    for (const side of [-1, 1]) {
      context.beginPath();
      context.ellipse(cx + side * spread, cy - 4 - stage * 4, 16 + stage * 3, 8, side * 0.5, 0, Math.PI * 2);
      context.fill();
    }
    if (stage === 1) return;
    // A second leaf pair once the plant is growing.
    context.fillStyle = leaf;
    for (const side of [-1, 1]) {
      context.beginPath();
      context.ellipse(cx + side * (spread - 4), cy - 22 - stage * 4, 12 + stage * 2, 6, side * -0.4, 0, Math.PI * 2);
      context.fill();
    }
    if (stage === 2) return;
    // Buds and flowers.
    context.fillStyle = crop.flower;
    for (let index = 0; index < 3; index += 1) {
      const bx = cx - 18 + index * 18;
      const by = cy - 34 - stage * 4 + (index % 2) * 6;
      context.beginPath();
      context.arc(bx, by, 5, 0, Math.PI * 2);
      context.fill();
    }
    if (stage === 3) return;
    // Mature fruit, one shape per crop, with a sparkle that twinkles with time.
    context.fillStyle = crop.fruit;
    context.strokeStyle = crop.fruitDark;
    context.lineWidth = 2;
    if (crop.id === 'emberpepper') {
      for (let index = 0; index < 3; index += 1) {
        const px = cx - 20 + index * 20;
        context.beginPath();
        context.ellipse(px, cy - 6, 8, 14, (index - 1) * 0.25, 0, Math.PI * 2);
        context.fill();
        context.stroke();
      }
    } else if (crop.id === 'cloudmelon') {
      context.beginPath();
      context.arc(cx, cy - 2, 26, 0, Math.PI * 2);
      context.fill();
      context.stroke();
      context.strokeStyle = crop.fruitDark;
      context.beginPath();
      context.arc(cx, cy - 2, 17, 0, Math.PI * 2);
      context.stroke();
    } else if (crop.id === 'moonberry') {
      for (let index = 0; index < 5; index += 1) {
        const bx = cx - 22 + (index % 3) * 18;
        const by = cy - 22 + Math.floor(index / 3) * 16;
        context.beginPath();
        context.arc(bx, by, 8, 0, Math.PI * 2);
        context.fill();
        context.stroke();
      }
    } else {
      for (let index = 0; index < 3; index += 1) {
        const px = cx - 20 + index * 20;
        context.beginPath();
        context.arc(px, cy - 8, 11, 0, Math.PI * 2);
        context.fill();
        context.stroke();
      }
    }
    // Twinkle: a small star that fades in and out with the clock.
    const twinkle = 0.5 + 0.5 * Math.sin(time * 3 + cx);
    context.fillStyle = `rgba(255, 240, 140, ${0.35 + 0.55 * twinkle})`;
    const sx = cx + 30;
    const sy = cy - 40;
    context.beginPath();
    context.moveTo(sx, sy - 8);
    context.lineTo(sx + 2.5, sy - 2.5);
    context.lineTo(sx + 8, sy);
    context.lineTo(sx + 2.5, sy + 2.5);
    context.lineTo(sx, sy + 8);
    context.lineTo(sx - 2.5, sy + 2.5);
    context.lineTo(sx - 8, sy);
    context.lineTo(sx - 2.5, sy - 2.5);
    context.closePath();
    context.fill();
  }

  function drawBed(world, index, time, hoverBed) {
    const rect = world.bedRect(index);
    const bed = world.beds[index];
    const wet = bed.moisture >= 30;
    context.fillStyle = wet ? PALETTE.soilWet : PALETTE.soilDry;
    roundRect(context, rect.x, rect.y, rect.width, rect.height, 14);
    context.fill();
    context.strokeStyle = PALETTE.soilEdge;
    context.lineWidth = 3;
    context.stroke();
    // Furrows.
    context.strokeStyle = wet ? 'rgba(0,0,0,0.18)' : 'rgba(0,0,0,0.12)';
    context.lineWidth = 4;
    for (let row = 0; row < 3; row += 1) {
      const fy = rect.y + 42 + row * 44;
      context.beginPath();
      context.moveTo(rect.x + 18, fy);
      context.lineTo(rect.x + rect.width - 18, fy);
      context.stroke();
    }
    if (bed.crop !== null) {
      const crop = world.cropDef(bed.crop.type);
      drawCrop(rect.x + rect.width / 2, rect.y + rect.height / 2 + 6, crop, stageOf(bed.crop.progress), time);
    }
    // Moisture drops in the corner: full means soaked, empty means dry.
    for (let drop = 0; drop < 3; drop += 1) {
      const dx = rect.x + rect.width - 26 - drop * 18;
      const dy = rect.y + 20;
      context.fillStyle = bed.moisture > drop * 34 ? PALETTE.water : 'rgba(255,255,255,0.35)';
      context.beginPath();
      context.arc(dx, dy, 6, 0, Math.PI * 2);
      context.fill();
    }
    // Ripe crops get a gold frame so they are easy to spot.
    if (bed.crop !== null && bed.crop.progress >= 1) {
      context.strokeStyle = PALETTE.gold;
      context.lineWidth = 4;
      roundRect(context, rect.x + 3, rect.y + 3, rect.width - 6, rect.height - 6, 12);
      context.stroke();
    }
    if (hoverBed === index) {
      context.strokeStyle = 'rgba(255,255,255,0.85)';
      context.lineWidth = 3;
      roundRect(context, rect.x + 3, rect.y + 3, rect.width - 6, rect.height - 6, 12);
      context.stroke();
    }
  }

  function drawGardener(gardener, selected) {
    const x = gardener.x;
    const y = gardener.y;
    // Shadow.
    context.fillStyle = 'rgba(0,0,0,0.18)';
    context.beginPath();
    context.ellipse(x, y + 30, 26, 8, 0, 0, Math.PI * 2);
    context.fill();
    // Legs.
    context.fillStyle = '#5b4636';
    context.fillRect(x - 12, y + 12, 9, 18);
    context.fillRect(x + 3, y + 12, 9, 18);
    // Body and apron.
    context.fillStyle = '#e07840';
    roundRect(context, x - 17, y - 12, 34, 28, 9);
    context.fill();
    context.fillStyle = '#fdf6e3';
    context.fillRect(x - 12, y - 4, 24, 18);
    // Head and straw hat.
    context.fillStyle = '#f2c89b';
    context.beginPath();
    context.arc(x, y - 20, 12, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = '#e8c85a';
    context.beginPath();
    context.ellipse(x, y - 28, 20, 6, 0, 0, Math.PI * 2);
    context.fill();
    context.fillRect(x - 9, y - 38, 18, 10);
    // The watering can, held in hand: the spout points where the gardener faces, and tilts
    // down while watering so the drops fall.
    const dir = gardener.facing;
    const tilt = gardener.watering > 0 ? 0.5 : 0.12;
    const hx = x + dir * 20;
    const hy = y + 2;
    context.save();
    context.translate(hx, hy);
    context.rotate(dir * tilt);
    context.fillStyle = '#7fb3d5';
    roundRect(context, -11, -9, 22, 16, 4);
    context.fill();
    context.strokeStyle = '#4a7ba6';
    context.lineWidth = 2;
    context.stroke();
    context.fillStyle = '#5b8ba6';
    context.fillRect(dir > 0 ? 8 : -16, -4, 10, 5);
    context.fillStyle = '#4a7ba6';
    context.fillRect(dir > 0 ? -14 : 8, -12, 5, 8);
    context.restore();
    // A small tag showing the tool in hand.
    if (selected !== 'can') {
      context.fillStyle = 'rgba(255,255,255,0.9)';
      context.beginPath();
      context.arc(x - dir * 24, y - 34, 9, 0, Math.PI * 2);
      context.fill();
      text(selected === 'sunroot' ? '1' : selected === 'moonberry' ? '2' : selected === 'emberpepper' ? '3' : '4', x - dir * 24, y - 31, 12, PALETTE.ink, 'center', true);
    }
  }

  function drawParticles(particles) {
    for (const p of particles) {
      const alpha = Math.max(0, p.life / p.max);
      if (p.kind === 'drop') {
        context.fillStyle = `rgba(74, 168, 221, ${alpha})`;
        context.beginPath();
        context.arc(p.x, p.y, 4, 0, Math.PI * 2);
        context.fill();
      } else {
        context.fillStyle = `rgba(224, 161, 0, ${alpha})`;
        context.font = `700 22px ${FONT}`;
        context.textAlign = 'center';
        context.fillText(p.text, p.x, p.y);
      }
    }
  }

  function drawTopbar(state, world) {
    context.fillStyle = PALETTE.topbar;
    context.fillRect(0, 0, FIELD.width, TOPBAR.height);
    context.fillStyle = PALETTE.topbarEdge;
    context.fillRect(0, TOPBAR.height - 2, FIELD.width, 2);
    text('Sprout Hollow', 16, 32, 30, PALETTE.ink, 'left', true);
    context.fillStyle = PALETTE.coin;
    context.beginPath();
    context.arc(28, 56, 9, 0, Math.PI * 2);
    context.fill();
    context.strokeStyle = PALETTE.gold;
    context.lineWidth = 2;
    context.stroke();
    text(`Coins ${state.coins}`, 44, 62, 20, PALETTE.ink, 'left', true);
    text(`Goal ${GOAL_COINS}${state.goalReached ? ' reached!' : ''}`, 150, 62, 16, state.goalReached ? '#3f7d2c' : PALETTE.muted, 'left');
    // Season calendar: four season blocks, seven day dots each, the current day in gold.
    const season = world.seasonIndex();
    const dayIn = world.dayInSeason();
    for (let s = 0; s < SEASONS.length; s += 1) {
      const bx = 384 + s * 132;
      const current = s === season;
      context.fillStyle = current ? SEASON_PALETTE[s].tint : '#efe6cf';
      roundRect(context, bx, 10, 124, 52, 8);
      context.fill();
      if (current) {
        context.strokeStyle = PALETTE.ink;
        context.lineWidth = 2;
        context.stroke();
      }
      text(SEASONS[s], bx + 62, 28, 15, current ? '#ffffff' : PALETTE.muted, 'center', current);
      for (let d = 0; d < 7; d += 1) {
        const dx = bx + 16 + d * 15;
        const dy = 46;
        const dayNumber = s * 7 + d + 1;
        let fill = '#ffffff';
        if (dayNumber < state.day) fill = '#9db98a';
        if (current && d === dayIn - 1) fill = PALETTE.gold;
        context.fillStyle = fill;
        context.beginPath();
        context.arc(dx, dy, 6, 0, Math.PI * 2);
        context.fill();
        if (current && d === dayIn - 1) {
          context.strokeStyle = PALETTE.ink;
          context.lineWidth = 2;
          context.stroke();
        }
      }
    }
    text(`Day ${state.day} of ${28}`, 928, 34, 20, PALETTE.ink, 'left', true);
    text(SEASONS[season], 928, 58, 16, PALETTE.muted, 'left');
    // End Day button.
    context.fillStyle = PALETTE.button;
    roundRect(context, END_DAY_BUTTON.x, END_DAY_BUTTON.y, END_DAY_BUTTON.width, END_DAY_BUTTON.height, 10);
    context.fill();
    context.strokeStyle = PALETTE.buttonEdge;
    context.lineWidth = 2;
    context.stroke();
    text('End Day  (E)', END_DAY_BUTTON.x + 76, END_DAY_BUTTON.y + 29, 18, PALETTE.buttonInk, 'center', true);
  }

  function drawPanel(state, world) {
    context.fillStyle = PALETTE.panel;
    context.fillRect(PANEL.x, PANEL.y, PANEL.width, FIELD.height - PANEL.y);
    context.fillStyle = PALETTE.panelEdge;
    context.fillRect(PANEL.x + PANEL.width - 2, PANEL.y, 2, FIELD.height - PANEL.y);
    text('Seed Pouch', 16, 100, 18, PALETTE.ink, 'left', true);
    for (let index = 0; index < CROPS.length; index += 1) {
      const crop = CROPS[index];
      const row = seedRow(index);
      const selected = state.selected === crop.id;
      context.fillStyle = selected ? '#ffffff' : 'rgba(255,255,255,0.55)';
      roundRect(context, row.x, row.y, row.width, row.height, 8);
      context.fill();
      if (selected) {
        context.strokeStyle = PALETTE.gold;
        context.lineWidth = 3;
        context.stroke();
      }
      // Seed packet swatch in the crop's colours.
      context.fillStyle = crop.fruit;
      roundRect(context, row.x + 10, row.y + 12, 26, 26, 5);
      context.fill();
      context.fillStyle = crop.leaf;
      context.beginPath();
      context.arc(row.x + 23, row.y + 12, 7, 0, Math.PI * 2);
      context.fill();
      text(`${crop.key}  ${crop.name}`, row.x + 46, row.y + 24, 17, PALETTE.ink, 'left', true);
      text(`${crop.blurb}  ${crop.days}d`, row.x + 46, row.y + 42, 13, PALETTE.muted, 'left');
      text(`Have ${state.seeds[crop.id]}`, row.x + 46, row.y + 62, 13, PALETTE.ink, 'left');
      const buy = buyButton(index);
      context.fillStyle = state.coins >= crop.seedPrice ? PALETTE.button : '#b9ac93';
      roundRect(context, buy.x, buy.y, buy.width, buy.height, 6);
      context.fill();
      text(`Buy ${crop.seedPrice}c`, buy.x + 33, buy.y + 17, 12, '#ffffff', 'center', true);
      // A green 2x badge under the seed packet marks the crop whose season it is.
      if (inSeason(crop, world.seasonIndex())) {
        context.fillStyle = '#3f7d2c';
        roundRect(context, row.x + 10, row.y + 48, 26, 16, 5);
        context.fill();
        text('2x', row.x + 23, row.y + 60, 11, '#ffffff', 'center', true);
      }
    }
    // Watering can row.
    const canSelected = state.selected === 'can';
    context.fillStyle = canSelected ? '#ffffff' : 'rgba(255,255,255,0.55)';
    roundRect(context, CAN_ROW.x, CAN_ROW.y, CAN_ROW.width, CAN_ROW.height, 8);
    context.fill();
    if (canSelected) {
      context.strokeStyle = PALETTE.gold;
      context.lineWidth = 3;
      context.stroke();
    }
    text('5  Watering Can', CAN_ROW.x + 10, CAN_ROW.y + 22, 17, PALETTE.ink, 'left', true);
    context.fillStyle = '#dfe9ee';
    roundRect(context, CAN_ROW.x + 10, CAN_ROW.y + 32, 172, 10, 5);
    context.fill();
    context.fillStyle = PALETTE.water;
    roundRect(context, CAN_ROW.x + 10, CAN_ROW.y + 32, 172 * (state.canWater / CAN_MAX), 10, 5);
    context.fill();
    text(`${state.canWater}/${CAN_MAX}  R refills`, CAN_ROW.x + 10, CAN_ROW.y + 56, 12, PALETTE.muted, 'left');
    // Harvest basket.
    text('Harvest Basket', 16, 556, 18, PALETTE.ink, 'left', true);
    let basketTotal = 0;
    for (let index = 0; index < CROPS.length; index += 1) {
      const crop = CROPS[index];
      const count = state.basket[crop.id];
      const value = count * crop.sellPrice;
      basketTotal += value;
      const y = 580 + index * 24;
      context.fillStyle = crop.fruit;
      context.beginPath();
      context.arc(26, y - 5, 6, 0, Math.PI * 2);
      context.fill();
      text(`${crop.name}: ${count}`, 40, y, 14, PALETTE.ink, 'left');
      text(`${value}c`, 204, y, 13, PALETTE.muted, 'right');
    }
    text(`Basket value ${basketTotal}c`, 16, 688, 15, PALETTE.ink, 'left', true);
    text(`Harvested ${state.harvested} crops`, 16, 708, 13, PALETTE.muted, 'left');
  }

  function drawHints(state) {
    context.fillStyle = 'rgba(20, 50, 20, 0.35)';
    context.fillRect(GARDEN.x, 640, FIELD.width - GARDEN.x - 16, 64);
    const hint = 'Click a bed to plant, water or harvest.  1-4 seeds, 5 can, E end day, P pause, M sound.';
    text(hint, GARDEN.x + 8, 666, 15, '#ffffff', 'left');
    if (state.messageTime > 0) {
      text(state.message, GARDEN.x + 8, 692, 16, '#ffffff', 'left', true);
    }
  }

  function drawField(world, time, hoverBed) {
    const season = SEASON_PALETTE[world.seasonIndex()];
    context.fillStyle = season.grass;
    context.fillRect(0, TOPBAR.height, FIELD.width, FIELD.height - TOPBAR.height);
    // Soft darker patches for a lawn that is not flat colour.
    context.fillStyle = season.grassDark;
    for (let index = 0; index < 5; index += 1) {
      const px = 260 + index * 190 + (index % 2) * 40;
      const py = 96 + (index % 3) * 200;
      context.beginPath();
      context.ellipse(px, py, 70, 22, 0, 0, Math.PI * 2);
      context.fill();
    }
    for (let index = 0; index < world.beds.length; index += 1) {
      drawBed(world, index, time, hoverBed);
    }
  }

  function drawPanelBox(title, lines, prompt, accent) {
    const height = 150 + lines.length * 34;
    const x = (FIELD.width - PANEL_WIDTH) / 2;
    const y = (FIELD.height - height) / 2;
    context.fillStyle = 'rgba(30, 40, 25, 0.45)';
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    context.fillStyle = PALETTE.topbar;
    roundRect(context, x, y, PANEL_WIDTH, height, 16);
    context.fill();
    context.strokeStyle = accent ?? PALETTE.gold;
    context.lineWidth = 3;
    context.stroke();
    text(title, FIELD.width / 2, y + 64, 40, PALETTE.ink, 'center', true);
    for (let index = 0; index < lines.length; index += 1) {
      text(lines[index], FIELD.width / 2, y + 112 + index * 34, 20, PALETTE.muted, 'center');
    }
    text(prompt, FIELD.width / 2, y + height - 36, 22, PALETTE.gold, 'center', true);
  }

  /** Paint one frame: the field, then the HUD, the panels and the screen overlay. */
  function draw(world, screen, best, hoverBed) {
    const state = world.state;
    const time = state.elapsed;
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = '#20301f';
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    drawField(world, time, hoverBed);
    drawTopbar(state, world);
    drawPanel(state, world);
    drawGardener(world.gardener, state.selected);
    drawParticles(world.particles);
    drawHints(state);
    if (screen === SCREEN_TITLE) {
      const lines = [
        'Grow a little garden across four seasons.',
        'Plant seeds, water them before nightfall, harvest when ripe.',
        'In-season crops pay double.',
        'Reach 400 coins by the end of Winter.',
        'Move with arrows or WASD, or walk with the mouse.',
        `Best coins yet: ${best}`,
      ];
      drawPanelBox('Sprout Hollow', lines, 'Press Space or click to play');
    } else if (screen === SCREEN_PAUSED) {
      drawPanelBox('Paused', ['The garden waits for you.'], 'Press P to keep growing');
    } else if (state.report !== null && screen === SCREEN_PLAY) {
      const lines = [`Day ${state.report.day} begins. ${SEASONS[state.report.season]}.`, ...state.report.lines];
      drawPanelBox(`Morning, Day ${state.report.day}`, lines, 'Press Space or click to start the day');
    } else if (screen === SCREEN_OVER) {
      const lines = [
        `Winter has come. You earned ${state.earned} coins in 28 days.`,
        `You harvested ${state.harvested} crops. Best coins yet: ${best}.`,
        state.earned >= GOAL_COINS ? 'Goal reached. A fine gardener indeed.' : `The goal was ${GOAL_COINS} coins. Plant earlier next time.`,
      ];
      drawPanelBox('Season Over', lines, 'Press Space or click to play again');
    }
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw };
}
