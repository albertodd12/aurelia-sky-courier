// Renderer: own perspective projection over a heightfield archipelago.
// Sky, sun, sea glitter, shaded terrain mesh, runway with PAPI lights,
// glowing sky rings, lighthouse, towns, boats, birds and drifting clouds.
import { PALETTES, VIEW, clamp } from './config.js';
import { ISLANDS, LIGHTHOUSE, RUNWAY, TOWNS, terrainColour, terrainHeight } from './world.js';

export function createCamera(plane, view) {
  const back = view === 'cockpit' ? 0 : 42;
  const lift = view === 'cockpit' ? 2.2 : 12;
  return {
    x: plane.x - Math.sin(plane.heading) * back,
    y: plane.y + lift,
    z: plane.z - Math.cos(plane.heading) * back,
    heading: plane.heading, pitch: plane.pitch * (view === 'cockpit' ? 0.92 : 0.55) - 0.045,
    roll: plane.roll * (view === 'cockpit' ? 0.85 : 0.42),
  };
}

// Project a world point; returns null behind the camera.
export function project(camera, x, y, z) {
  const dx = x - camera.x, dy = y - camera.y, dz = z - camera.z;
  const sinH = Math.sin(camera.heading), cosH = Math.cos(camera.heading);
  const right = dx * cosH - dz * sinH;
  const forward0 = dx * sinH + dz * cosH;
  const sinP = Math.sin(camera.pitch), cosP = Math.cos(camera.pitch);
  const up = dy * cosP - forward0 * sinP;
  const forward = dy * sinP + forward0 * cosP;
  if (forward < 6) return null;
  let sx = (right / forward) * VIEW.fov;
  let sy = -(up / forward) * VIEW.fov;
  const cosR = Math.cos(-camera.roll), sinR = Math.sin(-camera.roll);
  const rx = sx * cosR - sy * sinR, ry = sx * sinR + sy * cosR;
  return { x: VIEW.width / 2 + rx, y: VIEW.height / 2 + ry, depth: forward, scale: VIEW.fov / forward };
}

function polygon(ctx, points, fill) {
  if (points.some((p) => !p)) return;
  ctx.beginPath();
  ctx.moveTo(points[0].x, points[0].y);
  for (let i = 1; i < points.length; i += 1) ctx.lineTo(points[i].x, points[i].y);
  ctx.closePath(); ctx.fillStyle = fill; ctx.fill();
}

export function drawWorld(ctx, state) {
  const palette = PALETTES[state.palette];
  const camera = createCamera(state.plane, state.view);
  drawSky(ctx, state, palette, camera);
  drawSea(ctx, state, palette, camera);
  drawTerrain(ctx, state, palette, camera);
  drawRunway(ctx, state, camera);
  drawTownsAndLighthouse(ctx, state, camera);
  drawBoatsAndBirds(ctx, state, camera);
  drawRings(ctx, state, camera);
  drawCargoAndSmoke(ctx, state, camera);
  drawClouds(ctx, state, palette, camera);
  if (state.weather === 'storm') drawRainAndLightning(ctx, state);
  return camera;
}

function drawSky(ctx, state, palette, camera) {
  const gradient = ctx.createLinearGradient(0, 0, 0, VIEW.height * 0.72);
  palette.sky.forEach((colour, i) => gradient.addColorStop(i / (palette.sky.length - 1), colour));
  ctx.fillStyle = gradient; ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  // Sun placed by heading so it swings across the canopy as you turn.
  const sunAzimuth = 1.35, sunElevation = state.palette === 'dusk' ? 0.10 : 0.17;
  const sun = project(camera,
    camera.x + Math.sin(sunAzimuth) * 9000, camera.y + Math.tan(sunElevation) * 9000,
    camera.z + Math.cos(sunAzimuth) * 9000);
  if (sun) {
    const glow = ctx.createRadialGradient(sun.x, sun.y, 8, sun.x, sun.y, 340);
    glow.addColorStop(0, palette.sunGlow); glow.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = glow; ctx.fillRect(sun.x - 340, sun.y - 340, 680, 680);
    ctx.beginPath(); ctx.arc(sun.x, sun.y, 34, 0, Math.PI * 2);
    ctx.fillStyle = palette.sun; ctx.fill();
  }
  // Distant island silhouettes on the horizon for depth.
  ctx.fillStyle = palette.haze;
  for (const island of ISLANDS) {
    const p = project(camera, island.x, island.peak * 0.55, island.z);
    if (!p || p.depth < 2600) continue;
    const w = island.radius * p.scale * 1.7, h = island.peak * p.scale * 0.8;
    ctx.beginPath();
    ctx.moveTo(p.x - w / 2, p.y + h / 2);
    ctx.quadraticCurveTo(p.x - w * 0.18, p.y - h / 2, p.x, p.y - h * 0.42);
    ctx.quadraticCurveTo(p.x + w * 0.22, p.y - h * 0.3, p.x + w / 2, p.y + h / 2);
    ctx.closePath(); ctx.fill();
  }
}

