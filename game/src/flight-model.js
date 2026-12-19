// Flight model: throttle, pitch, banked turns, stall, wind, fuel, damage.
// Arcade-honest: speed is earned with throttle and altitude, turns cost
// speed, and flying slowly with the nose up drops a wing — discipline pays.
import { PLANE, WIND, WORLD, clamp, wrapAngle } from './config.js';
import { terrainHeight } from './world.js';

export function createPlane() {
  return {
    x: -1900, z: -300, y: 620, heading: Math.PI / 2.6, pitch: 0.02, roll: 0,
    speed: 118, throttle: 0.72, fuel: 100, damage: 0, cargo: 100,
    verticalSpeed: 0, stalled: false, onGround: false, gearDown: true, flaps: 0,
    propAngle: 0, smokeTrail: [],
  };
}

// controls: { pitch:-1..1, roll:-1..1, throttleDelta, brake }
export function stepFlight(plane, controls, dt, time, weather) {
  const wind = windAt(plane, time, weather);
  plane.roll += (controls.roll * 1.05 - plane.roll) * Math.min(1, dt * 3.2);
  plane.pitch = clamp(plane.pitch + controls.pitch * PLANE.pitchRate * dt, -0.62, 0.58);
  if (!controls.pitch) plane.pitch *= Math.pow(0.35, dt);
  plane.throttle = clamp(plane.throttle + controls.throttleDelta * dt, 0, 1);

  const turnAuthority = clamp(plane.speed / PLANE.cruiseSpeed, 0.35, 1.15);
  plane.heading = wrapAngle(plane.heading + Math.sin(plane.roll) * PLANE.turnRate * turnAuthority * dt);

  const thrust = plane.throttle * 30;
  const drag = 0.00105 * plane.speed * plane.speed * (1 + Math.abs(plane.roll) * 0.55 + plane.flaps * 0.5);
  const gravityAlongPath = -Math.sin(plane.pitch) * 21;
  plane.speed = clamp(plane.speed + (thrust - drag + gravityAlongPath - (controls.brake ? 14 : 0)) * dt, 0, PLANE.maxSpeed);

  plane.stalled = plane.speed < PLANE.stallSpeed + plane.flaps * -8 && !plane.onGround;
  const liftPitch = plane.stalled ? -0.34 : plane.pitch;
  const climb = Math.sin(liftPitch) * plane.speed * 0.514; // knots -> m/s along path
  plane.verticalSpeed = climb * 196.85; // feet per minute for the HUD
  const groundSpeed = Math.cos(liftPitch) * plane.speed * 0.514;
  plane.x += (Math.sin(plane.heading) * groundSpeed + wind.x) * dt;
  plane.z += (Math.cos(plane.heading) * groundSpeed + wind.z) * dt;
  plane.y = clamp(plane.y + climb * dt, 0, WORLD.ceiling);
  plane.propAngle += dt * (6 + plane.throttle * 46);

  if (plane.fuel > 0) plane.fuel = Math.max(0, plane.fuel - PLANE.fuelBurnPerMin / 60 * (0.25 + plane.throttle) * dt);
  else plane.throttle = Math.max(0, plane.throttle - dt * 0.4);

  const ground = Math.max(0, terrainHeight(plane.x, plane.z));
  plane.groundHeight = ground;
  plane.altitudeAboveGround = plane.y - ground;
  if (plane.y <= ground + 3 && !plane.onGround) return 'touchdown';
  if (plane.onGround) {
    plane.y = ground + 3;
    plane.speed = Math.max(0, plane.speed - dt * (controls.brake ? 26 : 9));
    if (plane.throttle > 0.85 && plane.speed > 78) { plane.onGround = false; plane.pitch = 0.16; }
  }
  if (plane.damage > 55 && Math.random() < dt * 22) {
    plane.smokeTrail.push({ x: plane.x, y: plane.y, z: plane.z, age: 0 });
  }
  plane.smokeTrail = plane.smokeTrail.filter((puff) => (puff.age += dt) < 2.6);
  return null;
}

export function windAt(plane, time, weather) {
  const gust = Math.sin(time * 0.7 + plane.y * 0.004) * WIND.gustKnots * (weather === 'storm' ? 2.1 : 1);
  const knots = Math.max(8, WIND.baseKnots + gust);
  const shear = clamp(plane.y / WIND.shearAltitude, 0.4, 1.5);
  const from = 2.35; // wind FROM the south-west, so runway 27 has a crosswind
  return {
    x: -Math.sin(from) * knots * shear * 0.514,
    z: -Math.cos(from) * knots * shear * 0.514,
    knots: Math.round(knots), fromDegrees: 235,
  };
}

// Judge a touchdown: sink rate, speed, alignment and strip position decide
// whether it is a greaser, a firm arrival, a bounce or a wreck.
export function judgeTouchdown(plane, runway) {
  const along = (plane.x - runway.x) * Math.sin(runway.heading) + (plane.z - runway.z) * Math.cos(runway.heading);
  const across = (plane.x - runway.x) * Math.cos(runway.heading) - (plane.z - runway.z) * Math.sin(runway.heading);
  const headingError = Math.abs(wrapAngle(plane.heading - runway.heading)) * 180 / Math.PI;
  const onStrip = Math.abs(along) < runway.length / 2 && Math.abs(across) < runway.width / 2;
  const sink = -plane.verticalSpeed;
  if (!onStrip) return { result: 'off-strip', damage: 34, score: 120, note: 'Off the strip — the cargo felt that' };
  if (sink > 950 || plane.speed > 128 || headingError > 26) {
    return { result: 'wreck', damage: 62, score: 60, note: 'Hard arrival: gear folded, crate split' };
  }
  if (sink > 520 || plane.speed > 108) return { result: 'firm', damage: 14, score: 620, note: 'Firm touchdown, dust everywhere' };
  if (sink > 260) return { result: 'good', damage: 3, score: 1050, note: 'Good landing on the numbers' };
  return { result: 'greaser', damage: 0, score: 1500, note: 'Greaser! Barely a chirp from the tyres' };
}

export function applyDamage(plane, amount, cause) {
  plane.damage = clamp(plane.damage + amount, 0, 100);
  plane.cargo = clamp(plane.cargo - amount * 0.8, 0, 100);
  return cause;
}
