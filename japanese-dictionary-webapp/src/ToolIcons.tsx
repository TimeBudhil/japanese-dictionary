/* Phosphor Light icons (MIT, https://phosphoricons.com), inline so no request goes out and the
   colour follows currentColor (D187, D192, R38.6). The three tool paths are the unmodified 256-unit drawings; the Dark and Palette glyphs below are
   drawn in the same light weight. */

import type { ReactNode } from 'react'

function Icon({ d }: { d: string }) {
  return (
    <svg viewBox="0 0 256 256" fill="currentColor" aria-hidden="true" focusable="false">
      <path d={d} />
    </svg>
  )
}

const PENCIL_SIMPLE =
  'M225.9,74.78,181.21,30.09a14,14,0,0,0-19.8,0L38.1,153.41a13.94,13.94,0,0,0-4.1,9.9V208a14,14,0,0,0,14,14H92.69a13.94,13.94,0,0,0,9.9-4.1L225.9,94.58a14,14,0,0,0,0-19.8ZM94.1,209.41a2,2,0,0,1-1.41.59H48a2,2,0,0,1-2-2V163.31a2,2,0,0,1,.59-1.41L136,72.48,183.51,120ZM217.41,86.1,192,111.51,144.49,64,169.9,38.58a2,2,0,0,1,2.83,0l44.68,44.69a2,2,0,0,1,0,2.83Z'
const SQUARES_FOUR =
  'M104,42H56A14,14,0,0,0,42,56v48a14,14,0,0,0,14,14h48a14,14,0,0,0,14-14V56A14,14,0,0,0,104,42Zm2,62a2,2,0,0,1-2,2H56a2,2,0,0,1-2-2V56a2,2,0,0,1,2-2h48a2,2,0,0,1,2,2Zm94-62H152a14,14,0,0,0-14,14v48a14,14,0,0,0,14,14h48a14,14,0,0,0,14-14V56A14,14,0,0,0,200,42Zm2,62a2,2,0,0,1-2,2H152a2,2,0,0,1-2-2V56a2,2,0,0,1,2-2h48a2,2,0,0,1,2,2Zm-98,34H56a14,14,0,0,0-14,14v48a14,14,0,0,0,14,14h48a14,14,0,0,0,14-14V152A14,14,0,0,0,104,138Zm2,62a2,2,0,0,1-2,2H56a2,2,0,0,1-2-2V152a2,2,0,0,1,2-2h48a2,2,0,0,1,2,2Zm94-62H152a14,14,0,0,0-14,14v48a14,14,0,0,0,14,14h48a14,14,0,0,0,14-14V152A14,14,0,0,0,200,138Zm2,62a2,2,0,0,1-2,2H152a2,2,0,0,1-2-2V152a2,2,0,0,1,2-2h48a2,2,0,0,1,2,2Z'
const SLIDERS_HORIZONTAL =
  'M40,86H74.6a30,30,0,0,0,58.8,0H216a6,6,0,0,0,0-12H133.4a30,30,0,0,0-58.8,0H40a6,6,0,0,0,0,12Zm64-24A18,18,0,1,1,86,80,18,18,0,0,1,104,62ZM216,170H197.4a30,30,0,0,0-58.8,0H40a6,6,0,0,0,0,12h98.6a30,30,0,0,0,58.8,0H216a6,6,0,0,0,0-12Zm-48,24a18,18,0,1,1,18-18A18,18,0,0,1,168,194Z'

/* The two toggle glyphs are drawn as light-weight outlines in the same 256-unit box. */
function OutlineIcon({ children }: { children: ReactNode }) {
  return (
    <svg
      viewBox="0 0 256 256"
      fill="none"
      stroke="currentColor"
      strokeWidth="12"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {children}
    </svg>
  )
}

export const MoonIcon = () => (
  <OutlineIcon>
    <path d="M216 140a88 88 0 1 1-100-100 72 72 0 0 0 100 100Z" />
  </OutlineIcon>
)
export const PaletteIcon = () => (
  <OutlineIcon>
    <path d="M128 32a96 96 0 1 0 0 192c12 0 16-8 16-16 0-12-8-14-8-26 0-10 8-14 20-14h24a32 32 0 0 0 32-32c0-52-42-104-84-104Z" />
    <circle cx="84" cy="124" r="8" fill="currentColor" />
    <circle cx="116" cy="80" r="8" fill="currentColor" />
    <circle cx="164" cy="88" r="8" fill="currentColor" />
  </OutlineIcon>
)

export const DrawIcon = () => <Icon d={PENCIL_SIMPLE} />
export const RadicalsIcon = () => <Icon d={SQUARES_FOUR} />
export const OptionsIcon = () => <Icon d={SLIDERS_HORIZONTAL} />
