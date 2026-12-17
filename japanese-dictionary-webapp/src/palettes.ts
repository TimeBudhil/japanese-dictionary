/** The six palette combinations (R37.7, D205). Their colours live in tokens.css, one
    [data-palette] block per id; index.html's inline script repeats this list. */
export const PALETTE_IDS = ['crimson', 'diamine', 'rosolanc', 'antwarp', 'ochre', 'carmine'] as const
export type PaletteId = (typeof PALETTE_IDS)[number]

/** An unknown or retired id (an old burgundy) gives Crimson. */
export function paletteFrom(value: string | null): PaletteId {
  return PALETTE_IDS.find((id) => id === value) ?? 'crimson'
}
