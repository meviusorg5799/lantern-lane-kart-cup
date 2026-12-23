// Lantern Lane circuit: geometry, centreline sampling and all scenery rendering.
// A lantern-lit night-market street loop at dusk — stalls, string lights, kerbs.
export const WORLD = { w: 2600, h: 1750 };
export const TRACK_HALF = 155; // half road width in world units

const CONTROL = [
  [520, 1380], [420, 980], [560, 560], [980, 380], [1450, 470], [1780, 300],
  [2180, 420], [2280, 820], [1980, 1080], [2050, 1420], [1600, 1560], [1120, 1420],
];

// Catmull-Rom closed spline -> dense centreline samples with tangents/normals.
function buildCentreline() {
  const pts = [];
  const n = CONTROL.length, per = 60;
  for (let i = 0; i < n; i++) {
    const p0 = CONTROL[(i - 1 + n) % n], p1 = CONTROL[i], p2 = CONTROL[(i + 1) % n], p3 = CONTROL[(i + 2) % n];
    for (let j = 0; j < per; j++) {
      const t = j / per, t2 = t * t, t3 = t2 * t;
      const f = (a, b, c, d) => 0.5 * ((2 * b) + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
      pts.push({ x: f(p0[0], p1[0], p2[0], p3[0]), y: f(p0[1], p1[1], p2[1], p3[1]) });
    }
  }
  for (let i = 0; i < pts.length; i++) {
    const a = pts[(i - 1 + pts.length) % pts.length], b = pts[(i + 1) % pts.length];
    const dx = b.x - a.x, dy = b.y - a.y, m = Math.hypot(dx, dy) || 1;
    pts[i].tx = dx / m; pts[i].ty = dy / m; pts[i].nx = -dy / m; pts[i].ny = dx / m;
    pts[i].ang = Math.atan2(dy, dx);
  }
  return pts;
}
export const CENTRE = buildCentreline();
export const N = CENTRE.length;
export const START_IDX = 0; // control point 0 area = start/finish straight

export function pointAt(idx, lateral = 0) {
  const p = CENTRE[((Math.round(idx) % N) + N) % N];
  return { x: p.x + p.nx * lateral, y: p.y + p.ny * lateral, ang: p.ang, tx: p.tx, ty: p.ty, nx: p.nx, ny: p.ny };
}
// Nearest centreline sample near a hint index (window search, wraps).
export function nearestIdx(x, y, hint = 0, window = 90) {
  let best = hint, bd = Infinity;
  for (let o = -window; o <= window; o++) {
    const i = (((hint + o) % N) + N) % N, p = CENTRE[i];
    const d = (p.x - x) ** 2 + (p.y - y) ** 2;
    if (d < bd) { bd = d; best = i; }
  }
  return best;
}
export function lateralOf(x, y, idx) {
  const p = CENTRE[idx];
  return (x - p.x) * p.nx + (y - p.y) * p.ny;
}
export function distToCentre(x, y, idx) {
  const p = CENTRE[idx];
  return Math.hypot(x - p.x, y - p.y);
}

// Deterministic scenery placement (seeded LCG) so every run draws the same market.
function rng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
const LANTERN_COLS = ['#ff5d5d', '#ffb340', '#ffe066', '#ff7ab6', '#5ee0c0', '#ff8c42'];
export const SCENERY = (() => {
  const r = rng(20261222), stalls = [], lanterns = [], trees = [], crates = [], crowd = [], strings = [];
  for (let i = 0; i < N; i += 14) {
    const side = r() < 0.5 ? -1 : 1, p = CENTRE[i];
    const lat = side * (TRACK_HALF + 85 + r() * 130);
    const x = p.x + p.nx * lat, y = p.y + p.ny * lat;
    if (x < 60 || y < 60 || x > WORLD.w - 60 || y > WORLD.h - 60) continue;
    const kind = r();
    if (kind < 0.42) stalls.push({ x, y, ang: p.ang + (side > 0 ? Math.PI : 0), col: LANTERN_COLS[(r() * 6) | 0], col2: LANTERN_COLS[(r() * 6) | 0], w: 95 + r() * 45 });
    else if (kind < 0.68) trees.push({ x, y, r: 34 + r() * 30, hue: r() });
    else if (kind < 0.84) crates.push({ x, y, ang: r() * 3, s: 26 + r() * 22 });
    else for (let k = 0; k < 5; k++) crowd.push({ x: x + (r() - 0.5) * 70, y: y + (r() - 0.5) * 50, col: LANTERN_COLS[(r() * 6) | 0], ph: r() * 6.28 });
  }
  for (let i = 0; i < N; i += 30) { // lantern poles hugging both kerbs
    for (const side of [-1, 1]) {
      const p = CENTRE[i], lat = side * (TRACK_HALF + 26);
      lanterns.push({ x: p.x + p.nx * lat, y: p.y + p.ny * lat, col: LANTERN_COLS[((i / 30) | 0) % 6], ph: (i % 97) / 15 });
    }
  }
  for (let i = 15; i < N; i += 60) { // strings of bulbs sagging across the road
    const p = CENTRE[i];
    strings.push({ x1: p.x - p.nx * (TRACK_HALF + 30), y1: p.y - p.ny * (TRACK_HALF + 30), x2: p.x + p.nx * (TRACK_HALF + 30), y2: p.y + p.ny * (TRACK_HALF + 30), seed: i });
  }
  return { stalls, lanterns, trees, crates, crowd, strings };
})();

function pathFromSamples(ctx, lateral) {
  ctx.beginPath();
  for (let i = 0; i <= N; i += 3) {
    const p = CENTRE[i % N], x = p.x + p.nx * lateral, y = p.y + p.ny * lateral;
    i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
  }
  ctx.closePath();
}

export function drawGround(ctx, cam, view) {
  const g = ctx.createLinearGradient(0, 0, 0, view.h);
  g.addColorStop(0, '#0a3542'); g.addColorStop(0.55, '#08303a'); g.addColorStop(1, '#06222b');
  ctx.fillStyle = g; ctx.fillRect(0, 0, view.w, view.h);
  // market plaza paving dots in world space
  ctx.save(); ctx.translate(view.w / 2, view.h / 2); ctx.scale(cam.zoom, cam.zoom); ctx.translate(-cam.x, -cam.y);
  ctx.fillStyle = 'rgba(255,214,150,0.07)';
  const step = 90, x0 = Math.floor((cam.x - view.w / cam.zoom / 2) / step) * step, y0 = Math.floor((cam.y - view.h / cam.zoom / 2) / step) * step;
  for (let x = x0; x < cam.x + view.w / cam.zoom / 2 + step; x += step)
    for (let y = y0; y < cam.y + view.h / cam.zoom / 2 + step; y += step) {
      ctx.beginPath(); ctx.arc(x + ((y / step) % 2) * 45, y, 5, 0, 6.29); ctx.fill();
    }
  // warm glow pools under the market
  for (const s of SCENERY.stalls) {
    const rg = ctx.createRadialGradient(s.x, s.y, 10, s.x, s.y, 190);
    rg.addColorStop(0, 'rgba(255,170,80,0.20)'); rg.addColorStop(1, 'rgba(255,170,80,0)');
    ctx.fillStyle = rg; ctx.beginPath(); ctx.arc(s.x, s.y, 190, 0, 6.29); ctx.fill();
  }
  ctx.restore();
}

export function drawTrack(ctx, time) {
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  // kerbs: thick red/white dashed underlay peeking out both sides
  for (const [lat, col] of [[0, '#e63946']]) { pathFromSamples(ctx, lat); ctx.strokeStyle = col; ctx.lineWidth = TRACK_HALF * 2 + 34; ctx.stroke(); }
  ctx.setLineDash([46, 46]); pathFromSamples(ctx, 0);
  ctx.strokeStyle = '#fff4e0'; ctx.lineWidth = TRACK_HALF * 2 + 34; ctx.stroke(); ctx.setLineDash([]);
  // asphalt
  pathFromSamples(ctx, 0); ctx.strokeStyle = '#2b3a4a'; ctx.lineWidth = TRACK_HALF * 2; ctx.stroke();
  pathFromSamples(ctx, 0); ctx.strokeStyle = '#33465c'; ctx.lineWidth = TRACK_HALF * 2 - 46; ctx.stroke();
  // edge lines
  for (const lat of [-TRACK_HALF + 12, TRACK_HALF - 12]) {
    pathFromSamples(ctx, lat); ctx.strokeStyle = 'rgba(255,244,224,0.85)'; ctx.lineWidth = 6; ctx.stroke();
  }
  // centre dashes
  ctx.setLineDash([34, 40]); pathFromSamples(ctx, 0);
  ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 7; ctx.stroke(); ctx.setLineDash([]);
  drawStartLine(ctx);
}

function drawStartLine(ctx) {
  const p = CENTRE[START_IDX], sq = 26;
  ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.ang);
  for (let r = 0; r < 3; r++) for (let c = 0; c < 12; c++) {
    ctx.fillStyle = (r + c) % 2 ? '#14181f' : '#ffffff';
    ctx.fillRect(-sq * 1.5 + r * sq, -TRACK_HALF + c * (TRACK_HALF * 2 / 12), sq, TRACK_HALF * 2 / 12);
  }
  ctx.restore();
}

