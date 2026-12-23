// Kart roster, drawing (chunky top-down karts with drivers) and rival AI steering.
export const RACERS = [
  { name: 'YOU', body: '#ff5d5d', suit: '#ffd166', skin: '#ffd9b3', helmet: '#e63946' },
  { name: 'MANGO', body: '#ffb340', suit: '#7c2d12', skin: '#c68642', helmet: '#f97316' },
  { name: 'MINT', body: '#2ee6a8', suit: '#064e3b', skin: '#ffd9b3', helmet: '#059669' },
  { name: 'PLUM', body: '#c084fc', suit: '#581c87', skin: '#8d5524', helmet: '#9333ea' },
  { name: 'SKY', body: '#38bdf8', suit: '#0c4a6e', skin: '#ffd9b3', helmet: '#0284c7' },
  { name: 'ROSE', body: '#ff7ab6', suit: '#831843', skin: '#c68642', helmet: '#db2777' },
  { name: 'LIME', body: '#a3e635', suit: '#365314', skin: '#8d5524', helmet: '#65a30d' },
  { name: 'COCO', body: '#facc15', suit: '#713f12', skin: '#ffd9b3', helmet: '#ca8a04' },
];

export function makeKart(i, x, y, ang, idx) {
  return {
    i, name: RACERS[i].name, col: RACERS[i], x, y, ang, vx: 0, vy: 0, idx,
    lap: 1, progress: 0, total: 0, finished: false, finishTime: 0,
    drift: 0, driftDir: 0, boost: 0, spin: 0, shield: 0, star: 0, item: null,
    lane: (i % 3 - 1) * 70, skill: 0.9 + ((i * 37) % 10) / 55, wob: i * 1.7,
    offTrack: false, wrongWay: false, lastIdx: idx, place: i + 1,
  };
}

