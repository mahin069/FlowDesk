import { forwardRef, useId, type InputHTMLAttributes, type ReactNode, type TextareaHTMLAttributes } from 'react'
import { cn } from '@/lib/cn'

export type ControlSize = 'sm' | 'md' | 'lg'

const controlHeight: Record<ControlSize, string> = {
  sm: 'h-8 text-sm',
  md: 'h-10 text-base',
  lg: 'h-12 text-md',
}

const labelSize: Record<ControlSize, string> = {
  sm: 'text-xs',
  md: 'text-sm',
  lg: 'text-base',
}

interface FieldShellProps {
  id: string
  label?: ReactNode
  hint?: ReactNode
  error?: ReactNode
  required?: boolean
  size: ControlSize
  children: ReactNode
}

function FieldShell({ id, label, hint, error, required, size, children }: FieldShellProps) {
  return (
    <div className="flex flex-col gap-1.5">
      {label && (
        <label
          htmlFor={id}
          className={cn('flex items-center gap-1 font-medium text-gray-700', labelSize[size])}
        >
          {label}
          {required && <span className="text-danger-500">*</span>}
        </label>
      )}
      {children}
      {error ? (
        <p className="text-xs text-danger-600">{error}</p>
      ) : (
        hint && <p className="text-xs text-gray-500">{hint}</p>
      )}
    </div>
  )
}

const baseControl =
  'w-full rounded-md border bg-white text-gray-900 shadow-xs transition-colors placeholder:text-gray-500 disabled:cursor-not-allowed disabled:border-gray-200 disabled:bg-gray-100 disabled:text-gray-400'

function stateClasses(hasError: boolean) {
  return hasError
    ? 'border-danger-300 focus:border-danger-500 focus:ring-4 focus:ring-danger-100'
    : 'border-gray-300 hover:border-gray-400 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100'
}

export interface TextFieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'size'> {
  label?: ReactNode
  hint?: ReactNode
  error?: ReactNode
  leftIcon?: ReactNode
  rightAddon?: ReactNode
  inputSize?: ControlSize
  containerClassName?: string
}

export const Input = forwardRef<HTMLInputElement, TextFieldProps>(function Input(
  {
    label,
    hint,
    error,
    leftIcon,
    rightAddon,
    inputSize = 'md',
    className,
    containerClassName,
    id,
    required,
    ...rest
  },
  ref,
) {
  const generatedId = useId()
  const inputId = id ?? generatedId
  return (
    <FieldShell
      id={inputId}
      label={label}
      hint={hint}
      error={error}
      required={required}
      size={inputSize}
    >
      <div className={cn('relative', containerClassName)}>
        {leftIcon && (
          <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-400">
            {leftIcon}
          </span>
        )}
        <input
          ref={ref}
          id={inputId}
          required={required}
          aria-invalid={error ? true : undefined}
          className={cn(
            baseControl,
            controlHeight[inputSize],
            stateClasses(Boolean(error)),
            leftIcon ? 'pl-9' : 'px-3',
            rightAddon ? 'pr-20' : 'pr-3',
            className,
          )}
          {...rest}
        />
        {rightAddon && (
          <span className="absolute right-2 top-1/2 -translate-y-1/2">{rightAddon}</span>
        )}
      </div>
    </FieldShell>
  )
})

export interface TextareaFieldProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: ReactNode
  hint?: ReactNode
  error?: ReactNode
}

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaFieldProps>(function Textarea(
  { label, hint, error, className, id, required, rows = 4, ...rest },
  ref,
) {
  const generatedId = useId()
  const textareaId = id ?? generatedId
  return (
    <FieldShell id={textareaId} label={label} hint={hint} error={error} required={required} size="md">
      <textarea
        ref={ref}
        id={textareaId}
        rows={rows}
        className={cn(baseControl, 'resize-y px-3 py-2 text-base leading-6', stateClasses(Boolean(error)), className)}
        {...rest}
      />
    </FieldShell>
  )
})

export interface NativeSelectProps extends Omit<InputHTMLAttributes<HTMLSelectElement>, 'size'> {
  label?: ReactNode
  hint?: ReactNode
  error?: ReactNode
  inputSize?: ControlSize
}

/** Plain native select — used for dense filter bars where a custom menu adds no value. */
export const NativeSelect = forwardRef<HTMLSelectElement, NativeSelectProps>(function NativeSelect(
  { label, hint, error, inputSize = 'md', className, id, children, required, ...rest },
  ref,
) {
  const generatedId = useId()
  const selectId = id ?? generatedId
  return (
    <FieldShell id={selectId} label={label} hint={hint} error={error} required={required} size={inputSize}>
      <div className="relative">
        <select
          ref={ref}
          id={selectId}
          className={cn(
            baseControl,
            controlHeight[inputSize],
            stateClasses(Boolean(error)),
            'cursor-pointer appearance-none pl-3 pr-9 font-medium',
            className,
          )}
          {...rest}
        >
          {children}
        </select>
        <svg
          viewBox="0 0 24 24"
          className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-500"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.9"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <polyline points="6 9 12 15 18 9" />
        </svg>
      </div>
    </FieldShell>
  )
})
