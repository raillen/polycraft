import type { ArchitectureOptions } from './architecture';
import type { AssetColors } from './parameters';

export type ArtisticProfile = ArchitectureOptions['artisticProfile'];

export interface ArtisticProfileSettings {
  saturation: number;
  contrast: number;
  tint: readonly [number, number, number];
  textureStrengthDelta: number;
  roughnessDelta: number;
  metalnessDelta: number;
}

const profileSettings: Record<ArtisticProfile, ArtisticProfileSettings> = {
  natural: { saturation: 1, contrast: 1, tint: [1, 1, 1], textureStrengthDelta: 0, roughnessDelta: 0, metalnessDelta: 0 },
  warm: { saturation: 0.92, contrast: 1.04, tint: [1.06, 0.98, 0.88], textureStrengthDelta: 0.08, roughnessDelta: -0.04, metalnessDelta: 0 },
  dramatic: { saturation: 1.18, contrast: 1.16, tint: [0.96, 0.98, 1.04], textureStrengthDelta: 0.12, roughnessDelta: -0.08, metalnessDelta: 0.08 },
  monochrome: { saturation: 0, contrast: 1.08, tint: [1, 1, 1], textureStrengthDelta: -0.05, roughnessDelta: 0.04, metalnessDelta: -0.03 },
};

export function getArtisticProfileSettings(profile: ArtisticProfile | undefined): ArtisticProfileSettings {
  return profileSettings[profile ?? 'natural'];
}

export function resolveArtisticFinish(roughness: number, metalness: number, profile: ArtisticProfile | undefined) {
  const settings = getArtisticProfileSettings(profile);
  return {
    roughness: Math.max(0.05, Math.min(1, roughness + settings.roughnessDelta)),
    metalness: Math.max(0, Math.min(1, metalness + settings.metalnessDelta)),
  };
}

export function applyArtisticProfile(colors: AssetColors, profile: ArtisticProfile | undefined): AssetColors {
  return Object.fromEntries(Object.entries(colors).map(([name, color]) => [name, applyArtisticProfileColor(color, profile)])) as AssetColors;
}

export function applyArtisticProfileColor(color: string, profile: ArtisticProfile | undefined) {
  return transformColor(color, getArtisticProfileSettings(profile));
}

function transformColor(color: string, settings: ArtisticProfileSettings) {
  const original = parseColor(color);
  const luminance = original[0]! * 0.2126 + original[1]! * 0.7152 + original[2]! * 0.0722;
  const channels = original.map(channel => {
    const saturated = luminance + (channel - luminance) * settings.saturation;
    const contrasted = (saturated - 0.5) * settings.contrast + 0.5;
    return contrasted;
  });
  return `#${channels.map((channel, index) => Math.round(Math.max(0, Math.min(1, channel * settings.tint[index]!)) * 255)
    .toString(16).padStart(2, '0')).join('')}`;
}

function parseColor(color: string): [number, number, number] {
  const value = Number.parseInt(color.slice(1), 16);
  return [((value >> 16) & 255) / 255, ((value >> 8) & 255) / 255, (value & 255) / 255];
}
