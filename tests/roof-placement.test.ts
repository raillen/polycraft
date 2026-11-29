import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Box3, Mesh, MeshBasicMaterial } from 'three';
import { disposeBuildingGeometry, generateBuilding } from '../src/building/generate';
import { isRoofFootprintAvailable } from '../src/building/roof-surface';
import { copyPreset } from '../src/model/presets';

test('a laje compacta resolve a claraboia e a climatização antes de distribuir os acessórios', () => {
  const preset = copyPreset('modernHouse');
  const material = new MeshBasicMaterial();
  const model = generateBuilding({ ...preset, width: 3.8, depth: 3.2, roofOverhang: 0.22, topSetback: false, hasChimney: true,
    hasRoofGarden: true, hasAirConditioningUnits: true, hasArchitecturalDetails: true,
  }, false, () => material);
  try {
    const { footprints, adjustments } = model.diagnostics.roof;
    for (const [index, footprint] of footprints.entries()) {
      assert.ok(isRoofFootprintAvailable(footprints.slice(index + 1), footprint), footprint.source);
    }
    for (const source of ['skylight', 'ventilation', 'garden'] as const) {
      const adjustment = adjustments.find(item => item.source === source);
      assert.ok(adjustment, source);
      assert.ok(adjustment.blockers.length > 0, source);
      assert.equal(footprints.some(item => item.source === source), adjustment.change !== 'omitted');
    }
  } finally {
    disposeBuildingGeometry(model.buildingGroup, model.smokeGroup);
    material.dispose();
  }
});

test('os equipamentos da laje deixam espaço para o pergolado, o jardim e os painéis solares', () => {
  const preset = copyPreset('terraceHouse');
  const material = new MeshBasicMaterial();
  const { buildingGroup, smokeGroup } = generateBuilding({
    ...preset, hasChimney: true, hasAirConditioningUnits: true,
    architecture: { ...preset.architecture, hasElevatorTower: true, hasWaterTank: true, hasAntennas: true },
  }, false, () => material);
  try {
    buildingGroup.updateMatrixWorld(true);
    const equipment = new Map<string, Box3[]>();
    buildingGroup.traverse(object => {
      if (!(object instanceof Mesh)) return;
      const bounds = equipment.get(object.name) ?? [];
      bounds.push(new Box3().setFromObject(object));
      equipment.set(object.name, bounds);
    });
    const inspected = ['ElevatorTowerCap', 'WaterTankPlinth', 'RoofPlanter', 'SolarFrame', 'PergolaPost'];
    for (const name of [...inspected, 'AntennaMast']) assert.ok(equipment.get(name)?.length, name);

    for (const [index, name] of inspected.entries()) {
      for (const other of inspected.slice(index + 1)) {
        for (const first of equipment.get(name) ?? []) {
          for (const second of equipment.get(other) ?? []) {
            const overlaps = first.max.x > second.min.x && first.min.x < second.max.x
              && first.max.z > second.min.z && first.min.z < second.max.z;
            assert.ok(!overlaps, `${name} × ${other}`);
          }
        }
      }
    }
  } finally {
    disposeBuildingGeometry(buildingGroup, smokeGroup);
    material.dispose();
  }
});