// Chequered start/finish arch with the big LANTERN LANE sign.
export function drawArch(ctx, time) {
  const p = CENTRE[START_IDX];
  ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.ang);
  for (const side of [-1, 1]) {
    const y = side * (TRACK_HALF + 34);
    ctx.fillStyle = '#7a3b2e'; ctx.fillRect(-16, y - 16, 32, 32);
    ctx.fillStyle = '#ffb340'; ctx.beginPath(); ctx.arc(0, y, 21, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#ff5d5d'; ctx.beginPath(); ctx.arc(0, y, 13, 0, 6.29); ctx.fill();
  }
  // banner across the road
  const bw = TRACK_HALF * 2 + 68;
  ctx.fillStyle = '#123f52'; ctx.fillRect(-34, -bw / 2, 68, bw);
  ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 5; ctx.strokeRect(-34, -bw / 2, 68, bw);
  for (let i = 0; i < 14; i++) { ctx.fillStyle = i % 2 ? '#fff' : '#14181f'; ctx.fillRect(-34, -bw / 2 + i * bw / 14, 14, bw / 14); ctx.fillRect(20, -bw / 2 + i * bw / 14, 14, bw / 14); }
  ctx.save(); ctx.rotate(Math.PI / 2);
  ctx.font = '900 44px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffe9a8'; ctx.fillText('★ LANTERN LANE ★', 0, 2);
  ctx.restore(); ctx.restore();
}

