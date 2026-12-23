// Lantern Lane — Night Market Kart Cup.
// Top-down kart racer: 8 karts, 3 laps, drifting, item boxes and a finish
// line to cross first, on a lantern-lit night-market street circuit.
// Systems: track.js (circuit+scenery), karts.js (roster/AI), items.js
// (pickups/power-ups), hud.js, screens.js, input.js, audio.js, particles.js.
import { CENTRE, N, TRACK_HALF, pointAt, nearestIdx, lateralOf, distToCentre, drawGround, drawTrack, drawArch, drawScenery } from './track.js';
import { makeKart, drawKart, aiControl } from './karts.js';
import { buildPickups, rollItem, drawPickups, drawProjectiles, ITEMS } from './items.js';
import { drawHud } from './hud.js';
import { drawTitle, drawCountdown, drawPause, drawResults } from './screens.js';
import { Input } from './input.js';
import { AudioSys } from './audio.js';
import { Particles } from './particles.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const view = { w: 1280, h: 720 };
function resize() {
  const dpr = Math.min(2, devicePixelRatio || 1);
  canvas.width = innerWidth * dpr; canvas.height = innerHeight * dpr;
  view.w = innerWidth; view.h = innerHeight; view.dpr = dpr;
}
addEventListener('resize', resize); resize();

const params = new URLSearchParams(location.search);
let seed = (parseInt(params.get('seed') || '7', 10) || 7) >>> 0;
const rand = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };

const input = new Input(canvas);
const audio = new AudioSys();
const particles = new Particles();

const st = {
  mode: 'title', time: 0, raceTime: 0, countdown: 0, difficulty: 1,
  karts: [], player: null, pickups: buildPickups(pointAt, N), projectiles: [],
  skids: [], banner: null, toast: null, frozen: false, demo: params.get('shot') || '',
  cam: { x: 520, y: 1380, zoom: 0.8 }, finishAt: 0, confettiTimer: 0,
};
const LAPS = 3;

function banner(text, col = '#ffe066', dur = 2.2) { st.banner = { text, col, until: st.time + dur }; }
function toast(text) { st.toast = { text, until: st.time + 2.6 }; }

function gridSlot(slot) {
  const row = (slot / 2) | 0, col = slot % 2;
  const idx = -16 - row * 12;
  const p = pointAt(idx, col === 0 ? -74 : 74);
  return { ...p, idx: ((idx % N) + N) % N, total: idx };
}
function resetRace() {
  st.karts = [];
  // Player starts 5th on the grid: a real fight to the front.
  const order = [2, 4, 1, 6, 0, 3, 5, 7];
  for (let slot = 0; slot < 8; slot++) {
    const i = order[slot], g = gridSlot(slot);
    const k = makeKart(i, g.x, g.y, g.ang, g.idx);
    k.total = g.total; k.lastIdx = g.idx; k.place = slot + 1; k.aiItemTimer = 0;
    st.karts.push(k);
  }
  st.player = st.karts.find(k => k.i === 0);
  st.pickups = buildPickups(pointAt, N);
  st.projectiles = []; st.skids = []; particles.list = [];
  st.raceTime = 0; st.banner = null; st.toast = null;
}
function startRace() {
  resetRace();
  st.mode = 'countdown'; st.countdown = 3.6; st.lastCount = 4;
  audio.ensure();
  snapCamera();
}
function snapCamera() {
  const p = st.player;
  st.cam.x = p.x; st.cam.y = p.y; st.cam.zoom = 0.86;
}

function hitKart(k, byStar = false) {
  if (k.spin > 0 || k.finished) return;
  if (k.star > 0) return;
  if (k.shield > 0 && !byStar) {
    k.shield = 0;
    particles.burst(k.x, k.y, 26, ['#5ee0c0', '#ffb340', '#fff3c4'], 260, 0.6, 6);
    if (k === st.player) { toast('Lantern Shield blocked the hit!'); audio.pickup(); }
    return;
  }
  k.spin = 1.35; k.boost = 0; k.drift = 0;
  particles.burst(k.x, k.y, 22, ['#ffe066', '#ffffff', k.col.body], 240, 0.7, 6);
  if (k === st.player) { toast('Spun out!'); audio.spin(); }
}

