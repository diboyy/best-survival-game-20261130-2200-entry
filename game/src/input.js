// input.js — keyboard + mouse state, with edge-triggered "just pressed" keys
// so a tap of E gathers once and a tap of Space swings once.
export function createInput() {
  return {
    keys: {},
    pressed: {},
    mouse: { x: 0, y: 0, down: false, clicked: false },
  };
}

export function bindInput(input, canvas) {
  const down = (e) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab', ' '].includes(e.key)) e.preventDefault();
    const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    if (!input.keys[k]) input.pressed[k] = true;
    input.keys[k] = true;
  };
  const up = (e) => {
    const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    input.keys[k] = false;
  };
  window.addEventListener('keydown', down);
  window.addEventListener('keyup', up);
  window.addEventListener('blur', () => {
    input.keys = {};
  });
  canvas.addEventListener('mousemove', (e) => {
    const r = canvas.getBoundingClientRect();
    input.mouse.x = ((e.clientX - r.left) / r.width) * 1280;
    input.mouse.y = ((e.clientY - r.top) / r.height) * 720;
  });
  canvas.addEventListener('mousedown', (e) => {
    if (e.button === 0) {
      input.mouse.down = true;
      input.mouse.clicked = true;
    }
  });
  window.addEventListener('mouseup', () => {
    input.mouse.down = false;
  });
}

export function isDown(input, ...keys) {
  return keys.some((k) => input.keys[k]);
}

export function wasPressed(input, ...keys) {
  return keys.some((k) => input.pressed[k]);
}

export function endFrame(input) {
  input.pressed = {};
  input.mouse.clicked = false;
}
