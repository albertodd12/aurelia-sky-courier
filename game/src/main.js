// Aurelia Sky Courier — game loop, screens and deterministic shot states.
// ?shot=cover|cockpit|storm|landing freezes a composed frame for the
// entry screenshots; without it, the title screen flies an autopilot orbit.
import { VIEW, gradeForScore } from './config.js';
import { buildBirds, buildBoats, buildClouds, buildRingCourse } from './world.js';
import { createPlane, stepFlight, windAt } from './flight-model.js';
import { createMission, dropCargo, handleTouchdown, updateMission } from './missions.js';
import { drawWorld } from './renderer.js';
import { drawChaseAircraft, drawCockpit } from './aircraft.js';
import { drawEndScreen, drawHud, drawTitleScreen } from './hud-instruments.js';
import { FlightAudio } from './audio.js';
import { createInput } from './input.js';

const canvas = document.getElementById('sky');
const ctx = canvas.getContext('2d');
const input = createInput(canvas);
const audio = new FlightAudio();
const params = new URLSearchParams(location.search);
const shot = params.get('shot');

function createState() {
  const plane = createPlane();
  const state = {
    plane, rings: buildRingCourse(), clouds: buildClouds(), boats: buildBoats(),
    birds: buildBirds(), mission: createMission(), view: 'chase',
    palette: 'golden', weather: 'clear', score: 0, elapsed: 0, time: 0,
    screen: 'title', banner: null, bannerUntil: 0, won: false, endNote: '',
    grade: gradeForScore(0), stats: { rings: 0, cargo: 'not dropped', landing: 'not landed' },
    wind: windAt(plane, 0, 'clear'), stallWarnAt: 0,
  };
  state.mission.target = { x: state.rings[0].x, z: state.rings[0].z, label: 'RING 1' };
  return state;
}

let state = createState();
if (shot) composeShot(state, shot);

function composeShot(state, name) {
  const plane = state.plane;
  state.screen = 'flying';
  if (name === 'cover' || name === 'cockpit') {
    plane.x = -1420; plane.z = -320; plane.y = 395;
    plane.heading = Math.atan2(state.rings[0].x - plane.x, state.rings[0].z - plane.z);
    plane.roll = -0.30; plane.pitch = 0.05; plane.speed = 134; plane.throttle = 0.78;
    plane.fuel = 86; plane.damage = 0; plane.cargo = 100;
    plane.verticalSpeed = 620;
    state.score = 1240; state.elapsed = 74; state.time = 12.4;
    state.view = name === 'cockpit' ? 'cockpit' : 'chase';
    if (name === 'cockpit') { plane.x = -1280; plane.z = -140; plane.y = 380; plane.roll = 0.22; plane.heading = Math.atan2(state.rings[0].x - plane.x, state.rings[0].z - plane.z); }
  } else if (name === 'storm') {
    state.mission.legIndex = 1; state.mission.leg = 'cargo';
    state.mission.title = 'LEG 2 · CARGO DROP';
    state.mission.brief = 'Drop the medicine crate on the lighthouse pad';
    state.mission.progress = 'Crate away — wind 235° pushing it east';
    state.mission.ringIndex = 8;
    state.rings.forEach((ring) => { ring.passed = true; });
    state.stats.rings = 8;
    state.palette = 'storm'; state.weather = 'storm';
    plane.x = 1720; plane.z = -2820; plane.y = 520;
    plane.heading = Math.atan2(2400 - plane.x, -2300 - plane.z) + 0.16;
    plane.roll = 0.40; plane.pitch = -0.03; plane.speed = 121; plane.throttle = 0.84;
    plane.fuel = 23; plane.damage = 46; plane.cargo = 78;
    plane.verticalSpeed = -240;
    state.mission.cargoDropped = true;
    state.mission.fallingCrate = { x: 2080, y: 360, z: -2560, vx: 18, vz: 14, vy: -12 };
    for (let i = 0; i < 9; i += 1) {
      plane.smokeTrail.push({ x: plane.x - Math.sin(plane.heading) * i * 26,
        y: plane.y + i * 3, z: plane.z - Math.cos(plane.heading) * i * 26, age: i * 0.24 });
    }
    state.score = 3380; state.elapsed = 286; state.time = 14.65;
  } else if (name === 'landing') {
    state.mission.legIndex = 2; state.mission.leg = 'landing';
    state.mission.title = 'LEG 3 · FINAL APPROACH';
    state.mission.brief = 'Land on runway 27 before the fuel runs dry';
    state.mission.progress = 'Gear down · PAPI 2 white 2 red';
    state.mission.ringIndex = 8; state.mission.cargoDropped = true;
    state.rings.forEach((ring) => { ring.passed = true; });
    state.stats.rings = 8;
    plane.x = 1520; plane.z = -420; plane.y = 192;
    plane.heading = -Math.PI / 2 + 0.045;
    plane.roll = 0.07; plane.pitch = -0.055; plane.speed = 86; plane.throttle = 0.34;
    plane.fuel = 31; plane.damage = 8; plane.cargo = 92; plane.flaps = 1;
    plane.verticalSpeed = -430;
    state.score = 4380; state.elapsed = 412; state.time = 21.2;
  }
  state.wind = windAt(plane, state.time, state.weather);
  updateMission(state, 0);
  if (name === 'storm') state.mission.progress = 'Crate away — wind 235° pushing it east';
}

