// HUD: big readable flight instruments over the world — speed and altitude
// tapes, compass ribbon, artificial horizon, fuel/damage/cargo bars,
// mission card, score, minimap and target guidance arrow.
import { VIEW, clamp, wrapAngle } from './config.js';
import { ISLANDS, LIGHTHOUSE, RUNWAY } from './world.js';
import { roundRect } from './aircraft.js';

const INK = '#eaf4ff', DIM = '#9fb4c4', AMBER = '#ffd23e', RED = '#ff5147', GREEN = '#57e389';

export function drawHud(ctx, state) {
  const plane = state.plane;
  drawCompassRibbon(ctx, plane);
  drawSpeedTape(ctx, plane);
  drawAltitudeTape(ctx, plane);
  drawMissionCard(ctx, state);
  drawScoreCard(ctx, state);
  drawHorizonAndSystems(ctx, state);
  drawMinimap(ctx, state);
  drawTargetArrow(ctx, state);
  if (plane.stalled) banner(ctx, 'STALL — NOSE DOWN, ADD POWER', RED);
  else if (plane.fuel < 15) banner(ctx, 'LOW FUEL — LAND SOON', AMBER);
  else if (state.banner) banner(ctx, state.banner, AMBER);
}

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(7,17,30,.66)';
  roundRect(ctx, x, y, w, h, 12); ctx.fill();
  ctx.strokeStyle = 'rgba(160,205,235,.4)'; ctx.lineWidth = 1.6; ctx.stroke();
}

function drawCompassRibbon(ctx, plane) {
  const heading = ((plane.heading * 180 / Math.PI) + 360) % 360;
  panel(ctx, VIEW.width / 2 - 190, 14, 380, 52);
  ctx.save();
  ctx.beginPath(); ctx.rect(VIEW.width / 2 - 182, 16, 364, 48); ctx.clip();
  ctx.textAlign = 'center';
  for (let abs = Math.floor((heading - 62) / 5) * 5; abs <= heading + 62; abs += 5) {
    const deg = abs - heading;
    const value = ((abs % 360) + 360) % 360;
    const x = VIEW.width / 2 + deg * 3.0;
    const major = value % 30 === 0;
    ctx.strokeStyle = major ? INK : DIM; ctx.lineWidth = major ? 2.6 : 1.4;
    ctx.beginPath(); ctx.moveTo(x, 20); ctx.lineTo(x, major ? 34 : 28); ctx.stroke();
    if (major) {
      const label = { 0: 'N', 90: 'E', 180: 'S', 270: 'W' }[value] || String(value / 10).padStart(2, '0');
      ctx.fillStyle = label.length === 1 ? AMBER : INK;
      ctx.font = `900 ${label.length === 1 ? 19 : 15}px system-ui, sans-serif`;
      ctx.fillText(label, x, 58);
    }
  }
  ctx.restore();
  ctx.fillStyle = AMBER;
  ctx.beginPath(); ctx.moveTo(VIEW.width / 2 - 9, 14); ctx.lineTo(VIEW.width / 2 + 9, 14);
  ctx.lineTo(VIEW.width / 2, 27); ctx.closePath(); ctx.fill();
  ctx.font = '900 21px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText(`${String(Math.round(heading)).padStart(3, '0')}°`, VIEW.width / 2 + 248, 48);
}

