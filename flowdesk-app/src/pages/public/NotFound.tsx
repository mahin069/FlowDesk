import { Link } from 'react-router-dom'
import { ArrowLeft, Compass } from 'lucide-react'
import { appPaths } from '@/constants/routes'
import { buttonClasses } from '@/components/ui/Button'

export function NotFound() {
  return (
    <div className="flex min-h-[calc(100vh_-_64px)] items-center justify-center px-4 py-16 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-md text-center">
        <div className="mx-auto mb-6 flex h-14 w-14 items-center justify-center rounded-2xl border border-gray-200 bg-white text-indigo-600 shadow-xs">
          <Compass className="h-7 w-7" aria-hidden="true" />
        </div>

        <p className="text-5xl font-semibold tracking-[-0.03em] text-navy-900">404</p>

        <h1 className="mt-4 text-2xl font-semibold tracking-[-0.02em] text-gray-900">
          This page doesn&apos;t exist
        </h1>
        <p className="mt-2 text-sm leading-6 text-gray-500">
          The page you&apos;re looking for may have been moved, renamed, or never existed. Let&apos;s get you back
          on track.
        </p>

        <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <Link to={appPaths.root} className={buttonClasses('primary', 'lg')}>
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to overview
          </Link>
          <Link to={appPaths.projects} className={buttonClasses('secondary', 'lg')}>
            Go to projects
          </Link>
        </div>
      </div>
    </div>
  )
}
