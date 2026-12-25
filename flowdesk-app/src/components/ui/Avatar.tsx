import type { ReactNode } from 'react'
import { cn } from '@/lib/cn'
import { presenceMeta, swatch } from '@/lib/swatch'
import { initials } from '@/lib/format'
import type { Presence, Swatch, User } from '@/types'

export type AvatarSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl' | '2xl'

const sizeClasses: Record<AvatarSize, string> = {
  xs: 'h-5 w-5 text-[9px]',
  sm: 'h-6 w-6 text-[10px]',
  md: 'h-8 w-8 text-xs',
  lg: 'h-10 w-10 text-sm',
  xl: 'h-12 w-12 text-base',
  '2xl': 'h-16 w-16 text-xl',
}

const presenceSize: Record<AvatarSize, string> = {
  xs: 'h-1.5 w-1.5',
  sm: 'h-1.5 w-1.5',
  md: 'h-2 w-2',
  lg: 'h-2.5 w-2.5',
  xl: 'h-3 w-3',
  '2xl': 'h-3.5 w-3.5',
}

interface AvatarProps {
  name: string
  size?: AvatarSize
  color?: Swatch
  presence?: Presence
  /** Dark sidebar surfaces need a translucent wash instead of a light tint. */
  onDark?: boolean
  className?: string
  title?: string
}

export function Avatar({
  name,
  size = 'md',
  color = 'navy',
  presence,
  onDark = false,
  className,
  title,
}: AvatarProps) {
  return (
    <span
      className={cn(
        'relative inline-flex shrink-0 select-none items-center justify-center rounded-full font-semibold uppercase',
        sizeClasses[size],
        onDark
          ? 'bg-white/10 text-white ring-1 ring-white/15'
          : swatch[color].avatar,
        className,
      )}
      title={title ?? name}
      aria-label={name}
      role="img"
    >
      {initials(name)}
      {presence && (
        <span
          className={cn(
            'absolute -bottom-px -right-px rounded-full border-2',
            onDark ? 'border-navy-900' : 'border-white',
            presenceSize[size],
            presenceMeta[presence].dot,
          )}
        />
      )}
    </span>
  )
}

interface AvatarGroupProps {
  users: User[]
  size?: AvatarSize
  max?: number
  className?: string
}

export function AvatarGroup({ users, size = 'md', max = 4, className }: AvatarGroupProps) {
  const visible = users.slice(0, max)
  const overflow = users.length - visible.length
  return (
    <span className={cn('inline-flex items-center', className)}>
      {visible.map((user, index) => (
        <Avatar
          key={user.id}
          name={user.name}
          color={user.swatch}
          size={size}
          className={cn('ring-2 ring-white', index > 0 && '-ml-2')}
        />
      ))}
      {overflow > 0 && (
        <span
          className={cn(
            'inline-flex items-center justify-center rounded-full bg-gray-100 font-semibold text-gray-600 ring-2 ring-white',
            sizeClasses[size],
            '-ml-2',
          )}
        >
          +{overflow}
        </span>
      )}
    </span>
  )
}

/** Compact avatar + name + secondary line, used in tables and member rows. */
export function UserCell({
  user,
  secondary,
  size = 'md',
  className,
}: {
  user: User
  secondary?: ReactNode
  size?: AvatarSize
  className?: string
}) {
  return (
    <span className={cn('flex min-w-0 items-center gap-2.5', className)}>
      <Avatar name={user.name} color={user.swatch} size={size} presence={user.presence} />
      <span className="min-w-0">
        <span className="block truncate text-sm font-medium text-gray-900">{user.name}</span>
        {secondary && <span className="block truncate text-xs text-gray-500">{secondary}</span>}
      </span>
    </span>
  )
}
