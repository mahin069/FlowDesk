import { Suspense, useEffect, useRef } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import { cn } from '@/lib/cn'
import { useMediaQuery } from '@/hooks'
import { useUiStore } from '@/stores/uiStore'
import { Sidebar } from '@/components/layout/Sidebar'
import { TopNav } from '@/components/layout/TopNav'
import { LoadingState } from '@/components/ui/Spinner'

/** Persistent application shell: navy navigation rail, global top bar and content outlet. */
export function DashboardLayout() {
  const location = useLocation()
  const isDesktop = useMediaQuery('(min-width: 1024px)')

  const collapsed = useUiStore((state) => state.sidebarCollapsed)
  const toggleSidebar = useUiStore((state) => state.toggleSidebar)
  const mobileOpen = useUiStore((state) => state.mobileNavOpen)
  const setMobileNavOpen = useUiStore((state) => state.setMobileNavOpen)

  const scrollRef = useRef<HTMLElement>(null)

  // Close the mobile drawer and reset scroll whenever the route changes.
  useEffect(() => {
    setMobileNavOpen(false)
    scrollRef.current?.scrollTo({ top: 0 })
  }, [location.pathname, setMobileNavOpen])

  // Defensively close the drawer once the viewport grows to desktop.
  useEffect(() => {
    if (isDesktop) setMobileNavOpen(false)
  }, [isDesktop, setMobileNavOpen])

  return (
    <div className="flex h-screen overflow-hidden bg-gray-50">
      {/* Desktop rail */}
      <div className="hidden shrink-0 lg:block">
        <Sidebar collapsed={collapsed} />
      </div>

      {/* Mobile drawer */}
      <div
        className={cn('fixed inset-0 z-50 lg:hidden', mobileOpen ? 'pointer-events-auto' : 'pointer-events-none')}
        aria-hidden={!mobileOpen}
      >
        <div
          className={cn(
            'absolute inset-0 bg-navy-950/50 backdrop-blur-[2px] transition-opacity duration-200',
            mobileOpen ? 'opacity-100' : 'opacity-0',
          )}
          onClick={() => setMobileNavOpen(false)}
        />
        <div
          className={cn(
            'absolute inset-y-0 left-0 shadow-2xl transition-transform duration-200',
            mobileOpen ? 'translate-x-0' : '-translate-x-full',
          )}
        >
          <Sidebar collapsed={false} variant="mobile" onNavigate={() => setMobileNavOpen(false)} />
        </div>
      </div>

      {/* Main column */}
      <div className="flex min-w-0 flex-1 flex-col">
        <TopNav
          collapsed={collapsed}
          onToggleCollapsed={toggleSidebar}
          onOpenMobileNav={() => setMobileNavOpen(true)}
        />
        <main ref={scrollRef} className="fd-scroll flex-1 overflow-y-auto">
          <Suspense fallback={<LoadingState fill label="Loading…" />}>
            <Outlet />
          </Suspense>
        </main>
      </div>
    </div>
  )
}
