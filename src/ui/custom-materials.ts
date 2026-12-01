import {
  clearCustomMaterialSlot,
  customMaterialSlotLabels,
  customMaterialSlots,
  setCustomMaterialSlot,
} from '../model/custom-materials';
import type {
  CustomMaterialOverride,
  CustomMaterialSlot,
} from '../model/custom-materials';
import type { BuildingParameters } from '../model/parameters';
import { elementById } from './elements';
import type { ShowToast } from './feedback';

interface CustomMaterialsActions {
  getParameters: () => BuildingParameters;
  setParameters: (parameters: BuildingParameters) => boolean;
  showToast: ShowToast;
}

type TextureFieldKey = 'mapDataUrl' | 'normalDataUrl' | 'roughnessDataUrl';

const MAX_UPLOAD_BYTES = 8 * 1024 * 1024;
const MAX_TEXTURE_DIMENSION = 1024;

function readFileAsScaledDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!/^image\/(png|jpeg|jpg|webp)$/i.test(file.type)) {
      reject(new Error('Use uma imagem PNG, JPEG ou WebP.'));
      return;
    }
    if (file.size > MAX_UPLOAD_BYTES) {
      reject(new Error('A imagem excede o limite de 8 MB.'));
      return;
    }
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Falha ao ler a imagem.'));
    reader.onload = () => {
      const sourceUrl = typeof reader.result === 'string' ? reader.result : '';
      if (!sourceUrl) {
        reject(new Error('Arquivo de imagem vazio.'));
        return;
      }
      const image = new Image();
      image.onerror = () => reject(new Error('Imagem inválida ou corrompida.'));
      image.onload = () => {
        const longest = Math.max(image.width, image.height, 1);
        const scale = longest > MAX_TEXTURE_DIMENSION ? MAX_TEXTURE_DIMENSION / longest : 1;
        const targetWidth = Math.max(1, Math.round(image.width * scale));
        const targetHeight = Math.max(1, Math.round(image.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = targetWidth;
        canvas.height = targetHeight;
        const context = canvas.getContext('2d');
        if (!context) {
          resolve(sourceUrl);
          return;
        }
        context.drawImage(image, 0, 0, targetWidth, targetHeight);
        const preferredMime = file.type === 'image/png' ? 'image/png' : 'image/jpeg';
        const outputUrl = canvas.toDataURL(preferredMime, 0.88);
        resolve(outputUrl);
      };
      image.src = sourceUrl;
    };
    reader.readAsDataURL(file);
  });
}

