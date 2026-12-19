// The courier plane: detailed chase-view airframe with banking wings,
// spinning prop disc, slung cargo crate and contrails; plus a full cockpit
// interior (canopy frame, lit gauges, stick and throttle quadrant).
import { VIEW, clamp } from './config.js';

export function drawChaseAircraft(ctx, state) {
  const plane = state.plane;
  const cx = VIEW.width / 2, cy = VIEW.height * 0.615 + Math.sin(state.time * 2.1) * 3;
  const bank = plane.roll * 0.92, pitchDip = plane.pitch * 46;
  ctx.save(); ctx.translate(cx, cy + pitchDip); ctx.rotate(bank);
  drawContrails(ctx, state);
  // Tailplane and fin first (behind the fuselage from chase view).
  wingShape(ctx, -118, 34, 118, 34, 26, '#b8452f', '#8f3120');
  ctx.beginPath();
  ctx.moveTo(-7, 30); ctx.lineTo(-4, -52); ctx.quadraticCurveTo(0, -66, 9, -54);
  ctx.lineTo(13, 30); ctx.closePath();
  const finGrad = ctx.createLinearGradient(-8, 0, 14, 0);
  finGrad.addColorStop(0, '#d95f3d'); finGrad.addColorStop(1, '#9c3520');
  ctx.fillStyle = finGrad; ctx.fill();
  ctx.fillStyle = '#ffe9c9'; ctx.font = '900 17px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('A', 3, -26);
  // Main wing: long tapered, cream top, coral tips, aileron lines, nav lights.
  wingShape(ctx, -322, -6, 322, -6, 58, '#f3e5c8', '#cdbb96');
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(side * 322, -6); ctx.lineTo(side * 262, 12); ctx.lineTo(side * 262, 34); ctx.lineTo(side * 318, 22);
    ctx.closePath(); ctx.fillStyle = '#d95f3d'; ctx.fill();
    ctx.strokeStyle = 'rgba(90,70,40,.5)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(side * 96, 20); ctx.lineTo(side * 252, 8); ctx.stroke();
    ctx.beginPath(); ctx.arc(side * 320, 8, 6, 0, Math.PI * 2);
    ctx.fillStyle = side < 0 ? '#ff3b30' : '#2ee66b'; ctx.fill();
    ctx.beginPath(); ctx.arc(side * 320, 8, 13, 0, Math.PI * 2);
    ctx.fillStyle = side < 0 ? 'rgba(255,59,48,.25)' : 'rgba(46,230,107,.25)'; ctx.fill();
    // Wing struts down to the fuselage.
    ctx.strokeStyle = '#7a5c38'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(side * 150, 16); ctx.lineTo(side * 26, 66); ctx.stroke();
  }
  // Fuselage: shaded tube with cheatline, windows and registration.
  const body = ctx.createLinearGradient(-42, 0, 42, 0);
  body.addColorStop(0, '#a83c26'); body.addColorStop(0.32, '#e8704a');
  body.addColorStop(0.55, '#f6e7c9'); body.addColorStop(1, '#b8452f');
  ctx.beginPath();
  ctx.moveTo(-40, 58);
  ctx.quadraticCurveTo(-46, -6, -26, -34);
  ctx.quadraticCurveTo(0, -52, 26, -34);
  ctx.quadraticCurveTo(46, -6, 40, 58);
  ctx.quadraticCurveTo(0, 78, -40, 58);
  ctx.closePath(); ctx.fillStyle = body; ctx.fill();
  ctx.strokeStyle = 'rgba(70,30,16,.55)'; ctx.lineWidth = 2; ctx.stroke();
  // Canopy glass with sky reflection and pilot silhouette.
  const glass = ctx.createLinearGradient(-24, -44, 24, 6);
  glass.addColorStop(0, '#bfe6f7'); glass.addColorStop(0.55, '#4d84a8'); glass.addColorStop(1, '#234a66');
  ctx.beginPath(); ctx.ellipse(0, -16, 27, 31, 0, 0, Math.PI * 2);
  ctx.fillStyle = glass; ctx.fill();
  ctx.strokeStyle = '#5a3a24'; ctx.lineWidth = 4; ctx.stroke();
  ctx.beginPath(); ctx.arc(0, -8, 11, 0, Math.PI * 2); ctx.fillStyle = '#20303e'; ctx.fill();
  ctx.beginPath(); ctx.ellipse(-9, -30, 10, 5, -0.6, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255,255,255,.75)'; ctx.fill();
  ctx.fillStyle = '#5a2c18'; ctx.font = '800 13px system-ui, sans-serif';
  ctx.fillText('AU-27 · SKY COURIER', 0, 48);
  // Slung cargo crate on cables under the belly (gone after the drop).
  if (!state.mission.cargoDropped && state.mission.leg !== 'landing') {
    ctx.strokeStyle = 'rgba(40,30,20,.8)'; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(-24, 62); ctx.lineTo(-30, 104);
    ctx.moveTo(24, 62); ctx.lineTo(30, 104); ctx.stroke();
    const crate = ctx.createLinearGradient(-34, 100, 34, 148);
    crate.addColorStop(0, '#c98d4b'); crate.addColorStop(1, '#8a5a28');
    ctx.fillStyle = crate; ctx.fillRect(-34, 100, 68, 48);
    ctx.strokeStyle = '#5f3d18'; ctx.lineWidth = 3; ctx.strokeRect(-34, 100, 68, 48);
    ctx.beginPath(); ctx.moveTo(-34, 100); ctx.lineTo(34, 148); ctx.moveTo(34, 100); ctx.lineTo(-34, 148);
    ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = '#fff3d6'; ctx.font = '900 12px system-ui, sans-serif';
    ctx.fillText('MEDICINE', 0, 128);
  }
  // Landing gear legs and spats.
  for (const side of [-1, 1]) {
    ctx.strokeStyle = '#3d4652'; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(side * 28, 58); ctx.lineTo(side * 52, 104); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(side * 56, 112, 13, 19, side * 0.18, 0, Math.PI * 2);
    ctx.fillStyle = '#22282f'; ctx.fill();
    ctx.beginPath(); ctx.ellipse(side * 56, 112, 6, 10, side * 0.18, 0, Math.PI * 2);
    ctx.fillStyle = '#8d99a6'; ctx.fill();
  }
  ctx.restore();
  drawPropBlur(ctx, state, cx, cy + pitchDip - 44);
}

