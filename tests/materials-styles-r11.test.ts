import assert from 'node:assert/strict';
import test from 'node:test';
import * as Three from 'three';
import { generateBuilding, disposeBuildingGeometry } from '../src/building/generate';
import { createAgentStudio } from '../src/core/agent-api';
import { computeGroupGeometryFingerprint } from '../src/core/geometry-fingerprint';
import type {
  ExportFormatFidelityReport,
  ExportTargetFormat,
  MaterialFidelityManifest,
} from '../src/core/material-manifest';
import type { BuildingParameters } from '../src/model/parameters';

const SAMPLE_PNG_DATA_URL =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+ip1sAAAAASUVORK5CYII=';

function fingerprintParameters(parameters: BuildingParameters): string {
  const generated = generateBuilding(parameters, false, () => new Three.MeshBasicMaterial());
  try {
    generated.buildingGroup.updateMatrixWorld(true);
    return computeGroupGeometryFingerprint(generated.buildingGroup).hash;
  } finally {
    disposeBuildingGeometry(generated.buildingGroup, generated.smokeGroup);
  }
}

test('R11: materials.manifest and export.fidelity report semantic slots, weathering inheritance, custom materials, and explicit losses', () => {
  const studio = createAgentStudio('terraceHouse');

  // Set authorial custom texture on wall and weathering overrides.
  assert.equal(
    studio.runCommand('materials.custom.set', {
      slot: 'wall',
      override: { name: 'Reboco Autoral', color: '#d8cbb8', roughness: 0.72, mapDataUrl: SAMPLE_PNG_DATA_URL },
    }).ok,
    true,
  );
  assert.equal(
    studio.runCommand('architecture.set', {
      options: {
        facadeWear: 'strong',
        facadeWearIntensity: 1.25,
        facadeMossAmount: 0.5,
        doorWear: 'clean',
        windowWear: 'inherit',
      },
    }).ok,
    true,
  );

  const manifestResponse = studio.runCommand('materials.manifest');
  assert.equal(manifestResponse.ok, true);
  const manifest = manifestResponse.result as MaterialFidelityManifest;

  assert.equal(manifest.schemaVersion, 1);
  assert.equal(manifest.familyId, 'rectangularBuilding');
  assert.equal(manifest.customSlotCount, 1);
  assert.equal(manifest.weathering.altersCollisionGeometry, false);
  assert.equal(manifest.weathering.facade.level, 'strong');
  assert.equal(manifest.weathering.door.level, 'clean');
  assert.equal(manifest.weathering.door.inherited, false);
  assert.equal(manifest.weathering.window.level, 'strong');
  assert.equal(manifest.weathering.window.inherited, true);
  assert.ok(manifest.weathering.activeChannels.includes('facadeWearBake'));
  assert.ok(manifest.weathering.activeChannels.includes('mossAccumulation'));

  const wallSlot = manifest.semanticSlots.find((slot) => slot.slot === 'exteriorWall');
  assert.ok(wallSlot);
  assert.equal(wallSlot.source, 'custom-texture');
  assert.equal(wallSlot.customName, 'Reboco Autoral');
  assert.equal(wallSlot.baseColorSrgb, '#d8cbb8');
  assert.equal(wallSlot.hasCustomMaps.albedo, true);
  assert.equal(wallSlot.normalConvention, 'OpenGL (+Y)');
  assert.equal(wallSlot.offlineSafe, true);

  const glazingSlot = manifest.semanticSlots.find((slot) => slot.slot === 'glazing');
  assert.ok(glazingSlot);
  assert.equal(glazingSlot.alphaMode, 'BLEND');

  // Verify explicit fidelity matrix across shader modes.
  assert.equal(manifest.exportFidelity.json.status, 'exact');
  assert.equal(manifest.exportFidelity.obj.status, 'approximate');
  assert.equal(manifest.exportFidelity.obj.preservesPbrMaterials, 'unsupported');
  assert.ok(manifest.exportFidelity.obj.losses.length >= 2);

  // Switch to triplanar: must explicitly flag approximate dominant-axis bake.
  assert.equal(studio.runCommand('shader.set', { mode: 'triplanar' }).ok, true);
  const triplanarGlb = studio.runCommand('export.fidelity', { format: 'glb' });
  assert.equal(triplanarGlb.ok, true);
  const triplanarReport = triplanarGlb.result as ExportFormatFidelityReport;
  assert.equal(triplanarReport.status, 'approximate');
  assert.ok(triplanarReport.losses.some((line) => line.includes('eixo dominante')));

  // Switch to retroPs1: must explicitly flag unsupported GTE/dither/RGB555 shader effects in GLB.
  assert.equal(studio.runCommand('shader.set', { mode: 'retroPs1' }).ok, true);
  const ps1Fidelity = studio.runCommand('export.fidelity');
  assert.equal(ps1Fidelity.ok, true);
  const ps1Matrix = ps1Fidelity.result as Record<ExportTargetFormat, ExportFormatFidelityReport>;
  assert.equal(ps1Matrix.glb.status, 'approximate');
  assert.equal(ps1Matrix.glb.preservesCustomShaders, 'unsupported');
  assert.ok(ps1Matrix.glb.losses.some((line) => line.includes('Retro PS1')));

  // Invalid format returns clean error without mutating state.
  const invalidFormat = studio.runCommand('export.fidelity', { format: 'fbx' });
  assert.equal(invalidFormat.ok, false);
  assert.equal(invalidFormat.errors?.[0]?.code, 'export.format.invalid');
});

