import * as Three from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { SSAOPass } from 'three/examples/jsm/postprocessing/SSAOPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { GammaCorrectionShader } from 'three/examples/jsm/shaders/GammaCorrectionShader.js';
import { FXAAShader } from 'three/examples/jsm/shaders/FXAAShader.js';
// @ts-expect-error -- @types/three 0.128 omite o shader ACES que o pacote three inclui.
import { ACESFilmicToneMappingShader } from 'three/examples/jsm/shaders/ACESFilmicToneMappingShader.js';

export type PostprocessingQuality = 'performance' | 'balanced' | 'high';

export interface PostprocessingOptions {
  quality?: PostprocessingQuality;
}

export interface PostprocessingController {
  render(deltaSeconds: number): void;
  resize(width: number, height: number): void;
  setQuality(quality: PostprocessingQuality): void;
  setQuality(kernelSize: number, ssaoScale: number): void;
  setEnabled(enabled: boolean): void;
  dispose(): void;
}

interface QualityPreset {
  kernelSize: number;
  ssaoScale: number;
}

interface PostprocessingPipeline {
  composer: EffectComposer;
  ssaoPass: SSAOPass;
  toneMappingPass: ShaderPass;
  gammaPass: ShaderPass;
  fxaaPass: ShaderPass;
  fxaaResolution: Three.Vector2;
}

interface DisposableFullScreenQuad {
  dispose(): void;
}

type DisposableSsaoPass = SSAOPass & { dispose(): void };

const QUALITY_PRESETS = {
  performance: { kernelSize: 16, ssaoScale: 0.5 },
  balanced: { kernelSize: 24, ssaoScale: 0.75 },
  high: { kernelSize: 32, ssaoScale: 1 },
} as const satisfies Readonly<Record<PostprocessingQuality, QualityPreset>>;

const ACES_EXPOSURE = 1.06;

export function createSsaoController(
  renderer: Three.WebGLRenderer,
  scene: Three.Scene,
  camera: Three.Camera,
  width: number,
  height: number,
  options: PostprocessingOptions = {},
): PostprocessingController {
  const initialSize = normalizeDimensions(width, height);
  const initialQuality = options.quality ?? 'balanced';
  let qualityPreset = resolveQualityPreset(initialQuality);
  let currentWidth = initialSize.width;
  let currentHeight = initialSize.height;
  let disposed = false;

  const previousToneMapping = renderer.toneMapping;
  const pipeline = createPipeline(renderer, scene, camera, currentWidth, currentHeight, qualityPreset);
  const { composer, ssaoPass, fxaaResolution } = pipeline;

  function resizeTargets(): void {
    const pixelRatio = renderer.getPixelRatio();
    const effectiveWidth = currentWidth * pixelRatio;
    const effectiveHeight = currentHeight * pixelRatio;

    composer.setPixelRatio(pixelRatio);
    composer.setSize(currentWidth, currentHeight);
    resizeAmbientOcclusionTargets(ssaoPass, effectiveWidth, effectiveHeight, qualityPreset.ssaoScale);
    fxaaResolution.set(1 / effectiveWidth, 1 / effectiveHeight);
  }

  resizeTargets();
  renderer.toneMapping = Three.NoToneMapping;

  return {
    render(deltaSeconds) {
      composer.render(deltaSeconds);
    },
    resize(nextWidth, nextHeight) {
      const nextSize = normalizeDimensions(nextWidth, nextHeight);
      currentWidth = nextSize.width;
      currentHeight = nextSize.height;
      resizeTargets();
    },
    setQuality(qualityOrKernelSize: PostprocessingQuality | number, ssaoScale?: number) {
      const nextPreset = resolveQualityPreset(qualityOrKernelSize, ssaoScale);
      qualityPreset = nextPreset;
      applyQualityPreset(ssaoPass, nextPreset);
      resizeTargets();
    },
    setEnabled(enabled) {
      renderer.toneMapping = enabled ? Three.NoToneMapping : previousToneMapping;
      scene.traverse(object => {
        if (!(object instanceof Three.Mesh)) return;
        for (const material of [object.material].flat()) material.needsUpdate = true;
      });
    },
    dispose() {
      if (disposed) return;
      disposed = true;

      try {
        disposePipeline(pipeline);
      } finally {
        renderer.toneMapping = previousToneMapping;
      }
    },
  };
}

function createPipeline(
  renderer: Three.WebGLRenderer,
  scene: Three.Scene,
  camera: Three.Camera,
  width: number,
  height: number,
  qualityPreset: QualityPreset,
): PostprocessingPipeline {
  const beautyTextureType = supportsHalfFloatTargets(renderer)
    ? Three.HalfFloatType
    : Three.UnsignedByteType;
  const composerTarget = createComposerTarget(width, height, beautyTextureType);
  const composer = new EffectComposer(renderer, composerTarget);
  const ssaoPass = new SSAOPass(scene, camera, width, height);
  configureBeautyTarget(ssaoPass, beautyTextureType);
  applyQualityPreset(ssaoPass, qualityPreset);

  const toneMappingPass = createDisplayShaderPass(ACESFilmicToneMappingShader);
  const exposureUniform = toneMappingPass.uniforms.exposure;
  if (!exposureUniform) throw new Error('ACES tone mapping shader is missing its exposure uniform.');
  exposureUniform.value = ACES_EXPOSURE;

  const gammaPass = createDisplayShaderPass(GammaCorrectionShader);
  const fxaaPass = createDisplayShaderPass(FXAAShader);
  const fxaaResolution = getVector2Uniform(fxaaPass.material, 'resolution');

  // @types/three r128 não expõe os membros estáticos de SSAOPass.OUTPUT.
  ssaoPass.output = 0 as typeof ssaoPass.output;
  ssaoPass.normalMaterial.toneMapped = false;
  ssaoPass.ssaoMaterial.toneMapped = false;
  ssaoPass.blurMaterial.toneMapped = false;
  ssaoPass.copyMaterial.toneMapped = false;
  ssaoPass.depthRenderMaterial.toneMapped = false;

  composer.addPass(ssaoPass);
  composer.addPass(toneMappingPass);
  composer.addPass(gammaPass);
  composer.addPass(fxaaPass);

  return { composer, ssaoPass, toneMappingPass, gammaPass, fxaaPass, fxaaResolution };
}

