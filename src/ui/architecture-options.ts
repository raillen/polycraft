import {
  getArchitectureOptions,
  resolveWeatheringLevel,
  setArchitectureOption,
  syncParametersForFoundationShape,
} from '../model/architecture';
import type { ArchitectureOptions, FoundationShape } from '../model/architecture';
import { hasBalconySelection } from '../model/balcony-sides';
import { maximumSignTextLength, normalizeSignText } from '../model/signs';
import type { BuildingParameters } from '../model/parameters';
import { elementById } from './elements';
import { bindFloorTextures } from './floor-textures';
import { createOptionIcon } from './option-icons';

type OptionName = keyof ArchitectureOptions;
type ToggleName = { [Name in OptionName]: ArchitectureOptions[Name] extends boolean ? Name : never }[OptionName];
type ChoiceName = { [Name in OptionName]: ArchitectureOptions[Name] extends string ? Name : never }[OptionName];
type NumberName = { [Name in OptionName]: ArchitectureOptions[Name] extends number ? Name : never }[OptionName];
type AvailableWhen = (parameters: BuildingParameters, options: ArchitectureOptions) => boolean;

interface ArchitectureEditor {
  setOption<Name extends OptionName>(name: Name, value: ArchitectureOptions[Name]): void;
}

type OptionControl = (container: HTMLElement, editor: ArchitectureEditor) =>
  (parameters: BuildingParameters, options: ArchitectureOptions) => void;

interface ControlAvailability {
  availableWhen?: AvailableWhen;
  hideWhenUnavailable?: boolean;
  descriptionId?: string;
}

interface TileOption<Value extends string> {
  value: Value;
  label: string;
  icon: string;
  availableWhen?: AvailableWhen;
}

const textures = [
  { value: 'inherit', label: 'Usar padrão', icon: 'copy' },
  { value: 'stucco', label: 'Reboco', icon: 'wave-sine' },
  { value: 'brick', label: 'Tijolinho', icon: 'wall' },
  { value: 'concrete', label: 'Concreto', icon: 'squares-four' },
  { value: 'wood', label: 'Madeira', icon: 'barcode' },
  { value: 'stone', label: 'Pedra', icon: 'mountains' },
] as const;

const hasAnnex: AvailableWhen = (_parameters, options) => options.annexSide !== 'none';
const hasGarage: AvailableWhen = (parameters, options) => hasAnnex(parameters, options) && options.annexUse === 'garage';
const hasSecondFloor: AvailableWhen = parameters => parameters.floors >= 2;
const hasBalcony: AvailableWhen = (parameters, options) => hasSecondFloor(parameters, options)
  && (hasBalconySelection(parameters) || parameters.topSetback);
const hasPitchedRoof: AvailableWhen = parameters =>
  parameters.roofType !== 'flat' && parameters.roofType !== 'shed';

