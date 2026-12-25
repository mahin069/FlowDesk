import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from 'react'
import { Loader2 } from 'lucide-react'
import { cn } from '@/lib/cn'

export type ButtonVariant =
  | 'primary'
  | 'neutral'
  | 'secondary'
  | 'soft'
  | 'ghost'
  | 'danger'
  | 'danger-secondary'
  | 'link'

export type ButtonSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl'

const variantClasses: Record<ButtonVariant, string> = {
  primary:
    'bg-indigo-600 text-white shadow-xs hover:bg-indigo-700 active:bg-indigo-800 disabled:bg-gray-100 disabled:text-gray-400 disabled:shadow-none',
  neutral:
    'bg-navy-900 text-white shadow-xs hover:bg-navy-800 active:bg-navy-700 disabled:bg-gray-100 disabled:text-gray-400 disabled:shadow-none',
  secondary:
    'bg-white text-gray-700 border border-gray-300 shadow-xs hover:bg-gray-50 active:bg-gray-100 disabled:bg-white disabled:text-gray-400 disabled:border-gray-200 disabled:shadow-none',
  soft:
    'bg-indigo-50 text-indigo-700 hover:bg-indigo-100 active:bg-indigo-200 disabled:bg-gray-100 disabled:text-gray-400',
  ghost:
    'bg-transparent text-gray-700 hover:bg-gray-100 active:bg-gray-200 disabled:bg-transparent disabled:text-gray-400',
  danger:
    'bg-danger-600 text-white shadow-xs hover:bg-danger-700 active:bg-danger-800 disabled:bg-gray-100 disabled:text-gray-400 disabled:shadow-none',
  'danger-secondary':
    'bg-white text-danger-700 border border-danger-200 shadow-xs hover:bg-danger-50 hover:border-danger-300 active:bg-danger-100 disabled:bg-white disabled:text-gray-400 disabled:border-gray-200',
  link: 'bg-transparent text-indigo-600 underline-offset-4 hover:text-indigo-700 hover:underline active:text-indigo-800 p-0 h-auto shadow-none disabled:text-gray-400',
}

const sizeClasses: Record<ButtonSize, string> = {
  xs: 'h-7 px-2.5 text-xs gap-1.5 rounded-md',
  sm: 'h-8 px-3 text-sm gap-1.5 rounded-md',
  md: 'h-9 px-3.5 text-base gap-2 rounded-md',
  lg: 'h-10 px-4 text-base gap-2 rounded-lg',
  xl: 'h-12 px-5 text-lg gap-2.5 rounded-xl',
}

const iconOnlySizeClasses: Record<ButtonSize, string> = {
  xs: 'h-7 w-7 rounded-md',
  sm: 'h-8 w-8 rounded-md',
  md: 'h-9 w-9 rounded-md',
  lg: 'h-10 w-10 rounded-lg',
  xl: 'h-12 w-12 rounded-xl',
}

const iconSize: Record<ButtonSize, number> = { xs: 16, sm: 16, md: 18, lg: 18, xl: 20 }

export function buttonClasses(
  variant: ButtonVariant = 'primary',
  size: ButtonSize = 'md',
  iconOnly = false,
  className?: string,
): string {
  return cn(
    'inline-flex select-none items-center justify-center whitespace-nowrap font-medium transition-colors duration-150 disabled:cursor-not-allowed disabled:pointer-events-none',
    variant !== 'link' && sizeClasses[size],
    iconOnly && variant !== 'link' && cn('px-0', iconOnlySizeClasses[size]),
    variantClasses[variant],
    className,
  )
}

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant
  size?: ButtonSize
  iconOnly?: boolean
  loading?: boolean
  fullWidth?: boolean
  leftIcon?: ReactNode
  rightIcon?: ReactNode
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  {
    variant = 'primary',
    size = 'md',
    iconOnly = false,
    loading = false,
    fullWidth = false,
    leftIcon,
    rightIcon,
    className,
    children,
    disabled,
    type = 'button',
    ...rest
  },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      disabled={disabled || loading}
      className={buttonClasses(variant, size, iconOnly, cn(fullWidth && 'w-full', className))}
      {...rest}
    >
      {loading ? (
        <Loader2 size={iconSize[size]} className="animate-spin" aria-hidden="true" />
      ) : (
        leftIcon
      )}
      {children}
      {!loading && rightIcon}
    </button>
  )
})

export interface IconButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children'> {
  'aria-label': string
  icon: ReactNode
  variant?: ButtonVariant
  size?: ButtonSize
  active?: boolean
}

export const IconButton = forwardRef<HTMLButtonElement, IconButtonProps>(function IconButton(
  { icon, variant = 'ghost', size = 'md', active = false, className, ...rest },
  ref,
) {
  return (
    <button
      ref={ref}
      type="button"
      className={buttonClasses(
        variant,
        size,
        true,
        cn(active && 'bg-gray-100 text-gray-900', className),
      )}
      {...rest}
    >
      {icon}
    </button>
  )
})
