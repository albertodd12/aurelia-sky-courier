// Aurelia Sky Courier — tuning constants, palettes and the sortie script.
// One sortie = three legs flown back to back: ring run, cargo drop, landing.
// Fuel, damage and wind carry across legs, so every leg is a decision.

export const VIEW = { width: 1280, height: 800, fov: 860 };
export const WORLD = { size: 9000, seaLevel: 0, ceiling: 2600 };
export const PLANE = {
  stallSpeed: 62,        // knots: below this the wing stops flying
  cruiseSpeed: 148,      // knots at full throttle, level
  maxSpeed: 212,         // knots in a dive
  turnRate: 0.62,        // rad/s at full bank
  pitchRate: 0.55,       // rad/s
  fuelBurnPerMin: 3.4,   // percent of tank per minute at full throttle
  cargoTypes: ['mail sacks', 'medicine crate', 'lighthouse lamp'],
};
export const WIND = { baseKnots: 14, gustKnots: 9, shearAltitude: 900 };
export const GRADE_BANDS = [
  { grade: 'S', minScore: 5200, label: 'Sky courier legend' },
  { grade: 'A', minScore: 4200, label: 'Clean professional' },
  { grade: 'B', minScore: 3100, label: 'Steady island pilot' },
  { grade: 'C', minScore: 1900, label: 'Rough but delivered' },
  { grade: 'D', minScore: 0, label: 'Cargo mostly intact' },
];

// Time-of-day palettes: sky stops, sun, sea, haze. The storm leg reuses dusk
// with rain and lightning switched on in the renderer.
export const PALETTES = {
  golden: {
    sky: ['#2e6db4', '#7fb6dd', '#f6c177', '#ffe3ae'], sun: '#fff3c4', sunGlow: 'rgba(255,190,90,.55)',
    sea: ['#1d6f8e', '#2b93ad', '#57b8c4'], haze: 'rgba(246,193,119,.28)', cloud: 'rgba(255,244,224,.92)',
    cloudShade: 'rgba(214,150,110,.55)', ambient: 1.0,
  },
  noon: {
    sky: ['#2f7fd0', '#79c2ec', '#cdeef7', '#eefcff'], sun: '#ffffff', sunGlow: 'rgba(255,255,220,.45)',
    sea: ['#1668a0', '#1f8fbf', '#4fc3d9'], haze: 'rgba(205,238,247,.22)', cloud: 'rgba(255,255,255,.95)',
    cloudShade: 'rgba(150,190,220,.5)', ambient: 1.08,
  },
  dusk: {
    sky: ['#1d2a52', '#4a4a7d', '#b45a6d', '#f2a65a'], sun: '#ffd9a0', sunGlow: 'rgba(242,120,80,.5)',
    sea: ['#14355e', '#1d527a', '#2e7d99'], haze: 'rgba(180,90,109,.3)', cloud: 'rgba(240,200,190,.85)',
    cloudShade: 'rgba(90,70,110,.6)', ambient: 0.82,
  },
  storm: {
    sky: ['#141d2e', '#2c3a4f', '#54626f', '#8a8f8a'], sun: '#d8d8c8', sunGlow: 'rgba(200,205,190,.25)',
    sea: ['#10283e', '#1a4059', '#2a5d73'], haze: 'rgba(120,130,135,.38)', cloud: 'rgba(170,178,186,.9)',
    cloudShade: 'rgba(60,70,84,.7)', ambient: 0.66,
  },
};

export const SORTIE = [
  { leg: 'rings', title: 'LEG 1 · RING RUN', brief: 'Thread 8 sky rings over the bay', palette: 'golden' },
  { leg: 'cargo', title: 'LEG 2 · CARGO DROP', brief: 'Drop the medicine crate on the lighthouse pad', palette: 'dusk' },
  { leg: 'landing', title: 'LEG 3 · FINAL APPROACH', brief: 'Land on runway 27 before the fuel runs dry', palette: 'golden' },
];

export function gradeForScore(score) {
  return GRADE_BANDS.find((band) => score >= band.minScore) || GRADE_BANDS[GRADE_BANDS.length - 1];
}
export function clamp(value, lo, hi) { return Math.max(lo, Math.min(hi, value)); }
export function lerp(a, b, t) { return a + (b - a) * t; }
export function wrapAngle(a) { while (a > Math.PI) a -= Math.PI * 2; while (a < -Math.PI) a += Math.PI * 2; return a; }
export function seededRandom(seed) {
  let state = seed >>> 0 || 1;
  return () => { state = (state * 1664525 + 1013904223) >>> 0; return state / 4294967296; };
}
