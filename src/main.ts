import '@fontsource/inter/latin-400.css';
import '@fontsource/inter/latin-500.css';
import '@fontsource/inter/latin-600.css';
import '@fontsource/inter/latin-700.css';
import '@fontsource/jetbrains-mono/latin-400.css';
import '@fontsource/jetbrains-mono/latin-500.css';
import '@phosphor-icons/web/regular/style.css';
import '@phosphor-icons/web/bold/style.css';

import { Box3 } from 'three';
import { appVersion, appVersionLabel } from './app-version';
import { estimateModelMegabytes, getBuildingStatistics } from './building/generate';
import { validateGeometryGroup } from './core/validation';
import { exportStudioFile } from './export/studio-export';
import { presetCatalog } from './model/catalog';
import type { BuildingParameters } from './model/parameters';
import { copyPreset, isPresetName } from './model/presets';
import type { PresetName } from './model/presets';
import { randomizeStudio, randomizeStudioFromSeed } from './model/randomize';
import { parseStudioDocument, serializeRecipeDocument } from './model/recipe-document';
import type { ShaderMode, ShaderSettings, ViewportSettings } from './model/settings';
import { createInitialState } from './model/studio';
import type { StudioState } from './model/studio';
import { areRealisticAssetsReady, preloadRealisticAssets } from './rendering/realistic-assets';
import { createViewport } from './rendering/viewport';
import { bindAboutDialog } from './ui/about-dialog';
import { elementById, requireElement } from './ui/elements';
import { createToast, showBuildingStatistics, showFacadeAdjustments } from './ui/feedback';
import type { ShowToast } from './ui/feedback';
import { bindInspector } from './ui/inspector';
import { bindDiagnosticInspector } from './ui/diagnostic-inspector';
import { bindDiagnosticsModal } from './ui/diagnostics-modal';
import { bindSeedControls } from './ui/seed-controls';
import { bindShaderControls } from './ui/shader-controls';
import { bindToolbar } from './ui/toolbar';
import { bindProjectFeedbackClose, readStudioDocument, showProjectFeedback } from './ui/project-file';
import { createViewportLoading } from './ui/viewport-loading';

function needsRealisticAssets(mode: ShaderMode) {
  return mode === 'realisticLowPoly' || mode === 'triplanar';
}