function tape(ctx, x, title, value, unit, step, danger) {
  panel(ctx, x, 196, 104, 330);
  ctx.fillStyle = DIM; ctx.font = '800 12px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText(title, x + 52, 220);
  ctx.save();
  ctx.beginPath(); ctx.rect(x + 6, 228, 92, 262); ctx.clip();
  const centreY = 360;
  for (let offset = -6; offset <= 6; offset += 1) {
    const tickValue = Math.round((value + offset * step) / step) * step;
    const y = centreY - (tickValue - value) / step * 42;
    if (tickValue < 0) continue;
    ctx.strokeStyle = danger && tickValue < danger ? RED : DIM; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(x + 66, y); ctx.lineTo(x + 92, y); ctx.stroke();
    ctx.fillStyle = INK; ctx.font = '700 16px system-ui, sans-serif'; ctx.textAlign = 'right';
    ctx.fillText(String(tickValue), x + 60, y + 6);
  }
  ctx.restore();
  ctx.fillStyle = '#0a2c46'; roundRect(ctx, x + 8, centreY - 27, 88, 54, 9); ctx.fill();
  ctx.strokeStyle = AMBER; ctx.lineWidth = 2.4; ctx.stroke();
  ctx.fillStyle = '#ffffff'; ctx.font = '900 31px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText(String(Math.round(value)), x + 52, centreY + 4);
  ctx.fillStyle = AMBER; ctx.font = '800 13px system-ui, sans-serif';
  ctx.fillText(unit, x + 52, centreY + 22);
}

function drawSpeedTape(ctx, plane) {
  tape(ctx, 18, 'AIRSPEED', plane.speed, 'KNOTS', 20, 70);
  ctx.fillStyle = plane.speed < 70 ? RED : GREEN;
  ctx.font = '900 14px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText(plane.speed < 70 ? 'NEAR STALL' : 'FLYING', 70, 552);
}
function drawAltitudeTape(ctx, plane) {
  tape(ctx, VIEW.width - 122, 'ALTITUDE', plane.y * 3.281, 'FEET', 200, 0);
  ctx.fillStyle = INK; ctx.font = '800 14px system-ui, sans-serif'; ctx.textAlign = 'center';
  const vs = Math.round(plane.verticalSpeed / 50) * 50;
  ctx.fillText(`VS ${vs > 0 ? '+' : ''}${vs} fpm`, VIEW.width - 70, 552);
}

function drawMissionCard(ctx, state) {
  panel(ctx, 18, 14, 356, 112);
  ctx.textAlign = 'left';
  ctx.fillStyle = AMBER; ctx.font = '900 19px system-ui, sans-serif';
  ctx.fillText(state.mission.title, 36, 44);
  ctx.fillStyle = INK; ctx.font = '600 16.5px system-ui, sans-serif';
  wrapText(ctx, state.mission.brief, 36, 70, 322, 21);
  ctx.fillStyle = GREEN; ctx.font = '800 15px system-ui, sans-serif';
  ctx.fillText(state.mission.progress, 36, 116);
}

function drawScoreCard(ctx, state) {
  panel(ctx, VIEW.width - 300, 14, 282, 112);
  ctx.textAlign = 'right';
  ctx.fillStyle = DIM; ctx.font = '800 13px system-ui, sans-serif';
  ctx.fillText('SCORE', VIEW.width - 36, 40);
  ctx.fillStyle = '#ffffff'; ctx.font = '900 38px system-ui, sans-serif';
  ctx.fillText(state.score.toLocaleString('en-US'), VIEW.width - 36, 78);
  const mins = Math.floor(state.elapsed / 60), secs = Math.floor(state.elapsed % 60);
  ctx.fillStyle = INK; ctx.font = '700 16px system-ui, sans-serif';
  ctx.fillText(`TIME ${mins}:${String(secs).padStart(2, '0')} · WIND ${state.wind.fromDegrees}°/${state.wind.knots}kt`,
    VIEW.width - 36, 108);
  ctx.textAlign = 'left';
  ctx.fillStyle = AMBER; ctx.font = '900 15px system-ui, sans-serif';
  ctx.fillText('AURELIA', VIEW.width - 282, 40);
  ctx.fillStyle = DIM; ctx.font = '700 12px system-ui, sans-serif';
  ctx.fillText('SKY COURIER', VIEW.width - 282, 58);
}

