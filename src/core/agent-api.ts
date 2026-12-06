import * as Three from 'three';
import { collectArticulations } from '../building/articulation';
import { disposeBuildingGeometry, estimateModelMegabytes, generateBuilding, getBuildingStatistics } from '../building/generate';
import { createMeshOrientedBox, orientedBoxesIntersect } from '../building/obb';
import { isAssetMesh } from '../building/parts';
import { diagnoseModel } from './export-diagnostics';
import { validateGeometryGroup } from './validation';
import { serializeWavefrontObject } from '../export/serialize';
import { applyTavernVariant, barnSchema, cafeSchema, chaletSchema, hiveSchema, mushroomSchema, tavernSchema } from '../families/schemas';
import type { FamilySchema } from '../families/schema';
import {
  getArchitectureOptions,
  setArchitectureOption,
  syncParametersForFoundationShape,
  syncParametersForRoofType,
} from '../model/architecture';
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
import { parseStudioDocument, serializeRecipeDocument } from '../model/recipe-document';
import { buildRecipeV2FromState, detectSpecializedFamilies, migrateV1ToV2 } from '../model/recipe-migration';
import { isFamilyId } from '../model/recipe-v2';
import type { FamilyId, InstanceOverride, OverrideScope } from '../model/recipe-v2';
import { createInitialState } from '../model/studio';
import type { StudioState } from '../model/studio';
import { isTavernVariant, normalizeTavern, tavernDefaults } from '../model/tavern';
import type { BuildingParameters } from '../model/parameters';
import type { ShaderSettings } from '../model/settings';
import { componentDescriptorRegistry, validateComponentParameters } from '../components/registry';
import { randomizeStudioWithLocks, resolveEffectiveSchema } from './effective-schema';
import {
  applyInstanceOverridesToParameters,
  resetInstanceOverrides,
  resolveEffectiveValues,
  upsertInstanceOverride,
  validateInstanceOverride,
} from './instance-overrides';
import { buildMaterialFidelityManifest } from './material-manifest';
import type { ExportTargetFormat } from './material-manifest';
import { buildBuildingPlan, findSurfaceInPlan } from './plan-builder';
import {
  applyArchitecturalStyleNonDestructively,
  applyArtisticProfile,
  architecturalStyleRegistry,
  artisticProfileRegistry,
  familyDescriptorRegistry,
  listAllDesignRegistries,
  structuralArchetypeRegistry,
  typologyRegistry,
} from './registries';
import {
  analyzeSceneSpatialConflicts,
  analyzeSceneSupportGraph,
  resolveSpatialConflictsTransactional,
} from './spatial-solver';
import {
  clipOpeningToBoundary,
  createSurfaceFrame,
  projectPointOntoSurface,
  sampleSurface,
} from './surface-engine';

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
  { id: 'materials.manifest', description: 'Gera o manifesto tipado de slots semânticos de material, perfil artístico, desgaste e fidelidade de exportação.', input: '{}' },
  { id: 'chalet.set', description: 'Aplica opções do chalé.', input: '{ options: object }' },
  { id: 'mushroom.set', description: 'Aplica opções orgânicas.', input: '{ options: object }' },
  { id: 'hive.set', description: 'Aplica opções da casa-colmeia.', input: '{ options: object }' },
  { id: 'hive.cell.set', description: 'Aplica override tipado (fachada/cômodo) a uma célula axial (q, r) da Casa-colmeia.', input: '{ q: number, r: number, facade?: string, room?: string }' },
  { id: 'hive.cell.inspect', description: 'Inspeciona fachada efetiva, cômodo e overrides de uma célula axial (q, r) da Casa-colmeia.', input: '{ q: number, r: number }' },
  { id: 'tavern.set', description: 'Aplica opções e variantes construtivas reais da Taverna Fantástica (F08).', input: '{ options: object }' },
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
  { id: 'export.fidelity', description: 'Reporta fidelidade e perdas explícitas de exportação (GLB, OBJ, HTML, JSON) para o estado atual.', input: '{ format?: "glb" | "obj" | "html" | "json" }' },
  { id: 'export.recipe', description: 'Serializa a receita JSON.', input: '{}' },
  { id: 'export.obj', description: 'Serializa a malha OBJ.', input: '{}' },
  { id: 'viewport.screenshot', description: 'Captura PNG da viewport (disponível no cliente com WebGL).', input: '{ format?: "png" | "jpeg" }' },
  { id: 'schema.list', description: 'Schemas de controle por família.', input: '{}' },
  { id: 'schema.effective', description: 'Retorna o schema efetivo serializável (sem callbacks) para a família e arquétipo atuais.', input: '{}' },
  { id: 'locks.list', description: 'Lista os caminhos bloqueados contra sobrescrita em randomização e troca de estilo.', input: '{}' },
  { id: 'locks.set', description: 'Define, adiciona ou remove caminhos bloqueados (lockedPaths).', input: '{ paths: string[], mode?: "replace" | "add" | "remove" }' },
  { id: 'recipe.migrate', description: 'Migra uma receita V1/legada para RecipeDocumentV2 discriminada com detecção de ambiguidade.', input: '{ document?: unknown, preferredFamilyId?: string }' },
  { id: 'recipe.v2.export', description: 'Serializa a sessão atual como RecipeDocumentV2 discriminada.', input: '{}' },
  { id: 'family.describe', description: 'Descreve uma ou todas as famílias registradas explicitamente.', input: '{ family?: string }' },
  { id: 'design.list', description: 'Lista registries de famílias, tipologias, arquétipos estruturais, estilos arquitetônicos e perfis artísticos.', input: '{}' },
  { id: 'design.describe', description: 'Descreve uma entrada específica em um dos registries de design.', input: '{ axis: "family" | "typology" | "archetype" | "style" | "profile", id: string }' },
  { id: 'design.apply', description: 'Aplica estilo arquitetônico (com validação de compatibilidade e locks) e/ou perfil artístico.', input: '{ architecturalStyleId?: string, artisticProfileId?: string }' },
  { id: 'building.plan', description: 'Gera e retorna o BuildingPlan intermediário serializável (independente de Three.js).', input: '{}' },
  { id: 'surface.list', description: 'Lista superfícies do BuildingPlan atual com filtro opcional por role ou pavimento.', input: '{ role?: string, floorIndex?: number }' },
  { id: 'surface.inspect', description: 'Inspeciona uma superfície específica pelo identificador semântico estável.', input: '{ id: string }' },
  { id: 'surface.sample', description: 'Amostra posição, normal, tangente e bitangente em (u, v) de uma superfície do plano.', input: '{ id: string, u: number, v: number }' },
  { id: 'surface.frame', description: 'Constrói frame ortonormal rígido (rigidScale [1,1,1]) e escala métrica real em (u, v).', input: '{ id: string, u: number, v: number }' },
  { id: 'surface.project', description: 'Projeta um ponto 3D na superfície do plano e informa distância e pertinência à fronteira.', input: '{ id: string, point: [number, number, number] }' },
  { id: 'surface.clipOpening', description: 'Recorta ou reposiciona uma abertura para caber na fronteira finita da superfície.', input: '{ id: string, uCenter: number, vCenter: number, widthMeters: number, heightMeters: number, clearanceMeters?: number }' },
  { id: 'component.list', description: 'Lista os componentes paramétricos registrados (filtro opcional por category).', input: '{ category?: string }' },
  { id: 'component.describe', description: 'Descreve contrato, parâmetros, articulação e estilos compatíveis de um componente.', input: '{ id: string }' },
  { id: 'component.validate', description: 'Valida um conjunto de parâmetros para um componente paramétrico registrado.', input: '{ id: string, values: Record<string, unknown> }' },
  { id: 'spatial.conflicts', description: 'Analisa conflitos espaciais OBB (SAT) e contatos autorizados na cena atual.', input: '{}' },
  { id: 'spatial.supports', description: 'Constrói e valida o grafo de suporte estrutural da cena atual.', input: '{}' },
  { id: 'spatial.resolve', description: 'Executa resolução transacional de conflitos espaciais respeitando lockedPaths.', input: '{ apply?: boolean, maxIterations?: number }' },
  { id: 'override.list', description: 'Lista overrides por pavimento/superfície/componente/instância/célula ativos na sessão.', input: '{}' },
  { id: 'override.set', description: 'Valida e aplica um override tipado respeitando lockedPaths e gerando efeito geométrico/material real.', input: '{ targetPath: string, scope: string, values: Record<string, unknown> }' },
  { id: 'override.inspect', description: 'Resolve valores efetivos, origem da herança e estado "mixed" para um ou vários targetPaths.', input: '{ targetPaths: string[] }' },
  { id: 'override.reset', description: 'Remove overrides (todos ou filtrados por targetPath/scope) e restaura o estado base.', input: '{ targetPath?: string, scope?: string }' },
  { id: 'family.control.set', description: 'Aplica um controle declarado no schema da família.', input: '{ family: string, control: string, value: unknown }' },
];

