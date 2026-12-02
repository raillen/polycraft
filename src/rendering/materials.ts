import * as Three from 'three';
import type { CreateMaterial, MaterialOptions } from '../building/materials';
import type { BuildingParameters } from '../model/parameters';
import { getArtisticProfileSettings, resolveArtisticFinish } from '../model/artistic-profiles';
import type { ShaderSettings, ViewportSettings } from '../model/settings';
import { getSunDirection } from './lighting';
import { bakeFacadeWear } from './facade-wear';
import { outlineFragmentShader, outlineVertexShader, shaderDefinitions } from './shaders';
import type { ProceduralTextures } from './textures';
import type { RealisticTextures, RealisticTextureSet } from './realistic-textures';
import { configureRealisticMaterial } from './realistic-material';
import { createGradientMap } from './gradient-map';
import { createMatcapTexture } from './matcap';
import { configureTriplanarMaterial } from './triplanar-material';
import type { CustomMaterialOverride, CustomMaterialSlot } from '../model/custom-materials';
import { createCustomSlotTextures } from './custom-materials';
import type { LoadedCustomTextures } from './custom-materials';
import { createWeatheredSurfaceMaps } from './weathering-maps';
import { requireDrawingContext } from './drawing-context';
import type { WeatheredSurfaceMaps } from './weathering-maps';
import {
  createPs1QuantizedTexture,
  createPs1ShaderMaterial,
  createPs1SharedUniforms,
  syncPs1SharedUniforms,
} from './ps1-material';

interface MaterialSettings {
  parameters: BuildingParameters;
  shader: ShaderSettings;
  viewport: ViewportSettings;
  textures: ProceduralTextures;
  realisticTextures?: RealisticTextures;
  environment: Three.CubeTexture;
  precision: 'highp' | 'mediump';
}

