import * as Three from 'three';
import { collectArticulations } from '../building/articulation';
import { disposeBuildingGeometry, estimateModelMegabytes, generateBuilding, getBuildingStatistics } from '../building/generate';
import { createMeshOrientedBox, orientedBoxesIntersect } from '../building/obb';
import { isAssetMesh } from '../building/parts';
import { diagnoseModel } from './export-diagnostics';
import { validateGeometryGroup } from './validation';
import { serializeWavefrontObject } from '../export/serialize';
import { barnSchema, cafeSchema, chaletSchema, hiveSchema, mushroomSchema } from '../families/schemas';
import type { FamilySchema } from '../families/schema';
import { syncParametersForFoundationShape, syncParametersForRoofType } from '../model/architecture';
import type { FoundationShape } from '../model/architecture';
import { normalizeChalet } from '../model/chalet';
import {
  clearCustomMaterialSlot,
  isCustomMaterialSlot,
  sanitizeCustomMaterialOverride,
  setCustomMaterialSlot,
} from '../model/custom-materials';
import { hiveDefaults, normalizeHive } from '../model/hive';
import { mushroomDefaults, normalizeMushroom } from '../model/mushroom-house';
import { copyPreset, isPresetName } from '../model/presets';
import type { PresetName } from '../model/presets';
import { randomizeStudioFromSeed } from '../model/randomize';
import { parseStudioDocument, serializeRecipeDocument } from '../model/recipe-document';
import { createInitialState } from '../model/studio';
import type { StudioState } from '../model/studio';
import type { BuildingParameters } from '../model/parameters';
import type { ShaderSettings } from '../model/settings';

export interface CommandSpec {
  id: string;
  description: string;
  input: string;
}

// Toda opção, função e funcionalidade exposta ao code agent nasce aqui.
// A UI e o futuro MCP são clientes deste mesmo registro.
export const commandSpecs: readonly CommandSpec[] = [
  { id: 'commands.list', description: 'Lista os comandos disponíveis.', input: '{}' },
  { id: 'state.get', description: 'Retorna o estado atual da sessão.', input: '{}' },
  { id: 'preset.load', description: 'Carrega um preset pelo nome.', input: '{ preset: string }' },
  { id: 'parameters.set', description: 'Aplica parâmetros tipados e valida a receita.', input: '{ parameters: Partial<BuildingParameters> }' },
  { id: 'architecture.set', description: 'Aplica opções de arquitetura (inclui foundationShape: rectangle | lShape | tShape | uShape).', input: '{ options: object }' },
  { id: 'shader.set', description: 'Aplica estilo visual e parâmetros de shader (inclui retroPs1).', input: '{ shader: Partial<ShaderSettings> }' },
  { id: 'articulation.list', description: 'Lista todos os elementos articulados prontos para animação (portas, janelas, venezianas, persianas).', input: '{}' },
  { id: 'articulation.set', description: 'Define o estado de abertura/fechamento de um elemento articulado.', input: '{ element: string, state: string }' },
  { id: 'materials.custom.list', description: 'Lista materiais e texturas personalizadas por slot.', input: '{}' },
  { id: 'materials.custom.set', description: 'Define override de material/textura para um slot.', input: '{ slot: string, override: object }' },
  { id: 'materials.custom.clear', description: 'Remove override de um slot específico ou de todos os slots.', input: '{ slot?: string }' },
  { id: 'chalet.set', description: 'Aplica opções do chalé.', input: '{ options: object }' },
  { id: 'mushroom.set', description: 'Aplica opções orgânicas.', input: '{ options: object }' },
  { id: 'hive.set', description: 'Aplica opções da casa-colmeia.', input: '{ options: object }' },
  { id: 'seed.apply', description: 'Reproduz uma variação pela seed.', input: '{ seed: number }' },
  { id: 'seed.randomize', description: 'Sorteia uma variação determinística.', input: '{ seed?: number }' },
  { id: 'scene.graph', description: 'Grafo de peças com bounds e triângulos.', input: '{}' },
  { id: 'scene.part', description: 'Detalhes de uma peça pelo nome.', input: '{ name: string }' },
  { id: 'scene.query', description: 'Filtra peças por prefixo de nome.', input: '{ namePrefix?: string }' },
  { id: 'scene.supports', description: 'Superfície de apoio abaixo de uma peça.', input: '{ name: string }' },
  { id: 'scene.intersections', description: 'Interseção de caixas orientadas (OBB) entre duas peças.', input: '{ a: string, b: string }' },
  { id: 'scene.raycast', description: 'Raycast na cena.', input: '{ origin: [x,y,z], direction: [x,y,z] }' },
  { id: 'scene.metrics', description: 'Métricas de geometria e materiais.', input: '{}' },
  { id: 'scene.validate', description: 'Validação geométrica tipada.', input: '{}' },
  { id: 'export.diagnose', description: 'Diagnóstico completo de malha, topologia, UVs e articulações para GLB/OBJ.', input: '{ includeObj?: boolean }' },
  { id: 'export.recipe', description: 'Serializa a receita JSON.', input: '{}' },
  { id: 'export.obj', description: 'Serializa a malha OBJ.', input: '{}' },
  { id: 'viewport.screenshot', description: 'Captura PNG da viewport (disponível no cliente com WebGL).', input: '{ format?: "png" | "jpeg" }' },
  { id: 'schema.list', description: 'Schemas de controle por família.', input: '{}' },
  { id: 'family.control.set', description: 'Aplica um controle declarado no schema da família.', input: '{ family: string, control: string, value: unknown }' },
];

