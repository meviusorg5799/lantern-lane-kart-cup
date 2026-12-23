// Title, countdown, pause and results/podium screens.
import { drawItemIcon, ITEMS } from './items.js';
import { fmtTime } from './hud.js';

function dim(ctx, view, a = 0.45) { ctx.fillStyle = `rgba(4,20,28,${a})`; ctx.fillRect(0, 0, view.w, view.h); }
function bigText(ctx, text, x, y, size, fill, stroke = '#7c2d12') {
  ctx.font = `900 ${size}px system-ui`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.lineWidth = size / 7; ctx.strokeStyle = stroke; ctx.strokeText(text, x, y);
  ctx.fillStyle = fill; ctx.fillText(text, x, y);
}

export function drawTitle(ctx, view, st) {
  dim(ctx, view, 0.38);
  const cx = view.w / 2;
  // lantern row across the top
  const cols = ['#ff5d5d', '#ffb340', '#ffe066', '#ff7ab6', '#5ee0c0'];
  for (let i = 0; i < 13; i++) {
    const x = 70 + i * (view.w - 140) / 12, y = 52 + Math.sin(i * 1.3 + st.time * 2) * 7;
    const gl = ctx.createRadialGradient(x, y, 2, x, y, 44);
    gl.addColorStop(0, 'rgba(255,190,90,0.6)'); gl.addColorStop(1, 'rgba(255,190,90,0)');
    ctx.fillStyle = gl; ctx.beginPath(); ctx.arc(x, y, 44, 0, 6.29); ctx.fill();
    ctx.fillStyle = cols[i % 5]; ctx.beginPath(); ctx.ellipse(x, y, 17, 21, 0, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#fff3c4'; ctx.beginPath(); ctx.ellipse(x, y, 6, 11, 0, 0, 6.29); ctx.fill();
  }
  bigText(ctx, 'LANTERN LANE', cx, 158, 104, '#ffe066');
  bigText(ctx, '★ NIGHT MARKET KART CUP ★', cx, 232, 40, '#5ee0c0', '#064e3b');
  ctx.font = '800 25px system-ui'; ctx.textAlign = 'center'; ctx.fillStyle = '#fff4e0';
  ctx.fillText('8 karts · 3 laps · drift the lantern-lit market streets · cross the finish FIRST!', cx, 282);
  // play button
  const bw = 340, bh = 84, bx = cx - bw / 2, by = 322;
  const pulse = 1 + Math.sin(st.time * 4) * 0.02;
  ctx.save(); ctx.translate(cx, by + bh / 2); ctx.scale(pulse, pulse); ctx.translate(-cx, -(by + bh / 2));
  const g = ctx.createLinearGradient(bx, by, bx, by + bh);
  g.addColorStop(0, '#ff8c42'); g.addColorStop(1, '#e63946');
  ctx.fillStyle = g; ctx.strokeStyle = '#fff4e0'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.roundRect(bx, by, bw, bh, 24); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#ffffff'; ctx.font = '900 44px system-ui'; ctx.textBaseline = 'middle';
  ctx.fillText('▶  RACE!', cx, by + bh / 2 + 2);
  ctx.restore();
  st.playBtn = { x: bx, y: by, w: bw, h: bh };
  // difficulty pills
  const diffs = ['CRUISE', 'MARKET', 'TURBO'];
  diffs.forEach((d, i) => {
    const w = 168, x = cx - 264 + i * 180, y = 438;
    ctx.fillStyle = st.difficulty === i ? '#ffd166' : 'rgba(6,28,38,0.85)';
    ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.roundRect(x, y, w, 52, 16); ctx.fill(); ctx.stroke();
    ctx.fillStyle = st.difficulty === i ? '#7c2d12' : '#ffe9a8';
    ctx.font = '900 24px system-ui'; ctx.fillText(d, x + w / 2, y + 27);
    (st.diffBtns ||= [])[i] = { x, y, w, h: 52 };
  });
  // how to play + items strip
  ctx.fillStyle = 'rgba(6,28,38,0.85)'; ctx.strokeStyle = 'rgba(255,209,102,0.8)'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.roundRect(cx - 470, 522, 940, 168, 20); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#fff4e0'; ctx.font = '800 23px system-ui';
  ctx.fillText('↑/W gas · ↓/S brake · ←→ steer · SHIFT drift (release = mini-boost) · SPACE item · P pause · R restart · M mute', cx, 556);
  const keys = Object.keys(ITEMS);
  keys.forEach((k, i) => {
    const x = cx - 360 + i * 180;
    drawItemIcon(ctx, k, x, 616, 52, st.time);
    ctx.fillStyle = '#ffe9a8'; ctx.font = '900 16px system-ui';
    ctx.fillText(ITEMS[k].name, x, 658);
  });
}

export function drawCountdown(ctx, view, st) {
  const n = Math.ceil(st.countdown);
  const frac = st.countdown - Math.floor(st.countdown);
  const label = st.countdown <= 0 ? 'GO!' : String(n);
  const scale = 1 + (1 - frac) * 0.25;
  ctx.save(); ctx.translate(view.w / 2, view.h / 2 - 150); ctx.scale(scale, scale);
  bigText(ctx, label, 0, 0, label === 'GO!' ? 140 : 150, label === 'GO!' ? '#2ee6a8' : '#ffe066', label === 'GO!' ? '#064e3b' : '#7c2d12');
  ctx.restore();
  if (st.countdown > 0) {
    ctx.font = '900 28px system-ui'; ctx.textAlign = 'center';
    const msg = 'Hold ↑ to launch — drift the bends, grab the ? boxes!';
    const w = ctx.measureText(msg).width + 48;
    ctx.fillStyle = 'rgba(6,28,38,0.85)'; ctx.strokeStyle = 'rgba(255,209,102,0.85)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.roundRect(view.w / 2 - w / 2, view.h - 92, w, 52, 16); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#fff4e0'; ctx.textBaseline = 'middle';
    ctx.fillText(msg, view.w / 2, view.h - 65);
  }
}

export function drawPause(ctx, view, st) {
  dim(ctx, view, 0.55);
  bigText(ctx, 'PAUSED', view.w / 2, view.h / 2 - 70, 84, '#ffe066');
  ctx.font = '800 27px system-ui'; ctx.textAlign = 'center'; ctx.fillStyle = '#fff4e0';
  ctx.fillText('P resume · R restart race · M mute', view.w / 2, view.h / 2 + 6);
  ctx.fillText('↑ gas · ↓ brake · ←→ steer · SHIFT drift · SPACE item', view.w / 2, view.h / 2 + 50);
}

export function drawResults(ctx, view, st) {
  dim(ctx, view, 0.42);
  const cx = view.w / 2, p = st.player;
  const win = p.place === 1;
  bigText(ctx, win ? '🏆 YOU WIN!' : `FINISHED ${['', '1st', '2nd', '3rd', '4th', '5th', '6th', '7th', '8th'][p.place]}`, cx, 92, 82, win ? '#ffe066' : '#e0f2fe');
  ctx.font = '800 26px system-ui'; ctx.textAlign = 'center'; ctx.fillStyle = '#fff4e0';
  ctx.fillText(win ? 'Champion of the Night Market Kart Cup!' : 'The lanterns still shine — race again and take the cup!', cx, 150);
  // podium table 1-8
  const rows = [...st.karts].sort((a, b) => a.place - b.place);
  const tw = 620, tx = cx - tw / 2, ty = 186, rh = 46;
  ctx.fillStyle = 'rgba(6,28,38,0.9)'; ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.roundRect(tx, ty, tw, rh * 8 + 18, 18); ctx.fill(); ctx.stroke();
  rows.forEach((k, i) => {
    const y = ty + 9 + i * rh;
    if (k === p) { ctx.fillStyle = 'rgba(255,209,102,0.28)'; ctx.beginPath(); ctx.roundRect(tx + 8, y, tw - 16, rh - 4, 12); ctx.fill(); }
    ctx.textBaseline = 'middle';
    ctx.fillStyle = i === 0 ? '#ffe066' : '#fff4e0'; ctx.font = '900 27px system-ui'; ctx.textAlign = 'left';
    ctx.fillText(`${i + 1}${i === 0 ? ' 🏆' : i === 1 ? ' 🥈' : i === 2 ? ' 🥉' : ''}`, tx + 28, y + rh / 2 - 2);
    ctx.fillStyle = k.col.body; ctx.beginPath(); ctx.arc(tx + 150, y + rh / 2 - 2, 15, 0, 6.29); ctx.fill();
    ctx.strokeStyle = '#fff4e0'; ctx.lineWidth = 2.5; ctx.stroke();
    ctx.fillStyle = '#ffffff'; ctx.font = '900 26px system-ui';
    ctx.fillText(k.name, tx + 182, y + rh / 2 - 2);
    ctx.textAlign = 'right'; ctx.fillStyle = '#ffe9a8'; ctx.font = '800 25px ui-monospace, monospace';
    ctx.fillText(k.finished ? fmtTime(k.finishTime) : 'racing…', tx + tw - 30, y + rh / 2 - 2);
  });
  const bw = 360, bh = 72, bx = cx - bw / 2, by = ty + rh * 8 + 40;
  const g = ctx.createLinearGradient(bx, by, bx, by + bh);
  g.addColorStop(0, '#ff8c42'); g.addColorStop(1, '#e63946');
  ctx.fillStyle = g; ctx.strokeStyle = '#fff4e0'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.roundRect(bx, by, bw, bh, 20); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#fff'; ctx.font = '900 36px system-ui'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('↻ RACE AGAIN', cx, by + bh / 2 + 2);
  st.againBtn = { x: bx, y: by, w: bw, h: bh };
}