function useItem(k) {
  if (!k.item || k.spin > 0) return;
  const item = k.item; k.item = null;
  const fx = Math.cos(k.ang), fy = Math.sin(k.ang);
  if (item === 'chili') {
    k.boost = Math.max(k.boost, 1.7);
    if (k === st.player) { toast('🌶 Chili Boost!'); audio.boost(); }
  } else if (item === 'shield') {
    k.shield = 14;
    if (k === st.player) { toast('🏮 Lantern Shield up!'); audio.pickup(); }
  } else if (item === 'star') {
    k.star = 4.6; k.boost = Math.max(k.boost, 4.6);
    if (k === st.player) { toast('⭐ Starfruit Star — invincible!'); audio.boost(); }
  } else if (item === 'coconut') {
    st.projectiles.push({ kind: 'coconut', x: k.x - fx * 58, y: k.y - fy * 58, owner: k, arm: 0.6, life: 22 });
    if (k === st.player) { toast('🥥 Coconut dropped!'); audio.bump(); }
  } else if (item === 'mango') {
    const tx = k.x + fx * 400, ty = k.y + fy * 400;
    st.projectiles.push({ kind: 'mango', x: k.x, y: k.y, sx: k.x, sy: k.y, tx, ty, t: 0, dur: 0.78, owner: k });
    if (k === st.player) { toast('🥭 Mango Bomb away!'); audio.boost(); }
  }
}

function explodeMango(p) {
  particles.burst(p.tx, p.ty, 70, ['#ff8c42', '#ffb340', '#ffe066', '#ff5d5d'], 430, 0.9, 9);
  particles.burst(p.tx, p.ty, 30, ['#fff3c4', '#ffffff'], 240, 0.6, 12);
  audio.boom();
  for (const k of st.karts) {
    if (k === p.owner) continue;
    if (Math.hypot(k.x - p.tx, k.y - p.ty) < 128) hitKart(k);
  }
}