const architectureSections = {
  'geometry-foundation': [
    choice('foundationShape', 'Formato da casa e fundação', [
      { value: 'rectangle', label: 'Retangular', icon: 'square' },
      { value: 'lShape', label: 'Em L', icon: 'corners-out' },
      { value: 'tShape', label: 'Em T', icon: 'intersect' },
      { value: 'uShape', label: 'Em U', icon: 'frame-corners' },
    ]),
  ],
  'appearance-wear': [
    choice('artisticProfile', 'Perfil artístico', [
      { value: 'natural', label: 'Natural', icon: 'leaf' },
      { value: 'warm', label: 'Quente', icon: 'sun' },
      { value: 'dramatic', label: 'Dramático', icon: 'sparkle' },
      { value: 'monochrome', label: 'Monocromático', icon: 'circle-half' },
    ]),
    choice('facadeWear', 'Desgaste da fachada', [
      { value: 'clean', label: 'Sem desgaste', icon: 'sparkle' },
      { value: 'light', label: 'Leve', icon: 'drop-half' },
      { value: 'strong', label: 'Marcado', icon: 'drop' },
    ], { availableWhen: (_parameters, options) => options.hasDetailedFacade, descriptionId: 'facade-wear-note' }),
    number('facadeWearIntensity', 'Intensidade do desgaste', 0, 1.5, 0.05),
    number('facadeMossAmount', 'Quantidade de musgo', 0, 1, 0.05),
    choice('doorWear', 'Desgaste das portas', [
      { value: 'inherit', label: 'Herdar fachada', icon: 'copy' },
      { value: 'clean', label: 'Sem desgaste', icon: 'sparkle' },
      { value: 'light', label: 'Leve', icon: 'drop-half' },
      { value: 'strong', label: 'Marcado', icon: 'drop' },
    ]),
    choice('windowWear', 'Desgaste das janelas', [
      { value: 'inherit', label: 'Herdar fachada', icon: 'copy' },
      { value: 'clean', label: 'Sem desgaste', icon: 'sparkle' },
      { value: 'light', label: 'Leve', icon: 'drop-half' },
      { value: 'strong', label: 'Marcado', icon: 'drop' },
    ]),
    choice('componentWear', 'Cobertura e componentes', [
      { value: 'inherit', label: 'Herdar fachada', icon: 'copy' },
      { value: 'clean', label: 'Sem desgaste', icon: 'sparkle' },
      { value: 'light', label: 'Leve', icon: 'drop-half' },
      { value: 'strong', label: 'Marcado', icon: 'drop' },
    ]),
    number('weatheringSeed', 'Semente do desgaste', 1, 4_294_967_295, 1),
  ],
  'architecture-annex': [
    choice('annexSide', 'Posição do anexo', [
      { value: 'none', label: 'Sem anexo', icon: 'prohibit' },
      { value: 'left', label: 'Esquerda', icon: 'align-left' },
      { value: 'right', label: 'Direita', icon: 'align-right' },
    ]),
    choice('annexUse', 'Tipo de anexo', [
      { value: 'garage', label: 'Garagem', icon: 'garage' },
      { value: 'outbuilding', label: 'Edícula', icon: 'house' },
      { value: 'secondary', label: 'Secundário', icon: 'cube' },
      { value: 'sunroom', label: 'Jardim inverno', icon: 'sun' },
      { value: 'carport', label: 'Garagem aberta', icon: 'car' },
    ], { availableWhen: hasAnnex, hideWhenUnavailable: true }),
    choice('garageDoor', 'Portão da garagem', [
      { value: 'slatted', label: 'Ripado', icon: 'barcode' },
      { value: 'tilt', label: 'Basculante', icon: 'arrow-line-up' },
      { value: 'raised', label: 'Basculante aberta', icon: 'door-open' },
      { value: 'open', label: 'Vão aberto', icon: 'door-open' },
    ], { availableWhen: hasGarage, hideWhenUnavailable: true }),
  ],
  'architecture-annex-features': [
    toggle('hasAnnexTerrace', 'Terraço sobre o anexo', 'frame-corners', { availableWhen: hasAnnex, hideWhenUnavailable: true }),
  ],
  'architecture-access': [
    choice('cantilever', 'Avanço do segundo andar', [
      { value: 'none', label: 'Sem balanço', icon: 'square' },
      { value: 'short', label: '0,8 m', icon: 'arrow-right' },
      { value: 'deep', label: '1,6 m', icon: 'arrows-out-line-horizontal' },
    ], { availableWhen: hasSecondFloor, descriptionId: 'architecture-floor-rule' }),
    choice('stairLayout', 'Traçado da escada externa', [
      { value: 'straight', label: 'Reta', icon: 'stairs' },
      { value: 'corner', label: 'Em L', icon: 'corners-out' },
      { value: 'switchback', label: 'Em U', icon: 'arrow-u-up-left' },
      { value: 'spiral', label: 'Helicoidal', icon: 'spiral' },
      { value: 'cantilever', label: 'Em balanço', icon: 'stairs' },
    ], { availableWhen: (parameters, options) => hasSecondFloor(parameters, options) && options.hasExternalStair, hideWhenUnavailable: true }),
  ],
  'architecture-access-features': [
    toggle('hasPorch', 'Alpendre frontal', 'columns'),
    toggle('hasExternalStair', 'Escada externa', 'stairs', { availableWhen: hasSecondFloor, descriptionId: 'architecture-floor-rule' }),
  ],
  'architecture-facade': [
    toggle('hasCommercialGroundFloor', 'Térreo comercial', 'storefront'),
    toggle('hasDetailedFacade', 'Vãos reais na fachada', 'frame-corners'),
    toggle('hasWallLanterns', 'Arandelas externas', 'lamp'),
  ],
  'appearance-wall-materials': [
    choice('groundWallTexture', 'Material do térreo', textures),
    choice('upperWallTexture', 'Material dos andares superiores', textures, { availableWhen: hasSecondFloor, hideWhenUnavailable: true }),
  ],
  'architecture-opening-features': [
    toggle('hasBayWindows', 'Janelas salientes', 'intersect'),
    toggle('hasCornerWindows', 'Janelas de canto', 'corners-out'),
    toggle('hasWindowMoldings', 'Molduras superiores', 'crown-simple'),
  ],
  'architecture-openings': [
    choice('windowOpenState', 'Condição das janelas', [
      { value: 'closed', label: 'Fechadas', icon: 'square' },
      { value: 'ajar', label: 'Entreabertas', icon: 'columns' },
      { value: 'open', label: 'Abertas', icon: 'arrows-out-line-horizontal' },
    ]),
    choice('shutters', 'Venezianas externas', [
      { value: 'none', label: 'Sem', icon: 'prohibit' },
      { value: 'open', label: 'Abertas', icon: 'arrows-out-line-horizontal' },
      { value: 'ajar', label: 'Entreabertas', icon: 'columns' },
      { value: 'closed', label: 'Fechadas', icon: 'barcode' },
    ]),
    choice('shutterStyle', 'Estilo das venezianas', [
      { value: 'louvered', label: 'Palhetas', icon: 'barcode' },
      { value: 'paneled', label: 'Almofada', icon: 'squares-four' },
      { value: 'bifold', label: 'Sanfonada', icon: 'columns' },
    ], { availableWhen: (_parameters, options) => options.shutters !== 'none', hideWhenUnavailable: true }),
    choice('blinds', 'Persianas internas', [
      { value: 'none', label: 'Sem', icon: 'prohibit' },
      { value: 'open', label: 'Recolhidas', icon: 'arrow-line-up' },
      { value: 'half', label: 'Meia altura', icon: 'rows' },
      { value: 'closed', label: 'Fechadas', icon: 'arrow-line-down' },
    ]),
    choice('blindsStyle', 'Modelo das persianas', [
      { value: 'roller', label: 'Rolô', icon: 'scroll' },
      { value: 'venetian', label: 'Horizontal', icon: 'rows' },
    ], { availableWhen: (_parameters, options) => options.blinds !== 'none', hideWhenUnavailable: true }),
  ],
  'geometry-balcony-access': [
    choice('railingJoin', 'União do corrimão', [
      { value: 'standard', label: 'Por trechos', icon: 'line-segment' },
      { value: 'mitered', label: 'Chanfrada', icon: 'corners-out' },
    ]),
    choice('balconyDoors', 'Portas de correr para as sacadas', [
      { value: 'none', label: 'Sem porta', icon: 'prohibit' },
      { value: 'closed', label: 'Fechada', icon: 'door' },
      { value: 'ajar', label: 'Entreaberta', icon: 'columns' },
      { value: 'open', label: 'Aberta', icon: 'door-open' },
    ], { availableWhen: hasBalcony, hideWhenUnavailable: true }),
  ],
  'geometry-balcony-features': [
    toggle('hasBalconyPlanters', 'Floreiras na sacada', 'plant', { availableWhen: hasBalcony, hideWhenUnavailable: true }),
  ],
  'geometry-entrance-access': [
    choice('entranceOpenState', 'Condição da porta', [
      { value: 'closed', label: 'Fechada', icon: 'door' },
      { value: 'ajar', label: 'Entreaberta', icon: 'columns' },
      { value: 'open', label: 'Aberta', icon: 'door-open' },
    ]),
    choice('entranceSwing', 'Sentido da abertura', [
      { value: 'closed', label: 'Padrão', icon: 'door' },
      { value: 'inward', label: 'Para dentro', icon: 'arrow-line-down' },
      { value: 'outward', label: 'Para fora', icon: 'door-open' },
    ]),
  ],
  'architecture-roof': [
    choice('pergola', 'Pergolado de madeira', [
      { value: 'none', label: 'Sem pergolado', icon: 'prohibit' },
      { value: 'terrace', label: 'No terraço', icon: 'buildings', availableWhen: (parameters, options) =>
        parameters.roofType === 'flat' || (hasAnnex(parameters, options) && options.hasAnnexTerrace) },
      { value: 'yard', label: 'No quintal', icon: 'tree' },
    ], { descriptionId: 'architecture-pergola-rule' }),
  ],
  'architecture-roof-equipment': [
    toggle('hasDormers', 'Águas-furtadas', 'house-line', { availableWhen: hasPitchedRoof, descriptionId: 'architecture-roof-rule' }),
    toggle('hasWaterTank', 'Caixa d’água', 'cylinder'),
    toggle('hasElevatorTower', 'Torre de elevador', 'elevator'),
    toggle('hasAntennas', 'Antenas', 'broadcast'),
  ],
  'architecture-sign': [
    toggle('hasNeonSign', 'Exibir placa', 'text-aa'),
    text('signText', 'Texto da placa', { availableWhen: (_parameters, options) => options.hasNeonSign, hideWhenUnavailable: true, descriptionId: 'architecture-sign-note' }),
    choice('signStyle', 'Material da placa', [
      { value: 'neon', label: 'Neon', icon: 'lightbulb' },
      { value: 'wood', label: 'Madeira', icon: 'barcode' },
      { value: 'metal', label: 'Metal', icon: 'building' },
    ], { availableWhen: (_parameters, options) => options.hasNeonSign, hideWhenUnavailable: true }),
    choice('signPlacement', 'Posição da placa', [
      { value: 'roof', label: 'Cobertura', icon: 'caret-double-up' },
      { value: 'facade', label: 'Fachada', icon: 'building' },
      { value: 'hanging', label: 'Pendurada', icon: 'arrow-down' },
    ], { availableWhen: (_parameters, options) => options.hasNeonSign, hideWhenUnavailable: true }),
  ],
} satisfies Record<string, readonly OptionControl[]>;

