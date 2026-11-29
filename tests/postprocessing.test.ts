import assert from 'node:assert/strict';
import { test, type TestContext } from 'node:test';
import * as Three from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import type { Pass } from 'three/examples/jsm/postprocessing/Pass.js';
import { SSAOPass } from 'three/examples/jsm/postprocessing/SSAOPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import {
  createSsaoController,
  type PostprocessingQuality,
} from '../src/rendering/postprocessing';

interface RendererHarness {
  renderer: Three.WebGLRenderer;
  setPixelRatio(pixelRatio: number): void;
}

interface ComposerCapture {
  composers: EffectComposer[];
  passes: Pass[];
}

interface Disposable {
  dispose(): void;
}

type DisposableSsaoPass = SSAOPass & { dispose(): void };

test('cria o pipeline linear/HDR com SSAO, ACES, gamma e FXAA na ordem correta', (context) => {
  const capture = captureComposer(context);
  const { renderer } = createRendererHarness({ extensions: ['EXT_color_buffer_float'] });
  const controller = createSsaoController(renderer, new Three.Scene(), new Three.PerspectiveCamera(), 640, 360);

  try {
    const composer = capture.composers[0];
    assert.ok(composer);
    assert.equal(capture.passes.length, 4);

    const [ssaoPass, toneMappingPass, gammaPass, fxaaPass] = capture.passes;
    assert.ok(ssaoPass instanceof SSAOPass);
    assert.ok(toneMappingPass instanceof ShaderPass);
    assert.ok(gammaPass instanceof ShaderPass);
    assert.ok(fxaaPass instanceof ShaderPass);

    assert.equal(renderer.toneMapping, Three.NoToneMapping);
    assert.equal(composer.renderTarget1.texture.type, Three.HalfFloatType);
    assert.equal(composer.renderTarget2.texture.type, Three.HalfFloatType);
    assert.equal(composer.renderTarget1.texture.encoding, Three.LinearEncoding);
    assert.equal(composer.renderTarget1.width, 1280);
    assert.equal(composer.renderTarget1.height, 720);

    assert.equal(ssaoPass.beautyRenderTarget.texture.type, Three.HalfFloatType);
    assert.equal(ssaoPass.beautyRenderTarget.texture.encoding, Three.LinearEncoding);
    assert.equal(ssaoPass.beautyRenderTarget.width, 1280);
    assert.equal(ssaoPass.beautyRenderTarget.height, 720);
    assert.equal(ssaoPass.normalRenderTarget.width, 960);
    assert.equal(ssaoPass.normalRenderTarget.height, 540);
    assert.equal(ssaoPass.output, 0 as typeof ssaoPass.output);
    assert.equal(ssaoPass.normalMaterial.toneMapped, false);

    assert.equal(ssaoPass.kernelSize, 24);
    assert.equal(ssaoPass.kernel.length, 24);
    assert.equal(ssaoPass.ssaoMaterial.defines.KERNEL_SIZE, 24);
    assert.equal(toneMappingPass.uniforms.exposure?.value, 1.06);
    assert.match(toneMappingPass.material.fragmentShader, /ACESFilmicToneMapping/);
    assert.match(gammaPass.material.fragmentShader, /LinearTosRGB/);
    assert.match(fxaaPass.material.fragmentShader, /FxaaPixelShader/);

    const fxaaResolution = fxaaPass.uniforms.resolution?.value;
    assert.ok(fxaaResolution instanceof Three.Vector2);
    assert.equal(fxaaResolution.x, 1 / 1280);
    assert.equal(fxaaResolution.y, 1 / 720);
    controller.setEnabled(false);
    assert.equal(renderer.toneMapping, Three.ACESFilmicToneMapping);
    controller.setEnabled(true);
    assert.equal(renderer.toneMapping, Three.NoToneMapping);
  } finally {
    controller.dispose();
  }
});

