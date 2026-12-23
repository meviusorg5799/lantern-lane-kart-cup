// Items: glowing pickup boxes in rows, boost pads, oil slicks, and the five
// night-market power-ups (chili boost, coconut shell, lantern shield,
// mango bomb, starfruit star) with their icons.
export const ITEMS = {
  chili:   { name: 'CHILI BOOST',   col: '#ff5d5d' },
  coconut: { name: 'COCONUT SHELL', col: '#a16207' },
  shield:  { name: 'LANTERN SHIELD', col: '#ffb340' },
  mango:   { name: 'MANGO BOMB',    col: '#ff8c42' },
  star:    { name: 'STARFRUIT STAR', col: '#ffe066' },
};
const KEYS = Object.keys(ITEMS);

// Item rows / boost pads / oil placed by centreline fraction.
export function buildPickups(pointAt, N) {
  const boxes = [], pads = [], oils = [];
  for (const f of [0.10, 0.30, 0.52, 0.74, 0.90])
    for (const lat of [-88, 0, 88]) {
      const p = pointAt(f * N, lat);
      boxes.push({ x: p.x, y: p.y, idx: f * N, lat, active: true, timer: 0, ph: f * 40 + lat });
    }
  for (const [f, lat] of [[0.20, -60], [0.43, 55], [0.64, -55], [0.83, 60], [0.97, 0]]) {
    const p = pointAt(f * N, lat);
    pads.push({ x: p.x, y: p.y, ang: p.ang, idx: f * N });
  }
  for (const [f, lat] of [[0.26, 30], [0.58, -35], [0.79, 25]]) {
    const p = pointAt(f * N, lat);
    oils.push({ x: p.x, y: p.y, r: 44, ph: f * 20 });
  }
  return { boxes, pads, oils };
}

export function rollItem(place, rand) {
  // Leaders get defensive tools; trailers get the big comebacks.
  const pool = place <= 2 ? ['coconut', 'shield', 'chili', 'coconut']
    : place <= 5 ? ['chili', 'coconut', 'shield', 'mango', 'chili']
    : ['chili', 'mango', 'star', 'chili', 'mango'];
  return pool[(rand() * pool.length) | 0];
}