test('R11: pilot styles (medieval, solarpunk, atompunk, art-nouveau) generate distinct valid geometries and preserve authorial data', () => {
  const pilotStyles = ['medieval', 'solarpunk', 'atompunk', 'art-nouveau'] as const;
  const hashes = new Set<string>();

  for (const styleId of pilotStyles) {
    const studio = createAgentStudio('terraceHouse');
    assert.equal(
      studio.runCommand('architecture.set', { options: { hasNeonSign: true, signText: 'AUTORAL' } }).ok,
      true,
    );
    assert.equal(
      studio.runCommand('materials.custom.set', {
        slot: 'door',
        override: { color: '#5c2d16', roughness: 0.6 },
      }).ok,
      true,
    );

    const applied = studio.runCommand('design.apply', {
      architecturalStyleId: styleId,
      artisticProfileId: 'studio-clay',
    });
    assert.equal(applied.ok, true, `Failed to apply pilot style ${styleId}`);
    const outcome = applied.result as {
      architecturalStyleId: string;
      shaderMode: string;
      appliedFields: string[];
      preservedAuthorialOverrides: string[];
    };
    assert.equal(outcome.architecturalStyleId, styleId);
    assert.equal(outcome.shaderMode, 'clay');
    assert.ok(outcome.appliedFields.length >= 6);
    assert.ok(outcome.preservedAuthorialOverrides.includes('parameters.architecture.signText'));
    assert.ok(outcome.preservedAuthorialOverrides.includes('parameters.customMaterials'));

    const state = studio.runCommand('state.get').result as { parameters: BuildingParameters };
    assert.equal(state.parameters.architecture?.signText, 'AUTORAL');
    assert.equal(state.parameters.customMaterials?.door?.color, '#5c2d16');

    const validation = studio.runCommand('scene.validate');
    assert.equal(validation.ok, true);
    assert.equal((validation.result as { valid: boolean }).valid, true);

    const diagnosis = studio.runCommand('export.diagnose', { includeObj: false });
    assert.equal(diagnosis.ok, true);
    assert.notEqual((diagnosis.result as { status: string }).status, 'error');

    hashes.add(fingerprintParameters(state.parameters));
  }

  // Each pilot style must produce a structurally distinct silhouette/geometry hash, not a mere recolor.
  assert.equal(hashes.size, pilotStyles.length);

  // Solarpunk is also compatible with hexagonal-cellular (hiveHouse), while atompunk is rejected cleanly.
  const hiveStudio = createAgentStudio('hiveHouse');
  const hiveSolar = hiveStudio.runCommand('design.apply', { architecturalStyleId: 'solarpunk' });
  assert.equal(hiveSolar.ok, true);
  assert.equal((hiveStudio.runCommand('scene.validate').result as { valid: boolean }).valid, true);

  const hiveAtom = hiveStudio.runCommand('design.apply', { architecturalStyleId: 'atompunk' });
  assert.equal(hiveAtom.ok, false);
  assert.equal(hiveAtom.errors?.[0]?.code, 'design.incompatible');
});

test('R11: stylized-hq and cartoon-cozy artistic profiles adjust render finish non-destructively without mutating saved colors', () => {
  const studio = createAgentStudio('modernHouse');
  const initialState = studio.runCommand('state.get').result as { parameters: BuildingParameters };
  const initialColors = structuredClone(initialState.parameters.colors);

  const cozy = studio.runCommand('design.apply', { artisticProfileId: 'cartoon-cozy' });
  assert.equal(cozy.ok, true);
  const cozyResult = cozy.result as { shaderMode: string; colorProfile: string };
  assert.equal(cozyResult.shaderMode, 'toon');
  assert.equal(cozyResult.colorProfile, 'warm');

  const afterCozyState = studio.runCommand('state.get').result as { parameters: BuildingParameters };
  assert.deepEqual(afterCozyState.parameters.colors, initialColors);

  const cozyManifest = studio.runCommand('materials.manifest').result as MaterialFidelityManifest;
  assert.equal(cozyManifest.artisticProfile.colorProfile, 'warm');
  assert.equal(cozyManifest.artisticProfile.nonDestructiveToSavedColors, true);
  const wallSlotCozy = cozyManifest.semanticSlots.find((slot) => slot.slot === 'exteriorWall');
  assert.ok(wallSlotCozy);
  assert.equal(wallSlotCozy.baseColorSrgb, initialColors.wall.toLowerCase());
  assert.notEqual(wallSlotCozy.displayColorSrgb, wallSlotCozy.baseColorSrgb);

  // Lock artisticProfile and apply stylized-hq: shader switches to realisticLowPoly while colorProfile stays locked as 'warm'.
  assert.equal(
    studio.runCommand('locks.set', { paths: ['parameters.architecture.artisticProfile'] }).ok,
    true,
  );
  const stylized = studio.runCommand('design.apply', { artisticProfileId: 'stylized-hq' });
  assert.equal(stylized.ok, true);
  const stylizedResult = stylized.result as {
    shaderMode: string;
    colorProfile: string;
    preservedLockedFields: string[];
  };
  assert.equal(stylizedResult.shaderMode, 'realisticLowPoly');
  assert.equal(stylizedResult.colorProfile, 'warm');
  assert.ok(stylizedResult.preservedLockedFields.includes('parameters.architecture.artisticProfile'));
  assert.deepEqual(
    (studio.runCommand('state.get').result as { parameters: BuildingParameters }).parameters.colors,
    initialColors,
  );
});