export function bindArchitectureOptions(actions: {
  getParameters: () => BuildingParameters;
  setParameters: (parameters: BuildingParameters) => boolean;
}) {
  const editor: ArchitectureEditor = {
    setOption(name, value) {
      const parameters = actions.getParameters();
      if (getArchitectureOptions(parameters.architecture)[name] !== value) {
        const nextParameters = name === 'foundationShape'
          ? syncParametersForFoundationShape(parameters, value as FoundationShape)
          : setArchitectureOption(parameters, name, value);
        actions.setParameters(nextParameters);
      }
      refresh();
    },
  };

  const controls = Object.entries(architectureSections).flatMap(([identifier, fields]) => {
    const container = elementById(identifier);
    return fields.map(mount => mount(container, editor));
  });

  const refreshFloorTextures = bindFloorTextures(textures, actions.getParameters, actions.setParameters);

  function refresh() {
    const parameters = actions.getParameters();
    const options = getArchitectureOptions(parameters.architecture);
    for (const updateControl of controls) updateControl(parameters, options);
    refreshFloorTextures();
  }
  return refresh;
}

function toggle(name: ToggleName, label: string, icon: string, availability: ControlAvailability = {}): OptionControl {
  return (container, editor) => {
    const input = createTileInput(`architecture-${name}`, 'checkbox');
    describeInput(input, availability.descriptionId);
    const tile = createControlTile(input, label, icon, 'feature-tile');
    container.append(tile);
    input.addEventListener('change', () => editor.setOption(name, input.checked));
    return (parameters, options) => {
      const isAvailable = availability.availableWhen?.(parameters, options) ?? true;
      input.checked = options[name];
      input.disabled = !isAvailable;
      tile.hidden = Boolean(availability.hideWhenUnavailable && !isAvailable);
    };
  };
}