export function drawKart(ctx, k, time, isPlayer) {
  ctx.save(); ctx.translate(k.x, k.y);
  // soft shadow
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.beginPath(); ctx.ellipse(5, 9, 34, 24, k.ang, 0, 6.29); ctx.fill();
  ctx.rotate(k.ang);
  const c = k.col, lean = k.drift ? k.driftDir * 0.16 : 0;
  ctx.rotate(lean);
  // wheels
  ctx.fillStyle = '#14181f';
  for (const [wx, wy] of [[20, -24], [20, 24], [-20, -25], [-20, 25]]) {
    ctx.save(); ctx.translate(wx, wy); if (wx > 0) ctx.rotate(k.steerVis || 0);
    ctx.fillRect(-11, -7, 22, 14); ctx.fillStyle = '#3a4356'; ctx.fillRect(-4, -7, 8, 14); ctx.fillStyle = '#14181f'; ctx.restore();
  }
  // body shell
  const bg = ctx.createLinearGradient(-32, 0, 34, 0);
  bg.addColorStop(0, c.body); bg.addColorStop(1, '#ffffff55');
  ctx.fillStyle = c.body;
  ctx.beginPath();
  ctx.moveTo(36, 0); ctx.quadraticCurveTo(34, -19, 12, -21); ctx.lineTo(-24, -22);
  ctx.quadraticCurveTo(-36, -20, -36, 0); ctx.quadraticCurveTo(-36, 20, -24, 22);
  ctx.lineTo(12, 21); ctx.quadraticCurveTo(34, 19, 36, 0); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.45)'; ctx.lineWidth = 3; ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.beginPath(); ctx.ellipse(16, -8, 15, 6, -0.25, 0, 6.29); ctx.fill();
  // nose stripe + number roundel
  ctx.fillStyle = '#fff4e0'; ctx.fillRect(22, -6, 13, 12);
  ctx.beginPath(); ctx.arc(-24, 0, 10, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#14181f'; ctx.font = '900 13px system-ui'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(String(k.i + 1), -24, 1);
  // seat + driver
  ctx.fillStyle = '#1f2937'; ctx.beginPath(); ctx.ellipse(-6, 0, 17, 15, 0, 0, 6.29); ctx.fill();
  ctx.fillStyle = c.suit; ctx.beginPath(); ctx.ellipse(-8, 0, 13, 12, 0, 0, 6.29); ctx.fill();
  // arms to wheel
  ctx.strokeStyle = c.suit; ctx.lineWidth = 8; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-4, -11); ctx.lineTo(12, -8); ctx.moveTo(-4, 11); ctx.lineTo(12, 8); ctx.stroke();
  ctx.strokeStyle = '#14181f'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.arc(14, 0, 9, -1.2, 1.2); ctx.stroke();
  // helmet head
  ctx.fillStyle = c.helmet; ctx.beginPath(); ctx.arc(-9, 0, 11.5, 0, 6.29); ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.4)'; ctx.lineWidth = 2.5; ctx.stroke();
  ctx.fillStyle = '#fff4e0'; ctx.fillRect(-19, -3.5, 20, 7); // helmet stripe
  ctx.fillStyle = '#0f172a'; ctx.beginPath(); ctx.ellipse(-1, 0, 5, 8, 0, 0, 6.29); ctx.fill(); // visor
  // exhausts
  ctx.fillStyle = '#9ca3af'; ctx.fillRect(-40, -13, 7, 6); ctx.fillRect(-40, 7, 7, 6);
  ctx.restore();
  // name tag + player marker (screen-upright)
  ctx.save(); ctx.translate(k.x, k.y);
  ctx.font = '900 15px system-ui'; ctx.textAlign = 'center';
  const w = ctx.measureText(k.name).width + 16;
  ctx.fillStyle = isPlayer ? '#ffd166' : 'rgba(10,25,35,0.82)';
  ctx.beginPath(); ctx.roundRect(-w / 2, -58, w, 22, 11); ctx.fill();
  ctx.fillStyle = isPlayer ? '#7c2d12' : '#fff4e0';
  ctx.textBaseline = 'middle'; ctx.fillText(k.name, 0, -46);
  if (isPlayer) {
    const bob = Math.sin(time * 6) * 4;
    ctx.fillStyle = '#ffd166'; ctx.strokeStyle = '#7c2d12'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(0, -30 + bob); ctx.lineTo(-11, -44 + bob); ctx.lineTo(11, -44 + bob); ctx.closePath(); ctx.fill(); ctx.stroke();
  }
  if (k.shield > 0) {
    ctx.strokeStyle = 'rgba(94,224,192,0.9)'; ctx.lineWidth = 4;
    ctx.setLineDash([14, 10]); ctx.lineDashOffset = -time * 60;
    ctx.beginPath(); ctx.arc(0, 0, 52, 0, 6.29); ctx.stroke(); ctx.setLineDash([]);
    for (let j = 0; j < 3; j++) {
      const a = time * 3.2 + j * 2.09;
      ctx.fillStyle = '#ffb340'; ctx.beginPath(); ctx.ellipse(Math.cos(a) * 52, Math.sin(a) * 52, 8, 11, a, 0, 6.29); ctx.fill();
      ctx.fillStyle = '#fff3c4'; ctx.beginPath(); ctx.ellipse(Math.cos(a) * 52, Math.sin(a) * 52, 3, 5, a, 0, 6.29); ctx.fill();
    }
  }
  if (k.star > 0) {
    ctx.strokeStyle = `hsl(${(time * 360) % 360} 95% 65%)`; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.arc(0, 0, 48 + Math.sin(time * 10) * 4, 0, 6.29); ctx.stroke();
  }
  if (k.spin > 0) {
    ctx.font = '900 22px system-ui'; ctx.fillStyle = '#ffe066';
    for (let j = 0; j < 3; j++) { const a = time * 7 + j * 2.09; ctx.fillText('★', Math.cos(a) * 34, -34 + Math.sin(a) * 8); }
  }
  ctx.restore();
}

// Rival AI: chase a lookahead point on the centreline with a personal lane,
// ease off for sharp bends, mild rubber-banding keeps the pack contestable.
export function aiControl(k, pointAt, playerTotal, time, difficulty) {
  const look = 46 + Math.hypot(k.vx, k.vy) * 0.055;
  const lane = k.lane + Math.sin(time * 0.35 + k.wob) * 34;
  const t = pointAt(k.idx + look, lane);
  const want = Math.atan2(t.y - k.y, t.x - k.x);
  let d = want - k.ang;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  const gap = playerTotal - k.total; // >0 player ahead -> rivals push a little
  const rubber = Math.max(-0.07, Math.min(0.09, gap * 0.000012));
  const bend = Math.min(1, Math.abs(d) * 1.15);
  return {
    steer: Math.max(-1, Math.min(1, d * 2.4)),
    gas: 1 - bend * 0.42,
    brake: Math.abs(d) > 0.85 ? 0.7 : 0,
    topScale: (0.86 + difficulty * 0.07) * k.skill + rubber,
    drift: Math.abs(d) > 0.5 && Math.hypot(k.vx, k.vy) > 330,
  };
}