function drawSea(ctx, state, palette, camera) {
  const horizon = project(camera, camera.x + Math.sin(camera.heading) * 9000, 0,
    camera.z + Math.cos(camera.heading) * 9000);
  const horizonY = horizon ? horizon.y : VIEW.height * 0.52;
  const gradient = ctx.createLinearGradient(0, horizonY, 0, VIEW.height);
  palette.sea.forEach((colour, i) => gradient.addColorStop(i / (palette.sea.length - 1), colour));
  ctx.fillStyle = gradient; ctx.fillRect(0, Math.max(0, horizonY), VIEW.width, VIEW.height);
  // Sun glitter path: short bright dashes jittered by a seeded pattern.
  ctx.strokeStyle = 'rgba(255,226,160,.5)'; ctx.lineWidth = 2;
  for (let i = 0; i < 70; i += 1) {
    const depth = 240 + i * 95;
    const spread = Math.sin(i * 37.7) * depth * 0.16;
    const p = project(camera,
      camera.x + Math.sin(camera.heading + 0.5) * depth + spread, 1,
      camera.z + Math.cos(camera.heading + 0.5) * depth);
    if (!p) continue;
    const len = clamp(90 * p.scale, 4, 70);
    ctx.globalAlpha = clamp(1.4 - depth / 5200, 0.08, 0.75);
    ctx.beginPath(); ctx.moveTo(p.x - len / 2, p.y); ctx.lineTo(p.x + len / 2, p.y); ctx.stroke();
  }
  ctx.globalAlpha = 1;
  // Wave texture: perspective rows of short dashes scrolling with the plane.
  ctx.strokeStyle = 'rgba(255,255,255,.20)'; ctx.lineWidth = 1.6;
  for (let row = 0; row < 26; row += 1) {
    const t = row / 26;
    const y = horizonY + 14 + t * t * (VIEW.height - horizonY);
    if (y > VIEW.height) break;
    const spacing = 46 + t * 150;
    const shift = ((state.plane.x * 0.7 + state.plane.z + row * 137) % spacing + spacing) % spacing;
    ctx.globalAlpha = 0.10 + t * 0.30;
    ctx.beginPath();
    for (let x = -spacing + shift; x < VIEW.width; x += spacing) {
      ctx.moveTo(x, y); ctx.lineTo(x + spacing * 0.42, y);
    }
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

function drawTerrain(ctx, state, palette, camera) {
  const step = 150, extent = 3450;
  const cx = Math.round(state.plane.x / step) * step;
  const cz = Math.round(state.plane.z / step) * step;
  const quads = [];
  for (let gx = -extent; gx < extent; gx += step) {
    for (let gz = -extent; gz < extent; gz += step) {
      const x = cx + gx, z = cz + gz;
      const corners = [[x, z], [x + step, z], [x + step, z + step], [x, z + step]];
      const heights = corners.map(([px, pz]) => terrainHeight(px, pz));
      const avg = heights.reduce((a, b) => a + b, 0) / 4;
      if (avg < -6) continue; // open sea already painted
      const points = corners.map(([px, pz], i) => project(camera, px, Math.max(heights[i], -2), pz));
      if (points.some((p) => !p)) continue;
      if (points.every((p) => p.x < -80 || p.x > VIEW.width + 80 || p.y < -80 || p.y > VIEW.height + 80)) continue;
      const slope = (Math.max(...heights) - Math.min(...heights)) / step;
      quads.push({ points, depth: points.reduce((a, p) => a + p.depth, 0) / 4, avg, slope });
    }
  }
  quads.sort((a, b) => b.depth - a.depth);
  for (const quad of quads) {
    let fill = terrainColour(quad.avg, quad.slope, palette.ambient);
    if (quad.avg < 7) fill = 'rgba(238,214,160,.92)'; // wet sand fringe
    polygon(ctx, quad.points, fill);
    if (quad.depth > 2400) { // aerial haze on far ground
      polygon(ctx, quad.points, palette.haze);
    }
  }
}

function runwayPoint(along, across, lift = 0) {
  const sin = Math.sin(RUNWAY.heading), cos = Math.cos(RUNWAY.heading);
  return [RUNWAY.x + sin * along + cos * across, RUNWAY.elevation + lift, RUNWAY.z + cos * along - sin * across];
}

function drawRunway(ctx, state, camera) {
  const half = RUNWAY.length / 2, w = RUNWAY.width / 2;
  const strip = [[-half, -w], [half, -w], [half, w], [-half, w]]
    .map(([a, c]) => project(camera, ...runwayPoint(a, c, 1.2)));
  polygon(ctx, strip, '#333a42');
  // Threshold piano keys, centreline dashes, edge lights, big 27 numerals.
  for (let i = -3; i <= 3; i += 1) {
    polygon(ctx, [[-half + 12, i * 8 - 2.4], [-half + 92, i * 8 - 2.4], [-half + 92, i * 8 + 2.4], [-half + 12, i * 8 + 2.4]]
      .map(([a, c]) => project(camera, ...runwayPoint(a, c, 1.8))), '#f4f7f9');
  }
  for (let a = -half + 150; a < half - 60; a += 92) {
    polygon(ctx, [[a, -2.2], [a + 46, -2.2], [a + 46, 2.2], [a, 2.2]]
      .map(([aa, c]) => project(camera, ...runwayPoint(aa, c, 1.8))), '#f4f7f9');
  }
  const numbers = project(camera, ...runwayPoint(-half + 190, 0, 2));
  if (numbers && numbers.depth < 3200) {
    ctx.save(); ctx.translate(numbers.x, numbers.y);
    ctx.rotate(-(state.plane.heading - RUNWAY.heading));
    ctx.font = `900 ${clamp(42 * numbers.scale, 9, 54)}px system-ui, sans-serif`;
    ctx.textAlign = 'center'; ctx.fillStyle = 'rgba(244,247,249,.92)';
    ctx.fillText('27', 0, 0); ctx.restore();
  }
  for (let a = -half; a <= half; a += 82) {
    for (const side of [-w - 7, w + 7]) {
      const p = project(camera, ...runwayPoint(a, side, 3));
      if (!p) continue;
      ctx.beginPath(); ctx.arc(p.x, p.y, clamp(3.4 * p.scale, 1.2, 5), 0, Math.PI * 2);
      ctx.fillStyle = '#ffe9a8'; ctx.fill();
    }
  }
  // PAPI: two white, two red when on the glidepath; all red = too low.
  const glideError = (state.plane.y - RUNWAY.elevation) - Math.max(0, -((state.plane.x - RUNWAY.x) * Math.sin(RUNWAY.heading)
    + (state.plane.z - RUNWAY.z) * Math.cos(RUNWAY.heading))) * 0.052;
  for (let i = 0; i < 4; i += 1) {
    const p = project(camera, ...runwayPoint(-half + 130, -w - 26 - i * 15, 4));
    if (!p) continue;
    const white = glideError > (i - 1.5) * 26;
    ctx.beginPath(); ctx.arc(p.x, p.y, clamp(6 * p.scale, 2, 9), 0, Math.PI * 2);
    ctx.fillStyle = white ? '#ffffff' : '#ff3b30'; ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,.45)'; ctx.stroke();
  }
  // Approach light gantry flashing toward the threshold.
  for (let i = 1; i <= 6; i += 1) {
    const p = project(camera, ...runwayPoint(-half - i * 72, 0, 5));
    if (!p) continue;
    const flash = (state.time * 2.4 - i * 0.16) % 1 < 0.22;
    ctx.beginPath(); ctx.arc(p.x, p.y, clamp((flash ? 7 : 3.6) * p.scale, 1.4, 10), 0, Math.PI * 2);
    ctx.fillStyle = flash ? '#ffffff' : '#ffd98a'; ctx.fill();
  }
}

function drawTownsAndLighthouse(ctx, state, camera) {
  const dusk = state.palette === 'dusk' || state.palette === 'storm';
  for (const town of TOWNS) {
    for (let i = 0; i < town.houses; i += 1) {
      const angle = i * 2.39996, radius = 26 + (i % 9) * 34;
      const x = town.x + Math.cos(angle) * radius, z = town.z + Math.sin(angle) * radius * 0.8;
      const ground = terrainHeight(x, z);
      if (ground < 2) continue;
      const base = project(camera, x, ground, z);
      const top = project(camera, x, ground + 17 + (i % 4) * 6, z);
      if (!base || !top || base.depth > 4200) continue;
      const w = clamp(15 * base.scale, 1.5, 26);
      ctx.fillStyle = ['#e8dcc8', '#d9b48f', '#c9d4d8', '#e3c1a8'][i % 4];
      ctx.fillRect(base.x - w / 2, top.y, w, base.y - top.y);
      ctx.beginPath();
      ctx.moveTo(base.x - w * 0.62, top.y); ctx.lineTo(base.x, top.y - w * 0.42); ctx.lineTo(base.x + w * 0.62, top.y);
      ctx.closePath(); ctx.fillStyle = i % 3 ? '#a34a3a' : '#6d7f8c'; ctx.fill();
      if (dusk) { ctx.fillStyle = '#ffd98a'; ctx.fillRect(base.x - 1.5, top.y + 4, 3, 4); }
    }
  }
  // Lighthouse: striped tower, rotating beam, cargo pad ring on the grass.
  const ground = terrainHeight(LIGHTHOUSE.x, LIGHTHOUSE.z);
  const base = project(camera, LIGHTHOUSE.x, ground, LIGHTHOUSE.z);
  const top = project(camera, LIGHTHOUSE.x, ground + 118, LIGHTHOUSE.z);
  if (base && top && base.depth < 7000) {
    const w = clamp(17 * base.scale, 3, 34);
    for (let i = 0; i < 5; i += 1) {
      const y0 = base.y + (top.y - base.y) * (i / 5), y1 = base.y + (top.y - base.y) * ((i + 1) / 5);
      ctx.fillStyle = i % 2 ? '#f2f2ee' : '#c73e36';
      ctx.fillRect(base.x - w / 2 + i * w * 0.05, y1, w - i * w * 0.1, y0 - y1);
    }
    ctx.fillStyle = '#26313d'; ctx.fillRect(top.x - w * 0.42, top.y - w * 0.5, w * 0.84, w * 0.5);
    const beamAngle = state.time * 0.55;
    const beamEnd = project(camera, LIGHTHOUSE.x + Math.sin(beamAngle) * 1500, ground + 108,
      LIGHTHOUSE.z + Math.cos(beamAngle) * 1500);
    if (beamEnd && dusk) {
      const grad = ctx.createLinearGradient(top.x, top.y, beamEnd.x, beamEnd.y);
      grad.addColorStop(0, 'rgba(255,240,180,.55)'); grad.addColorStop(1, 'rgba(255,240,180,0)');
      ctx.strokeStyle = grad; ctx.lineWidth = clamp(7 * base.scale, 1.5, 12);
      ctx.beginPath(); ctx.moveTo(top.x, top.y - 4); ctx.lineTo(beamEnd.x, beamEnd.y); ctx.stroke();
    }
    ctx.beginPath(); ctx.arc(top.x, top.y - 4, clamp(6 * base.scale, 2, 9), 0, Math.PI * 2);
    ctx.fillStyle = '#fff2b0'; ctx.fill();
  }
  // Cargo pad: painted ring + cross, pulses while it is the active target.
  const padActive = state.mission.leg === 'cargo' && !state.mission.cargoDropped;
  ctx.lineWidth = 4;
  for (const [radius, colour] of [[LIGHTHOUSE.padRadius, padActive ? '#ffd23e' : 'rgba(255,255,255,.75)'],
    [LIGHTHOUSE.padRadius * 0.55, 'rgba(255,255,255,.8)']]) {
    ctx.beginPath();
    for (let i = 0; i <= 40; i += 1) {
      const a = (i / 40) * Math.PI * 2;
      const p = project(camera, LIGHTHOUSE.x + Math.cos(a) * radius,
        terrainHeight(LIGHTHOUSE.x + Math.cos(a) * radius, LIGHTHOUSE.z + Math.sin(a) * radius) + 3,
        LIGHTHOUSE.z + Math.sin(a) * radius);
      if (!p) continue;
      if (i === 0) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y);
    }
    ctx.strokeStyle = colour; ctx.stroke();
  }
}