async function startStudio(showToast: ShowToast) {
  const viewportLoading = createViewportLoading();
  const versionBadge = elementById('app-version');
  versionBadge.textContent = appVersionLabel;
  versionBadge.title = `Versão ${appVersion}`;
  bindAboutDialog();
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
  if (needsRealisticAssets(state.shader.mode)) await preloadRealisticAssets();
  const canvas = requireElement('#viewport-canvas', HTMLCanvasElement);
  const viewport = createViewport(canvas, elementById('viewport-wrapper'), state.viewport);
  const refreshDiagnosticInspector = bindDiagnosticInspector(canvas, {
    pick: viewport.pickDiagnostic, select: viewport.selectDiagnostic,
  });
  function presentBuilding({ buildingGroup, facadeAdjustments }: ReturnType<typeof viewport.rebuild>) {
    showBuildingStatistics({
      ...getBuildingStatistics(buildingGroup),
      megabytes: estimateModelMegabytes(buildingGroup),
    });
    showFacadeAdjustments(facadeAdjustments);
    refreshDiagnosticInspector(viewport.getDiagnosticEntries());
    return buildingGroup;
  }

  let building = presentBuilding(viewport.rebuild(state.parameters, state.shader, state.viewport));
  let refreshSeedControls = () => {};
  let refreshToolbarRef = () => {};
  const maxHistoryEntries = 30;
  const undoStack: StudioState[] = [];
  const redoStack: StudioState[] = [];

  function cloneStudioSnapshot(source: StudioState): StudioState {
    return structuredClone(source);
  }

  function applyBuildingState(
    nextState: StudioState,
    validateGeometry = false,
    historyMode: 'record' | 'skip' = 'record',
  ) {
    const previousState = state;
    try {
      const rebuilt = viewport.rebuild(nextState.parameters, nextState.shader, nextState.viewport);
      if (validateGeometry) {
        const report = validateGeometryGroup(rebuilt.buildingGroup);
        if (!report.valid) throw new Error(report.issues.map(issue => issue.message).join(' '));
      }
      if (historyMode === 'record') {
        undoStack.push(cloneStudioSnapshot(previousState));
        if (undoStack.length > maxHistoryEntries) undoStack.shift();
        redoStack.length = 0;
      }
      building = presentBuilding(rebuilt);
      state = nextState;
      refreshSeedControls();
      refreshToolbarRef();
      return true;
    } catch (error) {
      console.error('Erro ao gerar asset 3D:', error);
      if (validateGeometry) {
        try {
          building = presentBuilding(viewport.rebuild(previousState.parameters, previousState.shader, previousState.viewport));
        } catch (rollbackError) {
          console.error('Erro ao restaurar a cena anterior:', rollbackError);
        }
      }
      showToast('Erro ao atualizar geometria 3D', true);
      return false;
    }
  }

  function loadPreset(presetName: PresetName, preserveAngle: boolean) {
    const parameters = copyPreset(presetName);
    if (!applyBuildingState({
      ...state, activePreset: presetName, documentName: presetCatalog[presetName].name, seed: null,
      isVariation: false, parameters,
    })) return false;
    frameCurrentBuilding(preserveAngle);
    return true;
  }

  // A troca de modelo gera geometria nova na thread principal: o overlay
  // precisa aparecer antes do trabalho e permanecer visível durante ele.
  function loadPresetWithLoading(presetName: PresetName, preserveAngle: boolean) {
    return viewportLoading.run(
      `Gerando ${presetCatalog[presetName].name}…`,
      () => loadPreset(presetName, preserveAngle),
    );
  }

  function frameCurrentBuilding(preserveAngle = false, immediate = false) {
    viewport.cameraControls.frameBuilding(state.parameters, preserveAngle, new Box3().setFromObject(building), immediate);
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
      applyBuildingState(nextState, false, 'skip');
    } else {
      viewport.applyViewportSettings(settings);
      if (setting === 'showDiagnostics') refreshDiagnosticInspector(viewport.getDiagnosticEntries());
      state = nextState;
    }
  }

  const refreshInspector = bindInspector({ getState: () => state, setParameters, loadPreset: loadPresetWithLoading, showToast });
  const refreshShaderControls = bindShaderControls({
    getShader: () => state.shader,
    getViewport: () => state.viewport,
    selectShader: (mode: ShaderMode) => {
      const applyShader = () => applyBuildingState({ ...state, shader: { ...state.shader, mode } });
      if (!needsRealisticAssets(mode) || areRealisticAssetsReady()) return applyShader();
      showToast('Preparando texturas PBR...');
      void preloadRealisticAssets().then(() => {
        if (applyShader()) refreshShaderControls();
      }).catch(error => {
        console.error(error);
        showToast('Falha ao preparar as texturas PBR.', true);
      });
      return false;
    },
    setShaderValue: (setting: Exclude<keyof ShaderSettings, 'mode' | 'ambientOcclusion'>, value: number) => {
      const shader = { ...state.shader, [setting]: value };
      viewport.updateShader(shader);
      state = { ...state, shader };
    },
    setAmbientOcclusion: (enabled: boolean) => {
      viewport.setAmbientOcclusion(enabled);
      state = { ...state, shader: { ...state.shader, ambientOcclusion: enabled } };
      refreshShaderControls();
    },
    setRenderQuality: (quality) => {
      viewport.setRenderQuality(quality);
      state = { ...state, viewport: { ...state.viewport, renderQuality: quality } };
      refreshShaderControls();
    },
    showToast,
  });
  // Adiar o pacote PBR até o menu de shaders ser aberto mantém a carga
  // inicial leve para quem nunca troca para os modos realistas.
  elementById('btn-shader-menu').addEventListener('click', () => {
    void preloadRealisticAssets();
  }, { once: true });

  async function loadFile(file: File) {
    const result = await readStudioDocument(file);
    if (!result.ok) {
      showProjectFeedback('Não foi possível carregar', 'Revise os campos abaixo. A cena atual foi preservada.', result.errors);
      return;
    }
    const document = result.data;
    const nextState: StudioState = {
      ...state,
      activePreset: document.basePreset ?? state.activePreset,
      documentName: document.name,
      seed: document.seed,
      isVariation: document.basePreset === null,
      parameters: { ...document.params, seed: document.seed ?? undefined },
      shader: document.shader,
      viewport: document.kind === 'project' ? document.viewport : state.viewport,
    };
    const applied = await viewportLoading.run(`Carregando "${document.name}"…`, async () => {
      if (needsRealisticAssets(nextState.shader.mode)) await preloadRealisticAssets();
      if (!applyBuildingState(nextState, true)) {
        showProjectFeedback('Não foi possível carregar', 'A geometria gerada falhou na validação. A cena anterior foi restaurada.', [
          { code: 'geometry.invalid', path: '', message: 'Posições, normais, UVs ou índices inválidos.' },
        ]);
        return false;
      }
      refreshInspector();
      refreshShaderControls();
      refreshToolbar();
      if (document.kind === 'project') {
        viewport.cameraControls.restorePose(document.camera);
        viewport.cameraControls.adaptToAspect(document.aspect);
      } else frameCurrentBuilding(true);
      return true;
    });
    if (!applied) return;
    if (result.warnings.length > 0) {
      showProjectFeedback('Arquivo carregado', document.name, result.warnings);
    } else {
      showToast(`Arquivo "${document.name}" carregado.`);
    }
  }

  function validateProject() {
    const document = serializeRecipeDocument(state.parameters, state.shader, {
      name: state.documentName, basePreset: state.activePreset, seed: state.seed,
    });
    const parsed = parseStudioDocument(document);
    const geometry = validateGeometryGroup(building);
    if (parsed.ok && geometry.valid) {
      showToast(`Cena válida: ${geometry.meshes} malhas e ${geometry.triangles} triângulos.`);
      return;
    }
    const messages = parsed.ok
      ? geometry.issues.map(issue => ({ code: issue.code, path: issue.objectName, message: issue.message }))
      : parsed.errors;
    showProjectFeedback('Validação da cena', 'Foram encontrados problemas na configuração ou na geometria.', messages);
  }

  async function exportFile(format: Parameters<typeof exportStudioFile>[0]) {
    const model = presetCatalog[state.activePreset].name;
    const title = state.isVariation ? `Variação de ${model}` : model;
    try {
      await exportStudioFile(format, {
        state, title, building, createAsset: viewport.createExportAsset,
        capturePng: () => viewport.captureScreenshot('image/png'),
        camera: viewport.cameraControls.getPose(), aspect: canvas.clientWidth / Math.max(1, canvas.clientHeight),
      });
      const message = format === 'html'
        ? 'Apresentação HTML salva.'
        : format === 'png'
          ? 'Print PNG da viewport salvo.'
          : `Arquivo ${format.toUpperCase()} salvo.`;
      showToast(message);
    } catch (error) {
      console.error(error);
      showToast(`Falha ao exportar ${format.toUpperCase()}.`, true);
    }
  }

  const diagnosticsModal = bindDiagnosticsModal({
    getState: () => state,
    getBuilding: () => building,
    createAsset: viewport.createExportAsset,
    exportFile,
  });

  function performUndo() {
    const previous = undoStack.pop();
    if (!previous) return;
    redoStack.push(cloneStudioSnapshot(state));
    if (applyBuildingState(previous, false, 'skip')) {
      refreshInspector();
      refreshShaderControls();
      refreshToolbar();
    }
  }

  function performRedo() {
    const next = redoStack.pop();
    if (!next) return;
    undoStack.push(cloneStudioSnapshot(state));
    if (applyBuildingState(next, false, 'skip')) {
      refreshInspector();
      refreshShaderControls();
      refreshToolbar();
    }
  }

  window.addEventListener('keydown', event => {
    if (!(event.ctrlKey || event.metaKey) || event.altKey) return;
    const target = event.target;
    if (target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement || target instanceof HTMLSelectElement) {
      return;
    }
    const key = event.key.toLowerCase();
    if (key === 'z' && !event.shiftKey) {
      if (undoStack.length === 0) return;
      event.preventDefault();
      performUndo();
    } else if ((key === 'z' && event.shiftKey) || key === 'y') {
      if (redoStack.length === 0) return;
      event.preventDefault();
      performRedo();
    }
  });

  const refreshToolbar = bindToolbar({
    getViewport: () => state.viewport,
    toggleViewport,
    zoomIn: viewport.cameraControls.zoomIn,
    zoomOut: viewport.cameraControls.zoomOut,
    resetCamera: () => frameCurrentBuilding(),
    setCameraPreset: preset => viewport.cameraControls.setPreset(preset),
    resetParameters: () => {
      void viewportLoading.run('Restaurando parâmetros…', () => {
        if (!loadPreset(state.activePreset, false)) return;
        refreshInspector();
        showToast('Parâmetros restaurados');
      });
    },
    randomize: () => {
      void viewportLoading.run('Gerando variação aleatória…', () => {
        if (!applyBuildingState(randomizeStudio(state))) return;
        refreshInspector();
        refreshShaderControls();
        refreshToolbar();
        frameCurrentBuilding(true);
        showToast(`Nova variação gerada com a seed ${state.seed}.`);
      });
    },
    undo: performUndo,
    redo: performRedo,
    canUndo: () => undoStack.length > 0,
    canRedo: () => redoStack.length > 0,
    loadFile,
    validateProject,
    openDiagnostics: diagnosticsModal.open,
    exportFile,
  });
  refreshToolbarRef = refreshToolbar;

  refreshSeedControls = bindSeedControls({
    getSeed: () => state.seed,
    getPreset: () => state.activePreset,
    getPresetName: preset => preset !== null && isPresetName(preset) ? presetCatalog[preset].name : 'modelo atual',
    applySeed: (seed, preset) => viewportLoading.run(`Aplicando a semente ${seed}…`, () => {
      if (preset && isPresetName(preset) && !loadPreset(preset, true)) return false;
      if (!applyBuildingState(randomizeStudioFromSeed(state, seed))) return false;
      refreshInspector();
      refreshShaderControls();
      refreshToolbar();
      frameCurrentBuilding(true);
      showToast(`Variação restaurada com a seed ${state.seed}.`);
      return true;
    }),
    showToast,
  });
  refreshSeedControls();

  frameCurrentBuilding(false, true);
  viewport.renderFrame();
}

const showToast = createToast();
bindProjectFeedbackClose();

const loadingOverlay = document.getElementById('loading-overlay');
const loadingOverlayLabel = document.getElementById('loading-overlay-label');
function hideLoadingOverlay() {
  if (!loadingOverlay) return;
  loadingOverlay.classList.add('is-hidden');
  window.setTimeout(() => loadingOverlay.remove(), 320);
}
function setLoadingMessage(message: string) {
  if (loadingOverlayLabel) loadingOverlayLabel.textContent = message;
}

void startStudio(showToast).then(() => {
  hideLoadingOverlay();
}).catch(error => {
  console.error('Erro na inicialização:', error);
  if (loadingOverlayLabel) loadingOverlayLabel.textContent = 'Falha ao inicializar o estúdio.';
  showToast('Erro ao inicializar o motor 3D', true);
});

setLoadingMessage('Carregando geometria e controles…');
