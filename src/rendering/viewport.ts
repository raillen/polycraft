import * as Three from 'three';
import { disposeBuildingGeometry, generateBuilding } from '../building/generate';
import { isAssetMesh } from '../building/parts';
import type { SmokePuff } from '../building/parts';
import type { BuildingParameters } from '../model/parameters';
import type { RenderQuality, ShaderSettings, ViewportSettings } from '../model/settings';
import { createCameraControls } from './camera';
import { createDiagnosticOverlay } from './diagnostics';
import { createEnvironmentTexture } from './environment';
import { createStudioLighting } from './lighting';
import { createMaterialSet } from './materials';
import { applySkyTheme, createSkyDome } from './sky';
import { createProceduralTextures } from './textures';
import { createRealisticTextures, disposeRealisticTextures } from './realistic-textures';

import { prepareAmbientOcclusionCoordinates } from './realistic-material';
import { shaderDefinitions } from './shaders';
import { createSsaoController } from './postprocessing';
import type { PostprocessingController } from './postprocessing';
import { bakeTriplanarMaterials } from './triplanar-bake';
import { getPs1PixelRatio } from './ps1-material';

const qualityProfiles = {
  performance: { pixelRatio: 1, ssaoKernelSize: 16, ssaoScale: 0.5 },
  balanced: { pixelRatio: 1.5, ssaoKernelSize: 24, ssaoScale: 0.75 },
  high: { pixelRatio: 2, ssaoKernelSize: 32, ssaoScale: 1 },
} as const satisfies Record<RenderQuality, { pixelRatio: number; ssaoKernelSize: number; ssaoScale: number }>;

interface RenderedBuilding {
  parameters: BuildingParameters;
  geometry: ReturnType<typeof generateBuilding>;
  materials: ReturnType<typeof createMaterialSet>;
  shader: ShaderSettings;
}

