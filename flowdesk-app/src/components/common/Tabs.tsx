import type { ReactNode } from 'react'
import { cn } from '@/lib/cn'

export interface TabItem<T extends string> {
  value: T
  label: string
  icon?: ReactNode
  count?: number
}

interface TabsProps<T extends string> {
  items: TabItem<T>[]
  value: T
  onChange: (value: T) => void
  className?: string
  /** Underline (default) for page sections, pill for toolbars. */
  variant?: 'underline' | 'pill'
}

/** Tab navigation with keyboard-accessible buttons and optional count badges. */
export function Tabs<T extends string>({ items, value, onChange, className, variant = 'underline' }: TabsProps<T>) {
  if (variant === 'pill') {
    return (
      <div className={cn('inline-flex items-center gap-1 rounded-lg bg-gray-100 p-1', className)} role="tablist">
        {items.map((item) => {
          const active = item.value === value
          return (
            <button
              key={item.value}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => onChange(item.value)}
              className={cn(
                'inline-flex h-8 items-center gap-1.5 rounded-md px-3 text-sm font-medium transition-colors',
                active ? 'bg-white text-gray-900 shadow-xs' : 'text-gray-500 hover:text-gray-800',
              )}
            >
              {item.icon && <span className="[&_svg]:h-4 [&_svg]:w-4">{item.icon}</span>}
              {item.label}
              {item.count !== undefined && (
                <span className={cn('text-xs tabular-nums', active ? 'text-gray-500' : 'text-gray-400')}>
                  {item.count}
                </span>
              )}
            </button>
          )
        })}
      </div>
    )
  }

  return (
    <div className={cn('-mb-px flex items-center gap-1 overflow-x-auto no-scrollbar', className)} role="tablist">
      {items.map((item) => {
        const active = item.value === value
        return (
          <button
            key={item.value}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(item.value)}
            className={cn(
              'inline-flex h-11 shrink-0 items-center gap-2 border-b-2 px-3 text-sm font-medium transition-colors',
              active
                ? 'border-indigo-600 text-indigo-700'
                : 'border-transparent text-gray-500 hover:border-gray-300 hover:text-gray-800',
            )}
          >
            {item.icon && <span className="[&_svg]:h-4 [&_svg]:w-4">{item.icon}</span>}
            {item.label}
            {item.count !== undefined && (
              <span
                className={cn(
                  'rounded-full px-1.5 py-0.5 text-2xs font-semibold tabular-nums',
                  active ? 'bg-indigo-50 text-indigo-700' : 'bg-gray-100 text-gray-500',
                )}
              >
                {item.count}
              </span>
            )}
          </button>
        )
      })}
    </div>
  )
}
