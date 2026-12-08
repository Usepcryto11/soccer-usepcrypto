// Keyboard and mouse state for Tarkam Cup. The game reads this, never the
// DOM directly, so a screenshot preset or a play-test can drive the same
// input the player uses.

export class Input {
  constructor(canvas) {
    this.keys = new Set();
    this.mouse = { x: 0, y: 0, down: false };
    // A click is consumed once by the match (pass toward the clicked point).
    this.clickQueue = [];
    this.canvas = canvas;

    window.addEventListener('keydown', (e) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) {
        e.preventDefault();
      }
      this.keys.add(e.key.length === 1 ? e.key.toLowerCase() : e.key);
    });
    window.addEventListener('keyup', (e) => {
      this.keys.delete(e.key.length === 1 ? e.key.toLowerCase() : e.key);
    });
    window.addEventListener('blur', () => this.keys.clear());

    canvas.addEventListener('mousemove', (e) => {
      const r = canvas.getBoundingClientRect();
      this.mouse.x = ((e.clientX - r.left) / r.width) * canvas.width;
      this.mouse.y = ((e.clientY - r.top) / r.height) * canvas.height;
    });
    canvas.addEventListener('mousedown', (e) => {
      const r = canvas.getBoundingClientRect();
      const x = ((e.clientX - r.left) / r.width) * canvas.width;
      const y = ((e.clientY - r.top) / r.height) * canvas.height;
      this.mouse.down = true;
      this.clickQueue.push({ x, y });
    });
    window.addEventListener('mouseup', () => {
      this.mouse.down = false;
    });
  }

  // Held movement direction, normalised, from WASD or the arrow keys.
  moveVector() {
    let x = 0;
    let y = 0;
    if (this.keys.has('a') || this.keys.has('ArrowLeft')) x -= 1;
    if (this.keys.has('d') || this.keys.has('ArrowRight')) x += 1;
    if (this.keys.has('w') || this.keys.has('ArrowUp')) y -= 1;
    if (this.keys.has('s') || this.keys.has('ArrowDown')) y += 1;
    if (x !== 0 && y !== 0) {
      const n = Math.hypot(x, y);
      x /= n;
      y /= n;
    }
    return { x, y, moving: x !== 0 || y !== 0 };
  }

  get sprinting() {
    return this.keys.has('Shift');
  }

  get shootPressed() {
    return this.keys.has(' ');
  }

  // True once per physical press of the named key; the match calls this
  // every frame and the key is removed after it is read.
  takeKey(name) {
    if (this.keys.has(name)) {
      this.keys.delete(name);
      return true;
    }
    return false;
  }

  takeClick() {
    return this.clickQueue.shift() ?? null;
  }
}