export function createViewport(
  canvas: HTMLCanvasElement,
  wrapper: HTMLElement,
  initialViewport: ViewportSettings,
) {
  const scene = new Three.Scene();
  const camera = new Three.PerspectiveCamera(40, 1, 0.1, 220);
  const renderer = createRenderer(canvas);
  const shaderPrecision = renderer.capabilities.precision === 'highp' ? 'highp' : 'mediump';
  const textures = createProceduralTextures();
  let realisticTextures: ReturnType<typeof createRealisticTextures> | undefined;
  const sky = createSkyDome();
  const lighting = createStudioLighting(scene);
  const grid = createGrid();
  scene.add(sky.mesh, grid);

  let viewport = initialViewport;
  let environment = createEnvironmentTexture(viewport.isNight);
  scene.environment = environment;
  applySkyTheme(scene, sky, viewport.isNight);
  let currentBuilding: RenderedBuilding | undefined;
  let diagnosticOverlay: ReturnType<typeof createDiagnosticOverlay> | undefined;
  let postprocessing: PostprocessingController | undefined;

  const cameraControls = createCameraControls(camera, canvas);
  const clock = new Three.Clock();
  const softwareRenderer = isSoftwareRenderer(renderer);
  let lastRenderTimestamp = 0;
  let animationFrameId = 0;
  let disposed = false;

  function renderCurrentView(deltaSeconds: number) {
    const shader = currentBuilding?.shader;
    const activePostprocessing = postprocessing;
    const usePostprocessing = activePostprocessing && shader?.ambientOcclusion
      && Boolean(shaderDefinitions[shader.mode].supportsSsao) && !viewport.wireframe;
    if (usePostprocessing) activePostprocessing.render(deltaSeconds);
    else renderer.render(scene, camera);
  }

  function captureScreenshot(mimeType: 'image/png' | 'image/jpeg' = 'image/png', quality = 0.94) {
    renderCurrentView(0);
    return canvas.toDataURL(mimeType, quality);
  }

  function rebuild(parameters: BuildingParameters, shader: ShaderSettings, nextViewport: ViewportSettings) {
    const themeChanged = viewport.isNight !== nextViewport.isNight;
    const renderQualityChanged = viewport.renderQuality !== nextViewport.renderQuality;
    const nextEnvironment = themeChanged ? createEnvironmentTexture(nextViewport.isNight) : environment;
    if ((shader.mode === 'realisticLowPoly' || shader.mode === 'triplanar') && !realisticTextures) {
      realisticTextures = createRealisticTextures(textures);
    }
    const materials = createMaterialSet({
      parameters, shader, viewport: nextViewport, textures, realisticTextures, environment: nextEnvironment,
      precision: shaderPrecision,
    });
    materials.setResolution(canvas.width, canvas.height);

    let geometry: ReturnType<typeof generateBuilding>;
    try {
      geometry = generateBuilding(parameters, nextViewport.isNight, materials.createMaterial, materials.outlineMaterial);
      prepareAmbientOcclusionCoordinates(geometry.buildingGroup);
      prepareAmbientOcclusionCoordinates(geometry.smokeGroup);
      materials.updateUniforms(shader, nextViewport.isNight);
    } catch (error) {
      materials.dispose();
      if (themeChanged) nextEnvironment.dispose();
      throw error;
    }

    // Prepare geometry before removing the current scene so a failed rebuild leaves an exportable model.
    clearDiagnosticOverlay();
    if (currentBuilding) {
      const { buildingGroup, smokeGroup } = currentBuilding.geometry;
      scene.remove(buildingGroup, smokeGroup);
      disposeBuildingGeometry(buildingGroup, smokeGroup);
      currentBuilding.materials.dispose();
    }
    if (themeChanged) {
      applySkyTheme(scene, sky, nextViewport.isNight);
      scene.environment = nextEnvironment;
      environment.dispose();
      environment = nextEnvironment;
    }

    const wasPs1 = currentBuilding?.shader.mode === 'retroPs1';
    currentBuilding = { parameters, geometry, materials, shader };
    scene.add(geometry.buildingGroup, geometry.smokeGroup);
    applyViewportSettings(nextViewport);
    const isPs1 = shader.mode === 'retroPs1';
    if (renderQualityChanged || wasPs1 !== isPs1) applyRenderQuality();
    lighting.update(shader.sunAngle, viewport.isNight);
    syncPostprocessing(shader, nextViewport);
    return geometry;
  }

  function updateShader(shader: ShaderSettings) {
    if (currentBuilding) currentBuilding.shader = shader;
    currentBuilding?.materials.updateUniforms(shader, viewport.isNight);
    lighting.update(shader.sunAngle, viewport.isNight);
  }

  function setAmbientOcclusion(enabled: boolean) {
    if (!currentBuilding) return;
    const shader = { ...currentBuilding.shader, ambientOcclusion: enabled };
    currentBuilding.shader = shader;
    syncPostprocessing(shader, viewport);
  }

  function setRenderQuality(quality: RenderQuality) {
    viewport = { ...viewport, renderQuality: quality };
    applyRenderQuality();
  }

  function applyRenderQuality() {
    const profile = qualityProfiles[viewport.renderQuality];
    const isPs1 = currentBuilding?.shader.mode === 'retroPs1';
    if (isPs1) {
      const height = Math.max(256, wrapper.clientHeight);
      renderer.setPixelRatio(getPs1PixelRatio(height));
      canvas.style.imageRendering = 'pixelated';
    } else {
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, profile.pixelRatio));
      canvas.style.imageRendering = '';
    }
    postprocessing?.setQuality(profile.ssaoKernelSize, profile.ssaoScale);
    resize();
  }

  function syncPostprocessing(shader: ShaderSettings, settings: ViewportSettings) {
    const enabled = shader.ambientOcclusion && Boolean(shaderDefinitions[shader.mode].supportsSsao) && !settings.wireframe;
    if (enabled && !postprocessing) {
      // O controller aplica o pixel ratio internamente. canvas.width já é físico.
      const width = Math.max(1, wrapper.clientWidth);
      const height = Math.max(1, wrapper.clientHeight);
      postprocessing = createSsaoController(renderer, scene, camera, width, height, {
        quality: settings.renderQuality,
      });
    }
    postprocessing?.setEnabled(enabled);
  }

  // Export an independent asset without shader outlines, stage or smoke.
  function createExportAsset(parameters: BuildingParameters, shader: ShaderSettings, settings: ViewportSettings) {
    const usesOrganicPbr = Boolean(parameters.mushroom);
    if (usesOrganicPbr && !realisticTextures) {
      realisticTextures = createRealisticTextures(textures);
    }
    const exportShader = shader.mode === 'triplanar' ? shader
      : { ...shader, mode: usesOrganicPbr ? 'realisticLowPoly' as const : 'standard' as const };
    const materials = createMaterialSet({
      parameters, textures, realisticTextures, environment,
      shader: exportShader,
      viewport: { ...settings, wireframe: false },
      precision: shaderPrecision,
    });
    materials.setResolution(canvas.width, canvas.height);
    try {
      const { buildingGroup, smokeGroup } = generateBuilding(parameters, settings.isNight, materials.createMaterial, null);
      prepareAmbientOcclusionCoordinates(buildingGroup);
      try {
        const triplanarBake = shader.mode === 'triplanar' ? bakeTriplanarMaterials(buildingGroup) : undefined;
        const dispose = () => {
          triplanarBake?.dispose();
          disposeBuildingGeometry(buildingGroup, smokeGroup);
          materials.dispose();
        };
        return { buildingGroup, dispose };
      } catch (error) {
        disposeBuildingGeometry(buildingGroup, smokeGroup);
        throw error;
      }
    } catch (error) {
      materials.dispose();
      throw error;
    }
  }

  function applyViewportSettings(settings: ViewportSettings) {
    viewport = settings;
    grid.visible = settings.showGrid;
    if (!settings.showDiagnostics) {
      clearDiagnosticOverlay();
    } else if (!diagnosticOverlay && currentBuilding) {
      diagnosticOverlay = createDiagnosticOverlay(currentBuilding.parameters, currentBuilding.geometry.diagnostics);
      scene.add(diagnosticOverlay.group);
    }
  }

  function clearDiagnosticOverlay() {
    if (!diagnosticOverlay) return;
    scene.remove(diagnosticOverlay.group);
    diagnosticOverlay.dispose();
    diagnosticOverlay = undefined;
  }

  function pickDiagnostic(clientX: number, clientY: number) {
    if (!diagnosticOverlay || !currentBuilding) return undefined;
    const bounds = canvas.getBoundingClientRect();
    if (!bounds.width || !bounds.height) return undefined;
    const isVisible = createVisibilityTest(currentBuilding.geometry.buildingGroup, camera);
    return diagnosticOverlay.pick(camera, {
      x: clientX - bounds.left, y: clientY - bounds.top, width: bounds.width, height: bounds.height,
    }, isVisible);
  }

  function resize() {
    const width = Math.max(1, wrapper.clientWidth);
    const height = Math.max(1, wrapper.clientHeight);
    if (currentBuilding?.shader.mode === 'retroPs1') {
      renderer.setPixelRatio(getPs1PixelRatio(height));
    }
    const previousAspect = camera.aspect;
    camera.aspect = width / height;
    if (currentBuilding) cameraControls.adaptToAspect(previousAspect);
    camera.updateProjectionMatrix();
    renderer.setSize(width, height, false);
    currentBuilding?.materials.setResolution(canvas.width, canvas.height);
    postprocessing?.resize(width, height);
  }

  function renderFrame(timestamp = 0) {
    if (disposed) return;
    animationFrameId = requestAnimationFrame(renderFrame);
    if (softwareRenderer && timestamp > 0 && timestamp - lastRenderTimestamp < 48) {
      return;
    }
    lastRenderTimestamp = timestamp;
    const deltaSeconds = Math.min(clock.getDelta(), 0.1);
    cameraControls.update(deltaSeconds, viewport.autoRotate);

    if (currentBuilding) {
      if (currentBuilding.shader.mode === 'retroPs1') {
        const orbitRadius = cameraControls.getPose().orbit.radius;
        currentBuilding.materials.setPs1FogRange(
          Math.max(14, orbitRadius * 1.18),
          Math.max(40, orbitRadius * 3.15),
        );
      }
      currentBuilding.materials.updateAnimationTime(clock.elapsedTime);
      animateSmoke(currentBuilding.geometry.smokePuffs, clock.elapsedTime, deltaSeconds);
    }
    renderCurrentView(deltaSeconds);
  }

  applyRenderQuality();
  window.addEventListener('resize', resize);
  return {
    cameraControls, rebuild, updateShader, setAmbientOcclusion, setRenderQuality, createExportAsset, applyViewportSettings, renderFrame,
    captureScreenshot,
    getCurrentBuildingGroup: () => currentBuilding?.geometry.buildingGroup,
    dispose() {
      if (disposed) return;
      disposed = true;
      cancelAnimationFrame(animationFrameId);
      window.removeEventListener('resize', resize);
      clearDiagnosticOverlay();
      postprocessing?.dispose();
      if (currentBuilding) {
        const { buildingGroup, smokeGroup } = currentBuilding.geometry;
        scene.remove(buildingGroup, smokeGroup);
        disposeBuildingGeometry(buildingGroup, smokeGroup);
        currentBuilding.materials.dispose();
        currentBuilding = undefined;
      }
      sky.mesh.geometry.dispose();
      for (const material of [sky.mesh.material].flat()) material.dispose();
      grid.geometry.dispose();
      for (const material of [grid.material].flat()) material.dispose();
      environment.dispose();
      for (const texture of Object.values(textures)) texture.dispose?.();
      if (realisticTextures) disposeRealisticTextures(realisticTextures);
      lighting.dispose();
      cameraControls.dispose();
      scene.clear();
      renderer.dispose();
    },
    getDiagnosticEntries: () => diagnosticOverlay?.entries ?? [],
    selectDiagnostic: (index: number | undefined) => diagnosticOverlay?.select(index),
    pickDiagnostic,
  };
}

