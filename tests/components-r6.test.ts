import assert from 'node:assert/strict';
import test from 'node:test';
import type { ComponentDescriptor } from '../src/components/contracts';
import { componentDescriptorRegistry, validateComponentParameters } from '../src/components/registry';
import { createAgentStudio } from '../src/core/agent-api';

test('R6: componentDescriptorRegistry exposes reusable cross-style parametric components', () => {
  const all = componentDescriptorRegistry.list();
  assert.ok(all.length >= 13, `Expected at least 13 parametric components, got ${all.length}`);

  const ids = new Set(all.map((component) => component.id));
  assert.equal(ids.size, all.length, 'Component IDs must be unique');

  // Verify core reusable components span multiple architectural styles and host surface roles
  const door = componentDescriptorRegistry.require('door-assembly');
  assert.ok(door.compatibleStyles.length >= 5);
  assert.ok(door.hostSurfaceRoles.includes('facade'));
  assert.ok(door.hostSurfaceRoles.includes('organic-stem'));
  assert.ok(door.hostSurfaceRoles.includes('hex-front'));
  assert.equal(door.mountingMode, 'rigid');
  assert.ok(door.articulation, 'Door assembly must declare articulation spec');

  const organicAdapter = componentDescriptorRegistry.require('organic-rigid-fixture');
  assert.equal(organicAdapter.mountingMode, 'rigid');
  assert.ok(organicAdapter.hostSurfaceRoles.includes('organic-stem'));
  assert.ok(organicAdapter.hostSurfaceRoles.includes('organic-cap'));

  const hexModule = componentDescriptorRegistry.require('hex-cellular-module');
  assert.ok(hexModule.hostSurfaceRoles.includes('hex-front'));
  assert.ok(hexModule.acceptanceRule.includes('+Z'));
});

test('R6: validateComponentParameters enforces types, ranges, enums, and unknown field rejection', () => {
  const validDoor = validateComponentParameters('door-assembly', {
    doorType: 'modern',
    doorWidth: 1.3,
    doorHeight: 2.1,
  });
  assert.equal(validDoor.ok, true);
  assert.equal(validDoor.errors.length, 0);

  const outOfRange = validateComponentParameters('window-assembly', {
    windowWidth: 99,
    windowHeight: 0.1,
  });
  assert.equal(outOfRange.ok, false);
  assert.equal(outOfRange.errors.filter((error) => error.code === 'component.parameter.range').length, 2);

  const badEnum = validateComponentParameters('shutter', {
    shutterStyle: 'nonexistent',
  });
  assert.equal(badEnum.ok, false);
  assert.equal(badEnum.errors[0]?.code, 'component.parameter.enum');

  const unknownField = validateComponentParameters('chimney', {
    hasChimney: true,
    madeUpParameter: 42,
  });
  assert.equal(unknownField.ok, false);
  assert.equal(unknownField.errors[0]?.code, 'component.parameter.unknown');

  const unknownComponent = validateComponentParameters('does-not-exist', {});
  assert.equal(unknownComponent.ok, false);
  assert.equal(unknownComponent.errors[0]?.code, 'component.unknown');
});

test('R6: component.list, component.describe, and component.validate commands work end-to-end', () => {
  const studio = createAgentStudio('terraceHouse');

  const listAll = studio.runCommand('component.list');
  assert.equal(listAll.ok, true);
  const allComponents = listAll.result as ComponentDescriptor[];
  assert.ok(allComponents.length >= 13);

  const openings = studio.runCommand('component.list', { category: 'opening' });
  assert.equal(openings.ok, true);
  assert.equal((openings.result as ComponentDescriptor[]).length, 2);

  const described = studio.runCommand('component.describe', { id: 'gutter' });
  assert.equal(described.ok, true);
  assert.equal((described.result as ComponentDescriptor).id, 'gutter');

  const missing = studio.runCommand('component.describe', { id: 'unknown-part' });
  assert.equal(missing.ok, false);
  assert.equal(missing.errors?.[0]?.code, 'component.unknown');

  const validatedOk = studio.runCommand('component.validate', {
    id: 'sign-panel',
    values: { signText: 'Taverna do Pinheiro', signStyle: 'wood', signPlacement: 'hanging' },
  });
  assert.equal(validatedOk.ok, true);

  const validatedBad = studio.runCommand('component.validate', {
    id: 'sign-panel',
    values: { signText: 12345 },
  });
  assert.equal(validatedBad.ok, false);
  assert.equal(validatedBad.errors?.[0]?.code, 'component.parameter.type');
});
