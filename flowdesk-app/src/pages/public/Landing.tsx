import { Link } from 'react-router-dom'
import { ArrowRight, CalendarDays, LineChart, ListChecks, Users } from 'lucide-react'
import { Logo } from '@/components/brand/Logo'
import { buttonClasses } from '@/components/ui/Button'
import { appPaths, publicPaths } from '@/constants/routes'

const pillars = [
  {
    icon: ListChecks,
    title: 'Plan the work',
    body: 'Tasks, boards and priorities that stay in sync across every teammate.',
  },
  {
    icon: CalendarDays,
    title: 'See the timeline',
    body: 'Calendars and deadlines that surface what ships next — automatically.',
  },
  {
    icon: Users,
    title: 'Move as a team',
    body: 'Shared workspaces, presence and inbox that keep everyone aligned.',
  },
  {
    icon: LineChart,
    title: 'Know the numbers',
    body: 'Live reporting on throughput, workload and delivery health.',
  },
]

export function Landing() {
  return (
    <div className="flex min-h-screen flex-col bg-gray-50">
      <header className="sticky top-0 z-30 border-b border-gray-200 bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex h-header w-full max-w-6xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Logo size="md" />
          <div className="flex items-center gap-2">
            <Link to={publicPaths.login} className={buttonClasses('ghost', 'md')}>
              Sign in
            </Link>
            <Link to={publicPaths.register} className={buttonClasses('primary', 'md')}>
              Get started
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero */}
        <section className="relative overflow-hidden bg-navy-900">
          <div className="fd-grid-bg pointer-events-none absolute inset-0 opacity-[0.13]" aria-hidden="true" />
          <div
            className="pointer-events-none absolute -left-24 -top-24 h-72 w-72 rounded-full bg-indigo-600/25 blur-3xl"
            aria-hidden="true"
          />
          <div
            className="pointer-events-none absolute -bottom-32 -right-16 h-80 w-80 rounded-full bg-accent-500/10 blur-3xl"
            aria-hidden="true"
          />

          <div className="relative mx-auto w-full max-w-6xl px-4 py-20 sm:px-6 sm:py-28 lg:px-8">
            <div className="max-w-2xl">
              <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs font-medium text-indigo-200">
                Trusted by 12,000+ product teams
              </span>
              <h1 className="mt-6 text-4xl font-semibold leading-tight tracking-[-0.02em] text-white sm:text-5xl">
                Everything flows together.
              </h1>
              <p className="mt-4 max-w-xl text-md leading-7 text-navy-200">
                FlowDesk is the calm workspace for projects, tasks and teams — one source of truth for the way modern
                enterprises ship.
              </p>
              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                <Link to={publicPaths.register} className={buttonClasses('primary', 'xl')}>
                  Start free trial
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <Link to={publicPaths.login} className={buttonClasses('secondary', 'xl')}>
                  Sign in to workspace
                </Link>
              </div>
              <p className="mt-4 text-xs text-navy-300">
                14-day free trial · No credit card required · Cancel anytime
              </p>
            </div>
          </div>
        </section>

        {/* Pillars */}
        <section className="mx-auto w-full max-w-6xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {pillars.map((pillar) => {
              const Icon = pillar.icon
              return (
                <div key={pillar.title} className="rounded-xl border border-gray-200 bg-white p-5 shadow-xs">
                  <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <h2 className="mt-4 text-md font-semibold text-gray-900">{pillar.title}</h2>
                  <p className="mt-1 text-sm leading-6 text-gray-500">{pillar.body}</p>
                </div>
              )
            })}
          </div>

          <div className="mt-12 flex flex-col items-center justify-between gap-4 rounded-2xl border border-gray-200 bg-white p-8 shadow-xs sm:flex-row">
            <div>
              <h2 className="text-xl font-semibold tracking-[-0.02em] text-gray-900">
                Ready to bring your work into flow?
              </h2>
              <p className="mt-1 text-sm text-gray-500">Explore the workspace with the demo environment.</p>
            </div>
            <Link to={appPaths.root} className={buttonClasses('neutral', 'lg')}>
              Open the demo workspace
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </section>
      </main>

      <footer className="border-t border-gray-200 bg-white">
        <div className="mx-auto flex w-full max-w-6xl flex-col items-center justify-between gap-3 px-4 py-6 text-xs text-gray-500 sm:flex-row sm:px-6 lg:px-8">
          <Logo size="sm" />
          <span>© 2026 FlowDesk, Inc. · Everything flows together.</span>
        </div>
      </footer>
    </div>
  )
}
