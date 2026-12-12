// Keyboard and pointer input. Held keys give a direction vector;
// a click or tap asks the game to walk to that point.
const KEY_DIRS = {
  ArrowUp: [0, -1], KeyW: [0, -1],
  ArrowDown: [0, 1], KeyS: [0, 1],
  ArrowLeft: [-1, 0], KeyA: [-1, 0],
  ArrowRight: [1, 0], KeyD: [1, 0],
};

export class Input {
  constructor(canvas, hooks) {
    this.canvas = canvas;
    this.hooks = hooks;
    this.held = new Set();
    window.addEventListener('keydown', (ev) => this.onKeyDown(ev));
    window.addEventListener('keyup', (ev) => this.held.delete(ev.code));
    window.addEventListener('blur', () => this.held.clear());
    canvas.addEventListener('pointerdown', (ev) => this.onPointer(ev));
    canvas.addEventListener('contextmenu', (ev) => ev.preventDefault());
  }

  onKeyDown(ev) {
    if (KEY_DIRS[ev.code]) {
      this.held.add(ev.code);
      ev.preventDefault();
      this.hooks.onFirstGesture();
      return;
    }
    if (ev.repeat) return;
    const action = {
      Enter: 'confirm', Space: 'confirm', KeyP: 'pause', Escape: 'pause',
      KeyR: 'restart', KeyM: 'mute', KeyH: 'help', Digit1: 'level1',
      Digit2: 'level2', Digit3: 'level3',
    }[ev.code];
    if (action) {
      ev.preventDefault();
      this.hooks.onFirstGesture();
      this.hooks.onAction(action);
    }
  }

  onPointer(ev) {
    this.hooks.onFirstGesture();
    const rect = this.canvas.getBoundingClientRect();
    const x = (ev.clientX - rect.left) / rect.width * this.canvas.width;
    const y = (ev.clientY - rect.top) / rect.height * this.canvas.height;
    this.hooks.onTap(x, y);
  }

  direction() {
    let dx = 0, dy = 0;
    for (const code of this.held) {
      const d = KEY_DIRS[code];
      if (d) { dx += d[0]; dy += d[1]; }
    }
    const len = Math.hypot(dx, dy);
    return len ? { x: dx / len, y: dy / len } : { x: 0, y: 0 };
  }

  get moving() { return this.held.size > 0; }
}