function text(name: 'signText', label: string, availability: ControlAvailability = {}): OptionControl {
  return (container, editor) => {
    const field = document.createElement('label');
    field.className = 'parameter-field';
    const heading = document.createElement('span');
    heading.className = 'parameter-heading';
    heading.textContent = label;
    const input = document.createElement('input');
    input.type = 'text';
    input.id = `architecture-${name}`;
    input.className = 'parameter-exact';
    input.maxLength = maximumSignTextLength;
    input.autocomplete = 'off';
    input.spellcheck = false;
    input.required = true;
    describeInput(input, availability.descriptionId);
    field.append(heading, input);
    container.append(field);
    function validateInput() {
      const normalizedValue = normalizeSignText(input.value);
      input.setCustomValidity(normalizedValue
        ? ''
        : 'Use pelo menos um caractere compatível com a placa.');
      return normalizedValue;
    }
    input.addEventListener('input', validateInput);
    input.addEventListener('change', () => {
      const normalizedValue = validateInput();
      if (!normalizedValue) {
        input.reportValidity();
        return;
      }
      editor.setOption(name, normalizedValue);
    });
    let currentValue = '';
    input.addEventListener('keydown', event => {
      if (event.key !== 'Escape') return;
      input.value = currentValue;
      input.setCustomValidity('');
    });
    return (parameters, options) => {
      currentValue = options[name];
      input.value = currentValue;
      input.setCustomValidity('');
      const isAvailable = availability.availableWhen?.(parameters, options) ?? true;
      input.disabled = !isAvailable;
      field.hidden = Boolean(availability.hideWhenUnavailable && !isAvailable);
    };
  };
}

