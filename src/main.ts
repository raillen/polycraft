import '@fontsource/inter/latin-400.css';
import '@fontsource/inter/latin-500.css';
import '@fontsource/inter/latin-600.css';
import '@fontsource/inter/latin-700.css';
import '@fontsource/jetbrains-mono/latin-400.css';
import '@fontsource/jetbrains-mono/latin-500.css';
import '@phosphor-icons/web/regular/style.css';
import '@phosphor-icons/web/bold/style.css';
import './styles.css';
import './ui/inspector.css';

import { Box3 } from 'three';
import { getBuildingStatistics } from './building/generate';
import { downloadFile } from './export/download';
import { serializeRecipe, serializeWavefrontObject } from './export/serialize';
import type { BuildingParameters } from './model/parameters';
import { copyPreset } from './model/presets';
import type { PresetName } from './model/presets';
import { randomizeBuilding } from './model/randomize';
import type { ShaderMode, ShaderSettings, ViewportSettings } from './model/settings';
import { createInitialState } from './model/studio';
import type { StudioState } from './model/studio';
import { createViewport } from './rendering/viewport';
import { elementById, requireElement } from './ui/elements';
import { createToast, showBuildingStatistics } from './ui/feedback';
import type { ShowToast } from './ui/feedback';
import { bindInspector } from './ui/inspector';
import { bindShaderControls } from './ui/shader-controls';
import { bindToolbar } from './ui/toolbar';

function startStudio(showToast: ShowToast) {
  const isMushroomPreview = /\/mushroom-house(?:\/index\.html|\/)?$/.test(window.location.pathname);
  let state = createInitialState(isMushroomPreview ? 'mushroomHouse' : 'modernHouse');
  if (isMushroomPreview) {
    state = { ...state, shader: { ...state.shader, mode: 'realisticLowPoly' }, viewport: { ...state.viewport, showGrid: false } };
    document.title = 'Casa-cogumelo | PolyCraft Preview';
    const link = document.createElement('a');
    link.href = '../';
    link.textContent = 'Voltar ao editor principal';
    link.className = 'mushroom-preview-link';
    document.body.append(link);
  }
  const canvas = requireElement('#viewport-canvas', HTMLCanvasElement);
  const viewport = createViewport(canvas, elementById('viewport-wrapper'), state.viewport);
  let building = viewport.rebuild(state.parameters, state.shader, state.viewport);
  showBuildingStatistics(getBuildingStatistics(building));

  function applyBuildingState(nextState: StudioState) {
    try {
      building = viewport.rebuild(nextState.parameters, nextState.shader, nextState.viewport);
      state = nextState;
      showBuildingStatistics(getBuildingStatistics(building));
      return true;
    } catch (error) {
      console.error('Erro ao gerar asset 3D:', error);
      showToast('Erro ao atualizar geometria 3D', true);
      return false;
    }
  }

  function loadPreset(presetName: PresetName, preserveAngle: boolean) {
    const parameters = copyPreset(presetName);
    if (!applyBuildingState({ ...state, activePreset: presetName, parameters })) return false;
    frameCurrentBuilding(preserveAngle);
    return true;
  }

  function frameCurrentBuilding(preserveAngle = false) {
    const bounds = state.parameters.architecture || state.parameters.mushroom ? new Box3().setFromObject(building) : undefined;
    viewport.cameraControls.frameBuilding(state.parameters, preserveAngle, bounds);
  }

  function setParameters(parameters: BuildingParameters) {
    const applied = applyBuildingState({ ...state, parameters });
    if (applied && parameters.mushroom) frameCurrentBuilding(true);
    return applied;
  }

  function toggleViewport(setting: keyof ViewportSettings) {
    const settings = { ...state.viewport, [setting]: !state.viewport[setting] };
    const nextState = { ...state, viewport: settings };
    if (setting === 'wireframe' || setting === 'isNight') {
      applyBuildingState(nextState);
    } else {
      viewport.applyViewportSettings(settings);
      state = nextState;
    }
  }

  const refreshInspector = bindInspector({ getState: () => state, setParameters, loadPreset, showToast });
  bindShaderControls({
    getShader: () => state.shader,
    selectShader: (mode: ShaderMode) => applyBuildingState({ ...state, shader: { ...state.shader, mode } }),
    setShaderValue: (setting: Exclude<keyof ShaderSettings, 'mode'>, value: number) => {
      const shader = { ...state.shader, [setting]: value };
      viewport.updateShader(shader);
      state = { ...state, shader };
    },
    showToast,
  });

  bindToolbar({
    getViewport: () => state.viewport,
    toggleViewport,
    zoomIn: viewport.cameraControls.zoomIn,
    zoomOut: viewport.cameraControls.zoomOut,
    resetCamera: () => frameCurrentBuilding(),
    resetParameters: () => {
      if (!loadPreset(state.activePreset, false)) return;
      refreshInspector();
      showToast('Parâmetros restaurados');
    },
    randomize: () => {
      const parameters = randomizeBuilding(state.parameters);
      if (!setParameters(parameters)) return;
      refreshInspector();
      frameCurrentBuilding(true);
      showToast('Nova variação procedural gerada!');
    },
    exportModel: () => {
      exportWithFeedback(showToast, 'Modelo 3D (.OBJ) exportado com sucesso!', 'Falha ao exportar .OBJ', () => {
        const content = serializeWavefrontObject(building, state.activePreset, new Date());
        downloadFile(content, 'text/plain;charset=utf-8', `polycraft-${state.activePreset}.obj`);
      });
    },
    exportGlb: async () => {
      try {
        const {serializeGlb}=await import('./export/glb');
        const snapshot=state;
        const asset=viewport.createExportAsset(snapshot.parameters,snapshot.shader,snapshot.viewport);
        try { downloadFile(await serializeGlb(asset.buildingGroup),'model/gltf-binary',`polycraft-${snapshot.activePreset}.glb`); }
        finally { asset.dispose(); }
        showToast('Modelo GLB exportado!');
      } catch(error) { console.error('Falha ao exportar GLB',error); showToast('Falha ao exportar GLB',true); }
    },
    exportRecipe: () => {
      exportWithFeedback(showToast, 'Receita JSON salva!', 'Falha ao exportar receita JSON', () => {
        const content = serializeRecipe(state.parameters, state.shader);
        downloadFile(content, 'application/json', `polycraft-recipe-${state.activePreset}.json`);
      });
    },
  });

  frameCurrentBuilding();
  viewport.renderFrame();
}

function exportWithFeedback(showToast: ShowToast, success: string, failure: string, exportFile: () => void) {
  try {
    exportFile();
    showToast(success);
  } catch (error) {
    console.error(failure, error);
    showToast(failure, true);
  }
}

const showToast = createToast();
try {
  startStudio(showToast);
} catch (error) {
  console.error('Erro na inicialização:', error);
  showToast('Erro ao inicializar o motor 3D', true);
}
