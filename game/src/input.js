// Input: keyboard (arrows/WASD, Shift/Ctrl throttle), mouse steering by
// holding and dragging from centre, and coarse-pointer touch buttons.
export function createInput(canvas) {
  const keys = new Set();
  const input = {
    keys, mouseSteer: null, pressed: new Set(),
    controls() {
      let pitch = 0, roll = 0, throttleDelta = 0;
      if (keys.has('arrowup') || keys.has('w')) pitch -= 1;
      if (keys.has('arrowdown') || keys.has('s')) pitch += 1;
      if (keys.has('arrowleft') || keys.has('a')) roll -= 1;
      if (keys.has('arrowright') || keys.has('d')) roll += 1;
      if (keys.has('shift') || keys.has('r')) throttleDelta += 0.55;
      if (keys.has('control') || keys.has('f')) throttleDelta -= 0.55;
      if (this.mouseSteer) {
        roll += this.mouseSteer.x;
        pitch += this.mouseSteer.y;
      }
      const clamp = (v) => Math.max(-1, Math.min(1, v));
      return { pitch: clamp(pitch), roll: clamp(roll), throttleDelta, brake: keys.has(' ') };
    },
    consume(key) {
      if (!this.pressed.has(key)) return false;
      this.pressed.delete(key);
      return true;
    },
  };
  window.addEventListener('keydown', (event) => {
    const key = event.key.toLowerCase();
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(key)) event.preventDefault();
    if (!keys.has(key)) input.pressed.add(key);
    keys.add(key);
  });
  window.addEventListener('keyup', (event) => keys.delete(event.key.toLowerCase()));
  canvas.addEventListener('pointerdown', (event) => {
    input.mouseSteer = steerFrom(event, canvas);
    canvas.setPointerCapture(event.pointerId);
  });
  canvas.addEventListener('pointermove', (event) => {
    if (input.mouseSteer) input.mouseSteer = steerFrom(event, canvas);
  });
  const release = () => { input.mouseSteer = null; };
  canvas.addEventListener('pointerup', release);
  canvas.addEventListener('pointercancel', release);
  document.querySelectorAll('#touch-controls button').forEach((button) => {
    const map = { left: 'arrowleft', right: 'arrowright', up: 'arrowup', down: 'arrowdown', throttle: 'shift', drop: 'x' };
    const key = map[button.dataset.key];
    button.addEventListener('pointerdown', (e) => { e.preventDefault(); keys.add(key); input.pressed.add(key); });
    button.addEventListener('pointerup', () => keys.delete(key));
    button.addEventListener('pointerleave', () => keys.delete(key));
  });
  return input;
}

function steerFrom(event, canvas) {
  const rect = canvas.getBoundingClientRect();
  const x = ((event.clientX - rect.left) / rect.width - 0.5) * 2.4;
  const y = ((event.clientY - rect.top) / rect.height - 0.5) * 2.4;
  const clamp = (v) => Math.max(-1, Math.min(1, v));
  return { x: clamp(x), y: clamp(y) };
}
