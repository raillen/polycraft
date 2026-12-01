import type { ShaderMode } from '../model/settings';

const stylizedOutput = `
vec4 encodeSurface(vec4 color) {
  gl_FragColor = color;
  #include <tonemapping_fragment>
  #include <encodings_fragment>
  return gl_FragColor;
}
`;

const sharedVertexShader = `
// PolyCraft Modular Asset Vertex Shader (Textured + World Space)
varying vec3 varyingNormal;
varying vec3 varyingWorldPosition;
varying vec3 varyingViewDirection;
varying vec2 varyingTextureCoordinates;
varying vec3 varyingVertexColor;

void main() {
  varyingTextureCoordinates = uv;
  #ifdef USE_COLOR
    varyingVertexColor = color;
  #else
    varyingVertexColor = vec3(1.0);
  #endif
  vec4 worldPosition = modelMatrix * vec4(position, 1.0);
  vec4 viewPosition = modelViewMatrix * vec4(position, 1.0);
  varyingWorldPosition = worldPosition.xyz;
  varyingNormal = normalize(normalMatrix * normal);
  varyingViewDirection = normalize(-viewPosition.xyz);
  gl_Position = projectionMatrix * viewPosition;
}
`;

export const outlineVertexShader = `
// Inverted-Hull Cartoon Ink Outline Vertex Shader
uniform float outlineWidth;

void main() {
  vec4 clipPosition = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  vec4 clipNormal = projectionMatrix * vec4(normalMatrix * normal, 0.0);
  vec2 direction = clipPosition.xy / max(clipPosition.w, 0.0001)
    - clipNormal.xy / max(clipNormal.w, 0.0001);
  direction = normalize(direction + vec2(0.000001));
  clipPosition.xy += direction * outlineWidth * 0.35 * clipPosition.w;
  gl_Position = clipPosition;
}
`;

export const outlineFragmentShader = `
// Cartoon Ink Outline Fragment Shader
uniform vec3 outlineColorValue;

void main() {
  gl_FragColor = vec4(outlineColorValue, 1.0);
  #include <tonemapping_fragment>
  #include <encodings_fragment>
}
`;

export interface ShaderDefinition {
  name: string;
  subtitle: string;
  icon: string;
  usesOutline: boolean;
  lightingModel: 'physical' | 'stylized';
  receivesShadows: boolean;
  supportsSsao?: boolean;
  nativeMaterial?: string;
  description?: string;
  vertexSource: string;
  fragmentSource: string;
}