export function createMaterialSet(settings: MaterialSettings) {
  const materials: Three.Material[] = [];
  const ownedTextures: Three.Texture[] = [];
  const shaderUniforms: ReturnType<typeof createShaderUniforms>[] = [];
  const outlineColor = new Three.Color();
  const screenResolution = new Three.Vector2(1, 1);
  const artisticProfile = getArtisticProfileSettings(settings.parameters.architecture?.artisticProfile);
  const weatheringMapCache = new Map<string, WeatheredSurfaceMaps>();
  const monochromeTextureCache = new Map<Three.Texture, Three.Texture>();
  const ps1TextureCache = new Map<Three.Texture, Three.Texture>();
  const customSlotTextureCache = new Map<CustomMaterialSlot, LoadedCustomTextures>();
  const ps1SharedUniforms = createPs1SharedUniforms();
  let ps1FogNear = 24.0;
  let ps1FogFar = 68.0;
  let gradientMap = createGradientMap(settings.shader.celBands);
  const matcapTexture = createMatcapTexture();
  ownedTextures.push(gradientMap, matcapTexture);
  const outlineUniforms = { outlineWidth: { value: settings.shader.outlineWidth }, outlineColorValue: { value: outlineColor } };
  const outlineMaterial = shaderDefinitions[settings.shader.mode].usesOutline && !settings.viewport.wireframe
    ? new Three.ShaderMaterial({
        vertexShader: outlineVertexShader,
        fragmentShader: outlineFragmentShader,
        side: Three.BackSide,
        precision: settings.precision,
        uniforms: outlineUniforms,
      })
    : null;
  if (outlineMaterial) materials.push(outlineMaterial);

  function getCustomSlotOverride(slot: CustomMaterialSlot | undefined): {
    override?: CustomMaterialOverride;
    textures?: LoadedCustomTextures;
  } {
    if (!slot) return {};
    const override = settings.parameters.customMaterials?.[slot];
    if (!override) return {};
    let loaded = customSlotTextureCache.get(slot);
    if (!loaded && (override.mapDataUrl || override.normalDataUrl || override.roughnessDataUrl)) {
      loaded = createCustomSlotTextures(override, ownedTextures);
      customSlotTextureCache.set(slot, loaded);
    }
    return { override, textures: loaded };
  }

  const createMaterial: CreateMaterial = (colorValue, options = {}) => {
    const { override: customOverride, textures: customTextures } = getCustomSlotOverride(options.slot);
    const effectiveOptions: MaterialOptions = customOverride
      ? {
          ...options,
          roughness: customOverride.roughness ?? options.roughness,
          metalness: customOverride.metalness ?? options.metalness,
        }
      : options;
    const color = new Three.Color(customOverride?.color ?? colorValue);
    const textureKey = effectiveOptions.textureKey ?? 'none';
    const sourceTexture = settings.textures[textureKey];
    const hasCustomAlbedo = customTextures?.map !== undefined;
    const textureStrength = textureKey === 'none' && !hasCustomAlbedo ? 0
      : hasCustomAlbedo
        ? 1
        : Three.MathUtils.clamp(settings.parameters.textureStrength + artisticProfile.textureStrengthDelta, 0, 1);
    const usesTexture = textureStrength > 0.02;
    const isStandard = settings.shader.mode === 'standard';
    const isRealistic = settings.shader.mode === 'realisticLowPoly';
    const isTriplanar = settings.shader.mode === 'triplanar';
    const isMatcap = settings.shader.mode === 'matcapStudio';
    const isRetroPs1 = settings.shader.mode === 'retroPs1';
    const isPbr = isStandard || isRealistic || isTriplanar;
    const realisticTexture = (isRealistic || isTriplanar) && textureKey !== 'none' && !hasCustomAlbedo
      ? settings.realisticTextures?.[textureKey]
      : undefined;
    const hasRealisticTexture = realisticTexture !== undefined && usesTexture;
    const monochromeMap = artisticProfile.saturation === 0 && usesTexture
      ? getMonochromeTexture(customTextures?.map ?? (hasRealisticTexture ? realisticTexture.map : sourceTexture.map))
      : undefined;
    const texture = monochromeMap
      ? { ...sourceTexture, map: monochromeMap }
      : customTextures?.map
        ? { ...sourceTexture, map: customTextures.map }
        : sourceTexture;
    const effectiveRealisticTexture = monochromeMap && realisticTexture
      ? { ...realisticTexture, map: monochromeMap }
      : realisticTexture;
    const usesRealisticTexture = effectiveRealisticTexture !== undefined && usesTexture && !hasCustomAlbedo;
    const usesStandardTexture = isPbr && !usesRealisticTexture;
    const proceduralMaps = effectiveOptions.facadeWear && usesStandardTexture && usesTexture && effectiveOptions.hasSurfaceMaps
      ? texture.getSurfaceMaps() : undefined;
    const baked = effectiveOptions.facadeWear ? bakeFacadeWear(effectiveOptions.facadeWear, {
      color: usesRealisticTexture ? effectiveRealisticTexture.map : usesStandardTexture && !usesTexture ? undefined : texture.map,
      normal: customTextures?.normalMap ?? (usesRealisticTexture ? effectiveRealisticTexture.normal : proceduralMaps?.normalMap),
      roughness: customTextures?.roughnessMap ?? (usesRealisticTexture ? effectiveRealisticTexture.orm : proceduralMaps?.roughnessMetalnessMap),
      colorOpacity: usesRealisticTexture || usesStandardTexture ? 1 : textureStrength,
      neutralColor: isPbr ? '#ffffff' : '#ececec',
    }) : undefined;
    if (baked) {
      ownedTextures.push(baked.map);
      if (baked.normalMap) ownedTextures.push(baked.normalMap);
      if (baked.roughnessMetalnessMap) ownedTextures.push(baked.roughnessMetalnessMap);
    }
    let material: Three.Material;

    if (isMatcap) {
      material = effectiveOptions.isGlass
        ? createReflectiveGlass(color, effectiveOptions.opacity ?? 1, settings)
        : createMatcapMaterial(color, effectiveOptions, texture, textureStrength, settings, baked, matcapTexture);
    } else if (isRetroPs1) {
      const ps1Map = getPs1Texture(baked?.map ?? texture.map);
      material = createPs1ShaderMaterial(
        color,
        ps1Map,
        baked ? 1 : textureStrength,
        effectiveOptions,
        ps1SharedUniforms,
        settings.viewport.wireframe,
        settings.precision,
      );
    } else if (isPbr) {
      if (effectiveOptions.isGlass) {
        material = createReflectiveGlass(color, effectiveOptions.opacity ?? 1, settings);
      } else if (isTriplanar && !hasCustomAlbedo) {
        material = createTriplanarMaterial(color, effectiveOptions, texture, effectiveRealisticTexture, textureStrength, settings, baked);
      } else if (usesRealisticTexture) {
        const baseMaterial = createStandardMaterial(color, effectiveOptions, texture, 0, settings);
        const surfaceTextures = baked ? {
          ...effectiveRealisticTexture,
          map: baked.map,
          normal: baked.normalMap ?? effectiveRealisticTexture.normal,
          orm: baked.roughnessMetalnessMap ?? effectiveRealisticTexture.orm,
        } : effectiveRealisticTexture;
        material = configureRealisticMaterial(baseMaterial, surfaceTextures, textureStrength, effectiveOptions.bumpScale ?? 0.04);
      } else {
        material = createStandardMaterial(color, effectiveOptions, texture, textureStrength, settings, baked, customOverride, customTextures);
      }
    } else {
      const uniforms = createShaderUniforms(color, baked?.map ?? texture.map, baked ? 1 : textureStrength, effectiveOptions, screenResolution, gradientMap);
      shaderUniforms.push(uniforms);
      material = createCustomMaterial(settings, effectiveOptions, uniforms);
    }
    if (options.weathering) {
      material.vertexColors = true;
      material.userData.weathering = options.weathering;
      if (!options.facadeWear && (material instanceof Three.MeshStandardMaterial || material instanceof Three.MeshMatcapMaterial)) {
        const hasNormalMap = material.normalMap !== null;
        const fallbackSurfaceMaps = !hasNormalMap && material.bumpMap ? texture.getSurfaceMaps() : undefined;
        const baseNormal = material.normalMap ?? fallbackSurfaceMaps?.normalMap ?? undefined;
        const baseOrm = material instanceof Three.MeshStandardMaterial
          ? material.roughnessMap ?? material.metalnessMap ?? undefined
          : undefined;
        const { roughness, metalness } = resolveArtisticFinish(
          options.roughness ?? 0.78, options.metalness ?? 0.05, settings.parameters.architecture?.artisticProfile,
        );
        const ormMetalnessIsAbsolute = material instanceof Three.MeshStandardMaterial && material.metalness === 1;
        const maps = getWeatheredMaps(
          options.weathering, baseNormal, baseOrm, roughness, metalness, ormMetalnessIsAbsolute,
        );
        material.normalMap = maps.normal;
        if (!hasNormalMap) material.normalScale.setScalar(textureStrength);
        material.bumpMap = null;
        material.bumpScale = 0;
        if (material instanceof Three.MeshStandardMaterial) {
          material.aoMap = maps.orm;
          material.aoMapIntensity = 1;
          material.roughnessMap = maps.orm;
          material.metalnessMap = maps.orm;
          material.roughness = 1;
          material.metalness = 1;
          const triplanarData = material.userData.triplanar as { textures?: RealisticTextureSet } | undefined;
          if (triplanarData?.textures) {
            triplanarData.textures = { ...triplanarData.textures, normal: maps.normal, orm: maps.orm };
          }
        }
      }
    }
    materials.push(material);
    return material;
  };

  function getWeatheredMaps(
    plan: NonNullable<MaterialOptions['weathering']>,
    baseNormal: Three.Texture | undefined,
    baseOrm: Three.Texture | undefined,
    roughness: number,
    metalness: number,
    ormMetalnessIsAbsolute: boolean,
  ) {
    const key = [plan.surface, plan.level, plan.intensity, plan.mossAmount, plan.seed,
      baseNormal?.uuid ?? 'neutral-normal', baseOrm?.uuid ?? 'neutral-orm', roughness, metalness,
      ormMetalnessIsAbsolute].join(':');
    const cached = weatheringMapCache.get(key);
    if (cached) return cached;
    const maps = createWeatheredSurfaceMaps(plan, baseNormal, baseOrm, roughness, metalness, ormMetalnessIsAbsolute);
    weatheringMapCache.set(key, maps);
    ownedTextures.push(maps.normal, maps.orm);
    return maps;
  }

  function getMonochromeTexture(source: Three.Texture): Three.Texture {
    const cached = monochromeTextureCache.get(source);
    if (cached) return cached;
    const image: unknown = source.image;
    let texture: Three.Texture | undefined;
    if (typeof document !== 'undefined'
        && ((typeof HTMLCanvasElement !== 'undefined' && image instanceof HTMLCanvasElement)
          || (typeof HTMLImageElement !== 'undefined' && image instanceof HTMLImageElement))
        && image.width > 0 && image.height > 0) {
      const canvas = document.createElement('canvas');
      canvas.width = image.width;
      canvas.height = image.height;
      const context = requireDrawingContext(canvas);
      context.drawImage(image, 0, 0);
      const pixels = context.getImageData(0, 0, canvas.width, canvas.height);
      for (let offset = 0; offset < pixels.data.length; offset += 4) {
        const luminance = Math.round((pixels.data[offset] ?? 0) * 0.2126
          + (pixels.data[offset + 1] ?? 0) * 0.7152 + (pixels.data[offset + 2] ?? 0) * 0.0722);
        pixels.data[offset] = luminance;
        pixels.data[offset + 1] = luminance;
        pixels.data[offset + 2] = luminance;
      }
      context.putImageData(pixels, 0, 0);
      texture = new Three.CanvasTexture(canvas);
    } else if (isRecord(image) && (image.data instanceof Uint8Array || image.data instanceof Uint8ClampedArray)
        && Number.isInteger(image.width) && Number.isInteger(image.height)
        && (image.width as number) > 0 && (image.height as number) > 0) {
      const width = image.width as number;
      const height = image.height as number;
      const data = image.data;
      if (data.length >= width * height * 4) {
        const monochrome = new Uint8ClampedArray(data.length);
        for (let offset = 0; offset < data.length; offset += 4) {
          const luminance = Math.round((data[offset] ?? 0) * 0.2126
            + (data[offset + 1] ?? 0) * 0.7152 + (data[offset + 2] ?? 0) * 0.0722);
          monochrome[offset] = luminance;
          monochrome[offset + 1] = luminance;
          monochrome[offset + 2] = luminance;
          monochrome[offset + 3] = data[offset + 3] ?? 255;
        }
        texture = new Three.DataTexture(monochrome, width, height, Three.RGBAFormat);
      }
    }
    if (!texture) return source;
    texture.wrapS = source.wrapS;
    texture.wrapT = source.wrapT;
    texture.magFilter = source.magFilter;
    texture.minFilter = source.minFilter;
    texture.anisotropy = source.anisotropy;
    texture.encoding = source.encoding;
    texture.generateMipmaps = source.generateMipmaps;
    texture.needsUpdate = true;
    monochromeTextureCache.set(source, texture);
    ownedTextures.push(texture);
    return texture;
  }

  function getPs1Texture(source: Three.Texture): Three.Texture {
    const cached = ps1TextureCache.get(source);
    if (cached) return cached;
    const quantized = createPs1QuantizedTexture(source);
    ps1TextureCache.set(source, quantized);
    ownedTextures.push(quantized);
    return quantized;
  }

  function updateUniforms(shader: ShaderSettings, isNight: boolean) {
    const sunDirection = getSunDirection(shader.sunAngle, isNight);
    if (shaderUniforms.length > 0) {
      for (const uniforms of shaderUniforms) {
        uniforms.sunDirection.value.copy(sunDirection);
        uniforms.ambientLightColor.value.setHex(isNight ? 0x283556 : 0x8899b4);
        uniforms.rimLightColor.value.setHex(isNight ? 0x60a5fa : 0xfffbeb);
        uniforms.celBandCount.value = shader.celBands;
        uniforms.gradientMap.value = gradientMap;
        uniforms.rimLightStrength.value = shader.rimPower;
        uniforms.nightEnabled.value = isNight ? 1 : 0;
      }
    }
    syncPs1SharedUniforms(ps1SharedUniforms, {
      fogColor: new Three.Color(isNight ? 0x131d33 : 0xedf2f8),
      fogNear: ps1FogNear,
      fogFar: ps1FogFar,
      isLight: !isNight,
      sunDirection,
    });
    if (gradientMap.image.width !== shader.celBands) {
      ownedTextures.splice(ownedTextures.indexOf(gradientMap), 1);
      gradientMap.dispose();
      gradientMap = createGradientMap(shader.celBands);
      ownedTextures.push(gradientMap);
      for (const uniforms of shaderUniforms) uniforms.gradientMap.value = gradientMap;
    }
    outlineUniforms.outlineWidth.value = shader.outlineWidth;
    outlineColor.setHex(shader.mode === 'blueprint' ? 0xe0f2fe : shader.mode === 'sketch' ? 0x3f3a32 : 0x1e293b);
  }

  function setPs1FogRange(near: number, far: number) {
    ps1FogNear = near;
    ps1FogFar = far;
    ps1SharedUniforms.uFogNear.value = near;
    ps1SharedUniforms.uFogFar.value = far;
  }

  function updateAnimationTime(elapsedSeconds: number) {
    for (const uniforms of shaderUniforms) uniforms.elapsedTime.value = elapsedSeconds;
  }

  function dispose() {
    for (const material of materials) material.dispose();
    for (const texture of ownedTextures) texture.dispose();
  }

  return {
    createMaterial,
    outlineMaterial,
    updateUniforms,
    updateAnimationTime,
    setPs1FogRange,
    setResolution(width: number, height: number) { screenResolution.set(Math.max(1, width), Math.max(1, height)); },
    dispose,
  };
}

