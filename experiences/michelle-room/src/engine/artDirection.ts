/**
 * Dirección artística: paleta editorial común para toda la mansión.
 * Rosa empolvado profundo, ciruela, oro cepillado, mármol y champán.
 * Un solo lugar para ajustar el tono del mundo.
 */

export const PALETTE = {
  roseDeep: 0x7a2350,
  roseDust: 0xb85c86,
  rosePowder: 0xd9a7be,
  plaster: 0xb98fa6,
  plasterLight: 0xd9bfce,
  wainscot: 0x9c7489,
  plum: 0x1c0a16,
  plumSoft: 0x2a1022,
  gold: 0xb9924a,
  champagne: 0xd7bd8a,
  marble: 0xece0e6,
  marbleDark: 0x2a1420,
  chrome: 0xd8d2d4,
  smokedGlass: 0x3a1f2e,
  crystal: 0xf4eef6,
} as const;

export type PaletteKey = keyof typeof PALETTE;

/** Convierte un hex numérico a CSS para texturas en canvas. */
export function css(hex: number): string {
  return `#${hex.toString(16).padStart(6, '0')}`;
}