function drawHorizonAndSystems(ctx, state) {
  const plane = state.plane;
  panel(ctx, 18, VIEW.height - 196, 330, 178);
  // Artificial horizon.
  const hx = 96, hy = VIEW.height - 108, hr = 62;
  ctx.save();
  ctx.beginPath(); ctx.arc(hx, hy, hr, 0, Math.PI * 2); ctx.clip();
  ctx.translate(hx, hy); ctx.rotate(-plane.roll);
  const pitchPx = clamp(plane.pitch * 120, -52, 52);
  ctx.fillStyle = '#3f8fd2'; ctx.fillRect(-hr - 20, -hr - 20 + pitchPx, (hr + 20) * 2, hr + 20);
  ctx.fillStyle = '#8a5a33'; ctx.fillRect(-hr - 20, pitchPx, (hr + 20) * 2, hr + 20);
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(-hr, pitchPx); ctx.lineTo(hr, pitchPx); ctx.stroke();
  ctx.restore();
  ctx.beginPath(); ctx.arc(hx, hy, hr, 0, Math.PI * 2);
  ctx.strokeStyle = '#c9d4d8'; ctx.lineWidth = 4; ctx.stroke();
  ctx.strokeStyle = AMBER; ctx.lineWidth = 5; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(hx - 42, hy); ctx.lineTo(hx - 14, hy); ctx.lineTo(hx, hy + 9);
  ctx.lineTo(hx + 14, hy); ctx.lineTo(hx + 42, hy); ctx.stroke();
  ctx.fillStyle = DIM; ctx.font = '800 11px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('ATTITUDE', hx, hy + hr + 17);
  // Throttle, fuel, damage, cargo bars.
  const bars = [
    ['THROTTLE', plane.throttle * 100, '#57b8e3'],
    ['FUEL', plane.fuel, plane.fuel < 18 ? RED : GREEN],
    ['DAMAGE', plane.damage, plane.damage > 40 ? RED : AMBER],
    ['CARGO', plane.cargo, '#e8a13a'],
  ];
  bars.forEach(([label, value, colour], i) => {
    const y = VIEW.height - 168 + i * 40;
    ctx.textAlign = 'left'; ctx.fillStyle = DIM; ctx.font = '800 12px system-ui, sans-serif';
    ctx.fillText(label, 178, y + 4);
    ctx.textAlign = 'right'; ctx.fillStyle = INK; ctx.font = '900 14px system-ui, sans-serif';
    ctx.fillText(`${Math.round(value)}%`, 326, y + 4);
    ctx.fillStyle = 'rgba(255,255,255,.16)'; roundRect(ctx, 178, y + 9, 148, 13, 6); ctx.fill();
    ctx.fillStyle = colour; roundRect(ctx, 178, y + 9, 148 * clamp(value, 0, 100) / 100, 13, 6); ctx.fill();
  });
}

