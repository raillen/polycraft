import { MeshBasicMaterial } from 'three';
import { disposeBuildingGeometry, generateBuilding, getBuildingStatistics } from '../src/building/generate';
import { measurePerformance, summarizeDurations } from '../src/core/performance';
import { validateGeometryGroup } from '../src/core/validation';
import { copyPreset, presets } from '../src/model/presets';

const iterations = 10;
const material = new MeshBasicMaterial();
const reports = [];

try {
  for (const presetName of Object.keys(presets) as Array<keyof typeof presets>) {
    const parameters = copyPreset(presetName);
    const durations: number[] = [];
    let triangles = 0;
    let parts = 0;
    let valid = true;
    const warmup = generateBuilding(parameters, false, () => material);
    valid = validateGeometryGroup(warmup.buildingGroup).valid;
    disposeBuildingGeometry(warmup.buildingGroup, warmup.smokeGroup);
    for (let iteration = 0; iteration < iterations; iteration++) {
      const measurement = measurePerformance(() => generateBuilding(parameters, false, () => material));
      durations.push(measurement.durationMs);
      const statistics = getBuildingStatistics(measurement.result.buildingGroup);
      triangles = statistics.triangles;
      parts = statistics.parts;
      const validation = validateGeometryGroup(measurement.result.buildingGroup);
      valid = validation.valid && valid;
      disposeBuildingGeometry(measurement.result.buildingGroup, measurement.result.smokeGroup);
    }
    reports.push({ preset: presetName, iterations, triangles, parts, valid, durationMs: summarizeDurations(durations) });
  }
  process.stdout.write(`${JSON.stringify({ node: process.version, reports }, null, 2)}\n`);
} finally {
  material.dispose();
}
