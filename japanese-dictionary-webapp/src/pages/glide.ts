/**
 * The search glide: plays the element from where it was (`from`) to where it is now, moving only
 * transform and opacity (FLIP, D164). Does nothing under reduced motion or a zero duration (R37.8).
 */
export function glide(el: HTMLElement, from: DOMRect) {
  if (typeof el.animate !== 'function') return
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return
  const css = getComputedStyle(document.documentElement)
  const ms = parseFloat(css.getPropertyValue('--dur-glide'))
  if (!(ms > 0)) return
  const to = el.getBoundingClientRect()
  if (!to.width || !to.height) return
  const dx = from.left - to.left
  const dy = from.top - to.top
  const scale = from.width / to.width
  el.animate(
    [
      { transform: `translate(${dx}px, ${dy}px) scale(${scale})`, opacity: 0.6 },
      { transform: 'none', opacity: 1 },
    ],
    { duration: ms, easing: css.getPropertyValue('--ease').trim() || 'ease', transformOrigin: 'top left' } as KeyframeAnimationOptions,
  )
}