export const shaderDefinitions: Record<ShaderMode, ShaderDefinition> = {
  toon: {
    name: 'Toon Studio',
    subtitle: 'Cel + Textura + Vidro',
    icon: 'ph-sparkle',
    usesOutline: false,
    lightingModel: 'stylized',
    receivesShadows: false,
    vertexSource: sharedVertexShader,
    fragmentSource: `
${stylizedOutput}
// Stylized Textured Toon + Reflective Glass GLSL Fragment Shader
uniform vec3 materialColor;
uniform vec2 screenResolution;
uniform sampler2D surfaceTexture;
uniform sampler2D gradientMap;
uniform float surfaceTextureStrength;
uniform vec3 sunDirection;
uniform vec3 ambientLightColor;
uniform vec3 rimLightColor;
uniform float celBandCount;
uniform float rimLightStrength;
uniform float emissiveStrength;
uniform float materialOpacity;
uniform float glassEnabled;
uniform float nightEnabled;

varying vec3 varyingNormal;
varying vec3 varyingWorldPosition;
varying vec3 varyingViewDirection;
varying vec2 varyingTextureCoordinates;
varying vec3 varyingVertexColor;

void main() {
  vec3 surfaceNormal = normalize(varyingNormal);
  vec3 lightDirection = normalize((viewMatrix * vec4(sunDirection, 0.0)).xyz);
  vec3 viewDirection = normalize(varyingViewDirection);

  // Sample procedural texture and blend with material color
  vec3 textureColor = texture2D(surfaceTexture, varyingTextureCoordinates).rgb;
  vec3 albedo = materialColor * mix(vec3(1.0), textureColor * 1.08, surfaceTextureStrength) * varyingVertexColor;

  // Special physical-cartoon shader branch for Transparent Reflective Glass
  if (glassEnabled > 0.5) {
    float normalViewDotProduct = max(dot(surfaceNormal, viewDirection), 0.0);
    float fresnel = pow(1.0 - normalViewDotProduct, 2.4);

    vec3 reflectionDirection = reflect(-viewDirection, surfaceNormal);
    vec3 skyTop = mix(vec3(0.32, 0.64, 0.98), vec3(0.08, 0.16, 0.36), nightEnabled);
    vec3 skyHorizon = mix(vec3(0.88, 0.95, 1.00), vec3(0.18, 0.28, 0.48), nightEnabled);
    vec3 environmentReflection = mix(skyHorizon, skyTop, clamp(reflectionDirection.y * 0.7 + 0.3, 0.0, 1.0));

    // Stylized diagonal architectural glass sheen streaks
    float diagonalPosition = fract((varyingWorldPosition.x + varyingWorldPosition.y * 0.85 + varyingWorldPosition.z) * 0.42);
    float diagonalWidth = max(fwidth(diagonalPosition), 0.002);
    float firstStreak = smoothstep(0.08 - diagonalWidth, 0.12 + diagonalWidth, diagonalPosition)
      * (1.0 - smoothstep(0.18 - diagonalWidth, 0.22 + diagonalWidth, diagonalPosition));
    float secondStreak = smoothstep(0.26 - diagonalWidth, 0.29 + diagonalWidth, diagonalPosition)
      * (1.0 - smoothstep(0.31 - diagonalWidth, 0.34 + diagonalWidth, diagonalPosition));
    float sheen = (firstStreak * 0.32 + secondStreak * 0.18) * (1.0 - nightEnabled * 0.45);

    vec3 halfwayDirection = normalize(lightDirection + viewDirection);
    float sunSpecularHighlight = pow(max(dot(surfaceNormal, halfwayDirection), 0.0), 48.0) * 0.75;

    vec3 glassColor = mix(albedo * 0.75, environmentReflection, clamp(0.32 + fresnel * 0.65, 0.0, 0.92));
    glassColor += vec3(1.0, 0.99, 0.96) * (sheen + sunSpecularHighlight);
    float finalAlpha = clamp(materialOpacity + fresnel * 0.42 + sheen * 0.25, 0.16, 0.94);

    encodeSurface(vec4(glassColor, finalAlpha));
    return;
  }

  // Smooth anti-aliased cel-shading bands
  float normalLightDotProduct = dot(surfaceNormal, lightDirection);
  float halfLambert = normalLightDotProduct * 0.5 + 0.5;
  float cel = texture2D(gradientMap, vec2(clamp(halfLambert, 0.0, 1.0), 0.5)).r;

  // Studio 3-point bounce (warm key + cool sky hemisphere + subtle ground bounce)
  vec3 viewUpDirection = normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz);
  float hemisphereBlend = dot(surfaceNormal, viewUpDirection) * 0.5 + 0.5;
  vec3 coolShadow = mix(ambientLightColor * 0.78, ambientLightColor * 1.08, hemisphereBlend);
  vec3 warmKey = mix(vec3(1.04, 1.01, 0.96), vec3(0.75, 0.86, 1.04), nightEnabled);
  vec3 lighting = mix(coolShadow, warmKey, cel * 0.82 + halfLambert * 0.18);

  // Subtle vertical ground-contact ambient occlusion
  float groundOcclusion = smoothstep(-0.25, 1.8, varyingWorldPosition.y) * 0.14 + 0.86;

  // Stylized specular glint on beveled edges
  vec3 halfwayDirection = normalize(lightDirection + viewDirection);
  float specularHighlight = smoothstep(0.92, 0.97, max(dot(surfaceNormal, halfwayDirection), 0.0)) * 0.16;

  // Soft Fresnel Rim Light
  float fresnel = pow(1.0 - max(dot(surfaceNormal, viewDirection), 0.0), 3.0);
  float rim = smoothstep(0.38, 0.72, fresnel) * rimLightStrength * 0.65;

  vec3 litColor = albedo * lighting * groundOcclusion + vec3(specularHighlight) + rimLightColor * rim;
  vec3 finalColor = mix(litColor, albedo * 1.45 + vec3(0.24, 0.18, 0.06), emissiveStrength);

  encodeSurface(vec4(finalColor, materialOpacity));
}
`
  },
  standard: {
    name: 'PBR Studio',
    subtitle: 'Textura + Bump + Sombras',
    icon: 'ph-sun-dim',
    usesOutline: false,
    lightingModel: 'physical',
    receivesShadows: true,
    supportsSsao: true,
    nativeMaterial: 'MeshStandardMaterial / MeshPhysicalMaterial',
    description: 'PBR com texturas, vidro físico, ambiente, ACES e sombras PCF.',
    vertexSource: `// PBR Studio Material (MeshStandardMaterial & MeshPhysicalMaterial)
// Utiliza mapas procedurais Albedo + BumpMap + CubeEnvMap de estúdio,
// transparência física no vidro e sombras reais PCFSoftShadowMap.`,
    fragmentSource: `// PBR Studio Pipeline:
// - Albedo & Bump Maps 512x512 gerados em memória via CanvasTexture
// - Vidro: MeshPhysicalMaterial (transparent: true, roughness: 0.06, reflectivity: 0.95)
// - Iluminação de 3 pontos + ACESFilmicToneMapping + EnvMap procedural`
  },
  realisticLowPoly: {
    name: 'Realistic Low Poly',
    subtitle: 'PBR + Normal + ORM',
    icon: 'ph-sun-dim',
    usesOutline: false,
    lightingModel: 'physical',
    receivesShadows: true,
    supportsSsao: true,
    nativeMaterial: 'MeshStandardMaterial / MeshPhysicalMaterial',
    description: 'PBR com normal tangente, ORM, AO, ACES e sombras PCF.',
    vertexSource: `// Realistic Low Poly: MeshStandardMaterial + MeshPhysicalMaterial.
 // Preserva as faces da geometria e utiliza a iluminação física do Three.js.`,
    fragmentSource: `// Pipeline PBR nativo:
 // - Base color sRGB, normal tangente +Y e ORM linear (AO/Roughness/Metalness).
 // - onBeforeCompile interpola albedo, rugosidade e metalicidade pela força da textura.
 // - Normal derivada do height; sem displacement ou bump duplicado.
 // - Vidro físico, emissivos, sombras, reflexos e iluminação de estúdio preservados.`
  },
  retroPs1: {
    name: 'Retro PS1',
    subtitle: 'Snap + Dither + 15-bit',
    icon: 'ph-game-controller',
    usesOutline: false,
    lightingModel: 'stylized',
    receivesShadows: false,
    description: 'Estilo retrô PlayStation 1 inspirado no PropCraft: vertex snapping, textura pixelada, Bayer 4×4 e quantização RGB555.',
    vertexSource: `
// PropCraft-inspired Retro PS1 Vertex Shader (Clip-Space Vertex Snapping)
varying vec3 varyingNormal;
varying vec3 varyingWorldPosition;
varying vec3 varyingViewDirection;
varying vec2 varyingTextureCoordinates;
varying vec3 varyingVertexColor;

void main() {
  varyingTextureCoordinates = uv;
  #ifdef USE_COLOR
    varyingVertexColor = color;
  #else
    varyingVertexColor = vec3(1.0);
  #endif
  vec4 worldPosition = modelMatrix * vec4(position, 1.0);
  vec4 viewPosition = modelViewMatrix * vec4(position, 1.0);
  varyingWorldPosition = worldPosition.xyz;
  varyingNormal = normalize(normalMatrix * normal);
  varyingViewDirection = normalize(-viewPosition.xyz);

  vec4 clipPosition = projectionMatrix * viewPosition;
  vec2 snapGrid = vec2(180.0, 135.0);
  float safeW = max(abs(clipPosition.w), 0.0001);
  vec2 snappedNdc = floor((clipPosition.xy / safeW) * snapGrid + 0.5) / snapGrid;
  clipPosition.xy = snappedNdc * safeW;
  gl_Position = clipPosition;
}
`,
    fragmentSource: `
${stylizedOutput}
// PropCraft-inspired Retro PS1 Fragment Shader (Nearest Texels + Bayer 4x4 + 15-bit RGB555)
uniform vec3 materialColor;
uniform vec2 screenResolution;
uniform sampler2D surfaceTexture;
uniform float surfaceTextureStrength;
uniform vec3 sunDirection;
uniform vec3 ambientLightColor;
uniform vec3 rimLightColor;
uniform float rimLightStrength;
uniform float emissiveStrength;
uniform float materialOpacity;
uniform float glassEnabled;
uniform float nightEnabled;

varying vec3 varyingNormal;
varying vec3 varyingWorldPosition;
varying vec3 varyingViewDirection;
varying vec2 varyingTextureCoordinates;
varying vec3 varyingVertexColor;

float ps1Bayer2(vec2 coord) {
  vec2 p = floor(coord);
  return fract(p.x * 0.5 + p.y * p.y * 0.75);
}

float ps1Bayer4(vec2 coord) {
  return ps1Bayer2(coord * 0.5) * 0.25 + ps1Bayer2(coord);
}

void main() {
  vec3 surfaceNormal = normalize(varyingNormal);
  vec3 lightDirection = normalize((viewMatrix * vec4(sunDirection, 0.0)).xyz);
  vec3 viewDirection = normalize(varyingViewDirection);

  // Crisp low-res nearest-neighbor texture sampling (64x64 PS1 texel feel)
  vec2 snappedUv = (floor(varyingTextureCoordinates * 64.0) + 0.5) / 64.0;
  vec3 textureColor = texture2D(surfaceTexture, snappedUv).rgb;
  vec3 albedo = materialColor * mix(vec3(1.0), textureColor * 1.06, surfaceTextureStrength) * varyingVertexColor;

  if (glassEnabled > 0.5) {
    float fresnel = pow(1.0 - max(dot(surfaceNormal, viewDirection), 0.0), 2.0);
    vec3 skyTint = mix(vec3(0.68, 0.84, 0.96), vec3(0.16, 0.24, 0.42), nightEnabled);
    vec3 glassColor = mix(albedo * 0.72, skyTint, 0.35 + fresnel * 0.55);
    vec2 lowResFrag = floor(gl_FragCoord.xy * 0.5);
    float dither = (ps1Bayer4(lowResFrag) - 0.5) / 16.0;
    glassColor = floor(clamp(glassColor + dither, 0.0, 1.0) * 31.0 + 0.5) / 31.0;
    encodeSurface(vec4(glassColor, clamp(materialOpacity + fresnel * 0.3, 0.22, 0.88)));
    return;
  }

  // Retro Gouraud-like diffuse + hemisphere bounce + warm/cool tint
  float diffuse = max(dot(surfaceNormal, lightDirection), 0.0);
  vec3 viewUp = normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz);
  float hemi = dot(surfaceNormal, viewUp) * 0.5 + 0.5;
  vec3 shadowTone = mix(ambientLightColor * 0.58, ambientLightColor * 0.92, hemi);
  vec3 sunTone = mix(vec3(1.06, 1.02, 0.95), vec3(0.72, 0.84, 1.04), nightEnabled);
  vec3 lighting = mix(shadowTone, sunTone, clamp(diffuse * 0.85 + 0.15, 0.0, 1.0));

  float groundAo = smoothstep(-0.2, 1.5, varyingWorldPosition.y) * 0.16 + 0.84;
  float fresnel = pow(1.0 - max(dot(surfaceNormal, viewDirection), 0.0), 3.0);
  vec3 color = albedo * lighting * groundAo + rimLightColor * fresnel * rimLightStrength * 0.28;
  color = mix(color, albedo * 1.4 + vec3(0.2, 0.15, 0.05), emissiveStrength);

  // Ordered Bayer 4x4 dithering at 2x2 retro pixel grid + 15-bit RGB555 color depth (31 steps)
  vec2 retroPixel = floor(gl_FragCoord.xy * 0.5);
  float ditherOffset = (ps1Bayer4(retroPixel) - 0.5) / 15.0;
  color = floor(clamp(color + ditherOffset, 0.0, 1.0) * 31.0 + 0.5) / 31.0;

  encodeSurface(vec4(color, materialOpacity));
}
`
  },
  comic: {
    name: 'Comic Ink',
    subtitle: 'Contorno + Halftone',
    icon: 'ph-pen-nib',
    usesOutline: true,
    lightingModel: 'stylized',
    receivesShadows: false,
    vertexSource: sharedVertexShader,
    fragmentSource: `
${stylizedOutput}
// Comic Book Textured Cel + Screen-Space Halftone Fragment Shader
uniform vec3 materialColor;
uniform vec2 screenResolution;
uniform sampler2D surfaceTexture;
uniform float surfaceTextureStrength;
uniform vec3 sunDirection;
uniform vec3 ambientLightColor;
uniform vec3 rimLightColor;
uniform float celBandCount;
uniform float rimLightStrength;
uniform float emissiveStrength;
uniform float materialOpacity;
uniform float glassEnabled;

varying vec3 varyingNormal;
varying vec3 varyingWorldPosition;
varying vec3 varyingViewDirection;
varying vec2 varyingTextureCoordinates;
varying vec3 varyingVertexColor;

void main() {
  vec3 surfaceNormal = normalize(varyingNormal);
  vec3 lightDirection = normalize((viewMatrix * vec4(sunDirection, 0.0)).xyz);
  vec3 viewDirection = normalize(varyingViewDirection);

  vec3 textureColor = texture2D(surfaceTexture, varyingTextureCoordinates).rgb;
  vec3 albedo = materialColor * mix(vec3(1.0), textureColor * 1.08, surfaceTextureStrength * 0.75) * varyingVertexColor;

  if (glassEnabled > 0.5) {
    float fresnel = pow(1.0 - max(dot(surfaceNormal, viewDirection), 0.0), 2.0);
    float diagonalCoordinate = fract((varyingWorldPosition.x + varyingWorldPosition.y) * 0.55);
    float diagonalWidth = max(fwidth(diagonalCoordinate), 0.002);
    float diagonalPosition = smoothstep(0.18 - diagonalWidth, 0.18 + diagonalWidth, diagonalCoordinate)
      * (1.0 - smoothstep(0.28 - diagonalWidth, 0.28 + diagonalWidth, diagonalCoordinate));
    vec3 glassColor = mix(albedo, vec3(0.95, 0.98, 1.0), fresnel * 0.65 + diagonalPosition * 0.45);
    encodeSurface(vec4(glassColor, clamp(materialOpacity + fresnel * 0.35 + diagonalPosition * 0.25, 0.2, 0.92)));
    return;
  }

  float normalLightDotProduct = dot(surfaceNormal, lightDirection);
  float bands = max(2.0, celBandCount);
  float quantized = floor(max(normalLightDotProduct, 0.0) * bands) / bands;

  float cellSize = clamp(screenResolution.y / 120.0, 4.0, 10.0);
  vec2 cell = mod(gl_FragCoord.xy, cellSize) - cellSize * 0.5;
  float distanceFromCenter = length(cell);
  float shadowMask = 1.0 - smoothstep(-0.05, 0.26, normalLightDotProduct);
  float dotRadius = shadowMask * cellSize * 0.42;
  float dotEdge = max(fwidth(distanceFromCenter), 0.001);
  float dotPattern = 1.0 - smoothstep(dotRadius - dotEdge, dotRadius + dotEdge, distanceFromCenter);

  vec3 lightedSurfaceColor = albedo * mix(ambientLightColor * 0.88, vec3(1.08), quantized * 0.8 + 0.24);
  lightedSurfaceColor = mix(lightedSurfaceColor, lightedSurfaceColor * 0.72, dotPattern * 0.5);

  float fresnel = 1.0 - max(dot(surfaceNormal, viewDirection), 0.0);
  float rim = step(0.68, fresnel) * rimLightStrength * 0.85;

  vec3 color = lightedSurfaceColor + rimLightColor * rim;
  color = mix(color, albedo * 1.5, emissiveStrength);

  encodeSurface(vec4(color, materialOpacity));
}
`
  },
  clay: {
    name: 'Studio Clay',
    subtitle: 'Maquete Cerâmica',
    icon: 'ph-cube-transparent',
    usesOutline: false,
    lightingModel: 'stylized',
    receivesShadows: false,
    vertexSource: sharedVertexShader,
    fragmentSource: `
${stylizedOutput}
// Architectural Clay Maquette Fragment Shader
uniform vec3 materialColor;
uniform vec2 screenResolution;
uniform sampler2D surfaceTexture;
uniform float surfaceTextureStrength;
uniform vec3 sunDirection;
uniform float rimLightStrength;
uniform float emissiveStrength;
uniform float materialOpacity;
uniform float glassEnabled;

varying vec3 varyingNormal;
varying vec3 varyingWorldPosition;
varying vec3 varyingViewDirection;
varying vec2 varyingTextureCoordinates;
varying vec3 varyingVertexColor;

void main() {
  vec3 surfaceNormal = normalize(varyingNormal);
  vec3 lightDirection = normalize((viewMatrix * vec4(sunDirection, 0.0)).xyz);
  vec3 viewDirection = normalize(varyingViewDirection);

  if (glassEnabled > 0.5) {
    float fresnel = pow(1.0 - max(dot(surfaceNormal, viewDirection), 0.0), 2.2);
    encodeSurface(vec4(mix(vec3(0.78, 0.86, 0.92), vec3(1.0), fresnel * 0.7), clamp(materialOpacity + fresnel * 0.35, 0.2, 0.85)));
    return;
  }

  float textureLuminance = dot(texture2D(surfaceTexture, varyingTextureCoordinates).rgb, vec3(0.333));
  vec3 viewUpDirection = normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz);
  float hemisphereBlend = dot(surfaceNormal, viewUpDirection) * 0.5 + 0.5;
  vec3 hemisphereLight = mix(vec3(0.75, 0.77, 0.83), vec3(0.99, 0.98, 0.95), hemisphereBlend);
  float wrappedDiffuse = clamp((dot(surfaceNormal, lightDirection) + 0.42) / 1.42, 0.0, 1.0);
  float fresnel = pow(1.0 - max(dot(surfaceNormal, viewDirection), 0.0), 2.5) * rimLightStrength * 0.42;

  float materialLuminance = dot(materialColor, vec3(0.299, 0.587, 0.114));
  vec3 clayTone = mix(vec3(0.92, 0.90, 0.87), mix(vec3(materialLuminance), materialColor, 0.25), 0.52);
  clayTone *= mix(1.0, 0.88 + textureLuminance * 0.2, surfaceTextureStrength * 0.65) * varyingVertexColor;

  vec3 color = clayTone * (hemisphereLight * 0.64 + vec3(wrappedDiffuse * 0.48)) + vec3(fresnel);
  color = mix(color, vec3(1.0, 0.94, 0.78), emissiveStrength * 0.65);

  encodeSurface(vec4(color, materialOpacity));
}
`
  },
  blueprint: {
    name: 'Gooch CAD',
    subtitle: 'Arquitetura Técnica',
    icon: 'ph-blueprint',
    usesOutline: true,
    lightingModel: 'stylized',
    receivesShadows: false,
    vertexSource: sharedVertexShader,
    fragmentSource: `
${stylizedOutput}
// Gooch Warm-Cool Technical Illustration + World Grid Shader
uniform vec3 materialColor;
uniform vec2 screenResolution;
uniform vec3 sunDirection;
uniform float rimLightStrength;
uniform float emissiveStrength;
uniform float materialOpacity;
uniform float glassEnabled;

varying vec3 varyingNormal;
varying vec3 varyingWorldPosition;
varying vec3 varyingViewDirection;
varying vec3 varyingVertexColor;

void main() {
  vec3 surfaceNormal = normalize(varyingNormal);
  vec3 lightDirection = normalize((viewMatrix * vec4(sunDirection, 0.0)).xyz);
  vec3 viewDirection = normalize(varyingViewDirection);

  float lightBlend = dot(surfaceNormal, lightDirection) * 0.5 + 0.5;
  vec3 cool = vec3(0.12, 0.24, 0.52) + materialColor * 0.22;
  vec3 warm = vec3(0.78, 0.88, 1.00) + materialColor * 0.15;
  vec3 gooch = mix(cool, warm, lightBlend) * varyingVertexColor;

  vec3 gridCoordinate = varyingWorldPosition * 1.5;
  vec3 grid = abs(fract(gridCoordinate - 0.5) - 0.5);
  vec3 gridDerivative = max(fwidth(gridCoordinate), vec3(0.015));
  float lineX = 1.0 - clamp(grid.x / (gridDerivative.x * 1.5), 0.0, 1.0);
  float lineY = 1.0 - clamp(grid.y / (gridDerivative.y * 1.5), 0.0, 1.0);
  float lineZ = 1.0 - clamp(grid.z / (gridDerivative.z * 1.5), 0.0, 1.0);
  float gridFactor = clamp((lineY * 0.7 + (lineX + lineZ) * 0.25), 0.0, 1.0);

  float edge = pow(1.0 - max(dot(surfaceNormal, viewDirection), 0.0), 3.0) * (0.4 + rimLightStrength * 0.7);
  vec3 color = mix(gooch, vec3(0.95, 0.98, 1.0), gridFactor * 0.26);
  color += vec3(0.45, 0.78, 1.0) * edge;
  color = mix(color, vec3(0.65, 0.95, 1.0), emissiveStrength * 0.6);

  float alpha = glassEnabled > 0.5 ? clamp(materialOpacity + edge * 0.35, 0.25, 0.85) : materialOpacity;
  encodeSurface(vec4(color, alpha));
}
`
  },
  holo: {
    name: 'Holograma',
    subtitle: 'Scanlines + Fresnel',
    icon: 'ph-scanLine',
    usesOutline: false,
    lightingModel: 'stylized',
    receivesShadows: false,
    vertexSource: sharedVertexShader,
    fragmentSource: `
${stylizedOutput}
// Stylized Sci-Fi Hologram Low-Poly Shader
uniform vec3 materialColor;
uniform vec2 screenResolution;
uniform vec3 sunDirection;
uniform float elapsedTime;
uniform float rimLightStrength;
uniform float emissiveStrength;

varying vec3 varyingNormal;
varying vec3 varyingWorldPosition;
varying vec3 varyingViewDirection;
varying vec3 varyingVertexColor;

void main() {
  vec3 surfaceNormal = normalize(varyingNormal);
  vec3 viewDirection = normalize(varyingViewDirection);
  vec3 lightDirection = normalize((viewMatrix * vec4(sunDirection, 0.0)).xyz);

  float fresnel = pow(1.0 - abs(dot(surfaceNormal, viewDirection)), 2.2);
  float scanPhase = varyingWorldPosition.y * 18.0 - elapsedTime * 3.8;
  float scanLine = sin(scanPhase) * 0.5 + 0.5;
  float scanWidth = max(fwidth(scanPhase) * 0.5, 0.02);
  float pulse = smoothstep(0.75 - scanWidth, 0.75 + scanWidth, scanLine);

  float facet = dot(surfaceNormal, lightDirection) * 0.35 + 0.65;
  vec3 hologramBaseColor = mix(vec3(0.05, 0.55, 0.95), vec3(0.35, 0.98, 0.92), fresnel);
  hologramBaseColor = mix(hologramBaseColor, materialColor, 0.18) * varyingVertexColor;

  vec3 color = hologramBaseColor * facet + vec3(0.45, 1.0, 0.98) * (fresnel * (0.65 + rimLightStrength) + pulse * 0.22);
  color += vec3(0.3, 0.9, 1.0) * emissiveStrength * 0.45;

  float alpha = clamp(0.38 + fresnel * 0.55 + pulse * 0.12, 0.30, 0.94);
  encodeSurface(vec4(color, alpha));
}
`
  },
  matcapStudio: {
    name: 'Matcap Studio',
    subtitle: 'Estúdio sem luzes',
    icon: 'ph-circle-half',
    usesOutline: false,
    lightingModel: 'stylized',
    receivesShadows: false,
    nativeMaterial: 'MeshMatcapMaterial',
    description: 'Matcap procedural com textura, bump e cores de desgaste.',
    vertexSource: '// MeshMatcapMaterial gerado pelo Three.js.',
    fragmentSource: '// MeshMatcapMaterial gerado pelo Three.js.',
  },
  xray: {
    name: 'X-Ray / Cutaway',
    subtitle: 'Casca translúcida + scanlines',
    icon: 'ph-eye',
    usesOutline: false,
    lightingModel: 'stylized',
    receivesShadows: false,
    vertexSource: sharedVertexShader,
    fragmentSource: `
${stylizedOutput}
uniform vec3 materialColor;
uniform vec2 screenResolution;
uniform vec3 sunDirection;
uniform float elapsedTime;
uniform float rimLightStrength;
uniform float emissiveStrength;

varying vec3 varyingNormal;
varying vec3 varyingWorldPosition;
varying vec3 varyingViewDirection;
varying vec3 varyingVertexColor;

void main() {
  vec3 surfaceNormal = normalize(varyingNormal);
  vec3 viewDirection = normalize(varyingViewDirection);
  vec3 lightDirection = normalize((viewMatrix * vec4(sunDirection, 0.0)).xyz);
  float fresnel = pow(1.0 - abs(dot(surfaceNormal, viewDirection)), 2.4);
  float scanPhase = varyingWorldPosition.y * 12.0 - elapsedTime * 2.4;
  float scanLine = sin(scanPhase) * 0.5 + 0.5;
  float scanWidth = max(fwidth(scanPhase) * 0.35, 0.02);
  float pulse = smoothstep(0.72 - scanWidth, 0.72 + scanWidth, scanLine);
  float facet = clamp(dot(surfaceNormal, lightDirection) * 0.25 + 0.75, 0.45, 1.0);
  vec3 shellColor = mix(vec3(0.03, 0.32, 0.48), materialColor, 0.2) * varyingVertexColor;
  shellColor += vec3(0.05, 0.28, 0.38) * fresnel * (0.6 + rimLightStrength);
  shellColor += vec3(0.03, 0.12, 0.16) * pulse;
  float alpha = clamp(0.24 + fresnel * 0.46 + pulse * 0.08 + emissiveStrength * 0.1, 0.18, 0.78);
  encodeSurface(vec4(shellColor * facet, alpha));
}
`
  },
  sketch: {
    name: 'Paper / Sketch',
    subtitle: 'Hachura + papel',
    icon: 'ph-pencil-line',
    usesOutline: true,
    lightingModel: 'stylized',
    receivesShadows: false,
    vertexSource: sharedVertexShader,
    fragmentSource: `
${stylizedOutput}
uniform vec3 materialColor;
uniform sampler2D surfaceTexture;
uniform float surfaceTextureStrength;
uniform vec2 screenResolution;
uniform vec3 sunDirection;
uniform float rimLightStrength;
uniform float emissiveStrength;
uniform float materialOpacity;

varying vec3 varyingNormal;
varying vec3 varyingWorldPosition;
varying vec3 varyingViewDirection;
varying vec2 varyingTextureCoordinates;
varying vec3 varyingVertexColor;

float paperNoise(vec2 pixel) {
  return fract(sin(dot(pixel, vec2(12.9898, 78.233))) * 43758.5453);
}

void main() {
  vec3 surfaceNormal = normalize(varyingNormal);
  vec3 viewDirection = normalize(varyingViewDirection);
  vec3 lightDirection = normalize((viewMatrix * vec4(sunDirection, 0.0)).xyz);
  vec3 textureColor = texture2D(surfaceTexture, varyingTextureCoordinates).rgb;
  vec3 albedo = materialColor * mix(vec3(1.0), textureColor, surfaceTextureStrength) * varyingVertexColor;
  float lightValue = clamp(dot(surfaceNormal, lightDirection) * 0.5 + 0.5, 0.0, 1.0);
  float shade = 1.0 - lightValue;
  vec2 pixel = gl_FragCoord.xy;
  float diagonalA = abs(sin((pixel.x + pixel.y) * 0.42));
  float diagonalB = abs(sin((pixel.x - pixel.y) * 0.42));
  float lineWidth = max(fwidth(diagonalA), 0.02);
  float hatchA = 1.0 - smoothstep(0.04 - lineWidth, 0.04 + lineWidth, diagonalA);
  float hatchB = 1.0 - smoothstep(0.04 - lineWidth, 0.04 + lineWidth, diagonalB);
  float hatching = hatchA * smoothstep(0.2, 0.75, shade) + hatchB * smoothstep(0.55, 0.95, shade);
  float paper = paperNoise(floor(pixel)) - 0.5;
  float fresnel = pow(1.0 - max(dot(surfaceNormal, viewDirection), 0.0), 3.0);
  vec3 color = albedo * (0.78 + lightValue * 0.22) * (1.0 - hatching * 0.42);
  color += paper * 0.035 + rimLightStrength * fresnel * 0.08;
  color = mix(color, vec3(0.96, 0.93, 0.84), emissiveStrength * 0.35);
  encodeSurface(vec4(color, materialOpacity));
}
`
  },
  dither: {
    name: 'Pixel / Dither',
    subtitle: 'Paleta + Bayer 4×4',
    icon: 'ph-pixel',
    usesOutline: false,
    lightingModel: 'stylized',
    receivesShadows: false,
    vertexSource: sharedVertexShader,
    fragmentSource: `
${stylizedOutput}
uniform vec3 materialColor;
uniform sampler2D surfaceTexture;
uniform float surfaceTextureStrength;
uniform vec2 screenResolution;
uniform vec3 sunDirection;
uniform float rimLightStrength;
uniform float emissiveStrength;
uniform float materialOpacity;

varying vec3 varyingNormal;
varying vec3 varyingWorldPosition;
varying vec3 varyingViewDirection;
varying vec2 varyingTextureCoordinates;
varying vec3 varyingVertexColor;

float bayer2(vec2 coordinate) {
  vec2 pixel = floor(coordinate);
  return fract(pixel.x * 0.5 + pixel.y * pixel.y * 0.75);
}

float bayer4(vec2 coordinate) {
  return bayer2(coordinate * 0.5) * 0.25 + bayer2(coordinate);
}

void main() {
  vec3 surfaceNormal = normalize(varyingNormal);
  vec3 viewDirection = normalize(varyingViewDirection);
  vec3 lightDirection = normalize((viewMatrix * vec4(sunDirection, 0.0)).xyz);
  vec3 textureColor = texture2D(surfaceTexture, varyingTextureCoordinates).rgb;
  vec3 albedo = materialColor * mix(vec3(1.0), textureColor, surfaceTextureStrength) * varyingVertexColor;
  float diffuse = clamp(dot(surfaceNormal, lightDirection) * 0.5 + 0.5, 0.0, 1.0);
  float fresnel = pow(1.0 - max(dot(surfaceNormal, viewDirection), 0.0), 3.0);
  vec3 color = albedo * (0.62 + diffuse * 0.38) + rimLightStrength * fresnel * 0.12;
  color = mix(color, albedo * 1.25, emissiveStrength * 0.4);
  float threshold = bayer4(gl_FragCoord.xy) / 15.0;
  const float levels = 5.0;
  color = floor(clamp(color, 0.0, 1.0) * levels + threshold) / levels;
  encodeSurface(vec4(color, materialOpacity));
}
`
  },
  triplanar: {
    name: 'Triplanar PBR',
    subtitle: 'Textura por eixos + PBR',
    icon: 'ph-cube',
    usesOutline: false,
    lightingModel: 'physical',
    receivesShadows: true,
    supportsSsao: true,
    nativeMaterial: 'MeshStandardMaterial',
    description: 'PBR com amostragem triplanar em espaço mundial, sombras e cores de desgaste.',
    vertexSource: '// MeshStandardMaterial com injeção triplanar.',
    fragmentSource: '// MeshStandardMaterial com injeção triplanar.',
  },
};