export function drawScenery(ctx, time) {
  const S = SCENERY;
  for (const t of S.trees) {
    ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.beginPath(); ctx.ellipse(t.x + 8, t.y + 12, t.r, t.r * 0.8, 0, 0, 6.29); ctx.fill();
    ctx.fillStyle = t.hue < 0.5 ? '#14532d' : '#166534'; ctx.beginPath(); ctx.arc(t.x, t.y, t.r, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#22c55e'; ctx.beginPath(); ctx.arc(t.x - t.r * 0.25, t.y - t.r * 0.25, t.r * 0.62, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#ffb340';
    for (let i = 0; i < 5; i++) { const a = i * 2.4 + t.hue * 9; ctx.beginPath(); ctx.arc(t.x + Math.cos(a) * t.r * 0.55, t.y + Math.sin(a) * t.r * 0.55, 5, 0, 6.29); ctx.fill(); }
  }
  for (const c of S.crates) {
    ctx.save(); ctx.translate(c.x, c.y); ctx.rotate(c.ang);
    ctx.fillStyle = '#a16207'; ctx.fillRect(-c.s / 2, -c.s / 2, c.s, c.s);
    ctx.strokeStyle = '#713f12'; ctx.lineWidth = 4; ctx.strokeRect(-c.s / 2, -c.s / 2, c.s, c.s);
    ctx.beginPath(); ctx.moveTo(-c.s / 2, -c.s / 2); ctx.lineTo(c.s / 2, c.s / 2); ctx.moveTo(c.s / 2, -c.s / 2); ctx.lineTo(-c.s / 2, c.s / 2); ctx.stroke();
    ctx.restore();
  }
  for (const s of S.stalls) drawStall(ctx, s, time);
  for (const c of S.crowd) {
    const bob = Math.sin(time * 5 + c.ph) * 3;
    ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.beginPath(); ctx.ellipse(c.x, c.y + 9, 11, 5, 0, 0, 6.29); ctx.fill();
    ctx.fillStyle = c.col; ctx.beginPath(); ctx.arc(c.x, c.y + bob, 11, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#ffd9b3'; ctx.beginPath(); ctx.arc(c.x, c.y - 9 + bob, 7, 0, 6.29); ctx.fill();
  }
  // string lights across the road
  for (const st of S.strings) {
    ctx.strokeStyle = 'rgba(20,24,31,0.8)'; ctx.lineWidth = 3; ctx.beginPath();
    for (let i = 0; i <= 20; i++) {
      const t = i / 20, sag = Math.sin(t * Math.PI) * 26;
      const x = st.x1 + (st.x2 - st.x1) * t, y = st.y1 + (st.y2 - st.y1) * t + sag * 0.35;
      i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
    }
    ctx.stroke();
    for (let i = 1; i < 12; i++) {
      const t = i / 12, sag = Math.sin(t * Math.PI) * 26;
      const x = st.x1 + (st.x2 - st.x1) * t, y = st.y1 + (st.y2 - st.y1) * t + sag * 0.35 + 7;
      const col = LANTERN_COLS[(i + st.seed) % 6];
      const gl = ctx.createRadialGradient(x, y, 1, x, y, 22);
      gl.addColorStop(0, col); gl.addColorStop(1, 'rgba(255,180,80,0)');
      ctx.fillStyle = gl; ctx.beginPath(); ctx.arc(x, y, 22, 0, 6.29); ctx.fill();
      ctx.fillStyle = '#fff7d6'; ctx.beginPath(); ctx.arc(x, y, 4.5, 0, 6.29); ctx.fill();
    }
  }
  for (const l of S.lanterns) {
    const sway = Math.sin(time * 2 + l.ph) * 3;
    const gl = ctx.createRadialGradient(l.x + sway, l.y, 2, l.x + sway, l.y, 46);
    gl.addColorStop(0, 'rgba(255,190,90,0.55)'); gl.addColorStop(1, 'rgba(255,190,90,0)');
    ctx.fillStyle = gl; ctx.beginPath(); ctx.arc(l.x + sway, l.y, 46, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#3f2d20'; ctx.fillRect(l.x - 3, l.y - 3, 6, 6);
    ctx.fillStyle = l.col; ctx.beginPath(); ctx.ellipse(l.x + sway, l.y, 15, 18, 0, 0, 6.29); ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.35)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(l.x + sway, l.y, 8, 18, 0, 0, 6.29); ctx.stroke();
    ctx.fillStyle = '#fff3c4'; ctx.beginPath(); ctx.ellipse(l.x + sway, l.y, 5, 9, 0, 0, 6.29); ctx.fill();
  }
}

function drawStall(ctx, s, time) {
  ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(s.ang);
  const w = s.w, d = 62;
  ctx.fillStyle = 'rgba(0,0,0,0.4)'; ctx.fillRect(-w / 2 + 8, -d / 2 + 12, w, d);
  ctx.fillStyle = '#8a5a33'; ctx.fillRect(-w / 2, -d / 2, w, d); // counter box
  ctx.fillStyle = '#6d4423'; ctx.fillRect(-w / 2, d / 2 - 16, w, 16);
  // striped awning
  const stripes = 7;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 ? '#fff4e0' : s.col;
    ctx.fillRect(-w / 2 - 8 + i * (w + 16) / stripes, -d / 2 - 14, (w + 16) / stripes, 34);
  }
  ctx.fillStyle = 'rgba(0,0,0,0.18)'; ctx.fillRect(-w / 2 - 8, 14, w + 16, 6);
  // glowing goods on the counter
  for (let i = 0; i < 6; i++) {
    ctx.fillStyle = LANTERN_COLS[i % 6];
    ctx.beginPath(); ctx.arc(-w / 2 + 14 + i * (w - 28) / 5, 24 + Math.sin(time * 3 + i) * 1.5, 8, 0, 6.29); ctx.fill();
  }
  // hanging lantern pair
  for (const sx of [-w / 2 + 6, w / 2 - 6]) {
    ctx.fillStyle = s.col2; ctx.beginPath(); ctx.ellipse(sx, -d / 2 - 26, 11, 14, 0, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#fff3c4'; ctx.beginPath(); ctx.ellipse(sx, -d / 2 - 26, 4, 7, 0, 0, 6.29); ctx.fill();
  }
  ctx.restore();
}
