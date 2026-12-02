import * as Three from 'three';
import type { MaterialOptions } from '../building/materials';
import { quantizeRgbaImageBufferPs1 } from '../core/ps1-quantize';
import { requireDrawingContext } from './drawing-context';

export interface Ps1EnvironmentState {
  readonly fogColor: Three.Color;
  readonly fogNear: number;
  readonly fogFar: number;
  readonly isLight: boolean;
  readonly sunDirection?: Three.Vector3;
}

export interface Ps1SharedUniforms {
  readonly uFogColor: { value: Three.Color };
  readonly uFogNear: { value: number };
  readonly uFogFar: { value: number };
  readonly uSnapResolution: { value: Three.Vector2 };
  readonly uAmbientTop: { value: Three.Color };
  readonly uAmbientBottom: { value: Three.Color };
  readonly uKeyDirection: { value: Three.Vector3 };
  readonly uKeyIntensity: { value: number };
  readonly uAffineStrength: { value: number };
  readonly uNightEnabled: { value: number };
}

export function createPs1SharedUniforms(): Ps1SharedUniforms {
  return {
    uFogColor: { value: new Three.Color('#edf2f8').convertSRGBToLinear() },
    uFogNear: { value: 24.0 },
    uFogFar: { value: 68.0 },
    // Classic PlayStation 1 GTE fixed-point clip-space grid (~320x240 half-NDC precision).
    uSnapResolution: { value: new Three.Vector2(170, 128) },
    uAmbientTop: { value: new Three.Color('#e6eef8').convertSRGBToLinear() },
    uAmbientBottom: { value: new Three.Color('#707b8c').convertSRGBToLinear() },
    uKeyDirection: { value: new Three.Vector3(3.4, 5.2, 3.6).normalize() },
    uKeyIntensity: { value: 1.08 },
    uAffineStrength: { value: 0.84 },
    uNightEnabled: { value: 0.0 },
  };
}

export function syncPs1SharedUniforms(
  shared: Ps1SharedUniforms,
  env: Ps1EnvironmentState,
): void {
  shared.uFogColor.value.copy(env.fogColor).convertSRGBToLinear();
  shared.uFogNear.value = env.fogNear;
  shared.uFogFar.value = env.fogFar;
  shared.uNightEnabled.value = env.isLight ? 0.0 : 1.0;
  if (env.sunDirection && env.sunDirection.lengthSq() > 1e-6) {
    shared.uKeyDirection.value.copy(env.sunDirection).normalize();
  }
  if (env.isLight) {
    shared.uAmbientTop.value.set('#eef4fc').convertSRGBToLinear();
    shared.uAmbientBottom.value.set('#8492a6').convertSRGBToLinear();
    shared.uKeyIntensity.value = 1.06;
  } else {
    shared.uAmbientTop.value.set('#7fa2d4').convertSRGBToLinear();
    shared.uAmbientBottom.value.set('#2c3852').convertSRGBToLinear();
    shared.uKeyIntensity.value = 0.88;
  }
}

