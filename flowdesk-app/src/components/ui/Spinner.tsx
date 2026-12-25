import { Loader2 } from 'lucide-react'
import { cn } from '@/lib/cn'

export type SpinnerSize = 'xs' | 'sm' | 'md' | 'lg'

const sizeClasses: Record<SpinnerSize, string> = {
  xs: 'h-3.5 w-3.5',
  sm: 'h-4 w-4',
  md: 'h-6 w-6',
  lg: 'h-8 w-8',
}

interface SpinnerProps {
  size?: SpinnerSize
  className?: string
  /** Accessible label announced to assistive tech. */
  label?: string
}

/** Inline loading indicator for buttons, fields and toolbars. */
export function Spinner({ size = 'sm', className, label = 'Loading' }: SpinnerProps) {
  return <Loader2 role="status" aria-label={label} className={cn('animate-spin', sizeClasses[size], className)} />
}

interface LoadingStateProps {
  label?: string
  className?: string
  /** Vertically center the indicator inside a tall region (tables, panels). */
  fill?: boolean
}

/** Centered loading placeholder for panels, tables and full-page routes. */
export function LoadingState({ label = 'Loading…', className, fill = false }: LoadingStateProps) {
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center gap-3 text-center text-sm text-gray-500',
        fill ? 'min-h-[320px]' : 'py-12',
        className,
      )}
    >
      <Spinner size="lg" className="text-indigo-600" label={label} />
      <span>{label}</span>
    </div>
  )
}
