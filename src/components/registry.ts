import { StrictRegistry } from '../core/registries';
import { optionValues } from '../model/parameters';
import type { ComponentDescriptor } from './contracts';

export const componentDescriptorRegistry = new StrictRegistry<ComponentDescriptor>([
  {
    id: 'foundation',
    version: 1,
    name: 'Fundação sincronizada (Retangular / L / T / U)',
    category: 'structural',
    mountingMode: 'rigid',
    contactPolicy: 'fixed',
    hostSurfaceRoles: ['foundation'],
    materialSlots: ['accent'],
    compatibleStyles: ['minimalist', 'scandinavian', 'urban-contemporary', 'storybook-vernacular', 'alpine', 'vernacular-rural', 'medieval', 'mediterranean', 'brutalism'],
    parameters: [
      { id: 'foundationHeight', unit: 'm', min: 0.1, max: 1.2, defaultValue: 0.45 },
      { id: 'foundationShape', unit: 'enum', defaultValue: 'rectangle', enumValues: ['rectangle', 'lShape', 'tShape', 'uShape'] },
    ],
    acceptanceRule: 'Base contínua apoiada em y=0 acompanhando a planta das alas e do telhado.',
  },
  {
    id: 'wall-panel',
    version: 1,
    name: 'Painel de fachada com vãos reais',
    category: 'structural',
    mountingMode: 'rigid',
    contactPolicy: 'fixed',
    hostSurfaceRoles: ['facade'],
    materialSlots: ['wall', 'accent'],
    compatibleStyles: ['minimalist', 'scandinavian', 'urban-contemporary', 'storybook-vernacular', 'alpine', 'vernacular-rural', 'medieval', 'mediterranean', 'brutalism'],
    parameters: [
      { id: 'floorHeight', unit: 'm', min: 1.8, max: 3.4, defaultValue: 2.4 },
      { id: 'wallTexture', unit: 'enum', defaultValue: 'stucco', enumValues: optionValues.wallTexture },
      { id: 'hasDetailedFacade', unit: 'boolean', defaultValue: true },
    ],
    acceptanceRule: 'Recortes reais de vãos sem z-fighting e normais apontando para fora.',
  },
  {
    id: 'door-assembly',
    version: 1,
    name: 'Conjunto de porta de entrada articulado',
    category: 'opening',
    mountingMode: 'rigid',
    contactPolicy: 'reposition',
    hostSurfaceRoles: ['facade', 'organic-stem', 'hex-front'],
    materialSlots: ['door', 'frame', 'glass'],
    compatibleStyles: ['minimalist', 'scandinavian', 'urban-contemporary', 'storybook-vernacular', 'alpine', 'vernacular-rural', 'medieval', 'mediterranean', 'brutalism', 'fairy-fantasy', 'biomimetic'],
    parameters: [
      { id: 'doorType', unit: 'enum', defaultValue: 'modern', enumValues: optionValues.doorType },
      { id: 'doorWidth', unit: 'm', min: 0.75, max: 2.4, defaultValue: 1.25 },
      { id: 'doorHeight', unit: 'm', min: 1.5, max: 2.75, defaultValue: 1.95 },
    ],
    articulation: {
      kind: 'hinge-swing',
      axis: 'y',
      minValue: 0,
      maxValue: 95,
      states: ['closed', 'ajar', 'open'],
    },
    acceptanceRule: 'Folha cobre o vão fechada, abre sem atravessar obstáculos e preserva corredor livre.',
  },
  {
    id: 'window-assembly',
    version: 1,
    name: 'Conjunto de janela paramétrica articulada',
    category: 'opening',
    mountingMode: 'rigid',
    contactPolicy: 'resize',
    hostSurfaceRoles: ['facade', 'organic-stem', 'hex-shell'],
    materialSlots: ['frame', 'glass'],
    compatibleStyles: ['minimalist', 'scandinavian', 'urban-contemporary', 'storybook-vernacular', 'alpine', 'vernacular-rural', 'medieval', 'mediterranean', 'brutalism', 'fairy-fantasy'],
    parameters: [
      { id: 'windowType', unit: 'enum', defaultValue: 'modern', enumValues: optionValues.windowType },
      { id: 'windowWidth', unit: 'm', min: 0.5, max: 2.4, defaultValue: 1.3 },
      { id: 'windowHeight', unit: 'm', min: 0.5, max: 2.0, defaultValue: 1.25 },
      { id: 'windowFrame', unit: 'm', min: 0.04, max: 0.18, defaultValue: 0.08 },
    ],
    articulation: {
      kind: 'hinge-swing',
      axis: 'y',
      minValue: 0,
      maxValue: 75,
      states: ['closed', 'ajar', 'open'],
    },
    acceptanceRule: 'Moldura encaixada no vão recortado, vidro recuado e sem colisão com portas ou cantos.',
  },
  {
    id: 'shutter',
    version: 1,
    name: 'Veneziana articulada',
    category: 'facade-accessory',
    mountingMode: 'rigid',
    contactPolicy: 'resize',
    hostSurfaceRoles: ['facade'],
    materialSlots: ['frame', 'door'],
    compatibleStyles: ['storybook-vernacular', 'alpine', 'medieval', 'mediterranean'],
    parameters: [
      { id: 'shutterStyle', unit: 'enum', defaultValue: 'louvered', enumValues: ['louvered', 'paneled', 'bifold'] },
      { id: 'shutters', unit: 'enum', defaultValue: 'none', enumValues: ['none', 'open', 'ajar', 'closed'] },
    ],
    articulation: {
      kind: 'hinge-swing',
      axis: 'y',
      minValue: 0,
      maxValue: 165,
      states: ['closed', 'ajar', 'open'],
    },
    acceptanceRule: 'Cada folha consulta obstáculos no percurso de giro (ex.: guarda-corpo ou fachada vizinha).',
  },
  {
    id: 'roof-shell',
    version: 1,
    name: 'Cobertura paramétrica (plana, inclinada, gambrel, A-frame, L/T/U)',
    category: 'roofing',
    mountingMode: 'rigid',
    contactPolicy: 'fixed',
    hostSurfaceRoles: ['roof'],
    materialSlots: ['roof', 'frame', 'accent'],
    compatibleStyles: ['minimalist', 'scandinavian', 'urban-contemporary', 'storybook-vernacular', 'alpine', 'vernacular-rural', 'medieval', 'mediterranean', 'brutalism'],
    parameters: [
      { id: 'roofType', unit: 'enum', defaultValue: 'flat', enumValues: optionValues.roofType },
      { id: 'roofHeight', unit: 'm', min: 0.3, max: 12, defaultValue: 1.5 },
      { id: 'roofOverhang', unit: 'm', min: 0, max: 1.2, defaultValue: 0.35 },
    ],
    acceptanceRule: 'Cobre integralmente o perímetro das paredes e alas sem lacunas nem calhas flutuantes.',
  },
  {
    id: 'gutter',
    version: 1,
    name: 'Calha de beiral ancorada à água',
    category: 'roofing',
    mountingMode: 'rigid',
    contactPolicy: 'reposition',
    hostSurfaceRoles: ['roof'],
    materialSlots: ['frame'],
    compatibleStyles: ['storybook-vernacular', 'alpine', 'medieval', 'mediterranean'],
    parameters: [
      { id: 'roofOverhang', unit: 'm', min: 0, max: 1.2, defaultValue: 0.4 },
    ],
    acceptanceRule: 'Ancorada exatamente na borda inferior da água inclinada, sem gap horizontal ou flutuação.',
  },
  {
    id: 'chimney',
    version: 1,
    name: 'Chaminé ancorada à cobertura',
    category: 'roofing',
    mountingMode: 'rigid',
    contactPolicy: 'reposition',
    hostSurfaceRoles: ['roof', 'organic-cap'],
    materialSlots: ['accent', 'roof'],
    compatibleStyles: ['storybook-vernacular', 'alpine', 'medieval', 'mediterranean', 'fairy-fantasy'],
    parameters: [
      { id: 'hasChimney', unit: 'boolean', defaultValue: true },
    ],
    acceptanceRule: 'Base embutida na superfície do telhado/chapéu sem atravessar vãos ou acessos.',
  },
  {
    id: 'balcony-railing',
    version: 1,
    name: 'Sacada e guarda-corpo contínuo',
    category: 'circulation',
    mountingMode: 'rigid',
    contactPolicy: 'resize',
    hostSurfaceRoles: ['facade', 'hex-front'],
    materialSlots: ['accent', 'frame', 'glass'],
    compatibleStyles: ['minimalist', 'scandinavian', 'urban-contemporary', 'storybook-vernacular', 'alpine', 'medieval', 'mediterranean', 'brutalism', 'biomimetic'],
    parameters: [
      { id: 'balconyDepth', unit: 'm', min: 0.6, max: 2.0, defaultValue: 1.15 },
      { id: 'railingType', unit: 'enum', defaultValue: 'glass', enumValues: optionValues.railingType },
    ],
    acceptanceRule: 'Piso na cota da soleira, corrimão chanfrado nos cantos e passagem alinhada à porta.',
  },
  {
    id: 'stair-circulation',
    version: 1,
    name: 'Escada paramétrica (reta, L, U, espiral, balanço)',
    category: 'circulation',
    mountingMode: 'rigid',
    contactPolicy: 'reposition',
    hostSurfaceRoles: ['facade', 'floor-slab', 'hex-front'],
    materialSlots: ['accent', 'frame'],
    compatibleStyles: ['minimalist', 'scandinavian', 'urban-contemporary', 'alpine', 'medieval', 'biomimetic'],
    parameters: [
      { id: 'stairLayout', unit: 'enum', defaultValue: 'straight', enumValues: ['straight', 'corner', 'switchback', 'spiral', 'cantilever'] },
    ],
    acceptanceRule: 'Conecta exatamente a cota inferior à cota do patamar superior sem obstruir aberturas.',
  },
  {
    id: 'sign-panel',
    version: 1,
    name: 'Placa personalizada (Neon / Madeira / Metal)',
    category: 'facade-accessory',
    mountingMode: 'rigid',
    contactPolicy: 'reposition',
    hostSurfaceRoles: ['facade', 'roof'],
    materialSlots: ['accent', 'frame'],
    compatibleStyles: ['minimalist', 'urban-contemporary', 'medieval', 'storybook-vernacular'],
    parameters: [
      { id: 'signText', unit: 'string', defaultValue: '' },
      { id: 'signStyle', unit: 'enum', defaultValue: 'neon', enumValues: ['neon', 'wood', 'metal'] },
      { id: 'signPlacement', unit: 'enum', defaultValue: 'facade', enumValues: ['roof', 'facade', 'hanging'] },
    ],
    acceptanceRule: 'Texto sempre autoral; placa não sobrepõe janelas, toldo ou borda do telhado.',
  },
  {
    id: 'organic-rigid-fixture',
    version: 1,
    name: 'Adaptador rígido sobre casca orgânica (Casa-cogumelo)',
    category: 'organic-adapter',
    mountingMode: 'rigid',
    contactPolicy: 'reposition',
    hostSurfaceRoles: ['organic-stem', 'organic-cap'],
    materialSlots: ['door', 'frame', 'glass'],
    compatibleStyles: ['fairy-fantasy'],
    parameters: [
      { id: 'bendX', unit: 'm', min: -0.25, max: 0.25, defaultValue: 0 },
      { id: 'bendZ', unit: 'm', min: -0.25, max: 0.25, defaultValue: 0 },
      { id: 'twist', unit: 'deg', min: -6, max: 6, defaultValue: 0 },
    ],
    acceptanceRule: 'Acompanha posição e normal da superfície deformada mantendo escala rígida [1,1,1] do hardware.',
  },
  {
    id: 'hex-cellular-module',
    version: 1,
    name: 'Módulo celular hexagonal frontal (+Z)',
    category: 'cellular-module',
    mountingMode: 'rigid',
    contactPolicy: 'fixed',
    hostSurfaceRoles: ['hex-front', 'hex-back', 'hex-shell'],
    materialSlots: ['wall', 'frame', 'glass'],
    compatibleStyles: ['biomimetic'],
    parameters: [
      { id: 'cellRadius', unit: 'm', min: 2, max: 6, defaultValue: 3 },
      { id: 'cellDepth', unit: 'm', min: 2.5, max: 6, defaultValue: 4 },
      { id: 'glassRecess', unit: 'm', min: 0, max: 1.2, defaultValue: 0.15 },
    ],
    articulation: {
      kind: 'sliding-track',
      axis: 'x',
      minValue: 0,
      maxValue: 1,
      states: ['closed', 'open'],
    },
    acceptanceRule: 'Face hexagonal mantida em +Z, interfaces compartilhadas sem paredes duplicadas e base apoiada no solo.',
  },
]);

