import { useId } from 'react'
import { cn } from '@/lib/cn'
import { areaPath, smoothLinePath, toPoints } from './helpers'

interface SparklineProps {
  values: number[]
  color?: string
  width?: number
  height?: number
  filled?: boolean
  strokeWidth?: number
  className?: string
}

/** Tiny inline trend line for stat tiles and table rows. */
export function Sparkline({
  values,
  color = '#4F46E5',
  width = 120,
  height = 36,
  filled = true,
  strokeWidth = 2,
  className,
}: SparklineProps) {
  const uid = useId().replace(/:/g, '')
  const padding = { left: 2, right: 2, top: 4, bottom: 4 }
  const max = Math.max(...values, 1)
  const min = Math.min(...values, 0)
  const range = max - min || 1
  const points = toPoints(
    values.map((v) => v - min),
    range,
    width,
    height,
    padding,
  )

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className={cn('h-9 w-full overflow-visible', className)}
      preserveAspectRatio="none"
      role="img"
      aria-label="Sparkline"
    >
      {filled && (
        <>
          <defs>
            <linearGradient id={`${uid}-spark`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={color} stopOpacity="0.22" />
              <stop offset="100%" stopColor={color} stopOpacity="0" />
            </linearGradient>
          </defs>
          <path d={areaPath(points, height - padding.bottom)} fill={`url(#${uid}-spark)`} />
        </>
      )}
      <path
        d={smoothLinePath(points)}
        fill="none"
        stroke={color}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  )
}