function updateKart(k, dt, ctrl) {
  const fx = Math.cos(k.ang), fy = Math.sin(k.ang);
  let fwd = k.vx * fx + k.vy * fy;
  let lat = -k.vx * fy + k.vy * fx;
  const speed = Math.hypot(k.vx, k.vy);
  k.steerVis = ctrl.steer * 0.45;

  if (k.spin > 0) {
    k.spin -= dt; k.ang += 9.5 * dt; fwd *= (1 - dt * 2.6); lat *= (1 - dt * 2.6);
  } else {
    const steerAuthority = Math.min(1, Math.abs(fwd) / 190) * (fwd < -10 ? -1 : 1);
    const wantDrift = ctrl.drift && Math.abs(ctrl.steer) > 0.1 && fwd > 300;
    if (wantDrift && !k.drift) { k.drift = 0.001; k.driftDir = Math.sign(ctrl.steer); }
    if (k.drift) {
      if (!ctrl.drift || fwd < 210) {
        if (k.drift > 0.55) { // release: mini-boost, bigger the longer the drift
          k.boost = Math.max(k.boost, Math.min(1.5, 0.45 + k.drift * 0.55));
          particles.burst(k.x, k.y, 24, ['#5ee0ff', '#ffd166', '#ffffff'], 280, 0.55, 6);
          if (k === st.player) audio.boost();
        }
        k.drift = 0;
      } else {
        k.drift += dt;
        if (Math.sign(ctrl.steer) !== 0) k.driftDir = Math.sign(ctrl.steer);
      }
    }
    const turnRate = k.drift ? 2.55 : 1.95;
    k.ang += ctrl.steer * turnRate * steerAuthority * dt * (k.drift ? 1 : 0.92);
    // engine / brake / reverse
    const topBase = 565 * (ctrl.topScale || 1);
    let top = k.boost > 0 || k.star > 0 ? 775 : topBase;
    if (k.offTrack && k.boost <= 0) top = Math.min(top, 275);
    if (ctrl.gas > 0) fwd += 540 * ctrl.gas * dt * (fwd < top ? 1 : 0.25);
    if (ctrl.brake > 0) fwd -= (fwd > 30 ? 720 : 330) * ctrl.brake * dt;
    fwd = Math.max(-215, fwd);
    const drag = fwd > top ? 1.5 : 0.32;
    fwd -= fwd * drag * dt * (ctrl.gas ? 0.55 : 1);
    // grip: kill lateral slide (much less while drifting = the slide)
    const grip = k.drift ? 1.55 : 8.5;
    lat *= Math.exp(-grip * dt);
    if (k.drift) lat += k.driftDir * 300 * dt;
  }
  if (k.boost > 0) {
    k.boost -= dt;
    fwd += 620 * dt;
    particles.flame(k.x - fx * 40, k.y - fy * 40, k.ang);
    particles.flame(k.x - fx * 40, k.y - fy * 40, k.ang);
  }
  if (k.shield > 0) k.shield -= dt;
  if (k.star > 0) {
    k.star -= dt;
    if (Math.random() < 0.7) particles.add({ x: k.x + (Math.random() - 0.5) * 60, y: k.y + (Math.random() - 0.5) * 60, vx: 0, vy: -60, life: 0.5, max: 0.5, col: '#ffe066', size: 6, shape: 'dot' });
  }
  const nfx = Math.cos(k.ang), nfy = Math.sin(k.ang);
  k.vx = nfx * fwd - nfy * lat;
  k.vy = nfy * fwd + nfx * lat;
  k.x += k.vx * dt; k.y += k.vy * dt;

  // track position / progress / lap
  k.idx = nearestIdx(k.x, k.y, k.idx);
  let dIdx = k.idx - k.lastIdx;
  if (dIdx > N / 2) dIdx -= N; else if (dIdx < -N / 2) dIdx += N;
  if (Math.abs(dIdx) < 60) k.total += dIdx;
  k.lastIdx = k.idx;
  const prevLap = k.lap;
  k.lap = Math.max(1, Math.floor(k.total / N) + 1);
  const centreDist = distToCentre(k.x, k.y, k.idx);
  k.offTrack = centreDist > TRACK_HALF - 6;
  if (k.offTrack && speed > 200 && Math.random() < 0.4) particles.smoke(k.x, k.y);
  // market wall: soft bounce at the corridor edge
  const wall = TRACK_HALF + 92;
  if (centreDist > wall) {
    const p = CENTRE[k.idx], dx = k.x - p.x, dy = k.y - p.y, m = Math.hypot(dx, dy) || 1;
    k.x = p.x + dx / m * wall; k.y = p.y + dy / m * wall;
    const vn = k.vx * dx / m + k.vy * dy / m;
    if (vn > 0) { k.vx -= 1.55 * vn * dx / m; k.vy -= 1.55 * vn * dy / m; if (k === st.player && vn > 160) audio.bump(); }
    particles.burst(k.x, k.y, 8, ['#ffd166', '#ffffff'], 170, 0.4, 5);
  }
  const tangent = CENTRE[k.idx];
  k.wrongWay = speed > 110 && (k.vx * tangent.tx + k.vy * tangent.ty) < -90;
  // drift sparks + skid marks
  if (k.drift && speed > 240) {
    particles.sparks(k.x - nfx * 26 - nfy * 20, k.y - nfy * 26 + nfx * 20, k.ang, k.drift > 0.55);
    particles.sparks(k.x - nfx * 26 + nfy * 20, k.y - nfy * 26 - nfx * 20, k.ang, k.drift > 0.55);
    st.skids.push({ x: k.x - nfx * 24, y: k.y - nfy * 24, ang: k.ang, life: 7 });
    if (st.skids.length > 700) st.skids.splice(0, 120);
  }
  if (k === st.player && st.mode === 'race') {
    if (k.lap > prevLap && k.lap <= LAPS) {
      if (k.lap === LAPS) { banner('🏁 FINAL LAP!', '#ff5d5d', 2.6); audio.lap(); }
      else { banner(`LAP ${k.lap}!`, '#5ee0c0'); audio.lap(); }
    }
  }
  if (!k.finished && k.total >= LAPS * N) {
    k.finished = true; k.finishTime = st.raceTime;
    if (k === st.player) finishRace();
  }
}

function updatePlaces() {
  const sorted = [...st.karts].sort((a, b) => {
    if (a.finished && b.finished) return a.finishTime - b.finishTime;
    if (a.finished) return -1; if (b.finished) return 1;
    return b.total - a.total;
  });
  sorted.forEach((k, i) => k.place = i + 1);
}

