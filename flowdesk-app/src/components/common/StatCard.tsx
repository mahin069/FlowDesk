import type { ReactNode } from 'react'
import { ArrowDownRight, ArrowUpRight } from 'lucide-react'
import { cn } from '@/lib/cn'
import { swatch } from '@/lib/swatch'
import type { Swatch } from '@/lib/types'

interface StatCardProps {
  label: string
  value: ReactNode
  icon: ReactNode
  color?: Swatch
  /** Percentage change vs the previous period. */
  delta?: number
  deltaLabel?: string
  /** Invert the delta colours (e.g. “overdue” going down is good). */
  invertDelta?: boolean
  footer?: ReactNode
  onClick?: () => void
  className?: string
}

/** Headline KPI tile — the top row of the dashboard and analytics screens. */
export function StatCard({
  label,
  value,
  icon,
  color = 'indigo',
  delta,
  deltaLabel = 'vs last week',
  invertDelta = false,
  footer,
  onClick,
  className,
}: StatCardProps) {
  const positive = delta !== undefined && (invertDelta ? delta < 0 : delta > 0)
  const deltaTone = delta === undefined ? '' : positive ? 'text-success-700' : 'text-danger-600'

  return (
    <div
      onClick={onClick}
      className={cn(
        'group rounded-xl border border-gray-200 bg-white p-4 shadow-xs transition-all duration-150',
        onClick && 'cursor-pointer hover:-translate-y-px hover:border-gray-300 hover:shadow-md',
        className,
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm font-medium text-gray-500">{label}</p>
          <p className="mt-2 text-3xl font-semibold tracking-[-0.02em] text-gray-900">{value}</p>
        </div>
        <span
          className={cn(
            'flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border [&_svg]:h-5 [&_svg]:w-5',
            swatch[color].soft,
            'border-transparent',
          )}
        >
          {icon}
        </span>
      </div>

      {(delta !== undefined || footer) && (
        <div className="mt-3 flex items-center gap-2">
          {delta !== undefined && (
            <span className={cn('inline-flex items-center gap-0.5 text-sm font-semibold', deltaTone)}>
              {positive ? <ArrowUpRight className="h-4 w-4" /> : <ArrowDownRight className="h-4 w-4" />}
              {Math.abs(delta)}%
            </span>
          )}
          <span className="truncate text-xs text-gray-500">{delta !== undefined ? deltaLabel : footer}</span>
        </div>
      )}
    </div>
  )
}
