export const shaderModes = [
  'standard', 'realisticLowPoly', 'retroPs1', 'toon', 'comic', 'clay', 'blueprint', 'holo',
  'matcapStudio', 'xray', 'sketch', 'dither', 'triplanar',
] as const;
export type ShaderMode = (typeof shaderModes)[number];
export const renderQualities = ['performance', 'balanced', 'high'] as const;
export type RenderQuality = (typeof renderQualities)[number];

export interface ShaderSettings {
  mode: ShaderMode;
  celBands: number;
  outlineWidth: number;
  rimPower: number;
  sunAngle: number;
  ambientOcclusion: boolean;
}

export interface ViewportSettings {
  isNight: boolean;
  autoRotate: boolean;
  showGrid: boolean;
  wireframe: boolean;
  showDiagnostics: boolean;
  renderQuality: RenderQuality;
}