function number(name: NumberName, label: string, minimum: number, maximum: number, step: number): OptionControl {
  return (container, editor) => {
    const field = document.createElement('label');
    field.className = 'parameter-field';
    const heading = document.createElement('span');
    heading.className = 'parameter-heading';
    heading.textContent = label;
    const input = document.createElement('input');
    input.type = 'number';
    input.id = `architecture-${name}`;
    input.className = 'parameter-exact';
    input.min = String(minimum);
    input.max = String(maximum);
    input.step = String(step);
    input.required = true;
    field.append(heading, input);
    container.append(field);
    input.addEventListener('change', () => {
      const value = input.valueAsNumber;
      if (!Number.isFinite(value)) return;
      const normalizedValue = name === 'weatheringSeed' ? Math.round(value) : value;
      editor.setOption(name, Math.min(maximum, Math.max(minimum, normalizedValue)));
    });
    return (_parameters, options) => {
      input.value = String(options[name]);
      input.disabled = !hasActiveWear(options);
    };
  };
}

function hasActiveWear(options: ArchitectureOptions) {
  return options.facadeWear !== 'clean'
    || resolveWeatheringLevel(options.doorWear, options.facadeWear) !== 'clean'
    || resolveWeatheringLevel(options.windowWear, options.facadeWear) !== 'clean'
    || resolveWeatheringLevel(options.componentWear, options.facadeWear) !== 'clean';
}

function choice<Name extends ChoiceName>(
  name: Name, label: string, choices: readonly TileOption<ArchitectureOptions[Name]>[], availability: ControlAvailability = {},
): OptionControl {
  return (container, editor) => {
    const group = document.createElement('fieldset');
    const legend = document.createElement('legend');
    const grid = document.createElement('div');
    group.id = `architecture-${name}`;
    group.className = 'architecture-choice';
    legend.textContent = label;
    grid.className = 'architecture-choice-grid';
    group.append(legend, grid);
    container.append(group);

    const entries = choices.map(entry => {
      const input = createTileInput(`${group.id}-${entry.value}`, 'radio');
      input.name = group.id;
      input.value = entry.value;
      describeInput(input, availability.descriptionId);
      input.addEventListener('change', () => {
        if (input.checked) editor.setOption(name, entry.value);
      });
      grid.append(createControlTile(input, entry.label, entry.icon, 'choice-tile'));
      return { entry, input };
    });

    return (parameters, options) => {
      const isAvailable = availability.availableWhen?.(parameters, options) ?? true;
      group.hidden = Boolean(availability.hideWhenUnavailable && !isAvailable);
      group.disabled = !isAvailable;
      for (const { input, entry } of entries) {
        input.disabled = !(entry.availableWhen?.(parameters, options) ?? true);
        input.checked = options[name] === entry.value;
      }
    };
  };
}

function createTileInput(identifier: string, type: 'checkbox' | 'radio') {
  const input = document.createElement('input');
  input.id = identifier;
  input.type = type;
  input.className = 'sr-only';
  return input;
}

function describeInput(input: HTMLInputElement, descriptionId?: string) {
  if (descriptionId) input.setAttribute('aria-describedby', descriptionId);
}

function createControlTile(input: HTMLInputElement, title: string, icon: string, className: string) {
  const label = document.createElement('label');
  label.className = className;
  const caption = document.createElement('span');
  caption.textContent = title;
  label.append(input, createOptionIcon(icon), caption);
  return label;
}