function wingShape(ctx, x0, y0, x1, y1, chord, top, shade) {
  const grad = ctx.createLinearGradient(0, y0 - 8, 0, y0 + chord);
  grad.addColorStop(0, top); grad.addColorStop(1, shade);
  ctx.beginPath();
  ctx.moveTo(x0, y0 + 14);
  ctx.quadraticCurveTo(0, y0 - 16, x1, y1 + 14);
  ctx.lineTo(x1 - 8, y1 + chord * 0.62);
  ctx.quadraticCurveTo(0, y0 + chord, x0 + 8, y0 + chord * 0.62);
  ctx.closePath(); ctx.fillStyle = grad; ctx.fill();
  ctx.strokeStyle = 'rgba(90,70,40,.45)'; ctx.lineWidth = 2; ctx.stroke();
}

function drawContrails(ctx, state) {
  if (state.plane.y < 900 || state.plane.speed < 105) return;
  for (const side of [-1, 1]) {
    const grad = ctx.createLinearGradient(side * 318, 10, side * 430, 190);
    grad.addColorStop(0, 'rgba(255,255,255,.65)'); grad.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.strokeStyle = grad; ctx.lineWidth = 9; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(side * 318, 10);
    ctx.quadraticCurveTo(side * 392, 92, side * 438, 196); ctx.stroke();
  }
}