function createReflectiveGlass(color: Three.Color, opacity: number, { environment, viewport }: MaterialSettings) {
  return new Three.MeshPhysicalMaterial({
    color,
    roughness: 0.06,
    metalness: 0.08,
    reflectivity: 0.95,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05,
    transparent: true,
    opacity,
    side: Three.DoubleSide,
    depthWrite: false,
    envMap: environment,
    envMapIntensity: viewport.isNight ? 0.75 : 1.55,
    wireframe: viewport.wireframe,
  });
}

function createMatcapMaterial(
  color: Three.Color,
  options: MaterialOptions,
  texture: ProceduralTextures[keyof ProceduralTextures],
  textureStrength: number,
  { viewport }: MaterialSettings,
  baked: ReturnType<typeof bakeFacadeWear> | undefined,
  matcap: Three.Texture,
) {
  const { opacity = 1, side = Three.FrontSide, bumpScale = 0.04, flatShading = true } = options;
  const usesTexture = textureStrength > 0.02;
  const material = new Three.MeshMatcapMaterial({
    color,
    matcap,
    map: baked?.map ?? (usesTexture ? texture.map : null),
    bumpMap: usesTexture && !baked ? texture.bump : null,
    bumpScale: usesTexture ? bumpScale * textureStrength : 0,
    normalMap: baked?.normalMap ?? null,
    ...(baked?.normalMap && { normalScale: new Three.Vector2().setScalar(textureStrength) }),
    flatShading,
    transparent: opacity < 1,
    opacity,
    side,
  });
  Object.assign(material, { wireframe: viewport.wireframe });
  return material;
}

