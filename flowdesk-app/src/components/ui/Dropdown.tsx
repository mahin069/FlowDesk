import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { Check } from 'lucide-react'
import { cn } from '@/lib/cn'

const DropdownContext = createContext<{ close: () => void }>({ close: () => undefined })

export function useDropdown() {
  return useContext(DropdownContext)
}

export type MenuAlign = 'start' | 'end'

interface DropdownProps {
  trigger: (state: { open: boolean; toggle: () => void }) => ReactNode
  children: ReactNode
  align?: MenuAlign
  className?: string
  menuClassName?: string
  /** Tailwind min-width class for the panel. */
  widthClass?: string
}

export function Dropdown({
  trigger,
  children,
  align = 'end',
  className,
  menuClassName,
  widthClass = 'min-w-[220px]',
}: DropdownProps) {
  const [open, setOpen] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return undefined
    function handlePointerDown(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false)
      }
    }
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') setOpen(false)
    }
    document.addEventListener('mousedown', handlePointerDown)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('mousedown', handlePointerDown)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [open])

  return (
    <div ref={containerRef} className={cn('relative', className)}>
      {trigger({ open, toggle: () => setOpen((value) => !value) })}
      {open && (
        <DropdownContext.Provider value={{ close: () => setOpen(false) }}>
          <div
            role="menu"
            className={cn(
              'absolute z-40 mt-1.5 animate-scale-in rounded-xl border border-gray-200 bg-white p-1 shadow-lg',
              align === 'end' ? 'right-0' : 'left-0',
              widthClass,
              menuClassName,
            )}
          >
            {children}
          </div>
        </DropdownContext.Provider>
      )}
    </div>
  )
}

interface MenuItemProps {
  children: ReactNode
  icon?: ReactNode
  shortcut?: string
  danger?: boolean
  selected?: boolean
  disabled?: boolean
  onClick?: () => void
  className?: string
}

export function MenuItem({
  children,
  icon,
  shortcut,
  danger = false,
  selected = false,
  disabled = false,
  onClick,
  className,
}: MenuItemProps) {
  const { close } = useDropdown()
  return (
    <button
      type="button"
      role="menuitem"
      disabled={disabled}
      onClick={() => {
        onClick?.()
        close()
      }}
      className={cn(
        'flex w-full items-center gap-2.5 rounded-md px-2.5 py-2 text-left text-sm font-medium transition-colors',
        danger
          ? 'text-danger-600 hover:bg-danger-50'
          : 'text-gray-700 hover:bg-gray-50 hover:text-gray-900',
        selected && !danger && 'bg-indigo-50 text-indigo-700 hover:bg-indigo-50',
        'disabled:cursor-not-allowed disabled:text-gray-400 disabled:hover:bg-transparent',
        className,
      )}
    >
      {icon && (
        <span className={cn('shrink-0 [&_svg]:h-4 [&_svg]:w-4', danger ? 'text-danger-500' : 'text-gray-400')}>
          {icon}
        </span>
      )}
      <span className="flex-1 truncate">{children}</span>
      {shortcut && (
        <kbd className="shrink-0 font-sans text-2xs font-medium text-gray-400">{shortcut}</kbd>
      )}
      {selected && <Check className="h-4 w-4 shrink-0 text-indigo-600" aria-hidden="true" />}
    </button>
  )
}

export function MenuLabel({ children }: { children: ReactNode }) {
  return <div className="px-2.5 pb-1 pt-2 text-2xs font-semibold uppercase tracking-wider text-gray-400">{children}</div>
}

export function MenuSeparator() {
  return <div className="my-1 h-px bg-gray-200" role="separator" />
}