export function bindCustomMaterials(actions: CustomMaterialsActions) {
  const host = elementById('custom-materials-host');
  host.replaceChildren();

  let activeSlot: CustomMaterialSlot = 'wall';

  const wrapper = document.createElement('div');
  wrapper.className = 'custom-materials-panel';

  // Slot selector row
  const slotRow = document.createElement('div');
  slotRow.className = 'custom-mat-slot-row';
  const slotLabel = document.createElement('label');
  slotLabel.htmlFor = 'custom-mat-slot-select';
  slotLabel.textContent = 'Superfície';
  const slotBadge = document.createElement('span');
  slotBadge.className = 'custom-mat-badge';
  slotBadge.id = 'custom-mat-count';
  const slotHeader = document.createElement('div');
  slotHeader.className = 'custom-mat-slot-header';
  slotHeader.append(slotLabel, slotBadge);

  const slotSelect = document.createElement('select');
  slotSelect.id = 'custom-mat-slot-select';
  slotSelect.className = 'architecture-select';
  for (const slot of customMaterialSlots) {
    slotSelect.append(new Option(customMaterialSlotLabels[slot], slot));
  }
  slotRow.append(slotHeader, slotSelect);

  // Color + tint enable row
  const colorRow = document.createElement('div');
  colorRow.className = 'custom-mat-color-row';
  const colorLabel = document.createElement('label');
  colorLabel.className = 'parameter-color custom-mat-color-control';
  const colorInput = document.createElement('input');
  colorInput.type = 'color';
  colorInput.id = 'custom-mat-color';
  colorInput.className = 'flat-color w-7 h-7 shrink-0';
  colorInput.value = '#ffffff';
  const colorText = document.createElement('span');
  colorText.textContent = 'Cor / Tonalidade';
  colorLabel.append(colorInput, colorText);

  const clearColorBtn = document.createElement('button');
  clearColorBtn.type = 'button';
  clearColorBtn.className = 'custom-mat-mini-btn';
  clearColorBtn.textContent = 'Cor padrão';
  colorRow.append(colorLabel, clearColorBtn);

  // Numeric PBR sliders
  const slidersGrid = document.createElement('div');
  slidersGrid.className = 'parameter-grid custom-mat-sliders';

  const roughnessSlider = createSliderField('custom-mat-roughness', 'Rugosidade', 0.05, 1, 0.05, 0.8);
  const metalnessSlider = createSliderField('custom-mat-metalness', 'Metalicidade', 0, 1, 0.05, 0);
  const repeatSlider = createSliderField('custom-mat-repeat', 'Escala UV', 0.5, 8, 0.25, 1);
  const normalSlider = createSliderField('custom-mat-normal-scale', 'Força do relevo', 0, 2, 0.1, 0.7);
  slidersGrid.append(
    roughnessSlider.field,
    metalnessSlider.field,
    repeatSlider.field,
    normalSlider.field,
  );

  // Texture upload cards
  const uploadGrid = document.createElement('div');
  uploadGrid.className = 'custom-mat-uploads';

  const mapUploader = createTextureUploadControl('mapDataUrl', 'Textura de Cor (Albedo)', 'image');
  const normalUploader = createTextureUploadControl('normalDataUrl', 'Mapa Normal (Relevo)', 'waves');
  const roughnessUploader = createTextureUploadControl('roughnessDataUrl', 'Mapa de Rugosidade', 'gradient');
  uploadGrid.append(mapUploader.card, normalUploader.card, roughnessUploader.card);

  // Footer actions
  const footer = document.createElement('div');
  footer.className = 'custom-mat-actions';
  const clearSlotBtn = document.createElement('button');
  clearSlotBtn.type = 'button';
  clearSlotBtn.className = 'custom-mat-action-btn';
  clearSlotBtn.textContent = 'Limpar superfície';
  const clearAllBtn = document.createElement('button');
  clearAllBtn.type = 'button';
  clearAllBtn.className = 'custom-mat-action-btn custom-mat-action-danger';
  clearAllBtn.textContent = 'Limpar tudo';
  footer.append(clearSlotBtn, clearAllBtn);

  wrapper.append(slotRow, colorRow, slidersGrid, uploadGrid, footer);
  host.append(wrapper);

  function getActiveOverride(): CustomMaterialOverride | undefined {
    return actions.getParameters().customMaterials?.[activeSlot];
  }

  function applyPatch(patch: Partial<CustomMaterialOverride>) {
    const params = actions.getParameters();
    const nextCustom = setCustomMaterialSlot(params.customMaterials, activeSlot, patch);
    actions.setParameters({ ...params, customMaterials: nextCustom });
    refresh();
  }

  function removeField(field: keyof CustomMaterialOverride) {
    const params = actions.getParameters();
    const current = params.customMaterials?.[activeSlot];
    if (!current) return;
    const copy: CustomMaterialOverride = { ...current };
    delete copy[field];
    const nextCustom =
      Object.keys(copy).length > 0
        ? setCustomMaterialSlot(clearCustomMaterialSlot(params.customMaterials, activeSlot), activeSlot, copy)
        : clearCustomMaterialSlot(params.customMaterials, activeSlot);
    actions.setParameters({ ...params, customMaterials: nextCustom });
    refresh();
  }

  slotSelect.addEventListener('change', () => {
    const candidate = slotSelect.value as CustomMaterialSlot;
    if (customMaterialSlots.includes(candidate)) {
      activeSlot = candidate;
      refresh();
    }
  });

  colorInput.addEventListener('input', () => {
    applyPatch({ color: colorInput.value });
  });

  clearColorBtn.addEventListener('click', () => {
    removeField('color');
  });

  roughnessSlider.input.addEventListener('change', () => {
    applyPatch({ roughness: roughnessSlider.input.valueAsNumber });
  });
  roughnessSlider.input.addEventListener('input', () => {
    roughnessSlider.valueLabel.textContent = roughnessSlider.input.valueAsNumber.toFixed(2);
  });

  metalnessSlider.input.addEventListener('change', () => {
    applyPatch({ metalness: metalnessSlider.input.valueAsNumber });
  });
  metalnessSlider.input.addEventListener('input', () => {
    metalnessSlider.valueLabel.textContent = metalnessSlider.input.valueAsNumber.toFixed(2);
  });

  repeatSlider.input.addEventListener('change', () => {
    const value = repeatSlider.input.valueAsNumber;
    applyPatch({ repeatX: value, repeatY: value });
  });
  repeatSlider.input.addEventListener('input', () => {
    repeatSlider.valueLabel.textContent = `${repeatSlider.input.valueAsNumber.toFixed(2)}×`;
  });

  normalSlider.input.addEventListener('change', () => {
    applyPatch({ normalScale: normalSlider.input.valueAsNumber });
  });
  normalSlider.input.addEventListener('input', () => {
    normalSlider.valueLabel.textContent = normalSlider.input.valueAsNumber.toFixed(1);
  });

  for (const uploader of [mapUploader, normalUploader, roughnessUploader]) {
    uploader.fileInput.addEventListener('change', async () => {
      const file = uploader.fileInput.files?.item(0);
      uploader.fileInput.value = '';
      if (!file) return;
      try {
        const dataUrl = await readFileAsScaledDataUrl(file);
        applyPatch({ [uploader.key]: dataUrl, name: file.name.slice(0, 48) });
        actions.showToast(`Textura aplicada em ${customMaterialSlotLabels[activeSlot]}.`);
      } catch (error) {
        const message = error instanceof Error ? error.message : 'Falha ao carregar a textura.';
        actions.showToast(message, true);
      }
    });
    uploader.clearButton.addEventListener('click', () => {
      removeField(uploader.key);
      actions.showToast('Textura removida.');
    });
  }

  clearSlotBtn.addEventListener('click', () => {
    const params = actions.getParameters();
    const nextCustom = clearCustomMaterialSlot(params.customMaterials, activeSlot);
    actions.setParameters({ ...params, customMaterials: nextCustom });
    refresh();
    actions.showToast(`Material de ${customMaterialSlotLabels[activeSlot]} restaurado.`);
  });

  clearAllBtn.addEventListener('click', () => {
    const params = actions.getParameters();
    if (!params.customMaterials) return;
    actions.setParameters({ ...params, customMaterials: undefined });
    refresh();
    actions.showToast('Todos os materiais personalizados foram limpos.');
  });

  function refresh() {
    const allCustom = actions.getParameters().customMaterials;
    const activeCount = allCustom ? Object.keys(allCustom).length : 0;
    slotBadge.textContent = activeCount > 0 ? `${activeCount} ativo(s)` : 'Padrão';
    slotBadge.dataset.active = String(activeCount > 0);

    for (const option of slotSelect.options) {
      const slot = option.value as CustomMaterialSlot;
      const hasOverride = Boolean(allCustom?.[slot]);
      option.textContent = `${customMaterialSlotLabels[slot]}${hasOverride ? ' ●' : ''}`;
    }
    slotSelect.value = activeSlot;

    const current = getActiveOverride();
    const hasCurrent = Boolean(current);

    colorInput.value = current?.color ?? '#ffffff';
    clearColorBtn.disabled = !current?.color;

    const roughness = current?.roughness ?? 0.8;
    roughnessSlider.input.value = String(roughness);
    roughnessSlider.valueLabel.textContent = roughness.toFixed(2);

    const metalness = current?.metalness ?? 0;
    metalnessSlider.input.value = String(metalness);
    metalnessSlider.valueLabel.textContent = metalness.toFixed(2);

    const repeat = current?.repeatX ?? 1;
    repeatSlider.input.value = String(repeat);
    repeatSlider.valueLabel.textContent = `${repeat.toFixed(2)}×`;

    const normalScale = current?.normalScale ?? 0.7;
    normalSlider.input.value = String(normalScale);
    normalSlider.valueLabel.textContent = normalScale.toFixed(1);

    mapUploader.sync(current?.mapDataUrl);
    normalUploader.sync(current?.normalDataUrl);
    roughnessUploader.sync(current?.roughnessDataUrl);

    clearSlotBtn.disabled = !hasCurrent;
    clearAllBtn.disabled = activeCount === 0;
  }

  refresh();
  return refresh;
}

