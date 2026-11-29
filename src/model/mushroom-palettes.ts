export const mushroomPalettes = {
  amanita: { label: 'Amanita vermelha', color: '#a83a30', finish: 'natural' },
  orange: { label: 'Laranja', color: '#dc7535', finish: 'natural' },
  chestnut: { label: 'Castanho envelhecido', color: '#805035', finish: 'scaled' },
  purple: { label: 'Violeta', color: '#78419a', finish: 'velvet' },
  blue: { label: 'Azul bioluminescente', color: '#2366ad', finish: 'veined' },
  moss: { label: 'Verde musgo', color: '#65813b', finish: 'moss' },
  gold: { label: 'Dourado', color: '#d4a02e', finish: 'fibrous' },
  ivory: { label: 'Marfim', color: '#eee3ca', finish: 'fibrous' },
  coral: { label: 'Rosa coral', color: '#d66c85', finish: 'scaled' },
  obsidian: { label: 'Obsidiana', color: '#353747', finish: 'velvet' },
  alien: { label: 'Turquesa alienígena', color: '#187e79', finish: 'veined' },
} as const;
export const capFinishes = ['natural','velvet','weathered','veined','scaled','fibrous','moss'] as const;
export type CapFinish = typeof capFinishes[number];
export function normalizeCapFinish(value: unknown): CapFinish {
  return capFinishes.find(finish => finish === value) ?? 'natural';
}
