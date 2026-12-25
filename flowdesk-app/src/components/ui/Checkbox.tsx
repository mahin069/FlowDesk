import { forwardRef, useId, type InputHTMLAttributes, type ReactNode } from 'react'
import { Check, Minus } from 'lucide-react'
import { cn } from '@/lib/cn'

interface CheckboxProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type' | 'size'> {
  label?: ReactNode
  hint?: ReactNode
  indeterminate?: boolean
}

export const Checkbox = forwardRef<HTMLInputElement, CheckboxProps>(function Checkbox(
  { label, hint, indeterminate = false, className, id, ...rest },
  ref,
) {
  const generatedId = useId()
  const inputId = id ?? generatedId
  return (
    <div className={cn('flex items-start gap-2.5', className)}>
      <span className="relative flex h-5 items-center">
        <input
          ref={ref}
          id={inputId}
          type="checkbox"
          className="peer h-[18px] w-[18px] cursor-pointer appearance-none rounded-xs border border-gray-300 bg-white shadow-xs transition-colors checked:border-indigo-600 checked:bg-indigo-600 disabled:cursor-not-allowed disabled:border-gray-200 disabled:bg-gray-100"
          {...rest}
        />
        {indeterminate ? (
          <Minus className="pointer-events-none absolute left-[3px] h-3 w-3 text-white" aria-hidden="true" />
        ) : (
          <Check
            className="pointer-events-none absolute left-[3px] h-3 w-3 text-white opacity-0 peer-checked:opacity-100"
            strokeWidth={3}
            aria-hidden="true"
          />
        )}
      </span>
      {(label || hint) && (
        <span className="select-none">
          {label && (
            <label htmlFor={inputId} className="block cursor-pointer text-sm font-medium text-gray-700">
              {label}
            </label>
          )}
          {hint && <span className="block text-xs text-gray-500">{hint}</span>}
        </span>
      )}
    </div>
  )
})

interface SwitchProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type' | 'size'> {
  label?: ReactNode
  hint?: ReactNode
}

export function Switch({ label, hint, className, id, ...rest }: SwitchProps) {
  const generatedId = useId()
  const inputId = id ?? generatedId
  return (
    <div className={cn('flex items-start gap-3', className)}>
      <span className="relative flex h-5 items-center">
        <input
          id={inputId}
          type="checkbox"
          role="switch"
          className="peer h-5 w-9 cursor-pointer appearance-none rounded-full bg-gray-200 transition-colors checked:bg-indigo-600 disabled:cursor-not-allowed disabled:opacity-60"
          {...rest}
        />
        <span className="pointer-events-none absolute left-0.5 h-4 w-4 rounded-full bg-white shadow-sm transition-transform peer-checked:translate-x-4" />
      </span>
      {(label || hint) && (
        <span className="select-none">
          {label && (
            <label htmlFor={inputId} className="block cursor-pointer text-sm font-medium text-gray-700">
              {label}
            </label>
          )}
          {hint && <span className="block text-xs text-gray-500">{hint}</span>}
        </span>
      )}
    </div>
  )
}

interface RadioProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type' | 'size'> {
  label?: ReactNode
  hint?: ReactNode
}

export function Radio({ label, hint, className, id, ...rest }: RadioProps) {
  const generatedId = useId()
  const inputId = id ?? generatedId
  return (
    <div className={cn('flex items-start gap-2.5', className)}>
      <span className="relative flex h-5 items-center">
        <input
          id={inputId}
          type="radio"
          className="peer h-[18px] w-[18px] cursor-pointer appearance-none rounded-full border border-gray-300 bg-white shadow-xs transition-colors checked:border-[6px] checked:border-indigo-600 disabled:cursor-not-allowed disabled:bg-gray-100"
          {...rest}
        />
      </span>
      {(label || hint) && (
        <span className="select-none">
          {label && (
            <label htmlFor={inputId} className="block cursor-pointer text-sm font-medium text-gray-700">
              {label}
            </label>
          )}
          {hint && <span className="block text-xs text-gray-500">{hint}</span>}
        </span>
      )}
    </div>
  )
}

/** Segmented control — mutually exclusive view switches (List / Board / Calendar). */
export function Segmented<T extends string>({
  items,
  value,
  onChange,
  size = 'md',
  className,
}: {
  items: { value: T; label: string; icon?: ReactNode }[]
  value: T
  onChange: (value: T) => void
  size?: 'sm' | 'md'
  className?: string
}) {
  const sizeClasses = size === 'sm' ? 'h-8 px-2.5 text-xs' : 'h-9 px-3 text-sm'
  return (
    <div
      role="tablist"
      className={cn('inline-flex items-center gap-0.5 rounded-lg border border-gray-200 bg-gray-50 p-0.5', className)}
    >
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
              'inline-flex items-center gap-1.5 rounded-md font-medium transition-all duration-150',
              sizeClasses,
              active ? 'bg-white text-gray-900 shadow-xs' : 'text-gray-500 hover:text-gray-700',
            )}
          >
            {item.icon && <span className="[&_svg]:h-4 [&_svg]:w-4">{item.icon}</span>}
            {item.label}
          </button>
        )
      })}
    </div>
  )
}