function isSoftwareRenderer(renderer: Three.WebGLRenderer): boolean {
  try {
    const gl = renderer.getContext();
    const debugInfo = gl.getExtension('WEBGL_debug_renderer_info');
    const rendererString = String(
      debugInfo ? gl.getParameter(debugInfo.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER),
    );
    return /SwiftShader|llvmpipe|Software|Mesa OffScreen/i.test(rendererString);
  } catch {
    return false;
  }
}

function createVisibilityTest(building: Three.Group, camera: Three.Camera) {
  camera.updateMatrixWorld();
  building.updateMatrixWorld();
  const blockers: Three.Mesh[] = [];
  building.traverseVisible(object => {
    if (isAssetMesh(object) && [object.material].flat().some(material => !material.transparent && material.depthWrite)) blockers.push(object);
  });
  const origin = camera.getWorldPosition(new Three.Vector3());
  const direction = new Three.Vector3();
  const ray = new Three.Raycaster();
  return (position: Three.Vector3) => {
    direction.subVectors(position, origin);
    const distance = direction.length();
    ray.set(origin, direction.normalize());
    // The guide sits just outside the wall, while its own sill or trim may touch it.
    ray.far = Math.max(0, distance - 0.035);
    return ray.intersectObjects(blockers, false).length === 0;
  };
}

