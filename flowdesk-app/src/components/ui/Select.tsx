import type { ReactNode } from 'react'
import { Check, ChevronDown } from 'lucide-react'
import { cn } from '@/lib/cn'
import { Dropdown } from './Dropdown'

export interface SelectOption {
  value: string
  label: string
  hint?: string
  icon?: ReactNode
}

export type SelectSize = 'sm' | 'md' | 'lg'

const triggerSize: Record<SelectSize, string> = {
  sm: 'h-8 text-sm px-2.5',
  md: 'h-10 text-base px-3',
  lg: 'h-12 text-md px-3.5',
}

interface SelectProps {
  value: string
  onChange: (value: string) => void
  options: SelectOption[]
  label?: ReactNode
  placeholder?: string
  size?: SelectSize
  leadingIcon?: ReactNode
  align?: 'start' | 'end'
  className?: string
  menuWidthClass?: string
  'aria-label'?: string
}

/** Accessible custom select built on the shared Dropdown primitive. */
export function Select({
  value,
  onChange,
  options,
  label,
  placeholder = 'Select…',
  size = 'md',
  leadingIcon,
  align = 'start',
  className,
  menuWidthClass = 'min-w-[220px]',
  'aria-label': ariaLabel,
}: SelectProps) {
  const selected = options.find((option) => option.value === value)

  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      {label && <span className="text-sm font-medium text-gray-700">{label}</span>}
      <Dropdown
        align={align}
        widthClass={menuWidthClass}
        trigger={({ open, toggle }) => (
          <button
            type="button"
            onClick={toggle}
            aria-haspopup="listbox"
            aria-expanded={open}
            aria-label={ariaLabel}
            className={cn(
              'flex w-full items-center gap-2 rounded-md border bg-white font-medium shadow-xs transition-colors',
              triggerSize[size],
              open
                ? 'border-indigo-500 ring-4 ring-indigo-100'
                : 'border-gray-300 hover:border-gray-400 hover:bg-gray-50',
              'text-gray-700',
            )}
          >
            {leadingIcon && <span className="shrink-0 text-gray-400 [&_svg]:h-4 [&_svg]:w-4">{leadingIcon}</span>}
            <span className={cn('flex-1 truncate text-left', !selected && 'text-gray-500')}>
              {selected ? selected.label : placeholder}
            </span>
            <ChevronDown
              className={cn('h-4 w-4 shrink-0 text-gray-500 transition-transform duration-150', open && 'rotate-180')}
              aria-hidden="true"
            />
          </button>
        )}
      >
        <div role="listbox" className="max-h-72 overflow-y-auto fd-scroll">
          {options.map((option) => {
            const isSelected = option.value === value
            return (
              <button
                key={option.value}
                type="button"
                role="option"
                aria-selected={isSelected}
                onClick={() => onChange(option.value)}
                className={cn(
                  'flex w-full items-center gap-2.5 rounded-md px-2.5 py-2 text-left text-sm font-medium transition-colors',
                  isSelected ? 'bg-indigo-50 text-indigo-700' : 'text-gray-700 hover:bg-gray-50',
                )}
              >
                {option.icon && (
                  <span className="shrink-0 text-gray-400 [&_svg]:h-4 [&_svg]:w-4">{option.icon}</span>
                )}
                <span className="flex-1 truncate">
                  {option.label}
                  {option.hint && <span className="ml-2 text-xs font-normal text-gray-400">{option.hint}</span>}
                </span>
                {isSelected && <Check className="h-4 w-4 shrink-0 text-indigo-600" aria-hidden="true" />}
              </button>
            )
          })}
        </div>
      </Dropdown>
    </div>
  )
}

/** Compact pill filter used in toolbars (status, priority, assignee). */
export function FilterChip({
  label,
  value,
  options,
  onChange,
  icon,
}: {
  label: string
  value: string
  options: SelectOption[]
  onChange: (value: string) => void
  icon?: ReactNode
}) {
  const selected = options.find((option) => option.value === value)
  const isActive = value !== options[0]?.value

  return (
    <Dropdown
      align="start"
      widthClass="min-w-[200px]"
      trigger={({ open, toggle }) => (
        <button
          type="button"
          onClick={toggle}
          aria-expanded={open}
          className={cn(
            'inline-flex h-9 items-center gap-1.5 rounded-md border px-3 text-sm font-medium shadow-xs transition-colors',
            isActive
              ? 'border-indigo-200 bg-indigo-50 text-indigo-700'
              : 'border-gray-300 bg-white text-gray-700 hover:bg-gray-50',
            open && 'border-indigo-400 ring-4 ring-indigo-100',
          )}
        >
          {icon && <span className="[&_svg]:h-4 [&_svg]:w-4">{icon}</span>}
          <span className="text-gray-500">{label}</span>
          <span className="font-semibold">{selected?.label ?? 'All'}</span>
          <ChevronDown className={cn('h-3.5 w-3.5 transition-transform', open && 'rotate-180')} aria-hidden="true" />
        </button>
      )}
    >
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          onClick={() => onChange(option.value)}
          className={cn(
            'flex w-full items-center gap-2.5 rounded-md px-2.5 py-2 text-left text-sm font-medium transition-colors',
            option.value === value ? 'bg-indigo-50 text-indigo-700' : 'text-gray-700 hover:bg-gray-50',
          )}
        >
          <span className="flex-1 truncate">{option.label}</span>
          {option.value === value && <Check className="h-4 w-4 text-indigo-600" aria-hidden="true" />}
        </button>
      ))}
    </Dropdown>
  )
}