export const PS1_VERTEX_SHADER = /* glsl */ `
// Sony PlayStation 1 (PSX) GTE Vertex Shader (PropCraft Pipeline)
// Fixed-point clip-space vertex snapping + affine UV pre-multiplication + per-vertex Gouraud shading
uniform vec2 uSnapResolution;
uniform vec2 uUvRepeat;
uniform vec3 uAmbientTop;
uniform vec3 uAmbientBottom;
uniform vec3 uKeyDirection;
uniform float uKeyIntensity;
uniform float uMetalness;
uniform float uRoughness;

varying vec2 vAffineUv;
varying vec2 vPerspUv;
varying float vClipW;
varying vec3 vGouraudLight;
varying vec3 vGouraudSpec;
varying float vFogDepth;
varying vec3 vVertexColor;
varying float vGlassFresnel;

void main() {
  #ifdef USE_COLOR
    vVertexColor = color;
  #else
    vVertexColor = vec3(1.0);
  #endif

  vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
  vec4 clipPos = projectionMatrix * mvPosition;

  // Sony PS1 GTE fixed-point screen-space vertex snapping (signature geometric wobble)
  vec4 snapped = clipPos;
  if (abs(snapped.w) > 0.0001) {
    vec2 ndc = snapped.xy / snapped.w;
    ndc = floor(ndc * uSnapResolution + 0.5) / uSnapResolution;
    snapped.xy = ndc * snapped.w;
  }
  gl_Position = snapped;

  // True affine UV pre-multiplication (cancels WebGL perspective-correct interpolation)
  vec2 tiledUv = uv * uUvRepeat;
  float safeW = max(snapped.w, 0.08);
  vAffineUv = tiledUv * safeW;
  vPerspUv = tiledUv;
  vClipW = safeW;
  vFogDepth = -mvPosition.z;

  // Per-vertex Gouraud shading (interpolated linearly across triangle faces like PSX GPU)
  vec3 worldNormal = normalize(mat3(modelMatrix) * normal);
  vec3 worldPos = (modelMatrix * vec4(position, 1.0)).xyz;
  vec3 viewDir = normalize(cameraPosition - worldPos);
  vec3 keyDir = normalize(uKeyDirection);
  vec3 rimDir = normalize(vec3(-keyDir.x, max(0.35, keyDir.y * 0.55), -keyDir.z));

  // Half-Lambert wrapped diffuse preserves chunky PS1 texture legibility in shadow areas
  float keyDot = max(dot(worldNormal, keyDir), 0.0);
  float keyWrap = 0.24 + 0.76 * keyDot;
  float rimDot = max(dot(worldNormal, rimDir), 0.0);

  vec3 hemi = mix(uAmbientBottom, uAmbientTop, clamp(worldNormal.y * 0.5 + 0.5, 0.0, 1.0));
  vec3 keyContrib = vec3(1.0, 0.96, 0.89) * keyWrap * uKeyIntensity * 0.72;
  vec3 rimContrib = vec3(0.76, 0.85, 1.0) * rimDot * 0.38;

  // Metallic parts darken diffuse slightly and boost crisp per-vertex Gouraud specular highlights
  float diffuseScale = mix(1.0, 0.74, uMetalness);
  vGouraudLight = (hemi * 0.54 + keyContrib + rimContrib) * diffuseScale;

  vec3 halfVec = normalize(keyDir + viewDir);
  float shininess = mix(6.0, 26.0, clamp(1.0 - uRoughness, 0.0, 1.0));
  float specPow = pow(max(dot(worldNormal, halfVec), 0.0), shininess);
  float specWeight = mix(0.08, 0.72, uMetalness) * mix(0.25, 1.0, clamp(1.0 - uRoughness, 0.0, 1.0));
  vGouraudSpec = vec3(1.0, 0.97, 0.92) * specPow * specWeight * uKeyIntensity;
  vGlassFresnel = pow(1.0 - max(abs(dot(worldNormal, viewDir)), 0.0), 2.1);
}
`;

export const PS1_FRAGMENT_SHADER = /* glsl */ `
// Sony PlayStation 1 (PSX) GPU Fragment Shader (PropCraft Pipeline)
// Affine UV reconstruction + Gouraud shading + Depth-cueing fog + nocash 4x4 dither + RGB555
uniform sampler2D uMap;
uniform vec3 uMaterialColor;
uniform float uTextureStrength;
uniform vec3 uFogColor;
uniform float uFogNear;
uniform float uFogFar;
uniform float uAffineStrength;
uniform vec3 uEmissiveColor;
uniform float uEmissiveIntensity;
uniform float uSelfLit;
uniform float uOpacity;
uniform float uGlassEnabled;
uniform float uNightEnabled;

varying vec2 vAffineUv;
varying vec2 vPerspUv;
varying float vClipW;
varying vec3 vGouraudLight;
varying vec3 vGouraudSpec;
varying float vFogDepth;
varying vec3 vVertexColor;
varying float vGlassFresnel;

// Exact Sony PS1 GPU 4x4 ordered dithering matrix (nocash PSX-SPX spec: values in [-4, +3])
float getPs1DitherOffset(vec2 fragCoord) {
  int x = int(mod(floor(fragCoord.x), 4.0));
  int y = int(mod(floor(fragCoord.y), 4.0));
  int idx = y * 4 + x;
  if (idx == 0) return -4.0;
  if (idx == 1) return 0.0;
  if (idx == 2) return -3.0;
  if (idx == 3) return 1.0;
  if (idx == 4) return 2.0;
  if (idx == 5) return -2.0;
  if (idx == 6) return 3.0;
  if (idx == 7) return -1.0;
  if (idx == 8) return -3.0;
  if (idx == 9) return 1.0;
  if (idx == 10) return -4.0;
  if (idx == 11) return 0.0;
  if (idx == 12) return 3.0;
  if (idx == 13) return -1.0;
  if (idx == 14) return 2.0;
  return -2.0;
}

void main() {
  // Affine texture coordinate reconstruction with subtle near-plane safety blend
  vec2 affineUv = vAffineUv / max(vClipW, 0.001);
  vec2 sampledUv = mix(vPerspUv, affineUv, uAffineStrength);
  vec4 texelSrgb = texture2D(uMap, sampledUv);
  vec3 texelLinear = pow(max(texelSrgb.rgb, vec3(0.0)), vec3(2.2));
  vec3 albedoLinear = uMaterialColor * mix(vec3(1.0), texelLinear, uTextureStrength) * vVertexColor;

  vec3 litLinear;
  float outAlpha = uOpacity;

  if (uGlassEnabled > 0.5) {
    vec3 skyReflect = mix(vec3(0.46, 0.70, 0.92), vec3(0.06, 0.11, 0.24), uNightEnabled);
    litLinear = mix(albedoLinear * 0.65, skyReflect, clamp(0.32 + vGlassFresnel * 0.58, 0.0, 0.92)) + vGouraudSpec * 1.4;
    outAlpha = clamp(uOpacity + vGlassFresnel * 0.34, 0.22, 0.90);
  } else {
    // Combine Gouraud vertex illumination + self-lit glow + metallic specular
    vec3 effectiveLight = mix(vGouraudLight, vec3(1.15), uSelfLit);
    litLinear = albedoLinear * effectiveLight + vGouraudSpec + uEmissiveColor * uEmissiveIntensity;
  }

  // Classic PlayStation 1 depth-cueing fog toward studio backdrop
  float fogFactor = smoothstep(uFogNear, uFogFar, vFogDepth);
  vec3 foggedLinear = mix(litLinear, uFogColor, fogFactor);

  // Convert linear to display sRGB before hardware RGB555 framebuffer quantization & 4x4 dithering
  vec3 srgb = pow(clamp(foggedLinear, 0.0, 1.0), vec3(1.0 / 2.2));
  float dither = getPs1DitherOffset(gl_FragCoord.xy);
  vec3 dithered8 = clamp(srgb * 255.0 + vec3(dither), 0.0, 255.0);
  vec3 rgb555 = floor(dithered8 / 8.0) / 31.0;
  gl_FragColor = vec4(rgb555, outAlpha);
}
`;