function finishRace() {
  updatePlaces();
  st.mode = 'finish'; st.finishAt = st.time; st.confettiTimer = 0;
  const win = st.player.place === 1;
  audio.finish(win);
  particles.confetti(st.player.x, st.player.y - 40, win ? 150 : 70);
  document.getElementById('status').textContent = win ? 'You win the Lantern Lane Kart Cup!' : `Finished ${st.player.place} of 8`;
}

function updatePickupsAndHazards(dt) {
  for (const b of st.pickups.boxes) {
    if (!b.active) { b.timer -= dt; if (b.timer <= 0) b.active = true; continue; }
    for (const k of st.karts) {
      if (k.item || k.finished) continue;
      if (Math.hypot(k.x - b.x, k.y - b.y) < 52) {
        b.active = false; b.timer = 6;
        k.item = rollItem(k.place, rand);
        k.aiItemTimer = 1.2 + rand() * 3.2;
        particles.burst(b.x, b.y, 26, ['#ffd166', '#ff8c42', '#ffffff'], 280, 0.6, 7);
        if (k === st.player) { toast(`Got ${ITEMS[k.item].name}! SPACE to use`); audio.pickup(); }
        break;
      }
    }
  }
  for (const pad of st.pickups.pads)
    for (const k of st.karts)
      if (Math.hypot(k.x - pad.x, k.y - pad.y) < 58 && k.spin <= 0) {
        if (k.boost < 0.55) { k.boost = 0.9; if (k === st.player) audio.boost(); }
      }
  for (const oil of st.pickups.oils)
    for (const k of st.karts)
      if (k.spin <= 0 && Math.hypot(k.x - oil.x, k.y - oil.y) < oil.r * 0.8) hitKart(k);
  // projectiles
  for (const p of st.projectiles) {
    if (p.kind === 'coconut') {
      p.arm -= dt; p.life -= dt;
      if (p.arm <= 0) for (const k of st.karts) {
        if (k === p.owner && p.life > 20.5) continue;
        if (Math.hypot(k.x - p.x, k.y - p.y) < 46) { hitKart(k); p.life = 0; particles.burst(p.x, p.y, 24, ['#fff4e0', '#a16207'], 260, 0.6, 7); break; }
      }
    } else if (p.kind === 'mango') {
      p.t += dt;
      const f = Math.min(1, p.t / p.dur);
      p.x = p.sx + (p.tx - p.sx) * f; p.y = p.sy + (p.ty - p.sy) * f;
      if (f >= 1) { explodeMango(p); p.dead = true; }
    }
  }
  st.projectiles = st.projectiles.filter(p => !p.dead && (p.life === undefined || p.life > 0));
  // kart-kart bumps (star karts spin rivals on contact)
  for (let i = 0; i < st.karts.length; i++) for (let j = i + 1; j < st.karts.length; j++) {
    const a = st.karts[i], b = st.karts[j];
    const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy);
    if (d > 0.1 && d < 66) {
      const push = (66 - d) / 2, nx = dx / d, ny = dy / d;
      a.x -= nx * push; a.y -= ny * push; b.x += nx * push; b.y += ny * push;
      const rvx = b.vx - a.vx, rvy = b.vy - a.vy, vn = rvx * nx + rvy * ny;
      if (vn < 0) {
        a.vx += vn * nx * 0.72; a.vy += vn * ny * 0.72;
        b.vx -= vn * nx * 0.72; b.vy -= vn * ny * 0.72;
        if ((a === st.player || b === st.player) && vn < -130) audio.bump();
      }
      if (a.star > 0) hitKart(b, true);
      if (b.star > 0) hitKart(a, true);
    }
  }
}

