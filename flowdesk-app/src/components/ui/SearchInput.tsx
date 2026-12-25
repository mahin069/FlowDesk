import { useRef, type InputHTMLAttributes, type ReactNode } from 'react'
import { Search, X } from 'lucide-react'
import { cn } from '@/lib/cn'

export type SearchSize = 'sm' | 'md' | 'lg'

const sizeClasses: Record<SearchSize, string> = {
  sm: 'h-8 text-sm pl-8 pr-3',
  md: 'h-10 text-base pl-9 pr-3',
  lg: 'h-12 text-md pl-11 pr-4',
}

const iconPosition: Record<SearchSize, string> = {
  sm: 'left-2.5 h-3.5 w-3.5',
  md: 'left-3 h-4 w-4',
  lg: 'left-3.5 h-[18px] w-[18px]',
}

export interface SearchInputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'size' | 'value' | 'onChange'> {
  value: string
  onValueChange: (value: string) => void
  searchSize?: SearchSize
  shortcut?: string
  onDark?: boolean
  className?: string
}

export function SearchInput({
  value,
  onValueChange,
  searchSize = 'md',
  shortcut,
  onDark = false,
  className,
  placeholder = 'Search…',
  ...rest
}: SearchInputProps) {
  const inputRef = useRef<HTMLInputElement>(null)

  return (
    <div className={cn('relative w-full', className)}>
      <Search
        className={cn(
          'pointer-events-none absolute top-1/2 -translate-y-1/2',
          iconPosition[searchSize],
          onDark ? 'text-white/40' : 'text-gray-400',
        )}
        aria-hidden="true"
      />
      <input
        ref={inputRef}
        type="search"
        value={value}
        placeholder={placeholder}
        onChange={(event) => onValueChange(event.target.value)}
        className={cn(
          'w-full rounded-md border font-normal shadow-xs transition-colors [&::-webkit-search-cancel-button]:hidden',
          sizeClasses[searchSize],
          onDark
            ? 'border-white/10 bg-white/5 text-white placeholder:text-white/40 hover:bg-white/10 focus:border-white/20 focus:bg-white/10'
            : 'border-gray-300 bg-white text-gray-900 placeholder:text-gray-500 hover:border-gray-400 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100',
          className,
        )}
        {...rest}
      />
      {value ? (
        <button
          type="button"
          onClick={() => {
            onValueChange('')
            inputRef.current?.focus()
          }}
          aria-label="Clear search"
          className={cn(
            'absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-0.5 transition-colors',
            onDark ? 'text-white/50 hover:text-white' : 'text-gray-400 hover:text-gray-600',
          )}
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      ) : (
        shortcut && (
          <kbd
            className={cn(
              'pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 rounded border px-1.5 py-0.5 font-sans text-2xs font-medium',
              onDark ? 'border-white/15 text-white/40' : 'border-gray-200 bg-gray-50 text-gray-400',
            )}
          >
            {shortcut}
          </kbd>
        )
      )}
    </div>
  )
}

/** Search field with an optional trailing filter slot — used in list and table toolbars. */
export function SearchToolbar({
  children,
  className,
}: {
  children: ReactNode
  className?: string
}) {
  return (
    <div className={cn('flex flex-wrap items-center gap-2', className)}>{children}</div>
  )
}
