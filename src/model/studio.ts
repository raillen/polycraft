import type { BuildingParameters } from './parameters';
import { copyPreset } from './presets';
import type { PresetName } from './presets';
import type { ShaderSettings, ViewportSettings } from './settings';

export interface StudioState {
  activePreset: PresetName;
  isVariation?: boolean;
  parameters: BuildingParameters;
  shader: ShaderSettings;
  viewport: ViewportSettings;
}

export function createInitialState(activePreset: PresetName = 'modernHouse'): StudioState {
  return {
    activePreset,
    parameters: copyPreset(activePreset),
    shader: { mode: 'standard', celBands: 3, outlineWidth: 0.035, rimPower: 0.35, sunAngle: 45 },
    viewport: { isNight: false, autoRotate: false, showGrid: true, wireframe: false, showDiagnostics: false },
  };
}