function drawMinimap(ctx, state) {
  const size = 178, x = VIEW.width - size - 18, y = VIEW.height - size - 18;
  panel(ctx, x, y, size, size);
  ctx.save();
  roundRect(ctx, x + 5, y + 5, size - 10, size - 10, 10); ctx.clip();
  ctx.fillStyle = '#14486e'; ctx.fillRect(x, y, size, size);
  const map = (wx, wz) => [x + size / 2 + wx / 62, y + size / 2 - wz / 62];
  for (const island of ISLANDS) {
    const [ix, iy] = map(island.x, island.z);
    ctx.beginPath(); ctx.ellipse(ix, iy, island.radius / 62, island.radius / 74, 0, 0, Math.PI * 2);
    ctx.fillStyle = island.peak > 500 ? '#7d9b76' : '#4f9e63'; ctx.fill();
    ctx.strokeStyle = 'rgba(238,214,160,.8)'; ctx.lineWidth = 1.6; ctx.stroke();
  }
  const [rx, ry] = map(RUNWAY.x, RUNWAY.z);
  ctx.save(); ctx.translate(rx, ry); ctx.rotate(-RUNWAY.heading);
  ctx.fillStyle = '#eaf4ff'; ctx.fillRect(-2, -11, 4, 22); ctx.restore();
  const [lx, ly] = map(LIGHTHOUSE.x, LIGHTHOUSE.z);
  ctx.beginPath(); ctx.arc(lx, ly, 4.5, 0, Math.PI * 2); ctx.fillStyle = RED; ctx.fill();
  state.rings.forEach((ring, i) => {
    const [gx, gy] = map(ring.x, ring.z);
    ctx.beginPath(); ctx.arc(gx, gy, i === state.mission.ringIndex ? 5 : 3.4, 0, Math.PI * 2);
    ctx.fillStyle = ring.passed ? GREEN : i === state.mission.ringIndex ? AMBER : '#7fe7dc'; ctx.fill();
  });
  const target = state.mission.target;
  if (target) {
    const [tx, ty] = map(target.x, target.z);
    ctx.strokeStyle = AMBER; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.arc(tx, ty, 9 + Math.sin(state.time * 4) * 2, 0, Math.PI * 2); ctx.stroke();
  }
  const [px, py] = map(state.plane.x, state.plane.z);
  ctx.save(); ctx.translate(px, py); ctx.rotate(state.plane.heading);
  ctx.beginPath(); ctx.moveTo(0, -11); ctx.lineTo(7, 8); ctx.lineTo(0, 4); ctx.lineTo(-7, 8);
  ctx.closePath(); ctx.fillStyle = '#ffffff'; ctx.fill();
  ctx.strokeStyle = '#d95f3d'; ctx.lineWidth = 2; ctx.stroke(); ctx.restore();
  ctx.restore();
  ctx.fillStyle = INK; ctx.font = '900 12px system-ui, sans-serif'; ctx.textAlign = 'left';
  ctx.fillText('ARCHIPELAGO', x + 12, y + 22);
  ctx.fillStyle = AMBER; ctx.textAlign = 'right'; ctx.fillText('N ↑', x + size - 12, y + 22);
}

function drawTargetArrow(ctx, state) {
  const target = state.mission.target;
  if (!target) return;
  const bearing = Math.atan2(target.x - state.plane.x, target.z - state.plane.z);
  const relative = wrapAngle(bearing - state.plane.heading);
  const dist = Math.hypot(target.x - state.plane.x, target.z - state.plane.z);
  const cx = VIEW.width / 2, cy = 128;
  ctx.save(); ctx.translate(cx, cy); ctx.rotate(relative);
  ctx.beginPath(); ctx.moveTo(0, -21); ctx.lineTo(13, 13); ctx.lineTo(0, 6); ctx.lineTo(-13, 13);
  ctx.closePath(); ctx.fillStyle = AMBER; ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,.4)'; ctx.lineWidth = 2; ctx.stroke();
  ctx.restore();
  ctx.fillStyle = INK; ctx.font = '900 16px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText(`${target.label} · ${dist >= 1000 ? `${(dist / 1000).toFixed(1)} km` : `${Math.round(dist)} m`}`, cx, cy + 42);
}

function banner(ctx, text, colour) {
  ctx.font = '900 27px system-ui, sans-serif';
  const w = ctx.measureText(text).width + 56;
  ctx.fillStyle = 'rgba(7,17,30,.78)'; roundRect(ctx, VIEW.width / 2 - w / 2, 178, w, 50, 12); ctx.fill();
  ctx.strokeStyle = colour; ctx.lineWidth = 2.6; ctx.stroke();
  ctx.fillStyle = colour; ctx.textAlign = 'center';
  ctx.fillText(text, VIEW.width / 2, 212);
}