function drawPropBlur(ctx, state, cx, cy) {
  const radius = 62 + state.plane.throttle * 26;
  ctx.save(); ctx.translate(cx, cy); ctx.rotate(state.plane.roll * 0.92);
  const disc = ctx.createRadialGradient(0, 0, 6, 0, 0, radius);
  disc.addColorStop(0, 'rgba(40,36,30,.10)');
  disc.addColorStop(0.82, 'rgba(60,54,46,.16)');
  disc.addColorStop(0.97, 'rgba(30,28,24,.42)');
  disc.addColorStop(1, 'rgba(30,28,24,0)');
  ctx.beginPath(); ctx.ellipse(0, 0, radius, radius * 0.94, 0, 0, Math.PI * 2);
  ctx.fillStyle = disc; ctx.fill();
  for (let i = 0; i < 3; i += 1) {
    const a = state.plane.propAngle + i * (Math.PI * 2 / 3);
    ctx.strokeStyle = 'rgba(35,30,24,.5)'; ctx.lineWidth = 7; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(a) * radius * 0.96, Math.sin(a) * radius * 0.9); ctx.stroke();
  }
  ctx.beginPath(); ctx.arc(0, 0, 10, 0, Math.PI * 2); ctx.fillStyle = '#3d4652'; ctx.fill();
  ctx.restore();
}

