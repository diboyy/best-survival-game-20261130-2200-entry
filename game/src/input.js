// input.js — keyboard + mouse, edge-triggered presses. Keys are read by
// their code (KeyW, Space, Tab …) so layouts do not matter.
export function createInput() {
  return {
    keys: new Set(),
    pressed: new Set(),
    mouse: { x: 0, y: 0, clicked: false, down: false },
  };
}

export function bindInput(input, canvas) {
  window.addEventListener('keydown', (event) => {
    if (event.code === 'Tab') event.preventDefault();
    if (!event.repeat) input.pressed.add(event.code);
    input.keys.add(event.code);
  });
  window.addEventListener('keyup', (event) => {
    input.keys.delete(event.code);
  });
  canvas.addEventListener('mousemove', (event) => {
    const rect = canvas.getBoundingClientRect();
    input.mouse.x = (event.clientX - rect.left) * (canvas.width / rect.width);
    input.mouse.y = (event.clientY - rect.top) * (canvas.height / rect.height);
  });
  canvas.addEventListener('mousedown', (event) => {
    if (event.button === 0) {
      input.mouse.down = true;
      input.mouse.clicked = true;
    }
  });
  window.addEventListener('mouseup', () => {
    input.mouse.down = false;
  });
  window.addEventListener('blur', () => {
    input.keys.clear();
    input.mouse.down = false;
  });
}

export function isDown(input, code) {
  return input.keys.has(code);
}

export function wasPressed(input, code) {
  return input.pressed.has(code);
}

// Call once at the end of every frame: a press counts for exactly one frame.
export function endFrame(input) {
  input.pressed.clear();
  input.mouse.clicked = false;
}