/**
 * Downsamples any procedural or custom texture to a 64x64 PS1 VRAM-style texel buffer,
 * bakes subtle late-90s grime/crevice darkening, applies nocash 4x4 RGB555 quantization,
 * and configures crisp NearestFilter sampling without mipmaps.
 */
export function createPs1QuantizedTexture(source: Three.Texture): Three.Texture {
  const image: unknown = source.image;
  const targetSize = 64;

  if (
    typeof document !== 'undefined'
    && ((typeof HTMLCanvasElement !== 'undefined' && image instanceof HTMLCanvasElement)
      || (typeof HTMLImageElement !== 'undefined' && image instanceof HTMLImageElement))
    && image.width > 0 && image.height > 0
  ) {
    const canvas = document.createElement('canvas');
    canvas.width = targetSize;
    canvas.height = targetSize;
    const context = requireDrawingContext(canvas);
    context.imageSmoothingEnabled = true;
    context.drawImage(image, 0, 0, targetSize, targetSize);

    const imageData = context.getImageData(0, 0, targetSize, targetSize);
    bakePs1GrimeAndQuantize(imageData.data, targetSize, targetSize);
    context.putImageData(imageData, 0, 0);

    const ps1Texture = new Three.CanvasTexture(canvas);
    configurePs1TextureSampling(ps1Texture, source);
    return ps1Texture;
  }

  if (
    typeof image === 'object' && image !== null
    && 'data' in image && 'width' in image && 'height' in image
    && (image.data instanceof Uint8Array || image.data instanceof Uint8ClampedArray)
    && typeof image.width === 'number' && typeof image.height === 'number'
    && image.width > 0 && image.height > 0
  ) {
    const srcWidth = image.width;
    const srcHeight = image.height;
    const srcData = image.data;
    const outData = new Uint8ClampedArray(targetSize * targetSize * 4);
    for (let y = 0; y < targetSize; y += 1) {
      const sy = Math.min(srcHeight - 1, Math.floor((y / targetSize) * srcHeight));
      for (let x = 0; x < targetSize; x += 1) {
        const sx = Math.min(srcWidth - 1, Math.floor((x / targetSize) * srcWidth));
        const srcIdx = (sy * srcWidth + sx) * 4;
        const dstIdx = (y * targetSize + x) * 4;
        outData[dstIdx] = srcData[srcIdx] ?? 255;
        outData[dstIdx + 1] = srcData[srcIdx + 1] ?? 255;
        outData[dstIdx + 2] = srcData[srcIdx + 2] ?? 255;
        outData[dstIdx + 3] = srcData[srcIdx + 3] ?? 255;
      }
    }
    bakePs1GrimeAndQuantize(outData, targetSize, targetSize);
    const ps1Texture = new Three.DataTexture(outData, targetSize, targetSize, Three.RGBAFormat);
    configurePs1TextureSampling(ps1Texture, source);
    return ps1Texture;
  }

  // Headless / mock CanvasTexture fallback (no valid pixel buffer)
  const clone = source.clone();
  configurePs1TextureSampling(clone, source);
  return clone;
}

