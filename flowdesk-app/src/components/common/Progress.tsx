import { cn } from '@/lib/cn'
import { swatch } from '@/lib/swatch'
import type { Swatch } from '@/lib/types'

interface ProgressBarProps {
  value: number
  color?: Swatch
  /** Indeterminate shimmer for loading states. */
  size?: 'xs' | 'sm' | 'md'
  showTrack?: boolean
  className?: string
}

const trackHeight = { xs: 'h-1', sm: 'h-1.5', md: 'h-2' }

/** Single linear progress primitive — the only progress bar used in the product. */
export function ProgressBar({
  value,
  color = 'indigo',
  size = 'sm',
  showTrack = true,
  className,
}: ProgressBarProps) {
  const clamped = Math.max(0, Math.min(100, value))
  return (
    <div
      className={cn('w-full overflow-hidden rounded-full', showTrack && 'bg-gray-100', trackHeight[size], className)}
      role="progressbar"
      aria-valuenow={clamped}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <div
        className={cn('h-full rounded-full transition-[width] duration-500', swatch[color].fill)}
        style={{ width: `${clamped}%` }}
      />
    </div>
  )
}

interface ProgressRingProps {
  value: number
  size?: number
  strokeWidth?: number
  color?: string
  trackColor?: string
  /** Content rendered in the middle of the ring. */
  children?: React.ReactNode
  className?: string
}

/** Circular progress used for headline completion metrics. */
export function ProgressRing({
  value,
  size = 64,
  strokeWidth = 6,
  color = '#4F46E5',
  trackColor = '#EAECF0',
  children,
  className,
}: ProgressRingProps) {
  const clamped = Math.max(0, Math.min(100, value))
  const radius = (size - strokeWidth) / 2
  const circumference = 2 * Math.PI * radius
  const offset = circumference - (clamped / 100) * circumference

  return (
    <div className={cn('relative inline-flex items-center justify-center', className)} style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={trackColor}
          strokeWidth={strokeWidth}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          style={{ transition: 'stroke-dashoffset 600ms cubic-bezier(0.2,0,0,1)' }}
        />
      </svg>
      <span className="absolute inset-0 flex items-center justify-center">{children}</span>
    </div>
  )
}
