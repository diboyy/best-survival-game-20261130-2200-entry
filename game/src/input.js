// Keyboard input: held directions every frame, single-press actions consumed
// once by the loop. Also tracks the last move direction for facing / swinging.
export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_GATHER = 4;
export const ACTION_EAT_BERRY = 8;
export const ACTION_EAT_MEAL = 16;
export const ACTION_SWING = 32;
export const ACTION_CRAFT_MENU = 64;
export const ACTION_CRAFT_FIRE = 128;
export const ACTION_CRAFT_SPEAR = 256;
export const ACTION_CRAFT_MEAL = 512;
export const ACTION_MUTE = 1024;

const KEY_ACTIONS = {
  Enter: ACTION_CONFIRM,
  Space: ACTION_CONFIRM | ACTION_SWING,
  KeyP: ACTION_PAUSE,
  Escape: ACTION_PAUSE,
  KeyE: ACTION_GATHER,
  KeyF: ACTION_EAT_BERRY,
  KeyC: ACTION_EAT_MEAL,
  Tab: ACTION_CRAFT_MENU,
  Digit1: ACTION_CRAFT_FIRE,
  Digit2: ACTION_CRAFT_SPEAR,
  Digit3: ACTION_CRAFT_MEAL,
  KeyM: ACTION_MUTE,
};

export function createInput(canvas) {
  const held = new Set();
  let queued = 0;
  let lastDx = 0;
  let lastDy = 1;

  function onKeyDown(event) {
    if (event.code === 'Tab' || event.code === 'Space') event.preventDefault();
    if (event.repeat) return;
    held.add(event.code);
    const action = KEY_ACTIONS[event.code];
    if (action) queued |= action;
  }
  function onKeyUp(event) { held.delete(event.code); }
  function onBlur() { held.clear(); }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', onBlur);
  canvas.addEventListener('pointerdown', () => { queued |= ACTION_CONFIRM; });

  return {
    direction() {
      let dx = 0;
      let dy = 0;
      if (held.has('KeyA') || held.has('ArrowLeft')) dx -= 1;
      if (held.has('KeyD') || held.has('ArrowRight')) dx += 1;
      if (held.has('KeyW') || held.has('ArrowUp')) dy -= 1;
      if (held.has('KeyS') || held.has('ArrowDown')) dy += 1;
      if (dx !== 0 || dy !== 0) {
        const len = Math.hypot(dx, dy);
        dx /= len; dy /= len;
        lastDx = dx; lastDy = dy;
      }
      return { dx, dy };
    },
    facing() { return { dx: lastDx, dy: lastDy }; },
    takeActions() {
      const actions = queued;
      queued = 0;
      return actions;
    },
  };
}
