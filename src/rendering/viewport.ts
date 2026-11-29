import * as Three from 'three';
import { disposeBuildingGeometry, generateBuilding } from '../building/generate';
import { isAssetMesh } from '../building/parts';
import type { SmokePuff } from '../building/parts';
import type { BuildingParameters } from '../model/parameters';
import type { ShaderSettings, ViewportSettings } from '../model/settings';
import { createCameraControls } from './camera';
import { createDiagnosticOverlay } from './diagnostics';
import { createEnvironmentTexture } from './environment';
import { createStudioLighting } from './lighting';
import { createMaterialSet } from './materials';
import { applySkyTheme, createSkyDome } from './sky';
import { createProceduralTextures } from './textures';
import { createRealisticTextures } from './realistic-textures';
import { loadRealisticAssets } from './realistic-assets';
import { prepareAmbientOcclusionCoordinates } from './realistic-material';

interface RenderedBuilding {
  parameters: BuildingParameters;
  geometry: ReturnType<typeof generateBuilding>;
  materials: ReturnType<typeof createMaterialSet>;
}

export function createViewport(
  canvas: HTMLCanvasElement,
  wrapper: HTMLElement,
  initialViewport: ViewportSettings,
) {
  const scene = new Three.Scene();
  const camera = new Three.PerspectiveCamera(40, 1, 0.1, 220);
  const renderer = createRenderer(canvas);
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

  const cameraControls = createCameraControls(camera, canvas);
  const clock = new Three.Clock();

  function rebuild(parameters: BuildingParameters, shader: ShaderSettings, nextViewport: ViewportSettings) {
    const themeChanged = viewport.isNight !== nextViewport.isNight;
    const nextEnvironment = themeChanged ? createEnvironmentTexture(nextViewport.isNight) : environment;
    if (shader.mode === 'realisticLowPoly' && !realisticTextures) {
      realisticTextures = createRealisticTextures(textures);
      loadRealisticAssets(realisticTextures);
    }
    const materials = createMaterialSet({
      parameters, shader, viewport: nextViewport, textures, realisticTextures, environment: nextEnvironment,
    });

    let geometry: ReturnType<typeof generateBuilding>;
    try {
      geometry = generateBuilding(parameters, nextViewport.isNight, materials.createMaterial, materials.outlineMaterial);
      if (shader.mode === 'realisticLowPoly') {
        prepareAmbientOcclusionCoordinates(geometry.buildingGroup);
        prepareAmbientOcclusionCoordinates(geometry.smokeGroup);
      }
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

    currentBuilding = { parameters, geometry, materials };
    scene.add(geometry.buildingGroup, geometry.smokeGroup);
    applyViewportSettings(nextViewport);
    lighting.update(shader.sunAngle, viewport.isNight);
    return geometry;
  }

  // Export an independent asset without shader outlines, stage or smoke.
  function createExportAsset(parameters: BuildingParameters, shader: ShaderSettings, settings: ViewportSettings) {
    const usesOrganicPbr = Boolean(parameters.mushroom);
    if (usesOrganicPbr && !realisticTextures) {
      realisticTextures = createRealisticTextures(textures);
      loadRealisticAssets(realisticTextures);
    }
    const materials = createMaterialSet({
      parameters,
      shader: { ...shader, mode: usesOrganicPbr ? 'realisticLowPoly' : 'standard' },
      viewport: { ...settings, wireframe: false },
      textures,
      realisticTextures,
      environment,
    });
    try {
      const geometry = generateBuilding(parameters, settings.isNight, materials.createMaterial, null);
      if (usesOrganicPbr) prepareAmbientOcclusionCoordinates(geometry.buildingGroup);
      return {
        buildingGroup: geometry.buildingGroup,
        dispose() {
          disposeBuildingGeometry(geometry.buildingGroup, geometry.smokeGroup);
          materials.dispose();
        },
      };
    } catch (error) {
      materials.dispose();
      throw error;
    }
  }

  function updateShader(shader: ShaderSettings) {
    currentBuilding?.materials.updateUniforms(shader, viewport.isNight);
    lighting.update(shader.sunAngle, viewport.isNight);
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
    const previousAspect = camera.aspect;
    camera.aspect = width / height;
    if (currentBuilding) cameraControls.adaptToAspect(previousAspect);
    camera.updateProjectionMatrix();
    renderer.setSize(width, height, false);
  }

  function renderFrame() {
    requestAnimationFrame(renderFrame);
    const deltaSeconds = Math.min(clock.getDelta(), 0.1);
    cameraControls.update(deltaSeconds, viewport.autoRotate);

    if (currentBuilding) {
      currentBuilding.materials.updateAnimationTime(clock.elapsedTime);
      animateSmoke(currentBuilding.geometry.smokePuffs, clock.elapsedTime, deltaSeconds);
    }
    renderer.render(scene, camera);
  }

  resize();
  window.addEventListener('resize', resize);
  return {
    cameraControls, rebuild, updateShader, createExportAsset, applyViewportSettings, renderFrame,
    getDiagnosticEntries: () => diagnosticOverlay?.entries ?? [],
    selectDiagnostic: (index: number | undefined) => diagnosticOverlay?.select(index),
    pickDiagnostic,
  };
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
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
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