function createStandardMaterial(
  color: Three.Color,
  options: MaterialOptions,
  texture: ProceduralTextures[keyof ProceduralTextures],
  textureStrength: number,
  settings: MaterialSettings,
  baked?: ReturnType<typeof bakeFacadeWear>,
  customOverride?: CustomMaterialOverride,
  customTextures?: LoadedCustomTextures,
) {
  const { environment, viewport } = settings;
  const { opacity = 1, emissive = 0, side = Three.FrontSide, bumpScale = 0.04,
    roughness = 0.78, metalness = 0.05, flatShading = true } = options;
  const { roughness: finishedRoughness, metalness: finishedMetalness } = resolveArtisticFinish(
    roughness, metalness, settings.parameters.architecture?.artisticProfile,
  );
  const usesTexture = textureStrength > 0.02;
  const hasCustomAlbedo = customTextures?.map !== undefined;
  const surfaceMaps = baked ?? (usesTexture && options.hasSurfaceMaps && !hasCustomAlbedo ? texture.getSurfaceMaps() : undefined);
  const normalMap = customTextures?.normalMap ?? surfaceMaps?.normalMap ?? null;
  const roughnessMap = customTextures?.roughnessMap ?? surfaceMaps?.roughnessMetalnessMap ?? null;
  const normalStrength = customOverride?.normalScale ?? Math.max(0.35, textureStrength * 0.92);
  const useAoFromSurfaceMaps = Boolean(surfaceMaps?.roughnessMetalnessMap && !customTextures?.roughnessMap);

  return new Three.MeshStandardMaterial({
    color: hasCustomAlbedo
      ? (customOverride?.color ? color : new Three.Color(0xffffff))
      : usesTexture ? color.clone().lerp(new Three.Color(0xffffff), 0.04) : color,
    map: baked?.map ?? (usesTexture ? texture.map : null),
    bumpMap: usesTexture && !normalMap && !hasCustomAlbedo ? texture.bump : null,
    bumpScale: usesTexture ? bumpScale * textureStrength : 0,
    normalMap,
    ...(normalMap && { normalScale: new Three.Vector2().setScalar(normalStrength) }),
    roughnessMap,
    metalnessMap: useAoFromSurfaceMaps ? roughnessMap : null,
    aoMap: useAoFromSurfaceMaps ? roughnessMap : null,
    aoMapIntensity: useAoFromSurfaceMaps ? 0.55 : 0,
    roughness: customOverride?.roughness !== undefined ? customOverride.roughness : (roughnessMap ? Math.min(1, finishedRoughness + 0.14) : finishedRoughness),
    metalness: finishedMetalness,
    flatShading,
    transparent: opacity < 1,
    opacity,
    side,
    envMap: environment,
    envMapIntensity: finishedMetalness > 0.3 ? 1.25 : 0.52,
    wireframe: viewport.wireframe,
    emissive: emissive > 0 ? color.clone() : new Three.Color(0x000000),
    emissiveIntensity: emissive * 1.15,
  });
}

