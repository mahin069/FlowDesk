import type { LucideIcon } from 'lucide-react'
import {
  Activity,
  BarChart3,
  CalendarDays,
  Files,
  Inbox,
  LayoutDashboard,
  LifeBuoy,
  ListChecks,
  Settings2,
  SquareKanban,
  Users,
} from 'lucide-react'
import { APP_BASE, appPaths } from '@/constants/routes'

export interface NavItem {
  label: string
  to: string
  icon: LucideIcon
  /** Match nested routes (e.g. /projects/:id) as active. */
  match?: string
  /** Small count bubble shown on the right of the row. */
  badge?: string
  /** Nested child rows rendered under the parent when active. */
  children?: { label: string; to: string }[]
}

export interface NavGroup {
  label?: string
  items: NavItem[]
}

/** Primary workspace navigation — the single source used by the sidebar and command palette. */
export const primaryNav: NavGroup[] = [
  {
    items: [
      { label: 'Overview', to: appPaths.root, icon: LayoutDashboard },
      { label: 'My Tasks', to: appPaths.tasks, icon: ListChecks, badge: '6' },
      { label: 'Projects', to: appPaths.projects, icon: SquareKanban, match: appPaths.projects },
      { label: 'Calendar', to: appPaths.calendar, icon: CalendarDays },
    ],
  },
  {
    label: 'Workspace',
    items: [
      { label: 'Team Members', to: appPaths.team, icon: Users, badge: '8' },
      { label: 'Inbox', to: appPaths.inbox, icon: Inbox, badge: '4' },
      { label: 'Activity', to: appPaths.activity, icon: Activity },
      { label: 'Files', to: appPaths.files, icon: Files },
      { label: 'Reports & Analytics', to: appPaths.reports, icon: BarChart3 },
    ],
  },
]

export const settingsNav: NavItem = {
  label: 'Workspace Settings',
  to: appPaths.settings,
  icon: Settings2,
}

export const secondaryNav: NavItem[] = [
  { label: 'Help & Support', to: appPaths.help, icon: LifeBuoy },
]

export interface Crumb {
  label: string
  to?: string
}

const segmentLabels: Record<string, string> = {
  app: 'Workspace',
  tasks: 'My Tasks',
  projects: 'Projects',
  calendar: 'Calendar',
  team: 'Team Members',
  inbox: 'Inbox',
  activity: 'Activity',
  files: 'Files',
  reports: 'Reports & Analytics',
  settings: 'Workspace Settings',
  profile: 'Profile',
  billing: 'Subscription & Billing',
  help: 'Help & Support',
}

/** Resolve breadcrumb trail + page title for a given pathname. */
export function resolveCrumbs(pathname: string): Crumb[] {
  const clean = pathname.split('?')[0]
  if (clean === appPaths.root || clean === `${appPaths.root}/`) {
    return [{ label: 'Overview' }]
  }

  const segments = clean.split('/').filter(Boolean)
  return segments.map((segment, index) => {
    const to = `/${segments.slice(0, index + 1).join('/')}`
    return {
      label: segmentLabels[segment] ?? prettify(segment),
      to: index < segments.length - 1 ? to : undefined,
    }
  })
}

function prettify(value: string): string {
  return value.replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())
}

/** True when the given pathname lives inside the authenticated application shell. */
export function isAppPath(pathname: string): boolean {
  return pathname === APP_BASE || pathname.startsWith(`${APP_BASE}/`)
}