// Full cockpit: glareshield, six lit gauges, radio stack, stick, throttle.
export function drawCockpit(ctx, state) {
  const plane = state.plane;
  // Canopy frame and pillars.
  ctx.fillStyle = '#2b2118';
  ctx.beginPath();
  ctx.moveTo(0, 0); ctx.lineTo(150, 0); ctx.lineTo(330, 470); ctx.lineTo(215, 800); ctx.lineTo(0, 800);
  ctx.closePath(); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(VIEW.width, 0); ctx.lineTo(VIEW.width - 150, 0); ctx.lineTo(VIEW.width - 330, 470);
  ctx.lineTo(VIEW.width - 215, 800); ctx.lineTo(VIEW.width, 800);
  ctx.closePath(); ctx.fill();
  ctx.fillRect(0, 0, VIEW.width, 34);
  ctx.fillStyle = 'rgba(255,255,255,.10)';
  ctx.beginPath(); ctx.moveTo(210, 34); ctx.lineTo(430, 34); ctx.lineTo(300, 430); ctx.lineTo(250, 430);
  ctx.closePath(); ctx.fill();
  // Rivets along the pillars.
  ctx.fillStyle = '#8d99a6';
  for (let i = 0; i < 9; i += 1) {
    ctx.beginPath(); ctx.arc(118 + i * 22, 60 + i * 52, 3.4, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(VIEW.width - 118 - i * 22, 60 + i * 52, 3.4, 0, Math.PI * 2); ctx.fill();
  }
  // Instrument panel.
  const panelY = 512;
  const panel = ctx.createLinearGradient(0, panelY, 0, VIEW.height);
  panel.addColorStop(0, '#3a2c1e'); panel.addColorStop(0.14, '#241a10'); panel.addColorStop(1, '#171008');
  ctx.fillStyle = panel;
  ctx.beginPath();
  ctx.moveTo(150, VIEW.height); ctx.lineTo(300, panelY);
  ctx.quadraticCurveTo(VIEW.width / 2, panelY - 42, VIEW.width - 300, panelY);
  ctx.lineTo(VIEW.width - 150, VIEW.height); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#6d5233'; ctx.lineWidth = 3; ctx.stroke();
  const gauges = [
    { x: 430, label: 'AIRSPEED kt', value: plane.speed, max: 220 },
    { x: 565, label: 'ALTITUDE ft', value: plane.y * 3.281, max: 8000 },
    { x: 700, label: 'HEADING', value: ((plane.heading * 180 / Math.PI) + 360) % 360, max: 360 },
    { x: 835, label: 'VERT SPEED', value: clamp(plane.verticalSpeed, -2000, 2000) + 2000, max: 4000 },
  ];
  for (const gauge of gauges) drawGauge(ctx, gauge.x, 636, 58, gauge.label, gauge.value / gauge.max,
    gauge.label === 'ALTITUDE ft' ? String(Math.round(gauge.value)) : String(Math.round(
      gauge.label === 'VERT SPEED' ? gauge.value - 2000 : gauge.value)));
  // Master caution lamp, lit when stalled, damaged or low on fuel.
  const caution = plane.stalled || plane.damage > 40 || plane.fuel < 18;
  ctx.fillStyle = caution && (state.time % 1 < 0.72) ? '#ff3b30' : '#5c1f1a';
  roundRect(ctx, 596, 532, 96, 30, 6); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.font = '900 13px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('CAUTION', 644, 552);
  // Radio stack with lit frequency.
  ctx.fillStyle = '#10151c'; roundRect(ctx, 884, 560, 118, 128, 8); ctx.fill();
  ctx.strokeStyle = '#46525e'; ctx.stroke();
  ctx.fillStyle = '#7fe7dc'; ctx.font = '700 19px ui-monospace, monospace';
  ctx.fillText('118.70', 943, 594);
  ctx.fillStyle = '#ffd23e'; ctx.font = '700 14px ui-monospace, monospace';
  ctx.fillText('AURELIA TWR', 943, 622);
  ctx.fillStyle = '#9fb4c4'; ctx.font = '700 12px system-ui, sans-serif';
  ctx.fillText('WIND 235/14', 943, 648);
  // Throttle quadrant and stick.
  ctx.fillStyle = '#10151c'; roundRect(ctx, 318, 596, 54, 132, 10); ctx.fill();
  const leverY = 712 - plane.throttle * 102;
  ctx.strokeStyle = '#c9d4d8'; ctx.lineWidth = 7; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(345, 716); ctx.lineTo(345, leverY); ctx.stroke();
  ctx.beginPath(); ctx.arc(345, leverY, 15, 0, Math.PI * 2); ctx.fillStyle = '#d95f3d'; ctx.fill();
  ctx.fillStyle = '#eaf4ff'; ctx.font = '800 11px system-ui, sans-serif'; ctx.fillText('THR', 345, 748);
  const stickX = VIEW.width / 2 + plane.roll * 54, stickY = 742 - plane.pitch * 46;
  ctx.strokeStyle = '#22282f'; ctx.lineWidth = 13;
  ctx.beginPath(); ctx.moveTo(VIEW.width / 2, 800); ctx.lineTo(stickX, stickY); ctx.stroke();
  ctx.beginPath(); ctx.ellipse(stickX, stickY - 8, 17, 26, plane.roll * 0.5, 0, Math.PI * 2);
  ctx.fillStyle = '#3a2c1e'; ctx.fill();
  ctx.beginPath(); ctx.arc(stickX, stickY - 26, 6, 0, Math.PI * 2); ctx.fillStyle = '#ff3b30'; ctx.fill();
}

function drawGauge(ctx, x, y, radius, label, fraction, readout) {
  ctx.beginPath(); ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fillStyle = '#0d141d'; ctx.fill();
  ctx.strokeStyle = '#8d99a6'; ctx.lineWidth = 4; ctx.stroke();
  for (let i = 0; i <= 10; i += 1) {
    const a = Math.PI * 0.75 + (i / 10) * Math.PI * 1.5;
    ctx.strokeStyle = i > 8 ? '#ff6b5e' : '#dfeaf2'; ctx.lineWidth = i % 5 === 0 ? 3.4 : 1.8;
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(a) * (radius - 13), y + Math.sin(a) * (radius - 13));
    ctx.lineTo(x + Math.cos(a) * (radius - 5), y + Math.sin(a) * (radius - 5));
    ctx.stroke();
  }
  const needle = Math.PI * 0.75 + clamp(fraction, 0, 1) * Math.PI * 1.5;
  ctx.strokeStyle = '#ffd23e'; ctx.lineWidth = 4.4; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x, y);
  ctx.lineTo(x + Math.cos(needle) * (radius - 16), y + Math.sin(needle) * (radius - 16)); ctx.stroke();
  ctx.beginPath(); ctx.arc(x, y, 6, 0, Math.PI * 2); ctx.fillStyle = '#dfeaf2'; ctx.fill();
  ctx.fillStyle = '#9fb4c4'; ctx.font = '800 11px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText(label, x, y + radius + 17);
  ctx.fillStyle = '#ffffff'; ctx.font = '900 19px system-ui, sans-serif';
  ctx.fillText(readout, x, y + 34);
}

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