function wrapText(ctx, text, x, y, maxWidth, lineHeight) {
  const words = text.split(' ');
  let line = '', yy = y;
  for (const word of words) {
    if (ctx.measureText(`${line} ${word}`).width > maxWidth && line) {
      ctx.fillText(line, x, yy); line = word; yy += lineHeight;
    } else line = line ? `${line} ${word}` : word;
  }
  if (line) ctx.fillText(line, x, yy);
}

export function drawTitleScreen(ctx, state) {
  ctx.fillStyle = 'rgba(6,14,26,.38)'; ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = AMBER; ctx.font = '900 25px system-ui, sans-serif';
  ctx.fillText('ISLAND AIR MAIL · EST. 1962', VIEW.width / 2, 150);
  ctx.fillStyle = '#ffffff'; ctx.font = '900 92px system-ui, sans-serif';
  ctx.shadowColor = 'rgba(0,0,0,.55)'; ctx.shadowBlur = 18; ctx.shadowOffsetY = 5;
  ctx.fillText('AURELIA', VIEW.width / 2, 244);
  ctx.font = '900 58px system-ui, sans-serif'; ctx.fillStyle = '#ffd9a0';
  ctx.fillText('SKY COURIER', VIEW.width / 2, 312);
  ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
  panel(ctx, VIEW.width / 2 - 330, 348, 660, 218);
  ctx.fillStyle = INK; ctx.font = '600 20px system-ui, sans-serif';
  const lines = [
    'One sortie, three legs: thread 8 sky rings, drop the',
    'medicine crate on the lighthouse pad, then land on',
    'runway 27 — on one tank of fuel, in a crosswind.',
    '',
    'Arrows / WASD fly · Shift/Ctrl throttle · X drop cargo',
    'C camera · Space brake · P pause · M mute',
  ];
  lines.forEach((line, i) => ctx.fillText(line, VIEW.width / 2, 392 + i * 29));
  const pulse = 0.72 + Math.sin(state.time * 3.4) * 0.28;
  ctx.globalAlpha = pulse;
  ctx.fillStyle = AMBER; ctx.font = '900 30px system-ui, sans-serif';
  ctx.fillText('PRESS ENTER TO FLY', VIEW.width / 2, 640);
  ctx.globalAlpha = 1;
}

export function drawEndScreen(ctx, state) {
  ctx.fillStyle = 'rgba(6,14,26,.58)'; ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  panel(ctx, VIEW.width / 2 - 360, 128, 720, 520);
  ctx.textAlign = 'center';
  ctx.fillStyle = state.won ? GREEN : RED; ctx.font = '900 54px system-ui, sans-serif';
  ctx.fillText(state.won ? 'SORTIE COMPLETE' : 'SORTIE LOST', VIEW.width / 2, 208);
  ctx.fillStyle = INK; ctx.font = '600 21px system-ui, sans-serif';
  ctx.fillText(state.endNote, VIEW.width / 2, 250);
  ctx.fillStyle = AMBER; ctx.font = '900 120px system-ui, sans-serif';
  ctx.fillText(state.grade.grade, VIEW.width / 2, 392);
  ctx.fillStyle = INK; ctx.font = '800 24px system-ui, sans-serif';
  ctx.fillText(state.grade.label, VIEW.width / 2, 434);
  ctx.font = '600 20px system-ui, sans-serif'; ctx.fillStyle = DIM;
  const rows = [
    `Score ${state.score.toLocaleString('en-US')} · Rings ${state.stats.rings}/8 · Cargo ${Math.round(state.plane.cargo)}%`,
    `Fuel left ${Math.round(state.plane.fuel)}% · Damage ${Math.round(state.plane.damage)}% · ${state.stats.landing}`,
  ];
  rows.forEach((row, i) => ctx.fillText(row, VIEW.width / 2, 486 + i * 34));
  ctx.fillStyle = AMBER; ctx.font = '900 26px system-ui, sans-serif';
  ctx.fillText('PRESS ENTER TO FLY AGAIN', VIEW.width / 2, 604);
}
