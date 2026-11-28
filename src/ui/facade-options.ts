import type { FacadeSide } from '../model/window-layout';

export const facadeOptions = [
  { side: 'front', label: 'Frente', icon: 'align-bottom' },
  { side: 'back', label: 'Fundos', icon: 'align-top' },
  { side: 'left', label: 'Esquerda', icon: 'align-left' },
  { side: 'right', label: 'Direita', icon: 'align-right' },
] as const satisfies readonly { side: FacadeSide; label: string; icon: string }[];
