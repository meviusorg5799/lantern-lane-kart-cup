// Particle system: drift sparks, boost flames, item bursts, confetti, skid smoke.
export class Particles {
  constructor() { this.list = []; }
  add(p) { if (this.list.length < 900) this.list.push(p); }
  burst(x, y, n, cols, speed = 220, life = 0.7, size = 6, grav = 0) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * 6.29, s = speed * (0.3 + Math.random() * 0.9);
      this.add({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: life * (0.5 + Math.random()), max: life, col: cols[(Math.random() * cols.length) | 0], size: size * (0.6 + Math.random()), grav, shape: 'dot' });
    }
  }
  sparks(x, y, ang, hot) {
    for (let i = 0; i < 3; i++) {
      const a = ang + Math.PI + (Math.random() - 0.5) * 1.1, s = 160 + Math.random() * 260;
      this.add({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 0.35 + Math.random() * 0.3, max: 0.6, col: hot ? '#5ee0ff' : (Math.random() < 0.5 ? '#ffd166' : '#ff8c42'), size: 3 + Math.random() * 4, grav: 0, shape: 'dot' });
    }
  }
  flame(x, y, ang) {
    const a = ang + Math.PI + (Math.random() - 0.5) * 0.5, s = 260 + Math.random() * 220;
    this.add({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 0.32 + Math.random() * 0.25, max: 0.55, col: ['#ff5d5d', '#ff8c42', '#ffd166', '#fff3c4'][(Math.random() * 4) | 0], size: 9 + Math.random() * 13, grav: 0, shape: 'dot', shrink: true });
  }
  smoke(x, y) {
    this.add({ x: x + (Math.random() - 0.5) * 16, y: y + (Math.random() - 0.5) * 16, vx: (Math.random() - 0.5) * 40, vy: -30 - Math.random() * 40, life: 0.8, max: 0.8, col: 'rgba(226,232,240,0.5)', size: 10 + Math.random() * 12, grav: 0, shape: 'dot', grow: true });
  }
  confetti(x, y, n = 90) {
    const cols = ['#ff5d5d', '#ffb340', '#ffe066', '#2ee6a8', '#38bdf8', '#ff7ab6'];
    for (let i = 0; i < n; i++) {
      const a = -Math.PI / 2 + (Math.random() - 0.5) * 1.7, s = 320 + Math.random() * 480;
      this.add({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 1.6 + Math.random(), max: 2.4, col: cols[(Math.random() * 6) | 0], size: 6 + Math.random() * 7, grav: 620, shape: 'rect', rot: Math.random() * 6.29, vr: (Math.random() - 0.5) * 14 });
    }
  }
  update(dt) {
    for (const p of this.list) {
      p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += (p.grav || 0) * dt;
      p.vx *= (1 - dt * 1.4); if (!p.grav) p.vy *= (1 - dt * 1.4);
      if (p.rot !== undefined) p.rot += p.vr * dt;
    }
    this.list = this.list.filter(p => p.life > 0);
  }
  draw(ctx) {
    for (const p of this.list) {
      const t = Math.max(0, p.life / p.max);
      ctx.globalAlpha = Math.min(1, t * 1.6);
      ctx.fillStyle = p.col;
      const s = p.shrink ? p.size * t : p.grow ? p.size * (1.6 - t) : p.size;
      if (p.shape === 'rect') {
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.fillRect(-s / 2, -s / 4, s, s / 2); ctx.restore();
      } else { ctx.beginPath(); ctx.arc(p.x, p.y, Math.max(0.6, s), 0, 6.29); ctx.fill(); }
    }
    ctx.globalAlpha = 1;
  }
}
