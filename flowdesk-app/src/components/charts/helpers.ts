export interface Point {
  x: number
  y: number
}

/** Round a max up to a friendly axis value (10 → 10, 34 → 40, 120 → 120). */
export function niceMax(value: number): number {
  if (value <= 0) return 1
  const exponent = Math.floor(Math.log10(value))
  const magnitude = Math.pow(10, exponent)
  const normalized = value / magnitude
  const step = normalized <= 1 ? 1 : normalized <= 2 ? 2 : normalized <= 5 ? 5 : 10
  return step * magnitude
}

/** Build smooth cubic-bezier path through points using midpoint control handles. */
export function smoothLinePath(points: Point[], tension = 0.22): string {
  if (points.length === 0) return ''
  if (points.length === 1) return `M ${points[0].x} ${points[0].y}`
  let d = `M ${points[0].x} ${points[0].y}`
  for (let i = 0; i < points.length - 1; i += 1) {
    const p0 = points[i]
    const p1 = points[i + 1]
    const dx = (p1.x - p0.x) * tension
    d += ` C ${p0.x + dx} ${p0.y}, ${p1.x - dx} ${p1.y}, ${p1.x} ${p1.y}`
  }
  return d
}

/** Straight polyline path. */
export function linePath(points: Point[]): string {
  return points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ')
}

/** Close a line path into an area down to a baseline. */
export function areaPath(points: Point[], baseline: number, smooth = true): string {
  if (points.length === 0) return ''
  const top = smooth ? smoothLinePath(points) : linePath(points)
  const first = points[0]
  const last = points[points.length - 1]
  return `${top} L ${last.x} ${baseline} L ${first.x} ${baseline} Z`
}

/** Map a value series to chart coordinates inside a padded box. */
export function toPoints(
  values: number[],
  max: number,
  width: number,
  height: number,
  padding: { left: number; right: number; top: number; bottom: number },
): Point[] {
  const innerW = width - padding.left - padding.right
  const innerH = height - padding.top - padding.bottom
  const step = values.length > 1 ? innerW / (values.length - 1) : 0
  return values.map((value, index) => ({
    x: padding.left + index * step,
    y: padding.top + innerH - (value / max) * innerH,
  }))
}

/** Cartesian (bar) coordinates — each slot centred. */
export function toBandPoints(
  values: number[],
  max: number,
  width: number,
  height: number,
  padding: { left: number; right: number; top: number; bottom: number },
): { x: number; y: number; bandWidth: number }[] {
  const innerW = width - padding.left - padding.right
  const innerH = height - padding.top - padding.bottom
  const slot = values.length > 0 ? innerW / values.length : 0
  return values.map((value, index) => ({
    x: padding.left + index * slot,
    y: padding.top + innerH - (value / max) * innerH,
    bandWidth: slot,
  }))
}
