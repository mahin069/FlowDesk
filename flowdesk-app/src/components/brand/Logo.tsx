import { cn } from '@/lib/cn'

interface MarkProps {
  className?: string
  /** Render on a navy tile — used for the app icon / favicon lockup. */
  tile?: boolean
}

/** The FlowDesk geometric flow mark: a dome (the desk), a head node and a connected ribbon. */
export function Mark({ className, tile = false }: MarkProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center justify-center',
        tile ? 'rounded-lg bg-navy-900 p-[18%]' : '',
        className,
      )}
    >
      <svg viewBox="0 0 64 64" className="h-full w-full" aria-hidden="true">
        <defs>
          <linearGradient id="fd-ribbon" x1="19" y1="46" x2="45" y2="53" gradientUnits="userSpaceOnUse">
            <stop stopColor="#3B82F6" />
            <stop offset="1" stopColor="#4F46E5" />
          </linearGradient>
        </defs>
        <circle cx="32" cy="19" r="5" fill={tile ? '#818CF8' : '#4F46E5'} />
        <path
          d="M17 40a15 15 0 0 1 30 0"
          fill="none"
          stroke={tile ? '#818CF8' : '#101828'}
          strokeWidth="6"
          strokeLinecap="round"
        />
        <path
          d="M19 46l13 7 13-7"
          fill="none"
          stroke="url(#fd-ribbon)"
          strokeWidth="5.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="13" cy="46" r="4" fill={tile ? '#60A5FA' : '#3B82F6'} />
        <circle cx="51" cy="46" r="4" fill={tile ? '#60A5FA' : '#2563EB'} />
      </svg>
    </span>
  )
}

interface LogoProps {
  className?: string
  /** Dark surface variant (navy sidebar). */
  onDark?: boolean
  /** Hide the wordmark, show the mark only. */
  markOnly?: boolean
  size?: 'sm' | 'md' | 'lg'
}

const sizeMap = {
  sm: { mark: 'h-6 w-6', text: 'text-[15px]' },
  md: { mark: 'h-7 w-7', text: 'text-[17px]' },
  lg: { mark: 'h-9 w-9', text: 'text-xl' },
}

/** Mark + wordmark lockup. “Flow” inherits the text colour, “Desk” stays indigo. */
export function Logo({ className, onDark = false, markOnly = false, size = 'md' }: LogoProps) {
  const s = sizeMap[size]
  return (
    <span className={cn('inline-flex items-center gap-2', className)}>
      <Mark className={s.mark} tile={onDark} />
      {!markOnly && (
        <span
          className={cn(
            'font-semibold tracking-[-0.02em] leading-none',
            s.text,
            onDark ? 'text-white' : 'text-navy-900',
          )}
        >
          Flow
          <span className={onDark ? 'text-indigo-300' : 'text-indigo-600'}>Desk</span>
        </span>
      )}
    </span>
  )
}
