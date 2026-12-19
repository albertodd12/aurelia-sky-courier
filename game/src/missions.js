// Mission logic: ring threading, parachute cargo drop, final landing.
// Each leg scores on its own; fuel, damage and cargo integrity carry over.
import { SORTIE, clamp } from './config.js';
import { LIGHTHOUSE, RUNWAY, terrainHeight } from './world.js';
import { applyDamage, judgeTouchdown } from './flight-model.js';

export function createMission() {
  return {
    legIndex: 0, leg: 'rings', title: SORTIE[0].title, brief: SORTIE[0].brief,
    progress: 'Rings 0/8', ringIndex: 0, cargoDropped: false, fallingCrate: null,
    target: null, legStartedAt: 0,
  };
}

function advanceLeg(state, note) {
  state.mission.legIndex += 1;
  const next = SORTIE[state.mission.legIndex];
  if (!next) return 'sortie-complete';
  state.mission.leg = next.leg;
  state.mission.title = next.title;
  state.mission.brief = next.brief;
  state.palette = next.palette;
  state.weather = next.leg === 'cargo' ? 'storm' : 'clear';
  state.banner = note;
  state.bannerUntil = state.elapsed + 4;
  return null;
}

// Returns an event string for sound/banner, or null. Mutates score/stats.
export function updateMission(state, dt) {
  const { mission, plane } = state;
  if (mission.leg === 'rings') {
    const ring = state.rings[mission.ringIndex];
    mission.target = ring ? { x: ring.x, z: ring.z, label: `RING ${mission.ringIndex + 1}` } : null;
    mission.progress = `Rings ${state.stats.rings}/8 · clean centre = bonus`;
    if (ring) {
      const dist = Math.hypot(plane.x - ring.x, plane.y - ring.y, plane.z - ring.z);
      if (dist < ring.radius * 0.92) {
        ring.passed = true;
        state.stats.rings += 1;
        const centreBonus = Math.round(clamp(1 - dist / ring.radius, 0, 1) * 260);
        state.score += 420 + centreBonus;
        mission.ringIndex += 1;
        if (mission.ringIndex >= state.rings.length) {
          return advanceLeg(state, 'RING RUN CLEAR — CARGO LEG NEXT') || 'leg';
        }
        return 'ring';
      }
    }
  }
  if (mission.leg === 'cargo') {
    mission.target = { x: LIGHTHOUSE.x, z: LIGHTHOUSE.z, label: 'LIGHTHOUSE PAD' };
    mission.progress = mission.cargoDropped ? 'Crate away — watch it land'
      : 'Press X over the pad · wind pushes the crate';
    if (mission.fallingCrate) {
      const crate = mission.fallingCrate;
      crate.vy = Math.max(crate.vy - 22 * dt, -13); // parachute terminal sink
      crate.x += (crate.vx + state.wind.x * 0.85) * dt;
      crate.z += (crate.vz + state.wind.z * 0.85) * dt;
      crate.y += crate.vy * dt;
      crate.vx *= Math.pow(0.25, dt); crate.vz *= Math.pow(0.25, dt);
      const ground = Math.max(0, terrainHeight(crate.x, crate.z));
      if (crate.y <= ground + 4) {
        const miss = Math.hypot(crate.x - LIGHTHOUSE.x, crate.z - LIGHTHOUSE.z);
        mission.fallingCrate = null;
        if (miss < LIGHTHOUSE.padRadius) {
          const points = Math.round(1500 - miss * 6);
          state.score += points;
          state.stats.cargo = `bullseye ${Math.round(miss)} m`;
          return advanceLeg(state, `CARGO DELIVERED +${points} — NOW LAND`) || 'leg';
        }
        applyDamage(plane, 10, 'cargo missed');
        state.stats.cargo = `missed by ${Math.round(miss)} m`;
        return advanceLeg(state, 'CARGO MISSED THE PAD — LAND ANYWAY') || 'leg';
      }
    }
  }
  if (mission.leg === 'landing') {
    mission.target = { x: RUNWAY.x, z: RUNWAY.z, label: 'RUNWAY 27' };
    mission.progress = 'Gear down · PAPI 2 white 2 red';
  }
  return null;
}

export function dropCargo(state) {
  const { mission, plane } = state;
  if (mission.leg !== 'cargo' || mission.cargoDropped) return false;
  mission.cargoDropped = true;
  mission.fallingCrate = {
    x: plane.x, y: plane.y - 8, z: plane.z,
    vx: Math.sin(plane.heading) * plane.speed * 0.514,
    vz: Math.cos(plane.heading) * plane.speed * 0.514, vy: -2,
  };
  return true;
}

// Touchdown anywhere: on the landing leg it ends the sortie with a grade;
// earlier it is a crash unless it is a gentle water/field arrival.
export function handleTouchdown(state) {
  const { plane, mission } = state;
  if (mission.leg === 'landing') {
    const verdict = judgeTouchdown(plane, RUNWAY);
    applyDamage(plane, verdict.damage, verdict.result);
    state.score += verdict.score + Math.round(plane.fuel) * 9 + Math.round(plane.cargo) * 6;
    state.stats.landing = verdict.note;
    state.won = verdict.result !== 'wreck' && plane.damage < 100;
    state.endNote = verdict.note;
    return 'end';
  }
  const sink = -plane.verticalSpeed;
  if (sink > 700 || plane.speed > 120) {
    applyDamage(plane, 70, 'crash');
    state.won = false;
    state.endNote = 'You put her into the hillside. The mail is confetti.';
    state.stats.landing = 'crashed';
    return 'end';
  }
  applyDamage(plane, 22, 'forced landing');
  plane.onGround = true;
  state.banner = 'FORCED LANDING — FULL THROTTLE TO TAKE OFF AGAIN';
  state.bannerUntil = state.elapsed + 5;
  return 'forced';
}
