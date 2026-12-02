// Boot and the one loop: input is read every frame, the world advances in fixed 1/60 s steps
// (several in a slow frame, none in a fast one), and the renderer paints what is there. The
// game moves between four screens: title, play, paused and game over, with a morning report
// overlay at the start of each new day.
//
// ?seed=N fixes the random pattern. ?shot=cover|plant|harvest|autumn (with &seed=N) stages
// that scene instead of running the loop, paints it twice and sets window.__shotReady and
// data-shot="ready" on the body for a screenshot.

import { BEST_KEY, GARDEN, STEP } from './config.js';
import { CROPS } from './plants.js';
import { createRandom } from './random.js';
import { createWorld, EVENT_COIN, EVENT_DAY, EVENT_ERROR, EVENT_HARVEST, EVENT_OVER, EVENT_PLANT, EVENT_SEASON, EVENT_WATER } from './world.js';
import {
  ACTION_CONFIRM,
  ACTION_END_DAY,
  ACTION_MUTE,
  ACTION_PAUSE,
  ACTION_REFILL,
  ACTION_TOOL_1,
  ACTION_TOOL_2,
  ACTION_TOOL_3,
  ACTION_TOOL_4,
  ACTION_TOOL_CAN,
  createInput,
} from './input.js';
import { createAudio } from './audio.js';
import { createRenderer, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE, uiHit } from './render.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped, not replayed. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);
const audio = createAudio();

window.addEventListener('error', (event) => {
  document.body.setAttribute('data-shot', `error: ${event.message}`);
});

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best total then lasts this visit only.
  }
}

/** Play the sounds for the events a world call returned. */
function playEvents(events) {
  if (events & EVENT_ERROR) audio.error();
  else if (events & EVENT_HARVEST) audio.harvest();
  else if (events & EVENT_PLANT) audio.plant();
  else if (events & EVENT_WATER) audio.water();
  else if (events & EVENT_COIN) audio.coin();
  if (events & EVENT_SEASON) audio.season();
  else if (events & EVENT_DAY) audio.day();
}

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world, scene.screen, scene.best, -1);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else {
      window.__shotReady = true;
      document.body.setAttribute('data-shot', 'ready');
    }
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();

  // Screen readers (and anyone watching the page's text) hear the screen changes.
  function announce(message) {
    status.textContent = message;
  }

  function showTitle() {
    world.demoGarden();
    screen = SCREEN_TITLE;
    announce('Sprout Hollow. Press Space or click to play.');
  }

  function startGame() {
    world.reset();
    accumulator = 0;
    screen = SCREEN_PLAY;
    announce('Playing. Plant seeds, water them, harvest when ripe.');
  }

  function endGame() {
    screen = SCREEN_OVER;
    if (world.state.earned > best) {
      best = world.state.earned;
      saveBest(best);
    }
    announce(`Season over. You earned ${world.state.earned} coins. Best ${best}.`);
  }

  function endDay() {
    const events = world.endDay();
    playEvents(events);
    if (events & EVENT_OVER) endGame();
    else announce(`Day ${world.state.day} begins.`);
  }

  function handleClick(point) {
    audio.unlock();
    if (screen === SCREEN_TITLE || screen === SCREEN_OVER) {
      startGame();
      return;
    }
    if (screen === SCREEN_PAUSED) {
      screen = SCREEN_PLAY;
      announce('Playing.');
      return;
    }
    if (world.state.report !== null) {
      world.dismissReport();
      announce(`Day ${world.state.day}.`);
      return;
    }
    const hit = uiHit(point.x, point.y, world);
    if (hit.kind === 'endday') {
      endDay();
    } else if (hit.kind === 'buy') {
      playEvents(world.buySeed(hit.index));
    } else if (hit.kind === 'seed') {
      world.selectTool(CROPS[hit.index].id);
      audio.click();
    } else if (hit.kind === 'can') {
      if (world.state.selected === 'can') playEvents(world.refillCan());
      else {
        world.selectTool('can');
        audio.click();
      }
    } else if (hit.kind === 'bed') {
      const rect = world.bedRect(hit.index);
      world.gardener.tx = rect.x + rect.width / 2;
      world.gardener.ty = rect.y + rect.height / 2 + 20;
      world.gardener.hasTarget = true;
      playEvents(world.actOnBed(hit.index));
    }
  }

  function handleActions() {
    const actions = input.takeActions();
    if (actions & ACTION_MUTE) {
      const muted = audio.toggleMute();
      world.setMessage(muted ? 'Sound off.' : 'Sound on.');
    }
    if (actions & ACTION_REFILL && screen === SCREEN_PLAY) playEvents(world.refillCan());
    if (actions & ACTION_TOOL_1 && screen === SCREEN_PLAY) world.selectTool(CROPS[0].id);
    if (actions & ACTION_TOOL_2 && screen === SCREEN_PLAY) world.selectTool(CROPS[1].id);
    if (actions & ACTION_TOOL_3 && screen === SCREEN_PLAY) world.selectTool(CROPS[2].id);
    if (actions & ACTION_TOOL_4 && screen === SCREEN_PLAY) world.selectTool(CROPS[3].id);
    if (actions & ACTION_TOOL_CAN && screen === SCREEN_PLAY) world.selectTool('can');
    if (actions & ACTION_END_DAY && screen === SCREEN_PLAY && world.state.report === null) endDay();
    if (actions & ACTION_CONFIRM) {
      audio.unlock();
      if (screen === SCREEN_TITLE || screen === SCREEN_OVER) startGame();
      else if (screen === SCREEN_PAUSED) {
        screen = SCREEN_PLAY;
        announce('Playing.');
      } else if (world.state.report !== null) {
        world.dismissReport();
        announce(`Day ${world.state.day}.`);
      }
    } else if (actions & ACTION_PAUSE) {
      if (screen === SCREEN_PLAY) {
        screen = SCREEN_PAUSED;
        announce('Paused.');
      } else if (screen === SCREEN_PAUSED) {
        screen = SCREEN_PLAY;
        announce('Playing.');
      }
    }
    const click = input.takeClick();
    if (click !== null) handleClick(click);
  }

  function step() {
    if (screen === SCREEN_TITLE) {
      world.step(STEP, { dx: 0, dy: 0 });
      return;
    }
    // The gardener walks toward the pointer when it rests in the garden.
    const pointer = input.pointer();
    if (pointer.inside && pointer.x > GARDEN.x - 20 && pointer.y > 84) {
      world.gardener.tx = pointer.x;
      world.gardener.ty = pointer.y;
      world.gardener.hasTarget = true;
    }
    world.step(STEP, input.direction());
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    if (screen === SCREEN_TITLE || screen === SCREEN_PLAY) {
      while (accumulator >= STEP && (screen === SCREEN_TITLE || screen === SCREEN_PLAY)) {
        step();
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }
    const pointer = input.pointer();
    const hoverBed = pointer.inside ? world.bedAt(pointer.x, pointer.y) : -1;
    renderer.draw(world, screen, best, screen === SCREEN_PLAY ? hoverBed : -1);
  }

  // Leaving the tab pauses a running game rather than letting a day sit unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  showTitle();
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
