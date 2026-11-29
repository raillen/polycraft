export const organicSurfaceKeys = ['fungalCap', 'fungalVelvet', 'fungalWeathered', 'fungalStem', 'fungalGill', 'fungalSpot'] as const;
export type OrganicSurface = typeof organicSurfaceKeys[number];

function hash(x: number, y: number, seed: number) {
  let h = Math.imul(x + seed, 374761393) ^ Math.imul(y + seed, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}
function smooth(t: number) { return t * t * (3 - 2 * t); }
function mix(a: number, b: number, t: number) { return a + (b - a) * t; }
function wrap(n: number, size: number) { return ((n % size) + size) % size; }
export function periodicNoise(u: number, v: number, cellsX: number, cellsY: number, seed: number) {
  const x = u * cellsX, y = v * cellsY;
  const ix = Math.floor(x), iy = Math.floor(y);
  const x0 = wrap(ix, cellsX), x1 = wrap(ix + 1, cellsX);
  const y0 = wrap(iy, cellsY), y1 = wrap(iy + 1, cellsY);
  return mix(mix(hash(x0, y0, seed), hash(x1, y0, seed), smooth(x - ix)),
    mix(hash(x0, y1, seed), hash(x1, y1, seed), smooth(x - ix)), smooth(y - iy));
}

export function sampleOrganicSurface(key: OrganicSurface, u: number, v: number) {
  const broad = periodicNoise(u, v, 5, 5, 51);
  const medium = periodicNoise(u, v, 24, 20, 73);
  const grain = periodicNoise(u, v, 120, 120, 91);
  const pores = Math.pow(periodicNoise(u, v, 90, 110, 122), 6);
  const fibers = periodicNoise(u, v, 80, 5, 201);
  const gills = 0.5 + 0.5 * Math.cos(Math.PI * 2 * (u * 24 + 0.30 * periodicNoise(u, v, 6, 3, 55)));
  const cracked = Math.pow(Math.max(0, 1 - Math.abs(medium - 0.5) * 8), 5);
  let albedo: number, relief: number;
  switch (key) {
    case 'fungalStem': albedo = 221 + 21 * broad + 12 * fibers - 14 * pores; relief = 0.45 + 0.24 * fibers + 0.12 * grain - 0.16 * pores; break;
    case 'fungalGill': albedo = 188 + 38 * gills + 17 * fibers; relief = 0.26 + 0.50 * gills + 0.08 * grain; break;
    case 'fungalSpot': albedo = 223 + 18 * medium - 20 * pores; relief = 0.44 + 0.22 * grain + 0.12 * medium - 0.18 * pores; break;
    case 'fungalVelvet': albedo = 192 + 31 * broad + 25 * grain; relief = 0.40 + 0.35 * grain + 0.10 * medium; break;
    case 'fungalWeathered': albedo = 190 + 40 * broad + 15 * medium - 34 * cracked; relief = 0.54 + 0.16 * medium + 0.10 * grain - 0.26 * cracked; break;
    default: albedo = 201 + 35 * broad + 14 * medium - 20 * pores; relief = 0.45 + 0.18 * medium + 0.12 * grain - 0.18 * pores;
  }
  return { albedo: Math.max(0, Math.min(255, Math.round(albedo))), height: Math.max(0, Math.min(255, Math.round(relief * 255))) };
}

export function createOrganicSurfacePixels(key: OrganicSurface, size: number) {
  const color = new Uint8ClampedArray(size * size * 4), height = new Uint8ClampedArray(color.length);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const sample = sampleOrganicSurface(key, x / size, y / size);
    const offset = (y * size + x) * 4;
    color.fill(sample.albedo, offset, offset + 3);
    height.fill(sample.height, offset, offset + 3);
    color[offset + 3] = height[offset + 3] = 255;
  }
  return { color, height };
}
