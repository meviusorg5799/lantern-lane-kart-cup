// Race HUD: big lap + position, item slot, timer, speedometer, minimap, banners.
import { CENTRE, WORLD } from './track.js';
import { drawItemIcon, ITEMS } from './items.js';

export function fmtTime(s) {
  if (!isFinite(s)) return '--:--.-';
  const m = (s / 60) | 0, sec = s - m * 60;
  return `${m}:${sec.toFixed(1).padStart(4, '0')}`;
}
function panel(ctx, x, y, w, h, r = 16) {
  ctx.fillStyle = 'rgba(6,28,38,0.82)'; ctx.strokeStyle = 'rgba(255,209,102,0.85)'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.fill(); ctx.stroke();
}
const ORD = ['1st', '2nd', '3rd', '4th', '5th', '6th', '7th', '8th'];

export function drawHud(ctx, view, st) {
  const p = st.player;
  ctx.textBaseline = 'middle';
  // position — huge, top-left
  panel(ctx, 18, 16, 196, 96);
  ctx.textAlign = 'left'; ctx.fillStyle = '#ffd166'; ctx.font = '900 21px system-ui';
  ctx.fillText('POS', 36, 40);
  ctx.fillStyle = '#ffffff'; ctx.font = '900 58px system-ui';
  ctx.fillText(`${p.place}`, 34, 80);
  ctx.font = '900 30px system-ui'; ctx.fillStyle = '#ffe9a8';
  ctx.fillText(`/ 8`, 92, 88);
  ctx.font = '800 19px system-ui'; ctx.fillStyle = '#5ee0c0';
  ctx.fillText(ORD[p.place - 1], 150, 42);
  // lap — huge, top-centre (hidden on results so the headline owns the top)
  if (st.mode !== 'finish') {
    panel(ctx, view.w / 2 - 128, 16, 256, 78);
    ctx.textAlign = 'center'; ctx.fillStyle = '#ffffff'; ctx.font = '900 46px system-ui';
    ctx.fillText(`LAP ${Math.min(p.lap, 3)}/3`, view.w / 2, 57);
  }
  // timer top-right
  panel(ctx, view.w - 214, 16, 196, 62);
  ctx.fillStyle = '#ffe9a8'; ctx.font = '900 34px ui-monospace, monospace';
  ctx.fillText(fmtTime(st.raceTime), view.w - 116, 48);
  // item slot — big, bottom-centre-left above touch buttons
  const ix = 26, iy = view.h - 128;
  panel(ctx, ix, iy, 104, 104, 20);
  ctx.fillStyle = '#ffd166'; ctx.font = '900 17px system-ui'; ctx.textAlign = 'center';
  ctx.fillText('ITEM', ix + 52, iy + 18);
  if (p.item) {
    drawItemIcon(ctx, p.item, ix + 52, iy + 60, 62, st.time);
  } else {
    ctx.fillStyle = 'rgba(255,244,224,0.35)'; ctx.font = '900 44px system-ui';
    ctx.fillText('?', ix + 52, iy + 62);
  }
  if (p.item) {
    ctx.font = '900 16px system-ui';
    const label = ITEMS[p.item].name;
    const lw = ctx.measureText(label).width;
    panel(ctx, ix + 112, iy + 34, lw + 30, 40, 12);
    ctx.fillStyle = '#ffffff';
    ctx.fillText(label, ix + 127 + lw / 2, iy + 55);
    ctx.fillStyle = '#5ee0c0'; ctx.font = '800 15px system-ui';
    ctx.fillText('SPACE to use', ix + 127 + ctx.measureText(label).width / 2, iy + 88);
  }
  drawMinimap(ctx, view, st);
  drawSpeedo(ctx, view, st);
  // banners
  if (st.banner && st.time < st.banner.until) {
    const a = Math.min(1, (st.banner.until - st.time) / 0.4);
    ctx.globalAlpha = a;
    ctx.font = '900 64px system-ui'; ctx.textAlign = 'center';
    ctx.lineWidth = 10; ctx.strokeStyle = '#7c2d12';
    ctx.strokeText(st.banner.text, view.w / 2, 168);
    ctx.fillStyle = st.banner.col || '#ffe066';
    ctx.fillText(st.banner.text, view.w / 2, 168);
    ctx.globalAlpha = 1;
  }
  if (p.wrongWay && st.mode === 'race') {
    if ((st.time * 2 | 0) % 2 === 0) {
      ctx.font = '900 52px system-ui'; ctx.textAlign = 'center';
      ctx.lineWidth = 9; ctx.strokeStyle = '#7f1d1d';
      ctx.strokeText('⚠ WRONG WAY!', view.w / 2, 238);
      ctx.fillStyle = '#ff5d5d'; ctx.fillText('⚠ WRONG WAY!', view.w / 2, 238);
    }
  }
  if (st.toast && st.time < st.toast.until) {
    ctx.font = '800 24px system-ui'; ctx.textAlign = 'center';
    const w = ctx.measureText(st.toast.text).width + 44;
    panel(ctx, view.w / 2 - w / 2, view.h - 196, w, 48, 14);
    ctx.fillStyle = '#fff4e0'; ctx.fillText(st.toast.text, view.w / 2, view.h - 171);
  }
}

