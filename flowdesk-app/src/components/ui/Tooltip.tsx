import type { ReactNode } from 'react'
import * as TooltipPrimitive from '@radix-ui/react-tooltip'
import { cn } from '@/lib/cn'

export type TooltipSide = 'top' | 'right' | 'bottom' | 'left'

/**
 * Single provider mounted once at the app root so tooltips share open/close timing.
 * Wrap the application with this (see `App.tsx`).
 */
export function TooltipProvider({ children }: { children: ReactNode }) {
  return (
    <TooltipPrimitive.Provider delayDuration={200} skipDelayDuration={300}>
      {children}
    </TooltipPrimitive.Provider>
  )
}

interface TooltipProps {
  /** Tooltip body. Keep it short — a label or one sentence. */
  content: ReactNode
  children: ReactNode
  side?: TooltipSide
  sideOffset?: number
  className?: string
}

/** Radix-powered tooltip with FlowDesk surface styling. Requires `TooltipProvider` above it. */
export function Tooltip({ content, children, side = 'top', sideOffset = 6, className }: TooltipProps) {
  return (
    <TooltipPrimitive.Root>
      <TooltipPrimitive.Trigger asChild>{children}</TooltipPrimitive.Trigger>
      <TooltipPrimitive.Portal>
        <TooltipPrimitive.Content
          side={side}
          sideOffset={sideOffset}
          className={cn(
            'z-50 max-w-xs rounded-md bg-navy-900 px-2.5 py-1.5 text-xs font-medium leading-5 text-white shadow-md',
            'origin-[var(--radix-tooltip-content-transform-origin)] animate-scale-in',
            className,
          )}
        >
          {content}
          <TooltipPrimitive.Arrow className="fill-navy-900" width={11} height={5} />
        </TooltipPrimitive.Content>
      </TooltipPrimitive.Portal>
    </TooltipPrimitive.Root>
  )
}
