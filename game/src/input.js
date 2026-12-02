// Keyboard and pointer input. Held keys give a walking direction; one-shot presses (start,
// end day, pause, tool keys) are queued as bit flags and taken once by the loop, so a press
// between two frames is never lost and never counted twice. Pointer clicks are reported with
// their position in the 1280x720 field, whatever the window size.

import { FIELD } from './config.js';

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_END_DAY = 4;
export const ACTION_MUTE = 8;
export const ACTION_REFILL = 16;
export const ACTION_TOOL_1 = 32;
export const ACTION_TOOL_2 = 64;
export const ACTION_TOOL_3 = 128;
export const ACTION_TOOL_4 = 256;
export const ACTION_TOOL_CAN = 512;

const LEFT = new Set(['ArrowLeft', 'KeyA']);
const RIGHT = new Set(['ArrowRight', 'KeyD']);
const UP = new Set(['ArrowUp', 'KeyW']);
const DOWN = new Set(['ArrowDown', 'KeyS']);
const CONFIRM = new Set(['Space', 'Enter']);
const PAUSE = new Set(['KeyP', 'Escape']);

export function createInput(canvas) {
  let left = false;
  let right = false;
  let up = false;
  let down = false;
  let actions = 0;
  let click = null;
  let pointer = { x: FIELD.width / 2, y: FIELD.height / 2, inside: false };

  function toField(event) {
    const rect = canvas.getBoundingClientRect();
    const scale = Math.min(rect.width / FIELD.width, rect.height / FIELD.height);
    const ox = (rect.width - FIELD.width * scale) / 2;
    const oy = (rect.height - FIELD.height * scale) / 2;
    return {
      x: (event.clientX - rect.left - ox) / scale,
      y: (event.clientY - rect.top - oy) / scale,
    };
  }

  window.addEventListener('keydown', (event) => {
    if (LEFT.has(event.code)) left = true;
    else if (RIGHT.has(event.code)) right = true;
    else if (UP.has(event.code)) up = true;
    else if (DOWN.has(event.code)) down = true;
    else if (CONFIRM.has(event.code)) {
      if (!event.repeat) actions |= ACTION_CONFIRM;
    } else if (PAUSE.has(event.code)) {
      if (!event.repeat) actions |= ACTION_PAUSE;
    } else if (event.code === 'KeyE') {
      if (!event.repeat) actions |= ACTION_END_DAY;
    } else if (event.code === 'KeyM') {
      if (!event.repeat) actions |= ACTION_MUTE;
    } else if (event.code === 'KeyR') {
      if (!event.repeat) actions |= ACTION_REFILL;
    } else if (event.code === 'Digit1') {
      if (!event.repeat) actions |= ACTION_TOOL_1;
    } else if (event.code === 'Digit2') {
      if (!event.repeat) actions |= ACTION_TOOL_2;
    } else if (event.code === 'Digit3') {
      if (!event.repeat) actions |= ACTION_TOOL_3;
    } else if (event.code === 'Digit4') {
      if (!event.repeat) actions |= ACTION_TOOL_4;
    } else if (event.code === 'Digit5' || event.code === 'KeyQ') {
      if (!event.repeat) actions |= ACTION_TOOL_CAN;
    } else return;
    event.preventDefault();
  });
  window.addEventListener('keyup', (event) => {
    if (LEFT.has(event.code)) left = false;
    else if (RIGHT.has(event.code)) right = false;
    else if (UP.has(event.code)) up = false;
    else if (DOWN.has(event.code)) down = false;
  });
  // A key released while the tab is hidden never sends keyup: let go of everything on blur.
  window.addEventListener('blur', () => {
    left = false;
    right = false;
    up = false;
    down = false;
  });
  canvas.addEventListener('pointermove', (event) => {
    pointer = { ...toField(event), inside: true };
  });
  canvas.addEventListener('pointerleave', () => {
    pointer.inside = false;
  });
  canvas.addEventListener('pointerdown', (event) => {
    click = toField(event);
    pointer = { ...click, inside: true };
  });

  return {
    /** Walking direction from held keys: -1, 0 or 1 on each axis. */
    direction() {
      return { dx: (right ? 1 : 0) - (left ? 1 : 0), dy: (down ? 1 : 0) - (up ? 1 : 0) };
    },
    /** The one-shot presses since the last call, as ACTION_* flags. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
    /** The click since the last call, in field coordinates, or null. */
    takeClick() {
      const taken = click;
      click = null;
      return taken;
    },
    /** Where the pointer is now, in field coordinates. */
    pointer() {
      return pointer;
    },
  };
}
