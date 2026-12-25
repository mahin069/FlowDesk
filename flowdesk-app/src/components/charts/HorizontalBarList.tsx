import type { ReactNode } from 'react'
import { cn } from '@/lib/cn'

export interface HorizontalBarItem {
  label: ReactNode
  value: number
  color: string
  hint?: ReactNode
}

interface HorizontalBarListProps {
  items: HorizontalBarItem[]
  /** Normalise bars against this max; defaults to the largest value. */
  max?: number
  valueSuffix?: string
  className?: string
}

/** Ranked horizontal bars — used for productivity, breakdowns and distributions. */
export function HorizontalBarList({ items, max, valueSuffix = '', className }: HorizontalBarListProps) {
  const peak = max ?? Math.max(...items.map((i) => i.value), 1)
  return (
    <ul className={cn('space-y-3.5', className)}>
      {items.map((item, index) => (
        <li key={index} className="grid grid-cols-[1fr_auto] items-center gap-3">
          <div className="min-w-0">
            <div className="mb-1.5 flex items-center justify-between gap-3 text-sm">
              <span className="truncate text-gray-700">{item.label}</span>
              {item.hint && <span className="shrink-0 text-xs text-gray-400">{item.hint}</span>}
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-gray-100">
              <div
                className="h-full rounded-full transition-[width] duration-500"
                style={{ width: `${Math.max((item.value / peak) * 100, 2)}%`, background: item.color }}
              />
            </div>
          </div>
          <span className="text-sm font-semibold tabular-nums text-gray-900">
            {item.value}
            {valueSuffix}
          </span>
        </li>
      ))}
    </ul>
  )
}
