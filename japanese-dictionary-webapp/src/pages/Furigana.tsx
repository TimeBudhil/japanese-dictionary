import type { ReactNode } from 'react'
import type { FuriganaSegment } from '../api'
import { strings } from '../strings'

/** The button that shows or hides the readings on word and sentence pages (R24.1). */
export function FuriganaToggle({ shown, onToggle }: { shown: boolean; onToggle: () => void }) {
  return (
    <button type="button" aria-pressed={shown} onClick={onToggle}>
      {strings.furigana}
    </button>
  )
}

/**
 * Renders segments as `<ruby>` when `shown`; a segment with no reading stays plain text.
 * `renderText` draws the base text of a segment (for example with kanji links).
 */
export function RubyText({
  segments,
  shown,
  renderText = (t) => t,
}: {
  segments: FuriganaSegment[]
  shown: boolean
  renderText?: (text: string) => ReactNode
}) {
  return (
    <>
      {segments.map((seg, i) =>
        shown && seg.reading ? (
          <ruby key={i}>
            {renderText(seg.text)}
            <rp>{strings.rubyOpen}</rp>
            <rt lang="ja">{seg.reading}</rt>
            <rp>{strings.rubyClose}</rp>
          </ruby>
        ) : (
          <span key={i}>{renderText(seg.text)}</span>
        ),
      )}
    </>
  )
}

/**
 * Fits the dictionary form's furigana onto a conjugated surface: segments are used while the surface
 * continues with their text, and the rest of the surface stays plain (食べない gets 食 but not べる).
 */
export function fitToSurface(surface: string, furigana: FuriganaSegment[]): FuriganaSegment[] {
  const fitted: FuriganaSegment[] = []
  let pos = 0
  for (const seg of furigana) {
    if (!surface.startsWith(seg.text, pos)) break
    fitted.push(seg)
    pos += seg.text.length
  }
  if (pos < surface.length) fitted.push({ text: surface.slice(pos), reading: null })
  return fitted.length > 0 ? fitted : [{ text: surface, reading: null }]
}