test('usa destino unsigned byte quando o suporte half-float não está disponível', (context) => {
  const capture = captureComposer(context);
  const webgl2 = createRendererHarness();
  const webgl1 = createRendererHarness({
    isWebGL2: false,
    extensions: ['EXT_color_buffer_float', 'EXT_color_buffer_half_float'],
  });
  const webgl2Controller = createSsaoController(webgl2.renderer, new Three.Scene(), new Three.PerspectiveCamera(), 320, 180);
  const webgl1Controller = createSsaoController(webgl1.renderer, new Three.Scene(), new Three.PerspectiveCamera(), 320, 180);

  try {
    const firstComposer = capture.composers[0];
    const secondComposer = capture.composers[1];
    const firstSsaoPass = capture.passes[0];
    const secondSsaoPass = capture.passes[4];
    assert.ok(firstComposer);
    assert.ok(secondComposer);
    assert.ok(firstSsaoPass instanceof SSAOPass);
    assert.ok(secondSsaoPass instanceof SSAOPass);

    assert.equal(firstComposer.renderTarget1.texture.type, Three.UnsignedByteType);
    assert.equal(firstSsaoPass.beautyRenderTarget.texture.type, Three.UnsignedByteType);
    assert.equal(secondComposer.renderTarget1.texture.type, Three.UnsignedByteType);
    assert.equal(secondSsaoPass.beautyRenderTarget.texture.type, Three.UnsignedByteType);
  } finally {
    webgl2Controller.dispose();
    webgl1Controller.dispose();
  }
});

test('aplica os três presets e atualiza SSAO e FXAA no resize sem reduzir a beauty', (context) => {
  const capture = captureComposer(context);
  const harness = createRendererHarness({ extensions: ['EXT_color_buffer_float'], pixelRatio: 2 });
  const controller = createSsaoController(harness.renderer, new Three.Scene(), new Three.PerspectiveCamera(), 800, 600, {
    quality: 'performance',
  });

  try {
    const composer = capture.composers[0];
    const ssaoPass = capture.passes[0];
    const fxaaPass = capture.passes[3];
    assert.ok(composer);
    assert.ok(ssaoPass instanceof SSAOPass);
    assert.ok(fxaaPass instanceof ShaderPass);

    const presets: Array<{ quality: PostprocessingQuality; kernelSize: number; aoWidth: number; aoHeight: number }> = [
      { quality: 'performance', kernelSize: 16, aoWidth: 800, aoHeight: 600 },
      { quality: 'balanced', kernelSize: 24, aoWidth: 1200, aoHeight: 900 },
      { quality: 'high', kernelSize: 32, aoWidth: 1600, aoHeight: 1200 },
    ];

    for (const preset of presets) {
      controller.setQuality(preset.quality);
      assert.equal(ssaoPass.kernelSize, preset.kernelSize);
      assert.equal(ssaoPass.kernel.length, preset.kernelSize);
      assert.equal(ssaoPass.ssaoMaterial.defines.KERNEL_SIZE, preset.kernelSize);
      assert.equal(ssaoPass.normalRenderTarget.width, preset.aoWidth);
      assert.equal(ssaoPass.normalRenderTarget.height, preset.aoHeight);
      assert.equal(ssaoPass.ssaoRenderTarget.width, preset.aoWidth);
      assert.equal(ssaoPass.blurRenderTarget.width, preset.aoWidth);
      assert.equal(ssaoPass.beautyRenderTarget.width, 1600);
      assert.equal(ssaoPass.beautyRenderTarget.height, 1200);
    }

    harness.setPixelRatio(1.5);
    controller.resize(320, 240);

    assert.equal(composer.renderTarget1.width, 480);
    assert.equal(composer.renderTarget1.height, 360);
    assert.equal(ssaoPass.beautyRenderTarget.width, 480);
    assert.equal(ssaoPass.beautyRenderTarget.height, 360);
    assert.equal(ssaoPass.normalRenderTarget.width, 480);
    assert.equal(ssaoPass.normalRenderTarget.height, 360);

    const fxaaResolution = fxaaPass.uniforms.resolution?.value;
    assert.ok(fxaaResolution instanceof Three.Vector2);
    assert.equal(fxaaResolution.x, 1 / 480);
    assert.equal(fxaaResolution.y, 1 / 360);

    controller.setQuality('balanced');
    assert.equal(ssaoPass.normalRenderTarget.width, 360);
    assert.equal(ssaoPass.normalRenderTarget.height, 270);
    assert.equal(ssaoPass.beautyRenderTarget.width, 480);
    assert.equal(ssaoPass.beautyRenderTarget.height, 360);

    assert.throws(() => controller.setQuality('ultra' as PostprocessingQuality), RangeError);
    assert.equal(ssaoPass.kernelSize, 24);

    controller.setQuality(16, 0.5);
    assert.equal(ssaoPass.kernelSize, 16);
    assert.equal(ssaoPass.normalRenderTarget.width, 240);
    assert.equal(ssaoPass.normalRenderTarget.height, 180);
    assert.throws(() => controller.setQuality(33, 0.5), RangeError);
    assert.throws(() => controller.setQuality(24, 0), RangeError);
    assert.equal(ssaoPass.kernelSize, 16);
  } finally {
    controller.dispose();
  }
});