function normalizeDimensions(width: number, height: number): { width: number; height: number } {
  if (!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) {
    throw new RangeError('Postprocessing dimensions must be positive finite numbers.');
  }

  return {
    width: Math.max(1, Math.round(width)),
    height: Math.max(1, Math.round(height)),
  };
}

function resolveQualityPreset(
  qualityOrKernelSize: PostprocessingQuality | number,
  ssaoScale?: number,
): QualityPreset {
  if (typeof qualityOrKernelSize === 'string') {
    const preset = QUALITY_PRESETS[qualityOrKernelSize];
    if (!preset) throw new RangeError(`Unknown postprocessing quality: ${qualityOrKernelSize}`);
    return preset;
  }

  if (!Number.isInteger(qualityOrKernelSize) || qualityOrKernelSize < 1 || qualityOrKernelSize > 32) {
    throw new RangeError('SSAO kernel size must be an integer between 1 and 32.');
  }
  if (ssaoScale === undefined || !Number.isFinite(ssaoScale) || ssaoScale <= 0 || ssaoScale > 1) {
    throw new RangeError('SSAO scale must be a finite number greater than 0 and at most 1.');
  }

  return { kernelSize: qualityOrKernelSize, ssaoScale };
}

function supportsHalfFloatTargets(renderer: Three.WebGLRenderer): boolean {
  if (!renderer.capabilities.isWebGL2) return false;

  return renderer.extensions.has('EXT_color_buffer_float')
    || renderer.extensions.has('EXT_color_buffer_half_float');
}

function createComposerTarget(
  width: number,
  height: number,
  textureType: Three.TextureDataType,
): Three.WebGLRenderTarget {
  return new Three.WebGLRenderTarget(width, height, {
    minFilter: Three.LinearFilter,
    magFilter: Three.LinearFilter,
    format: Three.RGBAFormat,
    type: textureType,
    encoding: Three.LinearEncoding,
    generateMipmaps: false,
  });
}

function configureBeautyTarget(ssaoPass: SSAOPass, textureType: Three.TextureDataType): void {
  ssaoPass.beautyRenderTarget.texture.type = textureType;
  ssaoPass.beautyRenderTarget.texture.encoding = Three.LinearEncoding;
  ssaoPass.beautyRenderTarget.texture.generateMipmaps = false;
}

function createDisplayShaderPass(shader: object): ShaderPass {
  const pass = new ShaderPass(shader);
  pass.material.toneMapped = false;
  return pass;
}

function applyQualityPreset(ssaoPass: SSAOPass, preset: QualityPreset): void {
  ssaoPass.kernelSize = preset.kernelSize;
  ssaoPass.kernel.length = 0;
  ssaoPass.generateSampleKernel();
  ssaoPass.ssaoMaterial.defines.KERNEL_SIZE = preset.kernelSize;
  ssaoPass.ssaoMaterial.needsUpdate = true;
}

function resizeAmbientOcclusionTargets(
  ssaoPass: SSAOPass,
  width: number,
  height: number,
  scale: number,
): void {
  const scaledWidth = Math.max(1, Math.round(width * scale));
  const scaledHeight = Math.max(1, Math.round(height * scale));

  // Keep beauty at full resolution; only normals, occlusion and blur use the quality scale.
  ssaoPass.normalRenderTarget.setSize(scaledWidth, scaledHeight);
  ssaoPass.ssaoRenderTarget.setSize(scaledWidth, scaledHeight);
  ssaoPass.blurRenderTarget.setSize(scaledWidth, scaledHeight);
  getVector2Uniform(ssaoPass.ssaoMaterial, 'resolution').set(scaledWidth, scaledHeight);
  getVector2Uniform(ssaoPass.blurMaterial, 'resolution').set(scaledWidth, scaledHeight);
}

function getVector2Uniform(material: Three.ShaderMaterial, uniformName: string): Three.Vector2 {
  const value = material.uniforms[uniformName]?.value;
  if (!(value instanceof Three.Vector2)) {
    throw new Error(`Postprocessing shader is missing its ${uniformName} vector uniform.`);
  }
  return value;
}

function disposePipeline(pipeline: PostprocessingPipeline): void {
  disposeSsaoPass(pipeline.ssaoPass);
  disposeShaderPass(pipeline.toneMappingPass);
  disposeShaderPass(pipeline.gammaPass);
  disposeShaderPass(pipeline.fxaaPass);
  disposeShaderPass(pipeline.composer.copyPass);
  pipeline.composer.renderTarget1.dispose();
  pipeline.composer.renderTarget2.dispose();
}

function disposeSsaoPass(ssaoPass: SSAOPass): void {
  // The r128 runtime exposes dispose(), while its installed declarations misspell it as dipose().
  (ssaoPass as DisposableSsaoPass).dispose();
  ssaoPass.ssaoMaterial.dispose();
  ssaoPass.noiseTexture.dispose();
}

function disposeShaderPass(pass: ShaderPass): void {
  pass.material.dispose();
  (pass.fsQuad as DisposableFullScreenQuad).dispose();
}