function drawBoatsAndBirds(ctx, state, camera) {
  for (const boat of state.boats) {
    const p = project(camera, boat.x, 2, boat.z);
    if (!p || p.depth > 5200) continue;
    const s = clamp(26 * p.scale, 2, 30);
    ctx.fillStyle = '#5a3d2b';
    ctx.beginPath(); ctx.moveTo(p.x - s, p.y); ctx.lineTo(p.x + s, p.y); ctx.lineTo(p.x + s * 0.6, p.y + s * 0.32);
    ctx.lineTo(p.x - s * 0.6, p.y + s * 0.32); ctx.closePath(); ctx.fill();
    if (boat.sail) {
      ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x, p.y - s * 1.7); ctx.lineTo(p.x + s * 0.85, p.y);
      ctx.closePath(); ctx.fillStyle = 'rgba(252,250,240,.95)'; ctx.fill();
    }
    ctx.strokeStyle = 'rgba(255,255,255,.45)'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(p.x - s * 2.4, p.y + s * 0.4); ctx.lineTo(p.x - s * 0.7, p.y + s * 0.36); ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(30,42,56,.85)'; ctx.lineWidth = 2;
  for (const bird of state.birds) {
    const p = project(camera, bird.x, bird.y + Math.sin(state.time * 2 + bird.phase) * 9, bird.z);
    if (!p || p.depth > 2600) continue;
    const s = clamp(9 * p.scale, 2, 13), flap = Math.sin(state.time * 9 + bird.phase) * s * 0.55;
    ctx.beginPath();
    ctx.moveTo(p.x - s, p.y - flap); ctx.quadraticCurveTo(p.x, p.y + s * 0.3, p.x + s, p.y - flap);
    ctx.stroke();
  }
}

