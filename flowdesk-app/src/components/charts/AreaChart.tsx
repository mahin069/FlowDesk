import { useId, useMemo, useState } from 'react'
import { cn } from '@/lib/cn'
import { areaPath, niceMax, smoothLinePath, toPoints } from './helpers'

export interface AreaSeries {
  label: string
  color: string
  values: number[]
}

interface AreaChartProps {
  labels: string[]
  series: AreaSeries[]
  height?: number
  /** Y-axis max; auto-derived from data when omitted. */
  max?: number
  yTicks?: number
  showLegend?: boolean
  valueSuffix?: string
  className?: string
}

const WIDTH = 720
const PADDING = { left: 34, right: 12, top: 16, bottom: 28 }

/** Premium multi-series area/line chart. Pure SVG, responsive, with hover readout. */
export function AreaChart({
  labels,
  series,
  height = 240,
  max,
  yTicks = 4,
  showLegend = true,
  valueSuffix = '',
  className,
}: AreaChartProps) {
  const uid = useId().replace(/:/g, '')
  const [hover, setHover] = useState<number | null>(null)

  const axisMax = useMemo(() => {
    if (max) return max
    const peak = Math.max(...series.flatMap((s) => s.values), 1)
    return niceMax(peak)
  }, [max, series])

  const pointsBySeries = useMemo(
    () => series.map((s) => toPoints(s.values, axisMax, WIDTH, height, PADDING)),
    [series, axisMax, height],
  )

  const innerH = height - PADDING.top - PADDING.bottom
  const innerW = WIDTH - PADDING.left - PADDING.right
  const colWidth = labels.length > 1 ? innerW / (labels.length - 1) : 0
  const baseline = height - PADDING.bottom

  function handleMove(event: React.MouseEvent<SVGSVGElement>) {
    const rect = event.currentTarget.getBoundingClientRect()
    const ratio = (event.clientX - rect.left) / rect.width
    const x = ratio * WIDTH - PADDING.left
    const index = Math.round(x / (colWidth || 1))
    setHover(Math.max(0, Math.min(labels.length - 1, index)))
  }

  const hoverX = hover !== null ? PADDING.left + hover * colWidth : 0

  return (
    <div className={cn('w-full', className)}>
      {showLegend && series.length > 1 && (
        <div className="mb-3 flex flex-wrap items-center gap-4">
          {series.map((s) => (
            <span key={s.label} className="inline-flex items-center gap-2 text-xs font-medium text-gray-600">
              <span className="h-2 w-2 rounded-full" style={{ background: s.color }} />
              {s.label}
            </span>
          ))}
        </div>
      )}

      <div className="relative">
        <svg
          viewBox={`0 0 ${WIDTH} ${height}`}
          className="h-auto w-full overflow-visible"
          onMouseMove={handleMove}
          onMouseLeave={() => setHover(null)}
          role="img"
          aria-label="Trend chart"
        >
          <defs>
            {series.map((s, i) => (
              <linearGradient key={s.label} id={`${uid}-fill-${i}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={s.color} stopOpacity="0.18" />
                <stop offset="100%" stopColor={s.color} stopOpacity="0" />
              </linearGradient>
            ))}
          </defs>

          {Array.from({ length: yTicks + 1 }).map((_, i) => {
            const value = (axisMax / yTicks) * (yTicks - i)
            const y = PADDING.top + (innerH / yTicks) * i
            return (
              <g key={i}>
                <line x1={PADDING.left} y1={y} x2={WIDTH - PADDING.right} y2={y} stroke="#F2F4F7" strokeWidth="1" />
                <text x={PADDING.left - 8} y={y + 3} textAnchor="end" className="fill-gray-400" fontSize="10">
                  {Math.round(value)}
                </text>
              </g>
            )
          })}

          {series.map((s, i) => {
            const points = pointsBySeries[i]
            return (
              <g key={s.label}>
                <path d={areaPath(points, baseline)} fill={`url(#${uid}-fill-${i})`} />
                <path
                  d={smoothLinePath(points)}
                  fill="none"
                  stroke={s.color}
                  strokeWidth={2.25}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </g>
            )
          })}

          {labels.map((label, i) => (
            <text
              key={label}
              x={PADDING.left + i * colWidth}
              y={height - 8}
              textAnchor="middle"
              className="fill-gray-400"
              fontSize="10"
            >
              {label}
            </text>
          ))}

          {hover !== null && (
            <g>
              <line
                x1={hoverX}
                y1={PADDING.top}
                x2={hoverX}
                y2={baseline}
                stroke="#D0D5DD"
                strokeWidth="1"
                strokeDasharray="3 3"
              />
              {series.map((s, i) => {
                const p = pointsBySeries[i][hover]
                if (!p) return null
                return <circle key={s.label} cx={p.x} cy={p.y} r="4.5" fill="white" stroke={s.color} strokeWidth="2.5" />
              })}
            </g>
          )}
        </svg>

        {hover !== null && (
          <div
            className="pointer-events-none absolute top-2 z-10 -translate-x-1/2 rounded-lg border border-gray-200 bg-white px-3 py-2 shadow-lg"
            style={{ left: `${(hoverX / WIDTH) * 100}%` }}
          >
            <p className="mb-1 text-xs font-semibold text-gray-900">{labels[hover]}</p>
            {series.map((s) => (
              <p key={s.label} className="flex items-center gap-2 text-xs text-gray-600">
                <span className="h-2 w-2 rounded-full" style={{ background: s.color }} />
                {s.label}:{' '}
                <span className="font-semibold text-gray-900">
                  {s.values[hover]}
                  {valueSuffix}
                </span>
              </p>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
