import type { ReactNode } from 'react'
import { cn } from '@/lib/cn'
import { swatch } from '@/lib/swatch'
import type { Swatch } from '@/types'

type BadgeColor = Swatch | 'gray'
export type BadgeVariant = 'soft' | 'outline' | 'solid'
export type BadgeSize = 'xs' | 'sm' | 'md'

const grayTones = {
  soft: 'bg-gray-100 text-gray-700',
  outline: 'bg-white text-gray-700 border-gray-300',
  solid: 'bg-navy-900 text-white',
}

const sizeClasses: Record<BadgeSize, string> = {
  xs: 'h-5 gap-1 px-1.5 text-2xs',
  sm: 'h-6 gap-1.5 px-2 text-xs',
  md: 'h-7 gap-1.5 px-2.5 text-sm',
}

const dotSize: Record<BadgeSize, string> = { xs: 'h-1 w-1', sm: 'h-1.5 w-1.5', md: 'h-1.5 w-1.5' }

interface BadgeProps {
  children: ReactNode
  color?: BadgeColor
  variant?: BadgeVariant
  size?: BadgeSize
  dot?: boolean
  /** Square corners instead of pill — used for tags and category chips. */
  square?: boolean
  className?: string
}

export function Badge({
  children,
  color = 'gray',
  variant = 'soft',
  size = 'sm',
  dot = false,
  square = false,
  className,
}: BadgeProps) {
  const tone =
    color === 'gray'
      ? grayTones[variant]
      : variant === 'soft'
        ? swatch[color].soft
        : variant === 'outline'
          ? cn('bg-white border', swatch[color].border, swatch[color].text)
          : swatch[color].solid

  return (
    <span
      className={cn(
        'inline-flex items-center whitespace-nowrap font-medium',
        square ? 'rounded-sm' : 'rounded-full',
        sizeClasses[size],
        tone,
        className,
      )}
    >
      {dot && (
        <span
          className={cn(
            'shrink-0 rounded-full',
            dotSize[size],
            variant === 'solid' ? 'bg-current opacity-80' : color === 'gray' ? 'bg-gray-400' : swatch[color].fill,
          )}
        />
      )}
      {children}
    </span>
  )
}