test('dispose libera todos os recursos uma vez e restaura o tone mapping anterior', (context) => {
  const capture = captureComposer(context);
  const { renderer } = createRendererHarness({
    extensions: ['EXT_color_buffer_float'],
    toneMapping: Three.ReinhardToneMapping,
  });
  const controller = createSsaoController(renderer, new Three.Scene(), new Three.PerspectiveCamera(), 640, 360);

  try {
    const composer = capture.composers[0];
    const ssaoPass = capture.passes[0];
    assert.ok(composer);
    assert.ok(ssaoPass instanceof SSAOPass);

    const shaderPasses = capture.passes.filter((pass): pass is ShaderPass => pass instanceof ShaderPass);
    const resources: Disposable[] = [
      ssaoPass as DisposableSsaoPass,
      ssaoPass.beautyRenderTarget,
      ssaoPass.normalRenderTarget,
      ssaoPass.ssaoRenderTarget,
      ssaoPass.blurRenderTarget,
      ssaoPass.normalMaterial,
      ssaoPass.blurMaterial,
      ssaoPass.copyMaterial,
      ssaoPass.depthRenderMaterial,
      ssaoPass.ssaoMaterial,
      ssaoPass.noiseTexture,
      ssaoPass.fsQuad as Disposable,
      composer.renderTarget1,
      composer.renderTarget2,
      composer.copyPass.material,
      composer.copyPass.fsQuad as Disposable,
    ];

    for (const pass of shaderPasses) {
      resources.push(pass.material, pass.fsQuad as Disposable);
    }

    const disposeMocks = resources.map((resource) => context.mock.method(resource, 'dispose'));
    controller.dispose();
    controller.dispose();

    for (const disposeMock of disposeMocks) {
      assert.equal(disposeMock.mock.callCount(), 1);
    }
    assert.equal(renderer.toneMapping, Three.ReinhardToneMapping);
  } finally {
    controller.dispose();
  }
});

function captureComposer(context: TestContext): ComposerCapture {
  const composers: EffectComposer[] = [];
  const passes: Pass[] = [];
  const originalAddPass = EffectComposer.prototype.addPass;

  context.mock.method(EffectComposer.prototype, 'addPass', function (this: EffectComposer, pass: Pass): void {
    if (!composers.includes(this)) composers.push(this);
    passes.push(pass);
    originalAddPass.call(this, pass);
  });

  return { composers, passes };
}

function createRendererHarness({
  isWebGL2 = true,
  extensions = [],
  pixelRatio = 2,
  toneMapping = Three.ACESFilmicToneMapping,
}: {
  isWebGL2?: boolean;
  extensions?: string[];
  pixelRatio?: number;
  toneMapping?: Three.ToneMapping;
} = {}): RendererHarness {
  let currentPixelRatio = pixelRatio;
  const supportedExtensions = new Set(extensions);
  const renderer = {
    capabilities: { isWebGL2 },
    extensions: { has: (name: string) => supportedExtensions.has(name) },
    toneMapping,
    outputEncoding: Three.sRGBEncoding,
    getPixelRatio: () => currentPixelRatio,
    getSize: (target: Three.Vector2) => target.set(640, 360),
  } as unknown as Three.WebGLRenderer;

  return {
    renderer,
    setPixelRatio(nextPixelRatio) {
      currentPixelRatio = nextPixelRatio;
    },
  };
}
