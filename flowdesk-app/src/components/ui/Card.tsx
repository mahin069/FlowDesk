import type { HTMLAttributes, ReactNode } from 'react'
import { cn } from '@/lib/cn'

interface CardProps extends HTMLAttributes<HTMLDivElement> {
  /** Adds hover elevation — use for anything clickable. */
  interactive?: boolean
  /** Indigo ring — use for a currently selected card. */
  selected?: boolean
  padded?: boolean
}

export function Card({
  className,
  interactive = false,
  selected = false,
  padded = true,
  children,
  ...rest
}: CardProps) {
  return (
    <div
      className={cn(
        'rounded-xl border bg-white shadow-xs',
        padded && 'p-5',
        selected ? 'border-indigo-300 ring-4 ring-indigo-50' : 'border-gray-200',
        interactive &&
          'cursor-pointer transition-all duration-150 hover:-translate-y-px hover:border-gray-300 hover:shadow-md',
        className,
      )}
      {...rest}
    >
      {children}
    </div>
  )
}

export function CardHeader({ className, children, ...rest }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={cn('flex items-start justify-between gap-4', className)} {...rest}>
      {children}
    </div>
  )
}

export function CardTitle({ className, children, ...rest }: HTMLAttributes<HTMLHeadingElement>) {
  return (
    <h3 className={cn('text-md font-semibold text-gray-900', className)} {...rest}>
      {children}
    </h3>
  )
}

export function CardDescription({ className, children, ...rest }: HTMLAttributes<HTMLParagraphElement>) {
  return (
    <p className={cn('text-sm text-gray-500', className)} {...rest}>
      {children}
    </p>
  )
}

export function CardContent({ className, children, ...rest }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={cn('text-base text-gray-600', className)} {...rest}>
      {children}
    </div>
  )
}

export function CardFooter({ className, children, ...rest }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn('flex items-center justify-between gap-3 border-t border-gray-200 pt-4', className)}
      {...rest}
    >
      {children}
    </div>
  )
}

/** Bordered section with a title row — the standard container for every page block. */
export function SectionCard({
  title,
  description,
  action,
  children,
  className,
  bodyClassName,
  footer,
}: {
  title: ReactNode
  description?: ReactNode
  action?: ReactNode
  children: ReactNode
  className?: string
  bodyClassName?: string
  footer?: ReactNode
}) {
  return (
    <div className={cn('rounded-xl border border-gray-200 bg-white shadow-xs', className)}>
      <div className="flex flex-wrap items-start justify-between gap-3 px-5 py-4">
        <div className="min-w-0">
          <h3 className="text-md font-semibold text-gray-900">{title}</h3>
          {description && <p className="mt-0.5 text-sm text-gray-500">{description}</p>}
        </div>
        {action}
      </div>
      <div className={cn('border-t border-gray-100 px-5 py-4', bodyClassName)}>{children}</div>
      {footer && <div className="border-t border-gray-100 px-5 py-3">{footer}</div>}
    </div>
  )
}
