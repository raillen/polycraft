import type { DiagnosticEntry, DiagnosticKind, DiagnosticSource } from '../rendering/diagnostic-outlines';
import { elementById, requireElement } from './elements';
import { describeBayWindowAdjustment } from './feedback';

const kindLabels: Record<DiagnosticKind, string> = {
  opening: 'Vão planejado', reservation: 'Reserva na fachada', rejected: 'Posição rejeitada', roof: 'Área na cobertura',
  connector: 'Conexão entre pisos',
};

const sourceLabels: Record<DiagnosticSource, string> = {
  entrance: 'Porta de entrada',
  shop: 'Vitrine',
  bay: 'Janela saliente',
  corner: 'Janela de canto',
  balcony: 'Porta da sacada',
  stairs: 'Acesso da escada',
  'annex-terrace': 'Porta do terraço do anexo',
  'ordinary-window': 'Janela',
  shutter: 'Folha da veneziana',
  'balcony-railing': 'Guarda-corpo da sacada',
  'balcony-platform': 'Piso da sacada',
  annex: 'Volume do anexo',
  'annex-railing': 'Guarda-corpo do terraço do anexo',
  'entry-clearance': 'Faixa livre da entrada',
  downspout: 'Descida da calha',
  'ground-railing': 'Guarda-corpo do deck térreo',
  louvers: 'Painel ripado',
  sign: 'Placa personalizada',
  circulation: 'Passagem da sacada',
  chimney: 'Chaminé',
  ventilation: 'Climatização',
  skylight: 'Claraboia',
  garden: 'Jardineira',
  pergola: 'Pergolado',
  dormer: 'Água-furtada',
  elevator: 'Torre de elevador',
  'water-tank': 'Caixa d’água',
  antenna: 'Antena independente',
  'solar-panel': 'Painel solar',
  'external-stair': 'Escada externa',
  'porch-column': 'Coluna do alpendre',
  'interior-wall': 'Parede interna',
  'garage-door': 'Portão basculante',
};

const wallLabels = { front: 'frente', back: 'fundos', left: 'lado esquerdo', right: 'lado direito' };

interface DiagnosticSelection {
  select: (index: number | undefined) => void;
  pick: (clientX: number, clientY: number) => number | undefined;
}

export function bindDiagnosticInspector(canvas: HTMLCanvasElement, selection: DiagnosticSelection) {
  const select = requireElement('#diagnostic-entry', HTMLSelectElement);
  const details = elementById('diagnostic-detail');
  let entries: readonly DiagnosticEntry[] = [];

  function selectEntry(index: number | undefined) {
    const entry = index === undefined ? undefined : entries[index];
    select.value = entry && index !== undefined ? String(index) : '';
    details.textContent = entry ? describeEntry(entry) : '';
    selection.select(entry ? index : undefined);
  }

  select.addEventListener('change', () => selectEntry(select.value === '' ? undefined : Number(select.value)));
  bindOutlineClick(canvas, (x, y) => {
    if (entries.length) selectEntry(selection.pick(x, y));
  });

  return function refresh(nextEntries: readonly DiagnosticEntry[]) {
    entries = nextEntries;
    const labels = entries.map(entry => {
      const suffix = entry.shutterAdjustment || entry.entranceAdjustment || entry.garageAdjustment || entry.stairDoorAdjustment
        ? ' · giro bloqueado' : entry.kind === 'rejected' ? ' · posição inicial' : '';
      return `${sourceLabels[entry.source]} · ${describeLocation(entry)}${suffix}`;
    });
    const counts = new Map<string, number>();
    for (const label of labels) counts.set(label, (counts.get(label) ?? 0) + 1);
    const occurrences = new Map<string, number>();
    const groups = new Map<DiagnosticKind, HTMLOptGroupElement>();
    for (const [index, entry] of entries.entries()) {
      let group = groups.get(entry.kind);
      if (!group) {
        group = document.createElement('optgroup');
        group.label = kindLabels[entry.kind];
        groups.set(entry.kind, group);
      }
      const label = labels[index]!;
      const occurrence = (occurrences.get(label) ?? 0) + 1;
      occurrences.set(label, occurrence);
      const title = (counts.get(label) ?? 0) > 1 ? `${label} (${occurrence})` : label;
      group.append(new Option(title, String(index)));
    }
    select.replaceChildren(new Option(entries.length ? 'Selecione um contorno' : 'Sem contornos', ''), ...groups.values());
    select.disabled = entries.length === 0;
    selectEntry(undefined);
  };
}

function describeLocation({ wall, stair }: DiagnosticEntry) {
  if (stair) return wallLabels[stair.side];
  return wall ? `${wall.floorNumber}º pavimento, ${wallLabels[wall.side]}` : 'cobertura';
}

