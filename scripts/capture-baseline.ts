import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { MeshBasicMaterial } from 'three';
import { disposeBuildingGeometry, generateBuilding } from '../src/building/generate';
import { resolveAssetFamily } from '../src/core/asset-family';
import { diagnoseModel } from '../src/core/export-diagnostics';
import { computeGroupGeometryFingerprint } from '../src/core/geometry-fingerprint';
import type { GeometryFingerprint } from '../src/core/geometry-fingerprint';
import { measurePerformance, summarizeDurations } from '../src/core/performance';
import { validateGeometryGroup } from '../src/core/validation';
import { copyPreset, presets } from '../src/model/presets';
import type { PresetName } from '../src/model/presets';
import { parseStudioDocument, serializeRecipeDocument } from '../src/model/recipe-document';
import { createInitialState } from '../src/model/studio';

export interface PresetBaselineEntry {
  preset: PresetName;
  familyId: string;
  fingerprint: GeometryFingerprint;
  validationValid: boolean;
  validationIssues: number;
  diagnosticStatus: 'ok' | 'warning' | 'error';
  diagnosticCodes: string[];
  floatingParts: string[];
  articulationCount: number;
  recipeV1RoundtripValid: boolean;
}

export interface BaselineSnapshotV0 {
  baselinePhase: 'R0';
  presetCount: number;
  presets: Record<string, PresetBaselineEntry>;
}

const presetNames = Object.keys(presets) as PresetName[];
const timingIterations = 5;
const material = new MeshBasicMaterial();

const snapshotEntries: Record<string, PresetBaselineEntry> = {};
const performanceReports: Array<{
  preset: PresetName;
  familyId: string;
  triangles: number;
  meshes: number;
  minMs: number;
  meanMs: number;
  maxMs: number;
  p95Ms: number;
  diagnosticStatus: string;
  floatingParts: number;
}> = [];

try {
  for (const presetName of presetNames) {
    const parameters = copyPreset(presetName);
    const initialState = createInitialState(presetName);
    const serializedRecipe = serializeRecipeDocument(parameters, initialState.shader, {
      name: presetName,
      basePreset: presetName,
      seed: parameters.seed ?? null,
    });
    const parsedRecipe = parseStudioDocument(serializedRecipe);

    const warmup = generateBuilding(parameters, false, () => material);
    const family = resolveAssetFamily(parameters);
    const fingerprint = computeGroupGeometryFingerprint(warmup.buildingGroup);
    const validation = validateGeometryGroup(warmup.buildingGroup);
    const diagnostics = diagnoseModel(warmup.buildingGroup, {
      presetName,
      includeObjMetrics: false,
    });
    const floatingFinding = diagnostics.findings.find(
      (finding) => finding.code === 'layout.floating-parts',
    );
    disposeBuildingGeometry(warmup.buildingGroup, warmup.smokeGroup);

    const durations: number[] = [];
    for (let iteration = 0; iteration < timingIterations; iteration++) {
      const measurement = measurePerformance(() =>
        generateBuilding(parameters, false, () => material),
      );
      durations.push(measurement.durationMs);
      disposeBuildingGeometry(measurement.result.buildingGroup, measurement.result.smokeGroup);
    }

    const timing = summarizeDurations(durations);

    snapshotEntries[presetName] = {
      preset: presetName,
      familyId: family.id,
      fingerprint,
      validationValid: validation.valid,
      validationIssues: validation.issues.length,
      diagnosticStatus: diagnostics.status,
      diagnosticCodes: diagnostics.findings.map((finding) => finding.code).sort(),
      floatingParts: floatingFinding?.parts ? [...floatingFinding.parts] : [],
      articulationCount: diagnostics.metrics.articulationCount,
      recipeV1RoundtripValid: parsedRecipe.ok,
    };

    performanceReports.push({
      preset: presetName,
      familyId: family.id,
      triangles: fingerprint.triangles,
      meshes: fingerprint.meshes,
      minMs: Number(timing.minimum.toFixed(2)),
      meanMs: Number(timing.average.toFixed(2)),
      maxMs: Number(timing.maximum.toFixed(2)),
      p95Ms: Number(timing.percentile95.toFixed(2)),
      diagnosticStatus: diagnostics.status,
      floatingParts: floatingFinding?.parts?.length ?? 0,
    });
  }
} finally {
  material.dispose();
}

const snapshot: BaselineSnapshotV0 = {
  baselinePhase: 'R0',
  presetCount: presetNames.length,
  presets: snapshotEntries,
};

const outputPath = resolve('tests/fixtures/baseline-r0.json');
mkdirSync(dirname(outputPath), { recursive: true });
writeFileSync(outputPath, `${JSON.stringify(snapshot, null, 2)}\n`, 'utf8');

process.stdout.write(
  `${JSON.stringify(
    {
      node: process.version,
      platform: process.platform,
      arch: process.arch,
      iterations: timingIterations,
      outputPath,
      performanceReports,
    },
    null,
    2,
  )}\n`,
);