export function drawItemIcon(ctx, key, x, y, s, time = 0) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s / 30, s / 30);
  if (key === 'chili') {
    ctx.rotate(0.7);
    ctx.fillStyle = '#e63946'; ctx.beginPath();
    ctx.moveTo(-6, -16); ctx.quadraticCurveTo(16, -6, 10, 14); ctx.quadraticCurveTo(6, 24, -4, 20);
    ctx.quadraticCurveTo(6, 4, -2, -8); ctx.quadraticCurveTo(-8, -14, -6, -16); ctx.fill();
    ctx.fillStyle = '#22c55e'; ctx.beginPath(); ctx.ellipse(-6, -17, 8, 5, -0.6, 0, 6.29); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.5)'; ctx.beginPath(); ctx.ellipse(3, 2, 3, 9, 0.5, 0, 6.29); ctx.fill();
  } else if (key === 'coconut') {
    ctx.fillStyle = '#7c4a21'; ctx.beginPath(); ctx.arc(0, 2, 17, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#fff4e0'; ctx.beginPath(); ctx.arc(0, -4, 12, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#a16207'; ctx.beginPath(); ctx.arc(0, -4, 8, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#3f2d20';
    for (const [dx, dy] of [[-5, 8], [5, 8], [0, 13]]) { ctx.beginPath(); ctx.arc(dx, dy, 2.6, 0, 6.29); ctx.fill(); }
  } else if (key === 'shield') {
    const gl = ctx.createRadialGradient(0, 0, 2, 0, 0, 26);
    gl.addColorStop(0, 'rgba(255,200,90,0.85)'); gl.addColorStop(1, 'rgba(255,180,80,0)');
    ctx.fillStyle = gl; ctx.beginPath(); ctx.arc(0, 0, 26, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#ffb340'; ctx.beginPath(); ctx.ellipse(0, 0, 15, 19, 0, 0, 6.29); ctx.fill();
    ctx.strokeStyle = '#b45309'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.ellipse(0, 0, 8, 19, 0, 0, 6.29); ctx.stroke();
    ctx.fillStyle = '#fff3c4'; ctx.beginPath(); ctx.ellipse(0, 0, 5, 10, 0, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#7c2d12'; ctx.fillRect(-7, -23, 14, 5); ctx.fillRect(-7, 18, 14, 5);
  } else if (key === 'mango') {
    ctx.fillStyle = '#ff8c42'; ctx.beginPath(); ctx.ellipse(0, 3, 16, 19, 0.3, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#ffb340'; ctx.beginPath(); ctx.ellipse(-5, -3, 9, 12, 0.3, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#22c55e'; ctx.beginPath(); ctx.ellipse(4, -18, 10, 5, -0.5, 0, 6.29); ctx.fill();
    ctx.strokeStyle = '#7c2d12'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(0, -15); ctx.quadraticCurveTo(8, -24, 14, -22); ctx.stroke();
    ctx.fillStyle = '#ffe066'; ctx.beginPath(); ctx.arc(15, -22, 4 + Math.sin(time * 12) * 1.5, 0, 6.29); ctx.fill();
  } else if (key === 'star') {
    ctx.rotate(Math.sin(time * 3) * 0.2);
    ctx.fillStyle = '#ffe066'; ctx.strokeStyle = '#d97706'; ctx.lineWidth = 3;
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const r = i % 2 ? 10 : 21, a = -Math.PI / 2 + i * Math.PI / 5;
      i === 0 ? ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r) : ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#7c2d12';
    ctx.beginPath(); ctx.arc(-5, -2, 2.4, 0, 6.29); ctx.arc(5, -2, 2.4, 0, 6.29); ctx.fill();
    ctx.strokeStyle = '#7c2d12'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(0, 3, 6, 0.2, Math.PI - 0.2); ctx.stroke();
  }
  ctx.restore();
}

export function drawPickups(ctx, pk, time) {
  for (const pad of pk.pads) {
    ctx.save(); ctx.translate(pad.x, pad.y); ctx.rotate(pad.ang);
    const pulse = 0.75 + Math.sin(time * 6 + pad.idx) * 0.25;
    ctx.fillStyle = `rgba(56,189,248,${0.5 * pulse})`;
    ctx.beginPath(); ctx.roundRect(-46, -40, 92, 80, 14); ctx.fill();
    ctx.fillStyle = '#e0f2fe';
    for (const ox of [-24, 4]) {
      ctx.beginPath(); ctx.moveTo(ox, -26); ctx.lineTo(ox + 26, 0); ctx.lineTo(ox, 26); ctx.lineTo(ox + 12, 0); ctx.closePath(); ctx.fill();
    }
    ctx.restore();
  }
  for (const oil of pk.oils) {
    ctx.fillStyle = 'rgba(15,18,28,0.88)';
    ctx.beginPath(); ctx.ellipse(oil.x, oil.y, oil.r, oil.r * 0.72, oil.ph, 0, 6.29); ctx.fill();
    ctx.fillStyle = 'rgba(148,197,255,0.35)';
    ctx.beginPath(); ctx.ellipse(oil.x - 12, oil.y - 8, 18, 8, oil.ph, 0, 6.29); ctx.fill();
    ctx.fillStyle = 'rgba(255,122,182,0.28)';
    ctx.beginPath(); ctx.ellipse(oil.x + 14, oil.y + 6, 13, 6, oil.ph, 0, 6.29); ctx.fill();
  }
  for (const b of pk.boxes) {
    if (!b.active) continue;
    const bob = Math.sin(time * 3.4 + b.ph) * 5, spin = Math.sin(time * 2.2 + b.ph) * 0.18;
    const gl = ctx.createRadialGradient(b.x, b.y + bob, 4, b.x, b.y + bob, 62);
    gl.addColorStop(0, 'rgba(255,209,102,0.65)'); gl.addColorStop(1, 'rgba(255,209,102,0)');
    ctx.fillStyle = gl; ctx.beginPath(); ctx.arc(b.x, b.y + bob, 62, 0, 6.29); ctx.fill();
    ctx.save(); ctx.translate(b.x, b.y + bob); ctx.rotate(spin);
    const bg = ctx.createLinearGradient(-26, -26, 26, 26);
    bg.addColorStop(0, '#ffd166'); bg.addColorStop(0.5, '#ff8c42'); bg.addColorStop(1, '#ff5d5d');
    ctx.fillStyle = bg; ctx.beginPath(); ctx.roundRect(-27, -27, 54, 54, 12); ctx.fill();
    ctx.strokeStyle = '#fff4e0'; ctx.lineWidth = 4; ctx.stroke();
    ctx.fillStyle = '#ffffff'; ctx.font = '900 38px system-ui'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('?', 0, 2);
    ctx.restore();
  }
}

// Projectiles / dropped hazards owned by the item system.
export function drawProjectiles(ctx, list, time) {
  for (const p of list) {
    if (p.kind === 'coconut') {
      ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.beginPath(); ctx.ellipse(p.x + 3, p.y + 6, 17, 12, 0, 0, 6.29); ctx.fill();
      drawItemIcon(ctx, 'coconut', p.x, p.y, 40, time);
    } else if (p.kind === 'mango') {
      const h = Math.sin(Math.min(1, p.t / p.dur) * Math.PI);
      ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.beginPath(); ctx.ellipse(p.tx, p.ty, 16 + h * 22, 11 + h * 14, 0, 0, 6.29); ctx.fill();
      ctx.strokeStyle = 'rgba(255,93,93,0.8)'; ctx.lineWidth = 3; ctx.setLineDash([8, 7]);
      ctx.beginPath(); ctx.arc(p.tx, p.ty, 74, 0, 6.29); ctx.stroke(); ctx.setLineDash([]);
      drawItemIcon(ctx, 'mango', p.x, p.y - h * 90, 46 + h * 22, time);
    }
  }
}
export { KEYS as ITEM_KEYS };