function describeEntry(entry: DiagnosticEntry) {
  if (entry.stairDoorAdjustment) {
    return entry.stairDoorAdjustment === 'reversed'
      ? 'A parede interna bloqueou o giro. O gerador trocou o lado da dobradiça para liberar a passagem da escada.'
      : 'A parede interna bloqueou o giro dos dois lados. O gerador manteve a passagem da escada livre.';
  }
  if (entry.garageAdjustment) {
    const { angle, blockers } = entry.garageAdjustment;
    return `Portão basculante. O giro encontrou ${describeBlockers(blockers)}. Abertura aplicada de ${Math.round(Math.abs(angle) * 180 / Math.PI)}°.`;
  }
  if (entry.entranceAdjustment) {
    const { angle, blockers } = entry.entranceAdjustment;
    return `Porta de entrada. O giro encontrou ${describeBlockers(blockers)}. Abertura aplicada de ${Math.round(Math.abs(angle) * 180 / Math.PI)}°.`;
  }
  if (entry.shutterAdjustment) {
    const { leaf, angle, blockers } = entry.shutterAdjustment;
    const side = leaf === 'left' ? 'esquerda' : 'direita';
    const opening = angle === null ? 'O gerador omitiu a folha.' : angle === 0 ? 'O gerador manteve a folha fechada.'
      : `O gerador limitou a abertura a ${Math.round(Math.abs(angle) * 180 / Math.PI)}°.`;
    return `Folha ${side} no ${describeLocation(entry)}. O giro encontrou ${describeBlockers(blockers)}. ${opening}`;
  }
  if (entry.stair) {
    const location = describeLocation(entry);
    if (entry.stair.installed) {
      const start = entry.stair.direction === 1 ? 'pela frente' : 'pelos fundos';
      return `Escada no ${location}. A subida começa ${start} e termina no patamar do 2º pavimento.`;
    }
    const action = entry.stair.hasAlternative ? 'O gerador usou outro trajeto.' : 'O gerador omitiu a escada.';
    return `Escada no ${location}. O trajeto encontrou ${entry.stair.blockers.join(', ')}. ${action}`;
  }
  if (entry.roofAdjustment) {
    const { change, blockers } = entry.roofAdjustment;
    const statuses = { relocated: 'O gerador usou outra posição.', reduced: 'O gerador diminuiu a peça para ela caber.',
      omitted: 'O gerador não encontrou espaço para instalar a peça.' };
    const message = blockers.length ? ` Na posição inicial havia ${blockers.map(source => sourceLabels[source].toLocaleLowerCase('pt-BR')).join(', ')}.`
      : ' A posição inicial ultrapassava a área de apoio ou a folga disponível.';
    return `${sourceLabels[entry.source]}. ${statuses[change]}${message}`;
  }
  if (entry.facadeAdjustment) {
    const { change, blockers } = entry.facadeAdjustment;
    const statuses = { relocated: 'O gerador usou outra posição.', narrowed: 'O gerador reduziu a largura.',
      omitted: 'O gerador omitiu a peça.' };
    const cause = blockers.length ? ` Na posição inicial havia ${describeBlockers(blockers)}.` : ' O espaço disponível era insuficiente.';
    return `${sourceLabels[entry.source]} no ${describeLocation(entry)}. ${statuses[change]}${cause}`;
  }
  const title = `${kindLabels[entry.kind]} de ${sourceLabels[entry.source].toLocaleLowerCase('pt-BR')} no ${describeLocation(entry)}.`;
  const { rejection } = entry;
  if (!rejection) return entry.kind === 'roof' ? `${sourceLabels[entry.source]}. Área reservada na cobertura.` : title;

  const blockers = describeBlockers(rejection.blockers);
  const overlap = blockers ? ` Na faixa original, o cálculo encontrou ${blockers}.` : '';
  return describeBayWindowAdjustment(rejection.adjustment) + overlap;
}

function describeBlockers(blockers: readonly DiagnosticSource[]) {
  return blockers.map(source => sourceLabels[source].toLocaleLowerCase('pt-BR')).join(', ');
}

function bindOutlineClick(canvas: HTMLCanvasElement, onClick: (x: number, y: number) => void) {
  let gesture: { pointerId: number; x: number; y: number } | undefined;
  canvas.addEventListener('pointerdown', event => {
    gesture = event.isPrimary && event.button === 0 && !event.shiftKey
      ? { pointerId: event.pointerId, x: event.clientX, y: event.clientY } : undefined;
  });
  window.addEventListener('pointermove', event => {
    if (gesture?.pointerId !== event.pointerId) return;
    if (Math.hypot(event.clientX - gesture.x, event.clientY - gesture.y) > 7) gesture = undefined;
  });
  window.addEventListener('pointerup', event => {
    if (gesture?.pointerId !== event.pointerId) return;
    const distance = Math.hypot(event.clientX - gesture.x, event.clientY - gesture.y);
    gesture = undefined;
    if (event.target === canvas && distance <= 7) onClick(event.clientX, event.clientY);
  });
  window.addEventListener('pointercancel', () => { gesture = undefined; });
}