function drawMinimap(ctx, view, st) {
  const w = 252, h = 172, x = view.w - w - 18, y = 92;
  panel(ctx, x, y, w, h, 16);
  const sx = (w - 28) / WORLD.w, sy = (h - 28) / WORLD.h, s = Math.min(sx, sy);
  const ox = x + (w - WORLD.w * s) / 2, oy = y + (h - WORLD.h * s) / 2;
  ctx.strokeStyle = '#e8f6ff'; ctx.lineWidth = 9; ctx.lineJoin = 'round';
  ctx.beginPath();
  for (let i = 0; i <= CENTRE.length; i += 6) {
    const p = CENTRE[i % CENTRE.length];
    i === 0 ? ctx.moveTo(ox + p.x * s, oy + p.y * s) : ctx.lineTo(ox + p.x * s, oy + p.y * s);
  }
  ctx.closePath(); ctx.stroke();
  ctx.strokeStyle = '#33465c'; ctx.lineWidth = 5; ctx.stroke();
  const sp = CENTRE[0];
  ctx.fillStyle = '#ffffff'; ctx.fillRect(ox + sp.x * s - 5, oy + sp.y * s - 5, 10, 10);
  ctx.fillStyle = '#14181f'; ctx.fillRect(ox + sp.x * s - 5, oy + sp.y * s - 5, 5, 5); ctx.fillRect(ox + sp.x * s, oy + sp.y * s, 5, 5);
  for (const k of st.karts) {
    if (k === st.player) continue;
    ctx.fillStyle = k.col.body; ctx.strokeStyle = '#06222b'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(ox + k.x * s, oy + k.y * s, 6, 0, 6.29); ctx.fill(); ctx.stroke();
  }
  const p = st.player, pulse = 8 + Math.sin(st.time * 6) * 1.6;
  ctx.fillStyle = '#ffd166'; ctx.strokeStyle = '#7c2d12'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(ox + p.x * s, oy + p.y * s, pulse, 0, 6.29); ctx.fill(); ctx.stroke();
}

function drawSpeedo(ctx, view, st) {
  const cx = view.w - 104, cy = view.h - 104, r = 76;
  const kmh = Math.round(Math.hypot(st.player.vx, st.player.vy) * 0.24);
  ctx.fillStyle = 'rgba(6,28,38,0.82)'; ctx.strokeStyle = 'rgba(255,209,102,0.85)'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, 6.29); ctx.fill(); ctx.stroke();
  const a0 = Math.PI * 0.75, a1 = Math.PI * 2.25, frac = Math.min(1, kmh / 160);
  ctx.strokeStyle = 'rgba(255,244,224,0.25)'; ctx.lineWidth = 11; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.arc(cx, cy, r - 16, a0, a1); ctx.stroke();
  ctx.strokeStyle = st.player.boost > 0 ? '#ff5d5d' : '#2ee6a8';
  ctx.beginPath(); ctx.arc(cx, cy, r - 16, a0, a0 + (a1 - a0) * frac); ctx.stroke();
  ctx.textAlign = 'center'; ctx.fillStyle = '#ffffff'; ctx.font = '900 42px system-ui';
  ctx.fillText(String(kmh), cx, cy + 2);
  ctx.fillStyle = '#ffd166'; ctx.font = '900 16px system-ui';
  ctx.fillText('km/h', cx, cy + 32);
  if (st.player.drift) { ctx.fillStyle = '#5ee0ff'; ctx.font = '900 19px system-ui'; ctx.fillText('DRIFT!', cx, cy - 44); }
}
