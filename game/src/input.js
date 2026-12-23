// Keyboard + on-screen touch buttons (steer / gas / brake / drift / item).
export class Input {
  constructor(canvas) {
    this.keys = new Set(); this.touch = {}; this.pressed = new Set();
    addEventListener('keydown', e => {
      const k = e.key.toLowerCase();
      if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
      if (!e.repeat) this.pressed.add(k);
      this.keys.add(k);
    });
    addEventListener('keyup', e => this.keys.delete(e.key.toLowerCase()));
    this.buttons = [
      { id: 'left', label: '◀', x: 26, y: -150, r: 44 }, { id: 'right', label: '▶', x: 128, y: -150, r: 44 },
      { id: 'gas', label: 'GAS', x: -118, y: -150, r: 50 }, { id: 'item', label: 'ITEM', x: -118, y: -262, r: 42 },
      { id: 'drift', label: 'DRIFT', x: -228, y: -150, r: 42 },
    ];
    const setTouch = (e, on) => {
      const rect = canvas.getBoundingClientRect();
      for (const t of e.changedTouches) {
        const x = (t.clientX - rect.left) / rect.width * this.viewW;
        const y = (t.clientY - rect.top) / rect.height * this.viewH;
        for (const b of this.buttons) {
          const bx = b.x < 0 ? this.viewW + b.x : b.x, by = this.viewH + b.y;
          if (Math.hypot(x - bx, y - by) < b.r + 14) { this.touch[b.id] = on; if (on) this.pressed.add(b.id); }
        }
      }
      if (e.cancelable) e.preventDefault();
    };
    canvas.addEventListener('touchstart', e => setTouch(e, true), { passive: false });
    canvas.addEventListener('touchend', e => setTouch(e, false), { passive: false });
    canvas.addEventListener('touchcancel', e => setTouch(e, false), { passive: false });
    this.viewW = 1280; this.viewH = 720;
  }
  get steer() {
    let s = 0;
    if (this.keys.has('arrowleft') || this.keys.has('a') || this.touch.left) s -= 1;
    if (this.keys.has('arrowright') || this.keys.has('d') || this.touch.right) s += 1;
    return s;
  }
  get gas() { return this.keys.has('arrowup') || this.keys.has('w') || this.touch.gas ? 1 : 0; }
  get brake() { return this.keys.has('arrowdown') || this.keys.has('s') ? 1 : 0; }
  get drift() { return this.keys.has('shift') || this.touch.drift; }
  get itemHeld() { return this.keys.has(' ') || this.keys.has('e') || this.touch.item; }
  take(code) { const had = this.pressed.has(code); this.pressed.delete(code); return had; }
  endFrame() { this.pressed.clear(); }
  drawButtons(ctx, view, show) {
    this.viewW = view.w; this.viewH = view.h;
    if (!show) return;
    for (const b of this.buttons) {
      const x = b.x < 0 ? view.w + b.x : b.x, y = view.h + b.y;
      ctx.fillStyle = this.touch[b.id] ? 'rgba(255,209,102,0.75)' : 'rgba(10,30,42,0.45)';
      ctx.strokeStyle = 'rgba(255,244,224,0.7)'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(x, y, b.r, 0, 6.29); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#fff4e0'; ctx.font = `900 ${b.label.length > 1 ? 17 : 30}px system-ui`;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(b.label, x, y + 1);
    }
  }
}
