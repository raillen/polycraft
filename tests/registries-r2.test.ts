import assert from 'node:assert/strict';
import test from 'node:test';
import { createAgentStudio } from '../src/core/agent-api';
import { resolveAssetFamilyById } from '../src/core/asset-family';
import {
  architecturalStyleRegistry,
  artisticProfileRegistry,
  familyDescriptorRegistry,
  StrictRegistry,
  structuralArchetypeRegistry,
  typologyRegistry,
} from '../src/core/registries';

test('R2: registries reject duplicate IDs and resolve families explicitly without silent fallback', () => {
  const registry = new StrictRegistry([{ id: 'alpha', label: 'Alpha' }]);
  assert.throws(() => registry.register({ id: 'alpha', label: 'Duplicate' }));
  assert.throws(() => registry.require('missing'));

  assert.equal(familyDescriptorRegistry.list().length, 7);
  assert.ok(typologyRegistry.list().length >= 9);
  assert.ok(structuralArchetypeRegistry.list().length >= 5);
  assert.ok(architecturalStyleRegistry.list().length >= 10);
  assert.ok(artisticProfileRegistry.list().length >= 13);

  assert.equal(resolveAssetFamilyById('hiveHouse').id, 'hiveHouse');
  assert.throws(() => resolveAssetFamilyById('nonExistentFamily'));
});

test('R2: design.apply separates architectural style from artistic profile and preserves locks & authorial overrides', () => {
  const studio = createAgentStudio('terraceHouse');
  assert.equal(
    studio.runCommand('architecture.set', { options: { hasNeonSign: true, signText: 'TERRACO' } }).ok,
    true,
  );
  assert.equal(
    studio.runCommand('locks.set', { paths: ['parameters.wallTexture', 'parameters.colors.roof'] }).ok,
    true,
  );

  const beforeState = studio.runCommand('state.get').result as {
    parameters: { wallTexture: string; colors: { roof: string }; architecture?: { signText?: string } };
  };
  const lockedWallTexture = beforeState.parameters.wallTexture;
  const lockedRoofColor = beforeState.parameters.colors.roof;

  const applied = studio.runCommand('design.apply', {
    architecturalStyleId: 'medieval',
    artisticProfileId: 'retro-ps1',
  });
  assert.equal(applied.ok, true);
  const outcome = applied.result as {
    architecturalStyleId: string;
    shaderMode: string;
    appliedFields: string[];
    preservedLockedFields: string[];
    preservedAuthorialOverrides: string[];
  };
  assert.equal(outcome.architecturalStyleId, 'medieval');
  assert.equal(outcome.shaderMode, 'retroPs1');
  assert.ok(outcome.appliedFields.includes('parameters.windowType'));
  assert.ok(outcome.appliedFields.includes('parameters.doorType'));
  assert.ok(outcome.preservedLockedFields.includes('parameters.wallTexture'));
  assert.ok(outcome.preservedLockedFields.includes('parameters.colors.roof'));
  assert.ok(outcome.preservedAuthorialOverrides.includes('parameters.architecture.signText'));

  const afterState = studio.runCommand('state.get').result as {
    parameters: {
      wallTexture: string;
      windowType: string;
      doorType: string;
      colors: { roof: string };
      architecture?: { signText?: string };
    };
    shader: { mode: string };
  };
  assert.equal(afterState.parameters.wallTexture, lockedWallTexture);
  assert.equal(afterState.parameters.colors.roof, lockedRoofColor);
  assert.equal(afterState.parameters.windowType, 'arch');
  assert.equal(afterState.parameters.doorType, 'pointed');
  assert.equal(afterState.parameters.architecture?.signText, 'TERRACO');
  assert.equal(afterState.shader.mode, 'retroPs1');
});

test('R2: design.apply rejects incompatible archetype/style pairs and planned styles explicitly', () => {
  const studio = createAgentStudio('hiveHouse');
  const incompatible = studio.runCommand('design.apply', { architecturalStyleId: 'minimalist' });
  assert.equal(incompatible.ok, false);
  assert.equal(incompatible.errors?.[0]?.code, 'design.incompatible');

  const planned = studio.runCommand('design.apply', { architecturalStyleId: 'gothic' });
  assert.equal(planned.ok, false);
  assert.equal(planned.errors?.[0]?.code, 'design.style.unavailable');

  const plannedProfile = studio.runCommand('design.apply', { artisticProfileId: 'hand-painted' });
  assert.equal(plannedProfile.ok, false);
  assert.equal(plannedProfile.errors?.[0]?.code, 'design.profile.unavailable');

  const described = studio.runCommand('design.describe', { axis: 'style', id: 'medieval' });
  assert.equal(described.ok, true);
  const missing = studio.runCommand('design.describe', { axis: 'style', id: 'unknown-style' });
  assert.equal(missing.ok, false);
  assert.equal(missing.errors?.[0]?.code, 'design.notFound');

  const families = studio.runCommand('family.describe');
  assert.equal(families.ok, true);
  assert.equal((families.result as unknown[]).length, 7);
});