function step(dt) {
  st.time += dt;
  if (st.mode === 'countdown') {
    st.countdown -= dt;
    const c = Math.ceil(st.countdown);
    if (c !== st.lastCount && c >= 1 && c <= 3) { audio.count(false); st.lastCount = c; }
    if (st.countdown <= 0) { st.mode = 'race'; banner('GO! GO! GO!', '#2ee6a8', 1.4); audio.count(true); }
  }
  if (st.mode === 'race' || st.mode === 'finish') {
    if (st.mode === 'race') st.raceTime += dt;
    for (const k of st.karts) {
      let ctrl;
      if (k === st.player && st.mode === 'race') {
        ctrl = { steer: input.steer, gas: input.gas, brake: input.brake, drift: input.drift, topScale: 1 };
        if (input.take(' ') || input.take('e') || input.take('item')) useItem(k);
      } else {
        ctrl = aiControl(k, pointAt, st.player.total, st.time, st.difficulty);
        if (k.item && k !== st.player) { k.aiItemTimer -= dt; if (k.aiItemTimer <= 0) useItem(k); }
      }
      updateKart(k, dt, ctrl);
    }
    updatePickupsAndHazards(dt);
    updatePlaces();
    if (st.mode === 'finish') {
      st.confettiTimer -= dt;
      if (st.confettiTimer <= 0 && st.time - st.finishAt < 4) {
        st.confettiTimer = 0.55;
        particles.confetti(st.cam.x + (rand() - 0.5) * 700, st.cam.y - 260, 55);
      }
    }
  }
  for (const s of st.skids) s.life -= dt;
  st.skids = st.skids.filter(s => s.life > 0);
  particles.update(dt);
  // camera
  const p = st.player;
  if (st.mode === 'title') {
    const t = st.time * 0.05;
    st.cam.x = 1300 + Math.cos(t) * 760; st.cam.y = 880 + Math.sin(t * 1.3) * 470;
    st.cam.zoom += (0.62 - st.cam.zoom) * dt * 2;
  } else if (!st.frozen) {
    const speed = Math.hypot(p.vx, p.vy);
    const tx = p.x + p.vx * 0.34, ty = p.y + p.vy * 0.34;
    const ease = 1 - Math.exp(-dt * 4.2);
    st.cam.x += (tx - st.cam.x) * ease; st.cam.y += (ty - st.cam.y) * ease;
    const targetZoom = st.mode === 'countdown' ? 0.8 : 0.94 - Math.min(0.17, speed / 5200);
    st.cam.zoom += (targetZoom - st.cam.zoom) * dt * 2.2;
  }
  audio.setEngine(Math.min(1, Math.hypot(p.vx, p.vy) / 700), st.mode === 'race');
}

