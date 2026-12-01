import type { optionValues } from '../model/parameters';

export const optionIcons = {
  roofType: { flat: 'minus-square', gable: 'caret-up', gambrel: 'house', aFrame: 'triangle', hip: 'triangle', shed: 'line-segment', chamferedHip: 'polygon',
    hipL: 'corners-out', hipT: 'intersect', hipU: 'frame-corners' },
  windowType: { modern: 'square', panoramic: 'rectangle', grid: 'grid-four', arch: 'door', round: 'circle', casement: 'columns', sash: 'rows', industrial: 'grid-nine' },
  balconyType: { none: 'prohibit', front: 'align-bottom', side: 'align-right', wrap: 'corners-out' },
  railingType: { glass: 'frame-corners', solid: 'square-half-bottom', bars: 'columns', wood: 'barcode', ornate: 'flower-lotus', cable: 'rows' },
  wallTexture: { stucco: 'wave-sine', brick: 'wall', concrete: 'squares-four', wood: 'barcode', stone: 'mountains' },
  doorType: { modern: 'door', double: 'columns', cartoon: 'door', commercial: 'storefront', arch: 'door', pointed: 'caret-up', french: 'grid-four', paneled: 'rows', dutch: 'split-vertical', industrial: 'factory' },
  doorPosition: { left: 'align-left', center: 'align-center-horizontal', right: 'align-right' },
} as const satisfies { [Group in keyof typeof optionValues]: Record<(typeof optionValues)[Group][number], string> };

export function createOptionIcon(name: string) {
  const icon = document.createElement('i');
  icon.className = `ph-bold ph-${name} option-icon`;
  icon.setAttribute('aria-hidden', 'true');
  return icon;
}
