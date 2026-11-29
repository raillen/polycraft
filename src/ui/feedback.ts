import { elementById } from './elements';
import type { BayWindowAdjustment } from '../building/wall-layout';

export function createToast() {
  const container = elementById('toast');
  const icon = elementById('toast-icon');
  const label = elementById('toast-msg');
  let timer: number | undefined;
  return function showToast(message: string, isError = false) {
    label.textContent = message;
    icon.className = isError
      ? 'ph-bold ph-warning-circle'
      : 'ph-bold ph-check-circle';
    container.toggleAttribute('data-error', isError);
    container.setAttribute('data-active', '');
    window.clearTimeout(timer);
    timer = window.setTimeout(() => {
      container.removeAttribute('data-active');
      label.textContent = '';
    }, isError ? 5200 : 3000);
  };
}

export type ShowToast = ReturnType<typeof createToast>;

export function showBuildingStatistics(statistics: { triangles: number; parts: number; megabytes: number }) {
  elementById('stat-tris').textContent = statistics.triangles.toLocaleString('pt-BR');
  elementById('stat-parts').textContent = String(statistics.parts);
  elementById('stat-size').textContent = formatMegabytes(statistics.megabytes);
}

function formatMegabytes(megabytes: number) {
  const digits = megabytes < 0.1 ? 3 : megabytes < 1 ? 2 : 1;
  return megabytes.toLocaleString('pt-BR', { minimumFractionDigits: digits, maximumFractionDigits: digits });
}

const windowChanges = { relocated: 'mudou de posição', narrowed: 'ficou mais estreita', omitted: 'foi omitida' };
const windowAdjustmentReasons = { circulation: 'para liberar a passagem da sacada', 'wall-space': 'por falta de espaço no ponto previsto' };

export function describeBayWindowAdjustment({ change, reason, floorNumber }: BayWindowAdjustment) {
  return `Janela saliente do ${floorNumber}º pavimento ${windowChanges[change]} ${windowAdjustmentReasons[reason]}.`;
}

export function showFacadeAdjustments(adjustments: readonly BayWindowAdjustment[]) {
  const status = elementById('facade-status');
  const message = adjustments.map(describeBayWindowAdjustment).join(' ');
  if (status.textContent !== message) status.textContent = message;
  status.hidden = adjustments.length === 0;
}
