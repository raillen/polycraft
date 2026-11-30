import type { BuildingParameters } from './parameters';
import { copyPreset } from './presets';
import type { PresetName } from './presets';
import type { ShaderSettings, ViewportSettings } from './settings';

export interface StudioState {
  activePreset: PresetName;
  documentName: string;
  seed: number | null;
  isVariation?: boolean;
  parameters: BuildingParameters;
  shader: ShaderSettings;
  viewport: ViewportSettings;
}

export function createInitialState(activePreset: PresetName = 'modernHouse'): StudioState {
  return {
    activePreset,
    documentName: activePreset === 'mushroomHouse' ? 'Casa-cogumelo' : activePreset === 'hiveHouse' ? 'Casa-colmeia' : 'Casa moderna',
    seed: null,
    parameters: copyPreset(activePreset),
    shader: { mode: 'standard', celBands: 3, outlineWidth: 0.035, rimPower: 0.35, sunAngle: 45, ambientOcclusion: false },
    viewport: { isNight: false, autoRotate: false, showGrid: true, wireframe: false, showDiagnostics: false, renderQuality: 'balanced' },
  };
}
