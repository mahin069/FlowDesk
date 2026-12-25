import type { ReactNode } from 'react'
import { cn } from '@/lib/cn'

interface PageHeaderProps {
  eyebrow?: ReactNode
  title: ReactNode
  description?: ReactNode
  actions?: ReactNode
  /** Tabs / view switcher rendered directly under the header. */
  tabs?: ReactNode
  className?: string
  /** Keep the header pinned while the page scrolls. */
  sticky?: boolean
}

/** Canonical page title block used at the top of every screen. */
export function PageHeader({
  eyebrow,
  title,
  description,
  actions,
  tabs,
  className,
  sticky = false,
}: PageHeaderProps) {
  return (
    <div
      className={cn(
        'border-b border-gray-200 bg-white',
        sticky && 'sticky top-header z-20',
        className,
      )}
    >
      <div className="px-4 pb-4 pt-5 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
          <div className="min-w-0">
            {eyebrow && <div className="mb-1 fd-eyebrow">{eyebrow}</div>}
            <h1 className="truncate text-2xl font-semibold tracking-[-0.02em] text-gray-900">{title}</h1>
            {description && <p className="mt-1 max-w-2xl text-sm text-gray-500">{description}</p>}
          </div>
          {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
        </div>
      </div>
      {tabs && <div className="px-4 sm:px-6 lg:px-8">{tabs}</div>}
    </div>
  )
}