function drawRings(ctx, state, camera) {
  if (state.mission.leg !== 'rings') return;
  state.rings.forEach((ring, index) => {
    const active = state.mission.leg === 'rings' && index === state.mission.ringIndex;
    const next = state.mission.leg === 'rings' && index === state.mission.ringIndex + 1;
    const points = [];
    for (let i = 0; i <= 44; i += 1) {
      const a = (i / 44) * Math.PI * 2;
      const right = Math.cos(a) * ring.radius, up = Math.sin(a) * ring.radius;
      points.push(project(camera,
        ring.x + Math.cos(ring.heading) * right, ring.y + up,
        ring.z - Math.sin(ring.heading) * right));
    }
    if (points.some((p) => !p)) return;
    const depth = points[0].depth;
    if (depth > 6800) return;
    const colour = ring.passed ? 'rgba(120,230,160,.5)' : active ? '#ffd23e' : next ? '#7fe7dc' : 'rgba(190,220,235,.55)';
    ctx.lineJoin = 'round';
    for (const [width, alpha] of [[clamp(15 * points[0].scale, 2, 17), 0.22], [clamp(6.5 * points[0].scale, 1.4, 8), 1]]) {
      ctx.beginPath();
      points.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
      ctx.strokeStyle = colour; ctx.globalAlpha = alpha; ctx.lineWidth = width; ctx.stroke();
    }
    ctx.globalAlpha = 1;
    // Chevron markers so the ring reads as a gate, not a halo.
    for (let i = 0; i < 4; i += 1) {
      const p = points[i * 11];
      ctx.beginPath(); ctx.arc(p.x, p.y, clamp(7 * p.scale, 1.6, 8), 0, Math.PI * 2);
      ctx.fillStyle = colour; ctx.fill();
    }
  });
}