function bakePs1GrimeAndQuantize(data: Uint8ClampedArray, width: number, height: number): void {
  // Subtle baked PS1 seam darkening and organic pixel-level grime (matching PropCraft)
  for (let y = 0; y < height; y += 1) {
    const vEdge = Math.min(y, height - 1 - y);
    const edgeShade = vEdge < 2 ? 0.93 : 1.0;
    for (let x = 0; x < width; x += 1) {
      const idx = (y * width + x) * 4;
      const hash = Math.imul(x * 374761393 + y * 668265263, 1274126177);
      const grime = 1.0 + ((((hash ^ (hash >>> 13)) >>> 0) / 4294967295) - 0.5) * 0.06;
      const factor = edgeShade * grime;
      data[idx] = Math.max(0, Math.min(255, Math.round((data[idx] ?? 255) * factor)));
      data[idx + 1] = Math.max(0, Math.min(255, Math.round((data[idx + 1] ?? 255) * factor)));
      data[idx + 2] = Math.max(0, Math.min(255, Math.round((data[idx + 2] ?? 255) * factor)));
    }
  }
  quantizeRgbaImageBufferPs1(data, width, height, {
    contrastBoost: 1.14,
    brightnessScale: 0.96,
  });
}

function configurePs1TextureSampling(target: Three.Texture, source: Three.Texture): void {
  target.wrapS = source.wrapS ?? Three.RepeatWrapping;
  target.wrapT = source.wrapT ?? Three.RepeatWrapping;
  target.magFilter = Three.NearestFilter;
  target.minFilter = Three.NearestFilter;
  target.generateMipmaps = false;
  target.anisotropy = 1;
  target.encoding = Three.sRGBEncoding;
  target.needsUpdate = true;
}

export function createPs1ShaderMaterial(
  color: Three.Color,
  albedoMap: Three.Texture,
  textureStrength: number,
  options: MaterialOptions,
  sharedUniforms: Ps1SharedUniforms,
  wireframe: boolean,
  precision: 'highp' | 'mediump',
): Three.ShaderMaterial {
  const {
    opacity = 1,
    isGlass = false,
    side = Three.FrontSide,
    roughness = 0.78,
    metalness = 0.05,
    emissive = 0,
  } = options;

  const linearColor = color.clone().convertSRGBToLinear();
  const effectiveMetalness = Math.max(0, Math.min(1, metalness));
  const effectiveRoughness = Math.max(0.12, Math.min(0.98, roughness + 0.16));
  const selfLit = emissive > 0.05 ? Math.min(1, emissive) : 0.0;

  const material = new Three.ShaderMaterial({
    vertexShader: PS1_VERTEX_SHADER,
    fragmentShader: PS1_FRAGMENT_SHADER,
    uniforms: {
      uMap: { value: albedoMap },
      uMaterialColor: { value: linearColor },
      uTextureStrength: { value: textureStrength },
      uUvRepeat: { value: new Three.Vector2(1, 1) },
      uMetalness: { value: effectiveMetalness },
      uRoughness: { value: effectiveRoughness },
      uEmissiveColor: { value: emissive > 0 ? linearColor.clone() : new Three.Color(0x000000) },
      uEmissiveIntensity: { value: emissive * 0.65 },
      uSelfLit: { value: selfLit },
      uOpacity: { value: opacity },
      uGlassEnabled: { value: isGlass ? 1.0 : 0.0 },
      uFogColor: sharedUniforms.uFogColor,
      uFogNear: sharedUniforms.uFogNear,
      uFogFar: sharedUniforms.uFogFar,
      uSnapResolution: sharedUniforms.uSnapResolution,
      uAmbientTop: sharedUniforms.uAmbientTop,
      uAmbientBottom: sharedUniforms.uAmbientBottom,
      uKeyDirection: sharedUniforms.uKeyDirection,
      uKeyIntensity: sharedUniforms.uKeyIntensity,
      uAffineStrength: sharedUniforms.uAffineStrength,
      uNightEnabled: sharedUniforms.uNightEnabled,
    },
    transparent: opacity < 1 || isGlass,
    side: isGlass ? Three.DoubleSide : side,
    depthWrite: !isGlass && opacity >= 1,
    wireframe,
    lights: false,
    toneMapped: false,
    precision,
  });

  material.userData.lightingModel = 'stylized';
  material.userData.receivesShadows = false;
  material.userData.ps1Pipeline = true;
  return material;
}

/**
 * Computes the authentic ~240p/256p PlayStation 1 internal pixel ratio for a given CSS viewport height.
 */
export function getPs1PixelRatio(viewportHeight: number): number {
  return Math.min(0.42, Math.max(0.24, 256 / Math.max(256, viewportHeight)));
}