function startSortie() {
  state = createState();
  state.screen = 'flying';
  state.banner = 'LEG 1 — THREAD THE RINGS';
  state.bannerUntil = 4;
  audio.ensure();
}

function endSortie() {
  state.screen = 'end';
  state.grade = gradeForScore(state.score);
  if (state.won) audio.fanfare(); else audio.thud();
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!shot) update(dt);
  render();
  requestAnimationFrame(frame);
}

function update(dt) {
  state.time += dt;
  if (input.consume('enter')) {
    if (state.screen === 'title' || state.screen === 'end') startSortie();
  }
  if (input.consume('m')) audio.toggleMute();
  if (input.consume('c') && state.screen === 'flying') {
    state.view = state.view === 'chase' ? 'cockpit' : 'chase';
  }
  if (input.consume('p') && (state.screen === 'flying' || state.screen === 'paused')) {
    state.screen = state.screen === 'paused' ? 'flying' : 'paused';
  }
  if (state.screen === 'paused' || state.screen === 'end') return;

  const plane = state.plane;
  let controls;
  if (state.screen === 'title') {
    // Gentle autopilot orbit over the bay behind the title.
    const targetHeading = Math.atan2(0 - plane.x, 600 - plane.z);
    let diff = targetHeading - plane.heading;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    controls = { pitch: plane.y < 640 ? 0.35 : -0.1, roll: Math.max(-0.6, Math.min(0.6, diff * 1.4)),
      throttleDelta: plane.throttle < 0.72 ? 0.4 : 0, brake: false };
  } else {
    controls = input.controls();
    state.elapsed += dt;
    if (input.consume('x') && dropCargo(state)) audio.drop();
    if (input.consume('g')) plane.gearDown = !plane.gearDown;
    if (input.consume('v')) plane.flaps = plane.flaps ? 0 : 1;
  }
  state.wind = windAt(plane, state.time, state.weather);
  const event = stepFlight(plane, controls, dt, state.time, state.weather);
  for (const cloud of state.clouds) {
    cloud.x += cloud.drift * dt;
    if (cloud.x > 7000) cloud.x = -7000;
  }
  for (const boat of state.boats) {
    boat.x += Math.sin(boat.heading) * boat.speed * dt;
    boat.z += Math.cos(boat.heading) * boat.speed * dt;
  }
  for (const bird of state.birds) {
    bird.x += Math.sin(bird.heading) * 16 * dt;
    bird.z += Math.cos(bird.heading) * 16 * dt;
    if (Math.hypot(bird.x, bird.z) > 5200) bird.heading += Math.PI;
  }
  if (state.screen !== 'flying') return;
  if (state.banner && state.elapsed > state.bannerUntil) state.banner = null;
  if (plane.stalled && state.time - state.stallWarnAt > 0.9) {
    state.stallWarnAt = state.time; audio.stall();
  }
  const missionEvent = updateMission(state, dt);
  if (missionEvent === 'ring') audio.ring();
  if (missionEvent === 'leg') audio.leg();
  if (missionEvent === 'sortie-complete') { state.won = true; endSortie(); return; }
  if (event === 'touchdown') {
    if (handleTouchdown(state) === 'end') { endSortie(); return; }
    audio.thud();
  }
  if (plane.damage >= 100) {
    state.won = false;
    state.endNote = 'The airframe gave up over the bay.';
    endSortie(); return;
  }
  if (plane.fuel <= 0 && plane.onGround) {
    state.won = false;
    state.endNote = 'Out of fuel on the ground, short of home.';
    endSortie(); return;
  }
  audio.update(plane);
}

function render() {
  ctx.clearRect(0, 0, VIEW.width, VIEW.height);
  drawWorld(ctx, state);
  if (state.view === 'cockpit') drawCockpit(ctx, state);
  else drawChaseAircraft(ctx, state);
  drawHud(ctx, state);
  if (state.screen === 'title') drawTitleScreen(ctx, state);
  if (state.screen === 'end') drawEndScreen(ctx, state);
  if (state.screen === 'paused') {
    ctx.fillStyle = 'rgba(6,14,26,.55)'; ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    ctx.fillStyle = '#ffffff'; ctx.font = '900 52px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('PAUSED', VIEW.width / 2, VIEW.height / 2);
    ctx.font = '600 20px system-ui, sans-serif';
    ctx.fillText('Arrows/WASD fly · Shift/Ctrl throttle · X drop · C camera · G gear · V flaps',
      VIEW.width / 2, VIEW.height / 2 + 48);
  }
}

requestAnimationFrame(frame);
