export const shaderModes = ['standard', 'realisticLowPoly', 'toon', 'comic', 'clay', 'blueprint', 'holo'] as const;
export type ShaderMode = (typeof shaderModes)[number];

export interface ShaderSettings {
  mode: ShaderMode;
  celBands: number;
  outlineWidth: number;
  rimPower: number;
  sunAngle: number;
}

export interface ViewportSettings {
  isNight: boolean;
  autoRotate: boolean;
  showGrid: boolean;
  wireframe: boolean;
  showDiagnostics: boolean;
}