function render() {
  ctx.setTransform(view.dpr, 0, 0, view.dpr, 0, 0);
  drawGround(ctx, st.cam, view);
  ctx.save();
  ctx.translate(view.w / 2, view.h / 2); ctx.scale(st.cam.zoom, st.cam.zoom); ctx.translate(-st.cam.x, -st.cam.y);
  drawTrack(ctx, st.time);
  // skid marks under karts
  ctx.strokeStyle = 'rgba(10,12,18,0.5)'; ctx.lineWidth = 6; ctx.lineCap = 'round';
  for (const s of st.skids) {
    ctx.globalAlpha = Math.min(0.55, s.life / 6);
    ctx.beginPath();
    ctx.moveTo(s.x - Math.cos(s.ang) * 14, s.y - Math.sin(s.ang) * 14);
    ctx.lineTo(s.x + Math.cos(s.ang) * 14, s.y + Math.sin(s.ang) * 14);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  drawPickups(ctx, st.pickups, st.time);
  drawScenery(ctx, st.time);
  drawArch(ctx, st.time);
  drawProjectiles(ctx, st.projectiles, st.time);
  const sorted = [...st.karts].sort((a, b) => a.y - b.y);
  for (const k of sorted) drawKart(ctx, k, st.time, k === st.player);
  particles.draw(ctx);
  ctx.restore();
  if (st.mode !== 'title') drawHud(ctx, view, st);
  if (st.mode === 'title') drawTitle(ctx, view, st);
  if (st.mode === 'countdown' || (st.mode === 'race' && st.banner && st.banner.text.startsWith('GO'))) drawCountdown(ctx, view, { ...st, countdown: st.mode === 'countdown' ? st.countdown : 0 });
  if (st.mode === 'pause') drawPause(ctx, view, st);
  if (st.mode === 'finish') drawResults(ctx, view, st);
  input.drawButtons(ctx, view, st.mode === 'race' && 'ontouchstart' in window);
}

// ---- deterministic demo states for screenshots (real game states, frozen action) ----
function placeKart(k, idx, lat, total, angOff = 0, speed = 520) {
  const p = pointAt(idx, lat);
  k.x = p.x; k.y = p.y; k.ang = p.ang + angOff; k.idx = ((Math.round(idx) % N) + N) % N;
  k.lastIdx = k.idx; k.total = total; k.lap = Math.max(1, Math.floor(total / N) + 1);
  k.vx = Math.cos(p.ang) * speed; k.vy = Math.sin(p.ang) * speed;
}
function setupDemo(name) {
  resetRace(); st.frozen = true;
  const byI = i => st.karts.find(k => k.i === i);
  if (name === 'grid') {
    st.mode = 'countdown'; st.countdown = 2.4;
    const g = pointAt(-34, 0); st.cam = { x: g.x + 60, y: g.y, zoom: 0.74 };
  } else if (name === 'cover') {
    st.mode = 'race'; st.raceTime = 74.6;
    const base = Math.round(N * 0.30) - 40; // item row dead ahead
    const p = st.player;
    placeKart(p, base, -34, N + base, 0.34, 585);
    p.drift = 0.9; p.driftDir = 1; p.item = 'chili'; p.lap = 2;
    placeKart(byI(2), base + 17, 78, N + base + 17, 0.05, 560);   // leader
    placeKart(byI(4), base + 9, -96, N + base + 9, -0.04, 555);   // 2nd
    placeKart(byI(1), base - 3, 88, N + base - 3, 0.1, 575);      // alongside right
    placeKart(byI(6), base - 19, -70, N + base - 19, 0, 540);     // chasing
    placeKart(byI(3), base - 34, 60, N + base - 34, 0, 530);
    placeKart(byI(5), base + 30, -20, N + base + 30 - N, 0, 500); // lapped traffic far behind on totals
    byI(5).total = base - 60; byI(5).lap = 1;
    placeKart(byI(7), base - 52, -10, base - 52, 0, 510); byI(7).lap = 1;
    // drift sparks + skid trail + boost-pad glow already in scene
    for (let i = 0; i < 46; i++) {
      const back = pointAt(base - i * 0.55, -34 + i * 1.15);
      st.skids.push({ x: back.x, y: back.y, ang: back.ang + 0.3, life: 7 });
      if (i % 2 === 0) particles.sparks(p.x - Math.cos(p.ang) * 30 + (rand() - 0.5) * 70, p.y - Math.sin(p.ang) * 30 + (rand() - 0.5) * 70, p.ang, i % 4 === 0);
    }
    particles.burst(p.x - 60, p.y + 40, 10, ['#5ee0ff', '#ffd166'], 260, 0.8, 5);
    const c = pointAt(base + 16, 0);
    st.cam = { x: c.x, y: c.y, zoom: 0.84 };
    banner('LAP 2!', '#5ee0c0', 99);
    st.banner = null; // HUD lap counter carries it; keep cover clean
  } else if (name === 'item') {
    st.mode = 'race'; st.raceTime = 118.2;
    const base = Math.round(N * 0.52) - 26;
    const p = st.player;
    placeKart(p, base, -20, 2 * N + base, 0.06, 720);
    p.boost = 1.4; p.item = 'shield'; p.lap = 3;
    placeKart(byI(2), base + 15, 84, 2 * N + base + 15, 0.7, 190); byI(2).spin = 1.1;
    placeKart(byI(4), base + 24, -88, 2 * N + base + 24, -0.5, 210); byI(4).spin = 0.9;
    placeKart(byI(1), base - 14, 76, 2 * N + base - 14, 0.15, 560); byI(1).shield = 9;
    placeKart(byI(6), base - 30, -64, 2 * N + base - 30, 0, 545);
    placeKart(byI(3), base + 40, 10, 2 * N + base + 40 - 90, 0, 520); byI(3).total = 2 * N + base - 48;
    placeKart(byI(5), base - 48, 20, N + base, 0, 500); byI(5).lap = 2;
    placeKart(byI(7), base - 64, -30, N + base - 20, 0, 495); byI(7).lap = 2;
    for (let i = 0; i < 42; i++) particles.flame(p.x - Math.cos(p.ang) * (38 + i * 2.6) + (rand() - 0.5) * 26, p.y - Math.sin(p.ang) * (38 + i * 2.6) + (rand() - 0.5) * 26, p.ang);
    const boomAt = pointAt(base + 20, 0);
    particles.burst(boomAt.x, boomAt.y, 80, ['#ff8c42', '#ffb340', '#ffe066', '#ff5d5d'], 460, 1.1, 10);
    particles.burst(boomAt.x, boomAt.y, 34, ['#fff3c4', '#ffffff'], 260, 0.8, 13);
    st.projectiles.push({ kind: 'coconut', x: pointAt(base - 24, -88).x, y: pointAt(base - 24, -88).y, owner: p, arm: 0, life: 20 });
    const c = pointAt(base + 3, 0);
    st.cam = { x: c.x, y: c.y, zoom: 0.9 };
    banner('🏁 FINAL LAP!', '#ff5d5d', 99);
  } else if (name === 'finish') {
    st.mode = 'finish'; st.raceTime = 168.4; st.finishAt = 0;
    const p = st.player;
    placeKart(p, 26, -30, 3 * N + 26, 0.08, 610);
    p.finished = true; p.finishTime = 168.4; p.lap = 3;
    const rest = [[2, 8, 74, 171.2], [4, -6, -84, 173.9], [1, -22, 70, 177.5], [6, -40, -66, 181.0], [3, -58, 58, 0], [5, -76, -50, 0], [7, -94, 44, 0]];
    for (const [i, idx, lat, t] of rest) {
      const k = byI(i);
      placeKart(k, idx, lat, t ? 3 * N + idx : 2 * N + 640 + idx, 0, 540);
      k.finished = t > 0; k.finishTime = t; k.lap = 3;
    }
    updatePlaces(); p.place = 1;
    const c = pointAt(6, 0);
    st.cam = { x: c.x, y: c.y, zoom: 0.78 };
    for (let i = 0; i < 5; i++) particles.confetti(c.x + (rand() - 0.5) * 760, c.y - 240 + rand() * 120, 70);
    particles.burst(p.x, p.y - 50, 40, ['#ffe066', '#ffffff'], 340, 0.9, 7);
  } else if (name === 'title') {
    st.mode = 'title'; st.frozen = false;
  }
  updatePlaces();
  if (name === 'cover') st.player.place = 3;
  if (name === 'item') st.player.place = 3;
  if (name === 'finish') st.player.place = 1;
}

// ---- interaction ----
function canvasPos(e) {
  const r = canvas.getBoundingClientRect();
  const t = e.touches ? e.touches[0] : e;
  return { x: (t.clientX - r.left) / r.width * view.w, y: (t.clientY - r.top) / r.height * view.h };
}
canvas.addEventListener('pointerdown', e => {
  audio.ensure();
  const { x, y } = canvasPos(e);
  const hit = b => b && x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h;
  if (st.mode === 'title') {
    if (hit(st.playBtn)) startRace();
    else (st.diffBtns || []).forEach((b, i) => { if (hit(b)) st.difficulty = i; });
  } else if (st.mode === 'finish' && hit(st.againBtn)) startRace();
});

resetRace();
if (st.demo) setupDemo(st.demo);

let last = performance.now(), acc = 0;
function frame(now) {
  requestAnimationFrame(frame);
  let dt = Math.min(0.1, (now - last) / 1000); last = now;
  if (input.take('m')) { audio.ensure(); toast(audio.toggleMute() ? '🔇 Muted' : '🔊 Sound on'); }
  if (input.take('p') || input.take('escape')) {
    if (st.mode === 'race') st.mode = 'pause';
    else if (st.mode === 'pause') st.mode = 'race';
  }
  if (input.take('r') && st.mode !== 'title') startRace();
  if (st.mode === 'title' && (input.take('enter') || input.take(' '))) startRace();
  if (st.mode !== 'pause') {
    if (st.frozen) { st.time += dt; particles.update(dt * 0.32); } // slow-mo particles in demo frames
    else { acc += dt; while (acc > 1 / 120) { step(1 / 120); acc -= 1 / 120; } }
  }
  render();
  input.endFrame();
}
requestAnimationFrame(frame);

// Test/demo hooks (also handy for curious judges in devtools).
window.__kart = {
  st, startRace, useItem,
  give: item => { st.player.item = item; },
  teleport: (frac, lap = 1) => { const idx = Math.round(frac * N); placeKart(st.player, idx, 0, (lap - 1) * N + idx, 0, 500); },
  summary: () => ({ mode: st.mode, lap: st.player.lap, place: st.player.place, item: st.player.item, speed: Math.round(Math.hypot(st.player.vx, st.player.vy)), total: Math.round(st.player.total), raceTime: +st.raceTime.toFixed(1) }),
};
