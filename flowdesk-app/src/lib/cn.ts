import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

/**
 * Compose className strings and resolve conflicting Tailwind utilities.
 *
 * The last value wins for conflicting utilities, so component defaults can be
 * safely overridden by callers — the shadcn/ui `cn` convention.
 */
export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs))
}