function createTriplanarMaterial(
  color: Three.Color,
  options: MaterialOptions,
  texture: ProceduralTextures[keyof ProceduralTextures],
  realisticTexture: RealisticTextureSet | undefined,
  textureStrength: number,
  settings: MaterialSettings,
  baked?: ReturnType<typeof bakeFacadeWear>,
) {
  if (baked || !realisticTexture || textureStrength <= 0.02) {
    return createStandardMaterial(color, options, texture, textureStrength, settings, baked);
  }
  const material = createStandardMaterial(color, options, texture, 0, settings);
  return configureTriplanarMaterial(material, realisticTexture, textureStrength, options.bumpScale ?? 0.04);
}

function createShaderUniforms(
  color: Three.Color,
  texture: Three.Texture,
  strength: number,
  options: MaterialOptions,
  screenResolution: Three.Vector2,
  gradientMap: Three.Texture,
) {
  return {
    materialColor: { value: color },
    screenResolution: { value: screenResolution },
    gradientMap: { value: gradientMap },
    surfaceTexture: { value: texture },
    surfaceTextureStrength: { value: strength },
    sunDirection: { value: new Three.Vector3() },
    ambientLightColor: { value: new Three.Color() },
    rimLightColor: { value: new Three.Color() },
    celBandCount: { value: 0 },
    rimLightStrength: { value: 0 },
    emissiveStrength: { value: options.emissive ?? 0 },
    materialOpacity: { value: options.opacity ?? 1 },
    glassEnabled: { value: options.isGlass ? 1 : 0 },
    nightEnabled: { value: 0 },
    elapsedTime: { value: 0 },
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function createCustomMaterial(
  { shader, viewport, precision }: MaterialSettings,
  { opacity = 1, isGlass = false, side = Three.FrontSide }: MaterialOptions,
  uniforms: ReturnType<typeof createShaderUniforms>,
) {
  const definition = shaderDefinitions[shader.mode];
  const isHologram = shader.mode === 'holo';
  const isXray = shader.mode === 'xray';
  const material = new Three.ShaderMaterial({
    vertexShader: definition.vertexSource,
    fragmentShader: definition.fragmentSource,
    transparent: opacity < 1 || isGlass || isHologram || isXray,
    side: isHologram || isGlass || isXray ? Three.DoubleSide : side,
    blending: Three.NormalBlending,
    wireframe: viewport.wireframe,
    depthWrite: !isHologram && !isGlass && !isXray && opacity >= 1,
    lights: false,
    precision,
    extensions: { derivatives: true },
    uniforms,
  });
  material.userData.lightingModel = definition.lightingModel;
  material.userData.receivesShadows = definition.receivesShadows;
  return material;
}
