import type { ReactNode } from 'react'
import { Check } from 'lucide-react'
import { Logo } from '@/components/brand/Logo'

export interface AuthBrand {
  /** Small pill shown above the headline. */
  badgeIcon?: ReactNode
  badgeLabel?: string
  title: ReactNode
  subtitle: ReactNode
  /** Bullet list of trust points rendered under the subtitle. */
  points?: string[]
  /** Small print pinned to the bottom of the brand panel. */
  footer?: string
}

interface AuthLayoutProps {
  brand: AuthBrand
  children: ReactNode
}

function BrandPanel({ brand }: { brand: AuthBrand }) {
  return (
    <div className="relative hidden overflow-hidden bg-navy-900 lg:flex lg:w-1/2 lg:flex-col lg:justify-between lg:p-12">
      <div className="fd-grid-bg pointer-events-none absolute inset-0 opacity-[0.13]" aria-hidden="true" />
      <div
        className="pointer-events-none absolute -left-24 -top-24 h-72 w-72 rounded-full bg-indigo-600/25 blur-3xl"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute -bottom-32 -right-16 h-80 w-80 rounded-full bg-accent-500/10 blur-3xl"
        aria-hidden="true"
      />

      <div className="relative">
        <Logo onDark size="lg" />
      </div>

      <div className="relative max-w-md">
        {(brand.badgeLabel || brand.badgeIcon) && (
          <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs font-medium text-indigo-200">
            {brand.badgeIcon}
            {brand.badgeLabel}
          </div>
        )}
        <h2 className="text-4xl leading-tight font-semibold tracking-[-0.02em] text-white">{brand.title}</h2>
        <p className="mt-3 text-md leading-7 text-navy-200">{brand.subtitle}</p>

        {brand.points && brand.points.length > 0 && (
          <ul className="mt-8 space-y-3.5">
            {brand.points.map((point) => (
              <li key={point} className="flex items-start gap-3">
                <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-indigo-500/20 text-indigo-300">
                  <Check className="h-3 w-3" strokeWidth={3} aria-hidden="true" />
                </span>
                <span className="text-sm leading-6 text-navy-100">{point}</span>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="relative text-xs text-navy-300">{brand.footer ?? '© 2026 FlowDesk, Inc.'}</div>
    </div>
  )
}

/** Split authentication shell: navy brand panel on desktop, centered form container on all sizes. */
export function AuthLayout({ brand, children }: AuthLayoutProps) {
  return (
    <div className="flex min-h-screen bg-gray-50">
      <BrandPanel brand={brand} />

      <div className="flex flex-1 flex-col items-center justify-center px-4 py-10 sm:px-8">
        <div className="w-full max-w-sm">
          <div className="mb-8 flex justify-center lg:hidden">
            <Logo size="lg" />
          </div>

          <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm sm:p-8">{children}</div>

          <p className="mt-6 text-center text-xs text-gray-400">
            Everything flows together — FlowDesk © 2026
          </p>
        </div>
      </div>
    </div>
  )
}
