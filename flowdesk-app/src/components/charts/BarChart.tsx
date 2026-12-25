import { useMemo, useState } from 'react'
import { cn } from '@/lib/cn'
import { niceMax, toBandPoints } from './helpers'

export interface BarSeries {
  label: string
  color: string
  values: number[]
}

interface BarChartProps {
  labels: string[]
  series: BarSeries[]
  height?: number
  max?: number
  yTicks?: number
  stacked?: boolean
  showLegend?: boolean
  className?: string
}

const WIDTH = 720
const PADDING = { left: 34, right: 12, top: 16, bottom: 28 }

/** Grouped or stacked bar chart. Pure SVG with rounded tops and hover highlight. */
export function BarChart({
  labels,
  series,
  height = 240,
  max,
  yTicks = 4,
  stacked = false,
  showLegend = true,
  className,
}: BarChartProps) {
  const [hover, setHover] = useState<number | null>(null)

  const axisMax = useMemo(() => {
    if (max) return max
    const peak = stacked
      ? Math.max(...labels.map((_, i) => series.reduce((sum, s) => sum + (s.values[i] ?? 0), 0)), 1)
      : Math.max(...series.flatMap((s) => s.values), 1)
    return niceMax(peak)
  }, [max, series, labels, stacked])

  const innerH = height - PADDING.top - PADDING.bottom
  const bands = toBandPoints(labels.map((_, i) => (stacked ? series.reduce((s, ser) => s + (ser.values[i] ?? 0), 0) : axisMax)), axisMax, WIDTH, height, PADDING)
  const bandWidth = bands.length > 0 ? bands[0].bandWidth : 0
  const groupGap = 0.32
  const barWidth = stacked ? bandWidth * 0.5 : (bandWidth * (1 - groupGap)) / series.length
  const baseline = height - PADDING.bottom

  return (
    <div className={cn('w-full', className)}>
      {showLegend && series.length > 1 && (
        <div className="mb-3 flex flex-wrap items-center gap-4">
          {series.map((s) => (
            <span key={s.label} className="inline-flex items-center gap-2 text-xs font-medium text-gray-600">
              <span className="h-2 w-2 rounded-sm" style={{ background: s.color }} />
              {s.label}
            </span>
          ))}
        </div>
      )}

      <svg viewBox={`0 0 ${WIDTH} ${height}`} className="h-auto w-full overflow-visible" role="img" aria-label="Bar chart">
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

        {labels.map((label, i) => {
          const band = bands[i]
          let stackTop = baseline
          return (
            <g
              key={label}
              onMouseEnter={() => setHover(i)}
              onMouseLeave={() => setHover(null)}
            >
              <rect
                x={band.x}
                y={PADDING.top}
                width={band.bandWidth}
                height={innerH}
                fill={hover === i ? '#F9FAFB' : 'transparent'}
              />
              {series.map((s, si) => {
                const value = s.values[i] ?? 0
                const barH = (value / axisMax) * innerH
                let x: number
                let y: number
                if (stacked) {
                  x = band.x + (band.bandWidth - barWidth) / 2
                  stackTop -= barH
                  y = stackTop
                } else {
                  x = band.x + band.bandWidth * (groupGap / 2) + si * barWidth
                  y = baseline - barH
                }
                return (
                  <rect
                    key={s.label}
                    x={x + 1}
                    y={y}
                    width={Math.max(barWidth - 2, 1)}
                    height={Math.max(barH, value > 0 ? 2 : 0)}
                    rx={Math.min(3, barWidth / 2)}
                    fill={s.color}
                    opacity={hover === null || hover === i ? 1 : 0.55}
                  />
                )
              })}
              <text x={band.x + band.bandWidth / 2} y={height - 8} textAnchor="middle" className="fill-gray-400" fontSize="10">
                {label}
              </text>
            </g>
          )
        })}
      </svg>
    </div>
  )
}
