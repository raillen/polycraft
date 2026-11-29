import { getArchitectureOptions, setArchitectureOption } from '../model/architecture';
import type { ArchitectureOptions } from '../model/architecture';
import { hasBalconySelection } from '../model/balcony-sides';
import type { BuildingParameters } from '../model/parameters';
import { elementById } from './elements';
import { bindFloorTextures } from './floor-textures';
import { createOptionIcon } from './option-icons';

type OptionName = keyof ArchitectureOptions;
type ToggleName = { [Name in OptionName]: ArchitectureOptions[Name] extends boolean ? Name : never }[OptionName];
type ChoiceName = { [Name in OptionName]: ArchitectureOptions[Name] extends string ? Name : never }[OptionName];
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
] as const;

const hasAnnex: AvailableWhen = (_parameters, options) => options.annexSide !== 'none';
const hasGarage: AvailableWhen = (parameters, options) => hasAnnex(parameters, options) && options.annexUse === 'garage';
const hasSecondFloor: AvailableWhen = parameters => parameters.floors >= 2;
const hasBalcony: AvailableWhen = (parameters, options) => hasSecondFloor(parameters, options)
  && (hasBalconySelection(parameters) || parameters.topSetback);
const hasPitchedRoof: AvailableWhen = parameters =>
  parameters.roofType !== 'flat' && parameters.roofType !== 'shed';

const architectureSections = {
  'appearance-wear': [
    choice('facadeWear', 'Desgaste da fachada', [
      { value: 'clean', label: 'Sem desgaste', icon: 'sparkle' },
      { value: 'light', label: 'Leve', icon: 'drop-half' },
      { value: 'strong', label: 'Marcado', icon: 'drop' },
    ], { availableWhen: (_parameters, options) => options.hasDetailedFacade, descriptionId: 'facade-wear-note' }),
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
      { value: 'secondary', label: 'Volume secundário', icon: 'cube' },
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
  ],
  'appearance-wall-materials': [
    choice('groundWallTexture', 'Material do térreo', textures),
    choice('upperWallTexture', 'Material dos andares superiores', textures, { availableWhen: hasSecondFloor, hideWhenUnavailable: true }),
  ],
  'architecture-opening-features': [
    toggle('hasBayWindows', 'Janelas salientes', 'intersect'),
    toggle('hasCornerWindows', 'Janelas de canto', 'corners-out'),
  ],
  'architecture-openings': [
    choice('shutters', 'Venezianas externas', [
      { value: 'none', label: 'Sem venezianas', icon: 'prohibit' },
      { value: 'open', label: 'Abertas', icon: 'arrows-out-line-horizontal' },
      { value: 'closed', label: 'Fechadas', icon: 'barcode' },
    ]),
  ],
  'geometry-balcony-access': [
    choice('railingJoin', 'União do corrimão', [
      { value: 'standard', label: 'Por trechos', icon: 'line-segment' },
      { value: 'mitered', label: 'Chanfrada', icon: 'corners-out' },
    ]),
    choice('balconyDoors', 'Portas de correr para as sacadas', [
      { value: 'none', label: 'Sem porta', icon: 'prohibit' },
      { value: 'closed', label: 'Fechada', icon: 'door' },
      { value: 'open', label: 'Aberta', icon: 'door-open' },
    ], { availableWhen: hasBalcony, hideWhenUnavailable: true }),
  ],
  'geometry-entrance-access': [
    choice('entranceSwing', 'Abertura da porta', [
      { value: 'closed', label: 'Fechada', icon: 'door' },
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
    toggle('hasNeonSign', 'Letreiro de neon', 'signpost'),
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
        actions.setParameters(setArchitectureOption(parameters, name, value));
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