function createSliderField(
  id: string,
  labelText: string,
  min: number,
  max: number,
  step: number,
  initial: number,
) {
  const field = document.createElement('div');
  field.className = 'parameter-field';
  const heading = document.createElement('div');
  heading.className = 'parameter-heading';
  const label = document.createElement('label');
  label.htmlFor = id;
  label.textContent = labelText;
  const valueLabel = document.createElement('span');
  valueLabel.className = 'custom-mat-value';
  valueLabel.textContent = String(initial);
  heading.append(label, valueLabel);

  const input = document.createElement('input');
  input.type = 'range';
  input.id = id;
  input.min = String(min);
  input.max = String(max);
  input.step = String(step);
  input.value = String(initial);
  input.className = 'inspector-range';

  field.append(heading, input);
  return { field, input, valueLabel };
}

function createTextureUploadControl(key: TextureFieldKey, label: string, iconName: string) {
  const card = document.createElement('div');
  card.className = 'custom-mat-upload-card';

  const thumb = document.createElement('div');
  thumb.className = 'custom-mat-thumb';
  const placeholderIcon = document.createElement('i');
  placeholderIcon.className = `ph-bold ph-${iconName}`;
  placeholderIcon.setAttribute('aria-hidden', 'true');
  const previewImg = document.createElement('img');
  previewImg.alt = label;
  previewImg.hidden = true;
  thumb.append(placeholderIcon, previewImg);

  const info = document.createElement('div');
  info.className = 'custom-mat-upload-info';
  const title = document.createElement('span');
  title.className = 'custom-mat-upload-title';
  title.textContent = label;
  const status = document.createElement('span');
  status.className = 'custom-mat-upload-status';
  status.textContent = 'Procedural';
  info.append(title, status);

  const actions = document.createElement('div');
  actions.className = 'custom-mat-upload-btns';

  const fileInput = document.createElement('input');
  fileInput.type = 'file';
  fileInput.accept = 'image/png,image/jpeg,image/webp';
  fileInput.className = 'sr-only';
  fileInput.id = `custom-mat-file-${key}`;

  const pickLabel = document.createElement('label');
  pickLabel.htmlFor = fileInput.id;
  pickLabel.className = 'custom-mat-mini-btn';
  pickLabel.textContent = 'Carregar';

  const clearButton = document.createElement('button');
  clearButton.type = 'button';
  clearButton.className = 'custom-mat-clear-icon';
  clearButton.setAttribute('aria-label', `Remover ${label}`);
  clearButton.title = `Remover ${label}`;
  clearButton.innerHTML = '<i class="ph-bold ph-x" aria-hidden="true"></i>';
  clearButton.hidden = true;

  actions.append(fileInput, pickLabel, clearButton);
  card.append(thumb, info, actions);

  return {
    key,
    card,
    fileInput,
    clearButton,
    sync(dataUrl: string | undefined) {
      if (dataUrl) {
        previewImg.src = dataUrl;
        previewImg.hidden = false;
        placeholderIcon.hidden = true;
        status.textContent = 'Personalizada';
        clearButton.hidden = false;
        pickLabel.textContent = 'Trocar';
      } else {
        previewImg.removeAttribute('src');
        previewImg.hidden = true;
        placeholderIcon.hidden = false;
        status.textContent = 'Procedural';
        clearButton.hidden = true;
        pickLabel.textContent = 'Carregar';
      }
    },
  };
}
