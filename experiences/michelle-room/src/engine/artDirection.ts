/**
 * Dirección artística: paleta editorial común para toda la mansión.
 * Rosa empolvado profundo, ciruela, oro cepillado, mármol y champán.
 * Un solo lugar para ajustar el tono del mundo.
 */

export const PALETTE = {
  roseDeep: 0x6e1f45,
  roseDust: 0xa9557d,
  rosePowder: 0xd0a6b8,
  // Paredes en malva ahumado y molduras en marfil cálido: el rosa queda como acento.
  plaster: 0x9c7a8f,
  plasterLight: 0xdccbc3,
  wainscot: 0x8f6d80,
  plum: 0x1c0a16,
  plumSoft: 0x2a1022,
  gold: 0xb9924a,
  champagne: 0xd7bd8a,
  marble: 0xefe8e1,
  marbleDark: 0x2a1420,
  wine: 0x3a1226,
  chrome: 0xd8d2d4,
  smokedGlass: 0x3a1f2e,
  crystal: 0xf4eef6,
} as const;

export type PaletteKey = keyof typeof PALETTE;

/** Convierte un hex numérico a CSS para texturas en canvas. */
export function css(hex: number): string {
  return `#${hex.toString(16).padStart(6, '0')}`;
}
