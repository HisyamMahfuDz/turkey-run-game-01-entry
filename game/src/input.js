// Gobble Dash — keyboard + mouse input, one job.
// Exposes a pressed-edge set (consumed once per frame) and held keys.
export class Input {
  constructor() {
    this.held = new Set();
    this.pressed = new Set();
    this.mouse = { x: 0, y: 0, clicked: false, clickX: 0, clickY: 0 };
    this.onKeyDown = (e) => {
      const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) {
        e.preventDefault();
      }
      if (!this.held.has(k)) this.pressed.add(k);
      this.held.add(k);
    };
    this.onKeyUp = (e) => {
      const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
      this.held.delete(k);
    };
    this.onMouseMove = (e) => {
      const r = e.target.getBoundingClientRect();
      this.mouse.x = (e.clientX - r.left) * (960 / r.width);
      this.mouse.y = (e.clientY - r.top) * (540 / r.height);
    };
    this.onMouseDown = (e) => {
      this.onMouseMove(e);
      this.mouse.clicked = true;
      this.mouse.clickX = this.mouse.x;
      this.mouse.clickY = this.mouse.y;
    };
    this.attach();
  }

  attach() {
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    const c = document.getElementById('game');
    if (c) {
      c.addEventListener('mousemove', this.onMouseMove);
      c.addEventListener('mousedown', this.onMouseDown);
    }
  }

  isHeld(...keys) {
    return keys.some((k) => this.held.has(k));
  }

  wasPressed(...keys) {
    return keys.some((k) => this.pressed.has(k));
  }

  consumeClick() {
    const c = this.mouse.clicked;
    this.mouse.clicked = false;
    return c ? { x: this.mouse.clickX, y: this.mouse.clickY } : null;
  }

  // Call at the end of each frame: edges live exactly one frame.
  endFrame() {
    this.pressed.clear();
  }
}
