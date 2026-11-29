import type { BuildingParameters } from '../model/parameters';
import type { ShaderSettings, ViewportSettings } from '../model/settings';
import type { CameraPose } from '../rendering/camera';

export interface PresentationSnapshot {
  title: string;
  parameters: BuildingParameters;
  shader: ShaderSettings;
  viewport: ViewportSettings;
  camera: CameraPose;
  aspect: number;
}