const familySchemas: Record<string, FamilySchema> = {
  chalet: chaletSchema,
  mushroomHouse: mushroomSchema,
  hiveHouse: hiveSchema,
  cafe: cafeSchema,
  barn: barnSchema,
};

export interface CommandResult {
  ok: boolean;
  result?: unknown;
  errors?: { code: string; message: string }[];
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function createAgentStudio(initialPreset: PresetName = 'modernHouse') {
  let state: StudioState = createInitialState(initialPreset);
  let building = generate(state.parameters);

  function generate(parameters: BuildingParameters) {
    const generated = generateBuilding(parameters, false, () => new Three.MeshBasicMaterial());
    // Sem render loop, as matrizes world dos grupos posicionados ficam stale;
    // a introspecção geométrica depende delas.
    generated.buildingGroup.updateMatrixWorld(true);
    generated.smokeGroup.updateMatrixWorld(true);
    return generated;
  }

  function commit(nextState: StudioState) {
    const previous = building;
    building = generate(nextState.parameters);
    disposeBuildingGeometry(previous.buildingGroup, previous.smokeGroup);
    state = nextState;
  }

  function partBox(name: string) {
    const object = building.buildingGroup.getObjectByName(name);
    if (!object) return undefined;
    return new Three.Box3().setFromObject(object);
  }

  function orientedBox(name: string) {
    const object = building.buildingGroup.getObjectByName(name);
    if (!(object instanceof Three.Mesh)) return undefined;
    return createMeshOrientedBox(object);
  }

  function graph() {
    const parts: unknown[] = [];
    building.buildingGroup.traverse(object => {
      if (!isAssetMesh(object)) return;
      const box = new Three.Box3().setFromObject(object);
      const vertexCount = object.geometry.index?.count ?? object.geometry.getAttribute('position')?.count ?? 0;
      parts.push({
        name: object.name,
        triangles: Math.round(vertexCount / 3),
        bounds: { min: box.min.toArray(), max: box.max.toArray() },
      });
    });
    return parts;
  }

  function supports(name: string) {
    const box = partBox(name);
    if (!box) return undefined;
    const center = box.getCenter(new Three.Vector3());
    // Origem ligeiramente dentro da peça: o primeiro contato abaixo pode ser
    // uma sapata/base que abraça o pé do poste (gap zero por contato).
    const raycaster = new Three.Raycaster(new Three.Vector3(center.x, box.min.y + 0.05, center.z), new Three.Vector3(0, -1, 0));
    raycaster.far = box.min.y + 4;
    const hits = raycaster.intersectObject(building.buildingGroup, true);
    for (const hit of hits) {
      if (hit.object.name === name || hit.point.y >= box.min.y + 0.15) continue;
      return { name: hit.object.name, point: hit.point.toArray(), gap: Number(Math.max(0, box.min.y - hit.point.y).toFixed(4)) };
    }
    return undefined;
  }

  function runCommand(id: string, input: unknown = {}): CommandResult {
    const data = isRecord(input) ? input : {};
    switch (id) {
      case 'commands.list':
        return { ok: true, result: commandSpecs };
      case 'state.get':
        return { ok: true, result: state };
      case 'preset.load': {
        const preset = data.preset;
        if (typeof preset !== 'string' || !isPresetName(preset)) {
          return { ok: false, errors: [{ code: 'preset.invalid', message: 'Preset inválido.' }] };
        }
        commit({ ...state, activePreset: preset, documentName: preset, seed: null, isVariation: false, parameters: copyPreset(preset) });
        return { ok: true, result: state };
      }
      case 'parameters.set': {
        if (!isRecord(data.parameters)) return { ok: false, errors: [{ code: 'parameters.invalid', message: 'Parâmetros inválidos.' }] };
        let merged = { ...state.parameters, ...data.parameters } as BuildingParameters;
        const incomingRoof = data.parameters.roofType;
        const explicitArchitecture = isRecord(data.parameters.architecture) ? data.parameters.architecture : undefined;
        if (
          (incomingRoof === 'hipL' || incomingRoof === 'hipT' || incomingRoof === 'hipU')
          && explicitArchitecture?.foundationShape === undefined
        ) {
          merged = syncParametersForRoofType(merged, incomingRoof);
        }
        const parsed = parseStudioDocument(serializeRecipeDocument(merged, state.shader));
        if (!parsed.ok) return { ok: false, errors: parsed.errors.map(error => ({ code: error.code, message: error.message })) };
        commit({ ...state, parameters: parsed.data.params });
        return { ok: true, result: state.parameters };
      }
      case 'architecture.set': {
        if (!isRecord(data.options)) return { ok: false, errors: [{ code: 'architecture.invalid', message: 'Opções inválidas.' }] };
        const shapeOption = data.options.foundationShape;
        const isKnownShape = shapeOption === 'rectangle' || shapeOption === 'lShape' || shapeOption === 'tShape' || shapeOption === 'uShape';
        if (isKnownShape) {
          const synced = syncParametersForFoundationShape(state.parameters, shapeOption as FoundationShape);
          const nextArchitecture = { ...synced.architecture, ...data.options };
          return runCommand('parameters.set', {
            parameters: {
              roofType: synced.roofType,
              roofHeight: synced.roofHeight,
              architecture: nextArchitecture,
            },
          });
        }
        return runCommand('parameters.set', { parameters: { architecture: { ...state.parameters.architecture, ...data.options } } });
      }
      case 'shader.set': {
        const patch = isRecord(data.shader) ? data.shader : data;
        const mergedShader = { ...state.shader, ...patch } as ShaderSettings;
        const parsed = parseStudioDocument(serializeRecipeDocument(state.parameters, mergedShader));
        if (!parsed.ok) return { ok: false, errors: parsed.errors.map(error => ({ code: error.code, message: error.message })) };
        state = { ...state, shader: parsed.data.shader };
        return { ok: true, result: state.shader };
      }
      case 'articulation.list':
        return { ok: true, result: collectArticulations(building.buildingGroup) };
      case 'articulation.set': {
        const element = data.element;
        const targetState = data.state;
        if (typeof element !== 'string' || typeof targetState !== 'string') {
          return { ok: false, errors: [{ code: 'articulation.invalid', message: 'Informe element e state válidos.' }] };
        }
        const archPatch: Record<string, string> = {};
        if (element === 'door') {
          archPatch.entranceOpenState = targetState;
        } else if (element === 'window') {
          archPatch.windowOpenState = targetState;
        } else if (element === 'shutter') {
          archPatch.shutters = targetState;
        } else if (element === 'blinds') {
          archPatch.blinds = targetState;
        } else if (element === 'balconyDoor') {
          archPatch.balconyDoors = targetState;
        } else if (element === 'garageDoor') {
          archPatch.garageDoor = targetState;
        } else {
          return { ok: false, errors: [{ code: 'articulation.unknown', message: `Elemento articulado desconhecido: ${element}` }] };
        }
        const applied = runCommand('architecture.set', { options: archPatch });
        if (!applied.ok) return applied;
        return { ok: true, result: collectArticulations(building.buildingGroup) };
      }
      case 'materials.custom.list':
        return { ok: true, result: state.parameters.customMaterials ?? {} };
      case 'materials.custom.set': {
        const slot = data.slot;
        if (!isCustomMaterialSlot(slot)) {
          return { ok: false, errors: [{ code: 'materials.slot.invalid', message: 'Slot de material inválido.' }] };
        }
        const cleaned = sanitizeCustomMaterialOverride(data.override);
        if (!cleaned) {
          return { ok: false, errors: [{ code: 'materials.override.invalid', message: 'Override de material inválido.' }] };
        }
        const nextCustom = setCustomMaterialSlot(state.parameters.customMaterials, slot, cleaned);
        const applied = runCommand('parameters.set', { parameters: { customMaterials: nextCustom } });
        if (!applied.ok) return applied;
        return { ok: true, result: state.parameters.customMaterials ?? {} };
      }
      case 'materials.custom.clear': {
        if (data.slot === undefined) {
          const applied = runCommand('parameters.set', { parameters: { customMaterials: undefined } });
          if (!applied.ok) return applied;
          return { ok: true, result: {} };
        }
        if (!isCustomMaterialSlot(data.slot)) {
          return { ok: false, errors: [{ code: 'materials.slot.invalid', message: 'Slot de material inválido.' }] };
        }
        const nextCustom = clearCustomMaterialSlot(state.parameters.customMaterials, data.slot);
        const applied = runCommand('parameters.set', { parameters: { customMaterials: nextCustom } });
        if (!applied.ok) return applied;
        return { ok: true, result: state.parameters.customMaterials ?? {} };
      }
      case 'chalet.set': {
        if (!isRecord(data.options)) return { ok: false, errors: [{ code: 'chalet.invalid', message: 'Opções inválidas.' }] };
        return runCommand('parameters.set', { parameters: { chalet: normalizeChalet({ ...state.parameters.chalet, ...data.options }) } });
      }
      case 'mushroom.set': {
        if (!isRecord(data.options)) return { ok: false, errors: [{ code: 'mushroom.invalid', message: 'Opções inválidas.' }] };
        return runCommand('parameters.set', { parameters: { mushroom: normalizeMushroom({ ...mushroomDefaults, ...state.parameters.mushroom, ...data.options }) } });
      }
      case 'hive.set': {
        if (!isRecord(data.options)) return { ok: false, errors: [{ code: 'hive.invalid', message: 'Opções inválidas.' }] };
        return runCommand('parameters.set', { parameters: { hive: normalizeHive({ ...hiveDefaults, ...state.parameters.hive, ...data.options }) } });
      }
      case 'seed.apply': {
        const seed = data.seed;
        if (typeof seed !== 'number' || !Number.isInteger(seed) || seed < 1 || seed > 4_294_967_295) {
          return { ok: false, errors: [{ code: 'seed.invalid', message: 'Seed inválida.' }] };
        }
        commit(randomizeStudioFromSeed(state, seed));
        return { ok: true, result: state };
      }
      case 'seed.randomize': {
        const seed = typeof data.seed === 'number' ? data.seed : Math.floor(Math.random() * 4_294_967_296);
        commit(randomizeStudioFromSeed(state, seed));
        return { ok: true, result: state };
      }
      case 'scene.graph':
        return { ok: true, result: graph() };
      case 'scene.part': {
        const name = data.name;
        if (typeof name !== 'string') return { ok: false, errors: [{ code: 'part.invalid', message: 'Nome inválido.' }] };
        const object = building.buildingGroup.getObjectByName(name);
        const box = partBox(name);
        if (!object || !box) return { ok: false, errors: [{ code: 'part.missing', message: `Peça ausente: ${name}` }] };
        return { ok: true, result: { name, position: object.position.toArray(), bounds: { min: box.min.toArray(), max: box.max.toArray() } } };
      }
      case 'scene.query': {
        const prefix = typeof data.namePrefix === 'string' ? data.namePrefix : '';
        return { ok: true, result: (graph() as { name: string }[]).filter(part => part.name.startsWith(prefix)) };
      }
      case 'scene.supports': {
        const name = data.name;
        if (typeof name !== 'string') return { ok: false, errors: [{ code: 'part.invalid', message: 'Nome inválido.' }] };
        return { ok: true, result: supports(name) ?? null };
      }
      case 'scene.intersections': {
        const a = typeof data.a === 'string' ? orientedBox(data.a) : undefined;
        const b = typeof data.b === 'string' ? orientedBox(data.b) : undefined;
        if (!a || !b) return { ok: false, errors: [{ code: 'part.missing', message: 'Peça ausente.' }] };
        return { ok: true, result: orientedBoxesIntersect(a, b) };
      }
      case 'scene.raycast': {
        const origin = data.origin;
        const direction = data.direction;
        if (!Array.isArray(origin) || !Array.isArray(direction) || origin.length !== 3 || direction.length !== 3) {
          return { ok: false, errors: [{ code: 'raycast.invalid', message: 'Vetores inválidos.' }] };
        }
        const raycaster = new Three.Raycaster(
          new Three.Vector3(Number(origin[0]), Number(origin[1]), Number(origin[2])),
          new Three.Vector3(Number(direction[0]), Number(direction[1]), Number(direction[2])).normalize(),
        );
        const hits = raycaster.intersectObject(building.buildingGroup, true);
        return { ok: true, result: hits.slice(0, 12).map(hit => ({ name: hit.object.name, point: hit.point.toArray(), distance: hit.distance })) };
      }
      case 'scene.metrics': {
        const statistics = getBuildingStatistics(building.buildingGroup);
        return { ok: true, result: { ...statistics, megabytes: estimateModelMegabytes(building.buildingGroup) } };
      }
      case 'scene.validate':
        return { ok: true, result: validateGeometryGroup(building.buildingGroup) };
      case 'export.diagnose': {
        const includeObj = data.includeObj !== false;
        const report = diagnoseModel(building.buildingGroup, {
          presetName: state.activePreset,
          includeObjMetrics: includeObj,
        });
        return { ok: true, result: report };
      }
      case 'export.recipe':
        return { ok: true, result: serializeRecipeDocument(state.parameters, state.shader, { name: state.documentName, basePreset: state.activePreset, seed: state.seed }) };
      case 'export.obj':
        return { ok: true, result: serializeWavefrontObject(building.buildingGroup, state.activePreset, new Date('2026-01-01T00:00:00Z')) };
      case 'viewport.screenshot': {
        const format = data.format === 'jpeg' ? 'jpeg' : 'png';
        return { ok: true, result: { supported: false, reason: 'headless', format } };
      }
      case 'schema.list':
        return { ok: true, result: familySchemas };
      case 'family.control.set': {
        const schema = typeof data.family === 'string' ? familySchemas[data.family] : undefined;
        const control = schema?.controls.find(candidate => candidate.id === data.control);
        if (!schema || !control) return { ok: false, errors: [{ code: 'control.unknown', message: 'Controle de família desconhecido.' }] };
        const parameters = state.parameters;
        if (control.kind === 'number' && typeof data.value !== 'number') return { ok: false, errors: [{ code: 'control.type', message: 'Valor numérico esperado.' }] };
        if (control.kind === 'select' && typeof data.value !== 'string') return { ok: false, errors: [{ code: 'control.type', message: 'Valor de texto esperado.' }] };
        if (control.kind === 'toggle' && typeof data.value !== 'boolean') return { ok: false, errors: [{ code: 'control.type', message: 'Valor booleano esperado.' }] };
        const next = control.kind === 'number'
          ? control.write(parameters, data.value as number)
          : control.kind === 'select'
            ? control.write(parameters, data.value as string)
            : control.write(parameters, data.value as boolean);
        return runCommand('parameters.set', { parameters: next });
      }
      default:
        return { ok: false, errors: [{ code: 'command.unknown', message: `Comando desconhecido: ${id}` }] };
    }
  }

  return { runCommand, commandSpecs, getState: () => state };
}
