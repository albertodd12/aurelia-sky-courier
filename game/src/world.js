// The Aurelia archipelago: island heightfield, runway, sky rings, towns.
// World units are metres; x east, z north, y up. Everything is seeded so a
// sortie (and every screenshot) is the same islands every time.
import { seededRandom } from './config.js';

export const ISLANDS = [
  { name: 'Port Aurelia', x: -150, z: 620, radius: 1500, peak: 330, hue: 0 },
  { name: 'Tern Rock', x: -2600, z: 1900, radius: 900, peak: 520, hue: 1 },
  { name: 'Salt Cay', x: 2800, z: 1500, radius: 1050, peak: 260, hue: 2 },
  { name: 'Widow Peak', x: 900, z: 3800, radius: 1250, peak: 760, hue: 1 },
  { name: 'Mango Shoal', x: -2100, z: -2100, radius: 950, peak: 210, hue: 2 },
  { name: 'Lighthouse Isle', x: 2400, z: -2300, radius: 800, peak: 300, hue: 0 },
  { name: 'Far Sable', x: -4200, z: -600, radius: 1100, peak: 430, hue: 1 },
  { name: 'East Verge', x: 4500, z: 300, radius: 1000, peak: 380, hue: 2 },
];

// Runway 27 on Port Aurelia: heading west (270 deg), threshold at east end.
export const RUNWAY = { x: 260, z: -420, heading: -Math.PI / 2, length: 980, width: 64, elevation: 46 };
export const LIGHTHOUSE = { x: 2400, z: -2300, padRadius: 130 };
export const TOWNS = [
  { x: -420, z: 180, houses: 46, name: 'Port Aurelia town' },
  { x: 2620, z: 1320, houses: 30, name: 'Salt Cay village' },
  { x: 2280, z: -2140, houses: 22, name: 'Lighthouse hamlet' },
  { x: -1980, z: -1960, houses: 26, name: 'Mango Shoal village' },
];

function ridgeNoise(x, z) {
  return Math.sin(x * 0.0016 + z * 0.0011) * 0.5
    + Math.sin(x * 0.0042 - z * 0.0031) * 0.3
    + Math.sin((x + z) * 0.009) * 0.2;
}

// Terrain height in metres; negative under the sea. The runway plateau is
// flattened so a landing is judged against a real, level strip.
export function terrainHeight(x, z) {
  let height = -26;
  for (const island of ISLANDS) {
    const dx = x - island.x, dz = z - island.z;
    const dist = Math.hypot(dx, dz) / island.radius;
    if (dist < 1.6) {
      const dome = Math.max(0, 1 - dist * dist);
      const rough = 1 + ridgeNoise(x, z) * 0.34 * dome;
      height = Math.max(height, island.peak * dome * dome * rough - 18);
    }
  }
  const along = (x - RUNWAY.x) * Math.sin(RUNWAY.heading) + (z - RUNWAY.z) * Math.cos(RUNWAY.heading);
  const across = (x - RUNWAY.x) * Math.cos(RUNWAY.heading) - (z - RUNWAY.z) * Math.sin(RUNWAY.heading);
  if (Math.abs(along) < RUNWAY.length * 0.72 && Math.abs(across) < 260) {
    const blend = Math.max(0, 1 - Math.abs(across) / 260) * Math.max(0, 1 - Math.abs(along) / (RUNWAY.length * 0.72));
    height = height * (1 - blend) + RUNWAY.elevation * blend;
  }
  return height;
}

export function terrainColour(height, slope, ambient) {
  // Sand, grass, forest, rock, snow — shaded by slope so relief reads at a glance.
  let rgb;
  if (height < 4) rgb = [232, 205, 150];
  else if (height < 90) rgb = [104, 176, 92];
  else if (height < 260) rgb = [58, 140, 78];
  else if (height < 470) rgb = [96, 116, 92];
  else if (height < 640) rgb = [128, 124, 118];
  else rgb = [238, 242, 246];
  const shade = Math.max(0.42, Math.min(1.18, (1.04 - slope * 0.55) * ambient));
  return `rgb(${rgb.map((c) => Math.round(Math.min(255, c * shade))).join(',')})`;
}

// Eight rings in a climbing S-curve over the bay, each facing the next.
export function buildRingCourse() {
  const rings = [];
  for (let i = 0; i < 8; i += 1) {
    const t = i / 7;
    rings.push({
      x: -650 + t * 3300,
      z: 380 + Math.sin(t * Math.PI * 1.6) * 1050 + t * 850,
      y: 470 + Math.sin(t * Math.PI) * 500 + i * 26,
      radius: 118 - i * 4,
      passed: false,
    });
  }
  for (let i = 0; i < rings.length; i += 1) {
    const next = rings[Math.min(i + 1, rings.length - 1)];
    rings[i].heading = Math.atan2(next.x - rings[i].x, next.z - rings[i].z);
  }
  return rings;
}

export function buildClouds(seed = 7) {
  const random = seededRandom(seed);
  const clouds = [];
  for (let i = 0; i < 90; i += 1) {
    clouds.push({
      x: (random() - 0.5) * 13000, z: (random() - 0.5) * 13000,
      y: 980 + random() * 900, scale: 260 + random() * 620, puffs: 4 + Math.floor(random() * 4),
      drift: 2 + random() * 5, seed: random() * 100,
    });
  }
  return clouds;
}

export function buildBoats(seed = 11) {
  const random = seededRandom(seed);
  return Array.from({ length: 14 }, () => ({
    x: (random() - 0.5) * 8000, z: (random() - 0.5) * 8000,
    heading: random() * Math.PI * 2, speed: 3 + random() * 5, sail: random() > 0.4,
  }));
}

export function buildBirds(seed = 13) {
  const random = seededRandom(seed);
  return Array.from({ length: 26 }, () => ({
    x: (random() - 0.5) * 6000, z: (random() - 0.5) * 6000,
    y: 300 + random() * 700, heading: random() * Math.PI * 2, phase: random() * 9,
  }));
}

export function distanceToRunwayThreshold(plane) {
  const tx = RUNWAY.x - Math.sin(RUNWAY.heading) * RUNWAY.length * 0.5;
  const tz = RUNWAY.z - Math.cos(RUNWAY.heading) * RUNWAY.length * 0.5;
  return Math.hypot(plane.x - tx, plane.z - tz);
}