function createRenderer(canvas: HTMLCanvasElement) {
  const renderer = new Three.WebGLRenderer({ canvas, antialias: true, alpha: false, preserveDrawingBuffer: true });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = Three.PCFSoftShadowMap;
  renderer.outputEncoding = Three.sRGBEncoding;
  renderer.toneMapping = Three.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.06;
  return renderer;
}

function createGrid() {
  const grid = new Three.GridHelper(34, 34, 0xcbd5e1, 0xe2e8f0);
  grid.position.y = -0.41;
  for (const material of [grid.material].flat()) {
    material.transparent = true;
    material.opacity = 0.55;
  }
  return grid;
}

function animateSmoke(smokePuffs: SmokePuff[], elapsedSeconds: number, deltaSeconds: number) {
  for (const puff of smokePuffs) {
    const progress = (elapsedSeconds * 0.32 + puff.phase) % 1;
    puff.mesh.position.y = puff.originY + progress * 1.85;
    puff.mesh.position.x = puff.originX + Math.sin(progress * Math.PI * 2) * 0.18 + progress * 0.25;
    puff.mesh.position.z = puff.originZ + Math.cos(progress * Math.PI * 2) * 0.12;
    puff.mesh.scale.setScalar(Math.max(0.01, Math.sin(progress * Math.PI) * 1.15));
    puff.mesh.rotation.y += deltaSeconds * 0.8;
  }
}