const familySchemas: Record<string, FamilySchema> = {
  chalet: chaletSchema,
  mushroomHouse: mushroomSchema,
  hiveHouse: hiveSchema,
  cafe: cafeSchema,
  barn: barnSchema,
  tavern: tavernSchema,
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
  let lockedPaths: string[] = [];
  let activeArchitecturalStyleId: string | undefined;
  let instanceOverrides: InstanceOverride[] = [];
  let baseParametersBeforeOverrides: BuildingParameters = structuredClone(state.parameters);

  function resolveActiveFamilyId(parameters: BuildingParameters): FamilyId {
    const specialized = detectSpecializedFamilies(parameters);
    return specialized[0] ?? 'rectangularBuilding';
  }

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
        activeArchitecturalStyleId = undefined;
        instanceOverrides = [];
        baseParametersBeforeOverrides = structuredClone(state.parameters);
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
        if (instanceOverrides.length === 0) {
          baseParametersBeforeOverrides = structuredClone(state.parameters);
        }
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
      case 'materials.manifest': {
        const familyId = resolveActiveFamilyId(state.parameters);
        return {
          ok: true,
          result: buildMaterialFidelityManifest(state.parameters, state.shader, { familyId }),
        };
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
      case 'hive.cell.set': {
        if (!state.parameters.hive) {
          return { ok: false, errors: [{ code: 'hive.inactive', message: 'O modelo ativo não é uma Casa-colmeia.' }] };
        }
        const q = data.q;
        const r = data.r;
        if (typeof q !== 'number' || !Number.isInteger(q) || typeof r !== 'number' || !Number.isInteger(r)) {
          return { ok: false, errors: [{ code: 'hive.cell.coord.invalid', message: 'Coordenadas q e r devem ser inteiros.' }] };
        }
        const cellId = `cell/${q}/${r}`;
        const plan = buildBuildingPlan(state.parameters, { familyId: 'hiveHouse' });
        if (!plan.volumes.some((volume) => volume.id === cellId)) {
          return { ok: false, errors: [{ code: 'hive.cell.notFound', message: `Célula (${q}, ${r}) ausente na grade da Casa-colmeia.` }] };
        }
        const values: Record<string, unknown> = {};
        if (data.facade !== undefined) values.facade = data.facade;
        if (data.room !== undefined) values.room = data.room;
        if (Object.keys(values).length === 0) {
          return { ok: false, errors: [{ code: 'hive.cell.empty', message: 'Informe facade e/ou room para alterar a célula.' }] };
        }
        return runCommand('override.set', { targetPath: cellId, scope: 'cell', values });
      }
      case 'hive.cell.inspect': {
        if (!state.parameters.hive) {
          return { ok: false, errors: [{ code: 'hive.inactive', message: 'O modelo ativo não é uma Casa-colmeia.' }] };
        }
        const q = data.q;
        const r = data.r;
        if (typeof q !== 'number' || !Number.isInteger(q) || typeof r !== 'number' || !Number.isInteger(r)) {
          return { ok: false, errors: [{ code: 'hive.cell.coord.invalid', message: 'Coordenadas q e r devem ser inteiros.' }] };
        }
        const cellId = `cell/${q}/${r}`;
        const plan = buildBuildingPlan(state.parameters, { familyId: 'hiveHouse' });
        const volume = plan.volumes.find((entry) => entry.id === cellId);
        if (!volume) {
          return { ok: false, errors: [{ code: 'hive.cell.notFound', message: `Célula (${q}, ${r}) ausente na grade da Casa-colmeia.` }] };
        }
        const space = plan.spaces.find((entry) => entry.id === `space/${cellId}`);
        const coordKey = `${q},${r}`;
        return {
          ok: true,
          result: {
            cellId,
            coord: coordKey,
            isEntry: Boolean(volume.metadata?.isEntry),
            effectiveFacade: String(volume.metadata?.facadeKind ?? 'glass'),
            effectiveRoom: space?.usage ?? 'living',
            override: state.parameters.hive.cellOverrides?.[coordKey] ?? null,
          },
        };
      }
      case 'tavern.set': {
        if (!isRecord(data.options)) return { ok: false, errors: [{ code: 'tavern.invalid', message: 'Opções da taverna inválidas.' }] };
        const options = data.options;
        let baseParameters = state.parameters;
        if (options.variant !== undefined) {
          if (!isTavernVariant(options.variant)) {
            return { ok: false, errors: [{ code: 'tavern.variant.invalid', message: 'Variante da taverna inválida.' }] };
          }
          baseParameters = applyTavernVariant(baseParameters, options.variant);
        }
        const nextTavern = normalizeTavern({
          ...tavernDefaults,
          ...baseParameters.tavern,
          ...options,
        });
        const nextParameters: BuildingParameters = {
          ...baseParameters,
          tavern: nextTavern,
        };
        const parsed = parseStudioDocument(serializeRecipeDocument(nextParameters, state.shader));
        if (!parsed.ok) return { ok: false, errors: parsed.errors.map(error => ({ code: error.code, message: error.message })) };
        commit({ ...state, parameters: parsed.data.params });
        if (instanceOverrides.length === 0) {
          baseParametersBeforeOverrides = structuredClone(state.parameters);
        }
        return { ok: true, result: state.parameters };
      }
      case 'seed.apply': {
        const seed = data.seed;
        if (typeof seed !== 'number' || !Number.isInteger(seed) || seed < 1 || seed > 4_294_967_295) {
          return { ok: false, errors: [{ code: 'seed.invalid', message: 'Seed inválida.' }] };
        }
        commit(randomizeStudioWithLocks(state, seed, lockedPaths));
        instanceOverrides = [];
        baseParametersBeforeOverrides = structuredClone(state.parameters);
        return { ok: true, result: state };
      }
      case 'seed.randomize': {
        const seed = typeof data.seed === 'number' ? data.seed : Math.floor(Math.random() * 4_294_967_296);
        commit(randomizeStudioWithLocks(state, seed, lockedPaths));
        instanceOverrides = [];
        baseParametersBeforeOverrides = structuredClone(state.parameters);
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
      case 'export.fidelity': {
        const familyId = resolveActiveFamilyId(state.parameters);
        const manifest = buildMaterialFidelityManifest(state.parameters, state.shader, { familyId });
        if (data.format === undefined) {
          return { ok: true, result: manifest.exportFidelity };
        }
        if (
          data.format !== 'glb' &&
          data.format !== 'obj' &&
          data.format !== 'html' &&
          data.format !== 'json'
        ) {
          return {
            ok: false,
            errors: [{ code: 'export.format.invalid', message: 'Formato inválido. Use "glb", "obj", "html" ou "json".' }],
          };
        }
        return { ok: true, result: manifest.exportFidelity[data.format as ExportTargetFormat] };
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
      case 'schema.effective': {
        const familyId = resolveActiveFamilyId(state.parameters);
        return { ok: true, result: resolveEffectiveSchema(familyId, state.parameters, lockedPaths) };
      }
      case 'locks.list':
        return { ok: true, result: [...lockedPaths] };
      case 'locks.set': {
        if (!Array.isArray(data.paths) || !data.paths.every((entry) => typeof entry === 'string' && /^[a-zA-Z0-9_./*-]{1,160}$/.test(entry))) {
          return { ok: false, errors: [{ code: 'locks.invalid', message: 'Informe paths como lista de caminhos válidos.' }] };
        }
        const mode = data.mode ?? 'replace';
        if (mode !== 'replace' && mode !== 'add' && mode !== 'remove') {
          return { ok: false, errors: [{ code: 'locks.mode.invalid', message: 'Modo deve ser "replace", "add" ou "remove".' }] };
        }
        const incoming = data.paths as string[];
        if (mode === 'replace') {
          lockedPaths = [...new Set(incoming)];
        } else if (mode === 'add') {
          lockedPaths = [...new Set([...lockedPaths, ...incoming])];
        } else {
          const removeSet = new Set(incoming);
          lockedPaths = lockedPaths.filter((entry) => !removeSet.has(entry));
        }
        return { ok: true, result: [...lockedPaths] };
      }
      case 'recipe.migrate': {
        const sourceDocument =
          data.document !== undefined
            ? data.document
            : serializeRecipeDocument(state.parameters, state.shader, {
                name: state.documentName,
                basePreset: state.activePreset,
                seed: state.seed,
              });
        const preferredFamilyId = data.preferredFamilyId;
        if (preferredFamilyId !== undefined && !isFamilyId(preferredFamilyId)) {
          return { ok: false, errors: [{ code: 'recipe.family.invalid', message: 'preferredFamilyId inválido.' }] };
        }
        const migrated = migrateV1ToV2(sourceDocument, {
          ...(preferredFamilyId ? { preferredFamilyId } : {}),
          lockedPaths,
          overrides: instanceOverrides,
        });
        if (!migrated.ok) {
          return {
            ok: false,
            errors: migrated.errors.map((error) => ({ code: error.code, message: error.message })),
          };
        }
        return { ok: true, result: { recipe: migrated.data, warnings: migrated.warnings } };
      }
      case 'recipe.v2.export': {
        const built = buildRecipeV2FromState(state.parameters, state.shader, {
          name: state.documentName,
          basePreset: state.activePreset,
          seed: state.seed,
          lockedPaths,
          overrides: instanceOverrides,
          architecturalStyleId: activeArchitecturalStyleId,
        });
        if (!built.ok) {
          return {
            ok: false,
            errors: built.errors.map((error) => ({ code: error.code, message: error.message })),
          };
        }
        return { ok: true, result: built.data };
      }
      case 'family.describe': {
        if (data.family === undefined) {
          return { ok: true, result: familyDescriptorRegistry.list() };
        }
        if (typeof data.family !== 'string' || !isFamilyId(data.family)) {
          return { ok: false, errors: [{ code: 'family.unknown', message: `Família desconhecida: ${String(data.family)}` }] };
        }
        return { ok: true, result: familyDescriptorRegistry.require(data.family) };
      }
      case 'design.list':
        return { ok: true, result: listAllDesignRegistries() };
      case 'design.describe': {
        const axis = data.axis;
        const entryId = data.id;
        if (typeof axis !== 'string' || typeof entryId !== 'string') {
          return { ok: false, errors: [{ code: 'design.invalid', message: 'Informe axis e id válidos.' }] };
        }
        const registryMap = {
          family: familyDescriptorRegistry,
          typology: typologyRegistry,
          archetype: structuralArchetypeRegistry,
          style: architecturalStyleRegistry,
          profile: artisticProfileRegistry,
        } as const;
        if (!(axis in registryMap)) {
          return { ok: false, errors: [{ code: 'design.axis.unknown', message: `Eixo de design desconhecido: ${axis}` }] };
        }
        const entry = registryMap[axis as keyof typeof registryMap].get(entryId);
        if (!entry) {
          return { ok: false, errors: [{ code: 'design.notFound', message: `Entrada "${entryId}" não encontrada em "${axis}".` }] };
        }
        return { ok: true, result: entry };
      }
      case 'design.apply': {
        const styleId = data.architecturalStyleId;
        const profileId = data.artisticProfileId;
        if (styleId === undefined && profileId === undefined) {
          return {
            ok: false,
            errors: [{ code: 'design.empty', message: 'Informe architecturalStyleId e/ou artisticProfileId.' }],
          };
        }
        let nextParameters = state.parameters;
        let nextShader = state.shader;
        let appliedFields: readonly string[] = [];
        let preservedLockedFields: readonly string[] = [];
        let preservedAuthorialOverrides: readonly string[] = [];

        if (styleId !== undefined) {
          if (typeof styleId !== 'string') {
            return { ok: false, errors: [{ code: 'design.style.invalid', message: 'architecturalStyleId deve ser string.' }] };
          }
          const familyId = resolveActiveFamilyId(state.parameters);
          const styled = applyArchitecturalStyleNonDestructively(state.parameters, familyId, styleId, lockedPaths);
          if (!styled.ok) {
            return { ok: false, errors: [{ code: styled.code, message: styled.message }] };
          }
          nextParameters = styled.parameters;
          appliedFields = styled.appliedFields;
          preservedLockedFields = styled.preservedLockedFields;
          preservedAuthorialOverrides = styled.preservedAuthorialOverrides;
        }

        if (profileId !== undefined) {
          if (typeof profileId !== 'string') {
            return { ok: false, errors: [{ code: 'design.profile.invalid', message: 'artisticProfileId deve ser string.' }] };
          }
          const profiled = applyArtisticProfile(state.shader, profileId);
          if (!profiled.ok) {
            return { ok: false, errors: [{ code: profiled.code, message: profiled.message }] };
          }
          nextShader = profiled.shader;
          if (profiled.colorProfile !== undefined) {
            const profilePath = 'parameters.architecture.artisticProfile';
            const isProfileLocked = lockedPaths.some(
              (locked) => locked === profilePath || profilePath.startsWith(`${locked}.`),
            );
            if (isProfileLocked) {
              preservedLockedFields = [...preservedLockedFields, profilePath];
            } else {
              nextParameters = setArchitectureOption(nextParameters, 'artisticProfile', profiled.colorProfile);
              appliedFields = [...appliedFields, profilePath];
            }
          }
        }

        const parsed = parseStudioDocument(serializeRecipeDocument(nextParameters, nextShader));
        if (!parsed.ok) {
          return {
            ok: false,
            errors: parsed.errors.map((error) => ({ code: error.code, message: error.message })),
          };
        }

        if (nextParameters !== state.parameters) {
          commit({ ...state, parameters: parsed.data.params, shader: parsed.data.shader });
        } else {
          state = { ...state, shader: parsed.data.shader };
        }
        if (typeof styleId === 'string') {
          activeArchitecturalStyleId = styleId;
        }
        return {
          ok: true,
          result: {
            architecturalStyleId: activeArchitecturalStyleId ?? null,
            shaderMode: state.shader.mode,
            colorProfile: getArchitectureOptions(state.parameters.architecture).artisticProfile,
            appliedFields,
            preservedLockedFields,
            preservedAuthorialOverrides,
          },
        };
      }
      case 'building.plan': {
        const familyId = resolveActiveFamilyId(state.parameters);
        return { ok: true, result: buildBuildingPlan(state.parameters, { familyId }) };
      }
      case 'surface.list': {
        const familyId = resolveActiveFamilyId(state.parameters);
        const plan = buildBuildingPlan(state.parameters, { familyId });
        const roleFilter = typeof data.role === 'string' ? data.role : undefined;
        const floorFilter = typeof data.floorIndex === 'number' ? data.floorIndex : undefined;
        const filtered = plan.surfaces.filter((surface) => {
          if (roleFilter !== undefined && surface.role !== roleFilter) return false;
          if (floorFilter !== undefined && surface.floorIndex !== floorFilter) return false;
          return true;
        });
        return { ok: true, result: filtered };
      }
      case 'surface.inspect': {
        if (typeof data.id !== 'string' || data.id.length === 0) {
          return { ok: false, errors: [{ code: 'surface.invalid', message: 'Informe um id de superfície válido.' }] };
        }
        const familyId = resolveActiveFamilyId(state.parameters);
        const plan = buildBuildingPlan(state.parameters, { familyId });
        const surface = findSurfaceInPlan(plan, data.id);
        if (!surface) {
          return { ok: false, errors: [{ code: 'surface.notFound', message: `Superfície ausente no plano: ${data.id}` }] };
        }
        const openings = plan.openings.filter((opening) => opening.surfaceId === surface.id);
        const components = plan.components.filter((component) => component.hostSurfaceId === surface.id);
        const supportsOnSurface = plan.supports.filter(
          (edge) => edge.supportedId === surface.id || edge.supporterId === surface.id,
        );
        return {
          ok: true,
          result: {
            surface,
            openings,
            components,
            supports: supportsOnSurface,
          },
        };
      }
      case 'surface.sample':
      case 'surface.frame': {
        if (typeof data.id !== 'string' || data.id.length === 0) {
          return { ok: false, errors: [{ code: 'surface.invalid', message: 'Informe um id de superfície válido.' }] };
        }
        if (typeof data.u !== 'number' || typeof data.v !== 'number' || !Number.isFinite(data.u) || !Number.isFinite(data.v)) {
          return { ok: false, errors: [{ code: 'surface.uv.invalid', message: 'Coordenadas u e v devem ser números finitos.' }] };
        }
        const familyId = resolveActiveFamilyId(state.parameters);
        const plan = buildBuildingPlan(state.parameters, { familyId });
        const surface = findSurfaceInPlan(plan, data.id);
        if (!surface) {
          return { ok: false, errors: [{ code: 'surface.notFound', message: `Superfície ausente no plano: ${data.id}` }] };
        }
        const result = id === 'surface.sample'
          ? sampleSurface(surface, data.u, data.v)
          : createSurfaceFrame(surface, data.u, data.v);
        return { ok: true, result };
      }
      case 'surface.project': {
        if (typeof data.id !== 'string' || data.id.length === 0) {
          return { ok: false, errors: [{ code: 'surface.invalid', message: 'Informe um id de superfície válido.' }] };
        }
        const rawPoint = data.point;
        if (
          !Array.isArray(rawPoint) ||
          rawPoint.length !== 3 ||
          !rawPoint.every((coord): coord is number => typeof coord === 'number' && Number.isFinite(coord))
        ) {
          return { ok: false, errors: [{ code: 'surface.point.invalid', message: 'Informe point como [x, y, z] finito.' }] };
        }
        const familyId = resolveActiveFamilyId(state.parameters);
        const plan = buildBuildingPlan(state.parameters, { familyId });
        const surface = findSurfaceInPlan(plan, data.id);
        if (!surface) {
          return { ok: false, errors: [{ code: 'surface.notFound', message: `Superfície ausente no plano: ${data.id}` }] };
        }
        return { ok: true, result: projectPointOntoSurface(surface, [rawPoint[0]!, rawPoint[1]!, rawPoint[2]!]) };
      }
      case 'surface.clipOpening': {
        if (typeof data.id !== 'string' || data.id.length === 0) {
          return { ok: false, errors: [{ code: 'surface.invalid', message: 'Informe um id de superfície válido.' }] };
        }
        const { uCenter, vCenter, widthMeters, heightMeters, clearanceMeters, minimumWidthMeters, minimumHeightMeters } = data;
        if (
          typeof uCenter !== 'number' || !Number.isFinite(uCenter) ||
          typeof vCenter !== 'number' || !Number.isFinite(vCenter) ||
          typeof widthMeters !== 'number' || !Number.isFinite(widthMeters) || widthMeters <= 0 ||
          typeof heightMeters !== 'number' || !Number.isFinite(heightMeters) || heightMeters <= 0
        ) {
          return { ok: false, errors: [{ code: 'surface.opening.invalid', message: 'Informe uCenter, vCenter, widthMeters (>0) e heightMeters (>0) finitos.' }] };
        }
        const familyId = resolveActiveFamilyId(state.parameters);
        const plan = buildBuildingPlan(state.parameters, { familyId });
        const surface = findSurfaceInPlan(plan, data.id);
        if (!surface) {
          return { ok: false, errors: [{ code: 'surface.notFound', message: `Superfície ausente no plano: ${data.id}` }] };
        }
        return {
          ok: true,
          result: clipOpeningToBoundary(surface, {
            uCenter,
            vCenter,
            widthMeters,
            heightMeters,
            ...(typeof clearanceMeters === 'number' && Number.isFinite(clearanceMeters) ? { clearanceMeters } : {}),
            ...(typeof minimumWidthMeters === 'number' && Number.isFinite(minimumWidthMeters) ? { minimumWidthMeters } : {}),
            ...(typeof minimumHeightMeters === 'number' && Number.isFinite(minimumHeightMeters) ? { minimumHeightMeters } : {}),
          }),
        };
      }
      case 'component.list': {
        const category = typeof data.category === 'string' ? data.category : undefined;
        const all = componentDescriptorRegistry.list();
        return {
          ok: true,
          result: category ? all.filter((entry) => entry.category === category) : all,
        };
      }
      case 'component.describe': {
        if (typeof data.id !== 'string' || data.id.length === 0) {
          return { ok: false, errors: [{ code: 'component.invalid', message: 'Informe um id de componente válido.' }] };
        }
        const descriptor = componentDescriptorRegistry.get(data.id);
        if (!descriptor) {
          return { ok: false, errors: [{ code: 'component.unknown', message: `Componente desconhecido: ${data.id}` }] };
        }
        return { ok: true, result: descriptor };
      }
      case 'component.validate': {
        if (typeof data.id !== 'string' || data.id.length === 0) {
          return { ok: false, errors: [{ code: 'component.invalid', message: 'Informe um id de componente válido.' }] };
        }
        if (!isRecord(data.values)) {
          return { ok: false, errors: [{ code: 'component.values.invalid', message: 'Informe values como objeto de parâmetros.' }] };
        }
        const outcome = validateComponentParameters(data.id, data.values);
        if (!outcome.ok) {
          return {
            ok: false,
            result: outcome,
            errors: outcome.errors.map((error) => ({ code: error.code, message: error.message })),
          };
        }
        return { ok: true, result: outcome };
      }
      case 'spatial.conflicts':
        return { ok: true, result: analyzeSceneSpatialConflicts(building.buildingGroup) };
      case 'spatial.supports':
        return { ok: true, result: analyzeSceneSupportGraph(building.buildingGroup) };
      case 'spatial.resolve': {
        const shouldApply = data.apply !== false;
        const maxIterations = typeof data.maxIterations === 'number' && Number.isInteger(data.maxIterations)
          ? data.maxIterations
          : undefined;
        const outcome = resolveSpatialConflictsTransactional(state.parameters, {
          lockedPaths,
          ...(maxIterations !== undefined ? { maxIterations } : {}),
        });
        if (!outcome.ok) {
          return {
            ok: false,
            result: outcome,
            errors: outcome.remainingDiagnostics.map((diag) => ({ code: diag.code, message: diag.message })),
          };
        }
        if (shouldApply && outcome.appliedPatches.length > 0) {
          const applied = runCommand('parameters.set', { parameters: outcome.parameters });
          if (!applied.ok) return applied;
        }
        return { ok: true, result: outcome };
      }
      case 'override.list':
        return { ok: true, result: [...instanceOverrides] };
      case 'override.set': {
        if (typeof data.targetPath !== 'string' || typeof data.scope !== 'string' || !isRecord(data.values)) {
          return {
            ok: false,
            errors: [{ code: 'override.invalid', message: 'Informe targetPath (string), scope (string) e values (objeto).' }],
          };
        }
        const candidate: InstanceOverride = {
          targetPath: data.targetPath,
          scope: data.scope as OverrideScope,
          values: data.values,
        };
        const familyId = resolveActiveFamilyId(state.parameters);
        const plan = buildBuildingPlan(state.parameters, { familyId });
        const validationDiagnostics = validateInstanceOverride(candidate, plan);
        if (validationDiagnostics.length > 0) {
          return {
            ok: false,
            errors: validationDiagnostics.map((entry) => ({ code: entry.code, message: entry.message })),
          };
        }
        const nextList = upsertInstanceOverride(instanceOverrides, candidate);
        const applied = applyInstanceOverridesToParameters(baseParametersBeforeOverrides, nextList, lockedPaths);
        if (!applied.ok) {
          return {
            ok: false,
            errors: applied.diagnostics.map((entry) => ({ code: entry.code, message: entry.message })),
          };
        }
        const parsed = parseStudioDocument(serializeRecipeDocument(applied.parameters, state.shader));
        if (!parsed.ok) {
          return {
            ok: false,
            errors: parsed.errors.map((error) => ({ code: error.code, message: error.message })),
          };
        }
        instanceOverrides = nextList;
        commit({ ...state, parameters: parsed.data.params });
        return {
          ok: true,
          result: {
            overrides: [...instanceOverrides],
            appliedCount: applied.appliedOverrides.length,
            diagnostics: applied.diagnostics,
          },
        };
      }
      case 'override.inspect': {
        const rawTargets = Array.isArray(data.targetPaths)
          ? data.targetPaths
          : typeof data.targetPath === 'string'
            ? [data.targetPath]
            : undefined;
        if (!rawTargets || !rawTargets.every((entry): entry is string => typeof entry === 'string' && entry.length > 0)) {
          return {
            ok: false,
            errors: [{ code: 'override.inspect.invalid', message: 'Informe targetPaths como lista de caminhos válidos.' }],
          };
        }
        return {
          ok: true,
          result: resolveEffectiveValues(state.parameters, instanceOverrides, rawTargets),
        };
      }
      case 'override.reset': {
        const targetPath = typeof data.targetPath === 'string' ? data.targetPath : undefined;
        const scope = typeof data.scope === 'string' ? (data.scope as OverrideScope) : undefined;
        const remaining = resetInstanceOverrides(instanceOverrides, {
          ...(targetPath ? { targetPath } : {}),
          ...(scope ? { scope } : {}),
        });
        const reapplied = applyInstanceOverridesToParameters(baseParametersBeforeOverrides, remaining, lockedPaths);
        const parsed = parseStudioDocument(serializeRecipeDocument(reapplied.parameters, state.shader));
        if (!parsed.ok) {
          return {
            ok: false,
            errors: parsed.errors.map((error) => ({ code: error.code, message: error.message })),
          };
        }
        instanceOverrides = remaining;
        commit({ ...state, parameters: parsed.data.params });
        return {
          ok: true,
          result: {
            remainingOverrides: [...instanceOverrides],
          },
        };
      }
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