export interface ComponentValidationOutcome {
  readonly ok: boolean;
  readonly componentId: string;
  readonly errors: readonly { readonly code: string; readonly message: string }[];
}

export function validateComponentParameters(
  componentId: string,
  values: Readonly<Record<string, unknown>>,
): ComponentValidationOutcome {
  const descriptor = componentDescriptorRegistry.get(componentId);
  if (!descriptor) {
    return {
      ok: false,
      componentId,
      errors: [{ code: 'component.unknown', message: `Componente desconhecido: ${componentId}` }],
    };
  }

  const errors: Array<{ code: string; message: string }> = [];
  const allowedIds = new Set(descriptor.parameters.map((parameter) => parameter.id));

  for (const key of Object.keys(values)) {
    if (!allowedIds.has(key)) {
      errors.push({
        code: 'component.parameter.unknown',
        message: `Parâmetro desconhecido "${key}" no componente "${componentId}".`,
      });
    }
  }

  for (const spec of descriptor.parameters) {
    const candidate = values[spec.id];
    if (candidate === undefined) continue;

    if (spec.unit === 'boolean') {
      if (typeof candidate !== 'boolean') {
        errors.push({ code: 'component.parameter.type', message: `"${spec.id}" deve ser booleano.` });
      }
      continue;
    }

    if (spec.unit === 'string') {
      if (typeof candidate !== 'string') {
        errors.push({ code: 'component.parameter.type', message: `"${spec.id}" deve ser texto.` });
      }
      continue;
    }

    if (spec.unit === 'enum') {
      if (typeof candidate !== 'string' || !spec.enumValues?.includes(candidate)) {
        errors.push({
          code: 'component.parameter.enum',
          message: `"${spec.id}" deve ser um de: ${spec.enumValues?.join(', ') ?? ''}.`,
        });
      }
      continue;
    }

    if (typeof candidate !== 'number' || !Number.isFinite(candidate)) {
      errors.push({ code: 'component.parameter.type', message: `"${spec.id}" deve ser número finito.` });
      continue;
    }
    if (spec.min !== undefined && candidate < spec.min) {
      errors.push({ code: 'component.parameter.range', message: `"${spec.id}" abaixo do mínimo ${spec.min}.` });
    }
    if (spec.max !== undefined && candidate > spec.max) {
      errors.push({ code: 'component.parameter.range', message: `"${spec.id}" acima do máximo ${spec.max}.` });
    }
  }

  return { ok: errors.length === 0, componentId, errors };
}
