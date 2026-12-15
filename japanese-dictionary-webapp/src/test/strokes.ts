import { fireEvent } from '@testing-library/react'

type Point = [number, number]

/** Samples an SVG path made of M, L, H, V, C, S (absolute or relative) into points. */
export function samplePath(d: string, stepsPerCurve = 8): Point[] {
  const tokens = d.match(/[a-zA-Z]|-?\d*\.?\d+(?:e-?\d+)?/g) ?? []
  const pts: Point[] = []
  let i = 0
  let cmd = ''
  let x = 0
  let y = 0
  let lastC: Point | null = null
  const num = () => Number(tokens[i++])
  while (i < tokens.length) {
    if (/[a-zA-Z]/.test(tokens[i])) cmd = tokens[i++]
    const rel = cmd === cmd.toLowerCase()
    const ox = rel ? x : 0
    const oy = rel ? y : 0
    switch (cmd.toUpperCase()) {
      case 'M':
      case 'L':
        x = ox + num()
        y = oy + num()
        pts.push([x, y])
        lastC = null
        break
      case 'H':
        x = ox + num()
        pts.push([x, y])
        break
      case 'V':
        y = oy + num()
        pts.push([x, y])
        break
      case 'C':
      case 'S': {
        const c1: Point =
          cmd.toUpperCase() === 'C' ? [ox + num(), oy + num()] : lastC ? [2 * x - lastC[0], 2 * y - lastC[1]] : [x, y]
        const c2: Point = [ox + num(), oy + num()]
        const end: Point = [ox + num(), oy + num()]
        for (let s = 1; s <= stepsPerCurve; s++) {
          const t = s / stepsPerCurve
          const u = 1 - t
          pts.push([
            u ** 3 * x + 3 * u * u * t * c1[0] + 3 * u * t * t * c2[0] + t ** 3 * end[0],
            u ** 3 * y + 3 * u * u * t * c1[1] + 3 * u * t * t * c2[1] + t ** 3 * end[1],
          ])
        }
        x = end[0]
        y = end[1]
        lastC = c2
        break
      }
      default:
        throw new Error(`unsupported path command ${cmd}`)
    }
  }
  return pts
}

/** Draws each KanjiVG path on the canvas with real mouse events, scaled from the 109-unit box. */
export function drawPaths(canvas: HTMLElement, paths: string[], scale: number) {
  for (const d of paths) {
    const pts = samplePath(d).map(([px, py]): Point => [px * scale, py * scale])
    const [first, ...rest] = pts
    fireEvent.mouseDown(canvas, { clientX: first[0], clientY: first[1] })
    for (const [px, py] of rest) fireEvent.mouseMove(canvas, { clientX: px, clientY: py })
    fireEvent.mouseUp(canvas)
  }
}