function drawCargoAndSmoke(ctx, state, camera) {
  for (const puff of state.plane.smokeTrail) {
    const p = project(camera, puff.x, puff.y, puff.z);
    if (!p) continue;
    ctx.beginPath(); ctx.arc(p.x, p.y, clamp((8 + puff.age * 22) * p.scale, 2, 34), 0, Math.PI * 2);
    ctx.fillStyle = `rgba(70,72,78,${0.34 - puff.age * 0.11})`; ctx.fill();
  }
  const crate = state.mission.fallingCrate;
  if (crate) {
    const p = project(camera, crate.x, crate.y, crate.z);
    if (p) {
      const s = clamp(20 * p.scale, 3, 30);
      ctx.fillStyle = '#b07a3f'; ctx.fillRect(p.x - s / 2, p.y - s / 2, s, s);
      ctx.strokeStyle = '#6d4a22'; ctx.strokeRect(p.x - s / 2, p.y - s / 2, s, s);
      ctx.beginPath(); ctx.arc(p.x, p.y - s * 1.15, s * 0.95, Math.PI, 0);
      ctx.fillStyle = 'rgba(240,120,70,.92)'; ctx.fill();
    }
  }
}

function drawClouds(ctx, state, palette, camera) {
  const sorted = [...state.clouds].sort((a, b) =>
    Math.hypot(b.x - camera.x, b.z - camera.z) - Math.hypot(a.x - camera.x, a.z - camera.z));
  for (const cloud of sorted) {
    const p = project(camera, cloud.x, cloud.y, cloud.z);
    if (!p || p.depth < 160 || p.depth > 9500) continue;
    const w = cloud.scale * p.scale;
    if (w < 14) continue;
    for (let i = 0; i < cloud.puffs; i += 1) {
      const offset = (i / (cloud.puffs - 1) - 0.5) * w * 0.95;
      const puffY = p.y + Math.sin(cloud.seed + i * 1.7) * w * 0.07 - (1 - Math.abs(i / (cloud.puffs - 1) - 0.5) * 2) * w * 0.10;
      const radius = w * (0.24 - Math.abs(i / (cloud.puffs - 1) - 0.5) * 0.13);
      const grad = ctx.createRadialGradient(p.x + offset, puffY - radius * 0.35, radius * 0.1,
        p.x + offset, puffY, radius);
      grad.addColorStop(0, palette.cloud); grad.addColorStop(0.72, palette.cloudShade); grad.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.globalAlpha = clamp(1.25 - p.depth / 8000, 0.25, 0.92);
      ctx.beginPath(); ctx.ellipse(p.x + offset, puffY, radius * 1.15, radius * 0.78, 0, 0, Math.PI * 2);
      ctx.fillStyle = grad; ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
}

function drawRainAndLightning(ctx, state) {
  ctx.strokeStyle = 'rgba(210,228,245,.42)'; ctx.lineWidth = 1.4;
  ctx.beginPath();
  for (let i = 0; i < 150; i += 1) {
    const x = ((i * 173 + state.time * 620) % (VIEW.width + 120)) - 60;
    const y = ((i * 271 + state.time * 1450) % VIEW.height);
    ctx.moveTo(x, y); ctx.lineTo(x - 9, y + 30);
  }
  ctx.stroke();
  if ((state.time % 7.3) < 0.09) { ctx.fillStyle = 'rgba(235,242,255,.34)'; ctx.fillRect(0, 0, VIEW.width, VIEW.height); }
}
