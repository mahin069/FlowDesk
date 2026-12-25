/**
 * Canonical route paths for the whole application.
 *
 * Every link, redirect and route definition should reference these constants
 * instead of hard-coding path strings, so the URL surface stays consistent.
 */

export const publicPaths = {
  home: '/',
  login: '/login',
  register: '/register',
  forgotPassword: '/forgot-password',
} as const

export const appPaths = {
  root: '/app',
  tasks: '/app/tasks',
  projects: '/app/projects',
  /** Detail route builder — `projectDetail('atlas') === '/app/projects/atlas'`. */
  projectDetail: (projectId: string) => `/app/projects/${projectId}`,
  calendar: '/app/calendar',
  team: '/app/team',
  inbox: '/app/inbox',
  activity: '/app/activity',
  files: '/app/files',
  reports: '/app/reports',
  settings: '/app/settings',
  profile: '/app/profile',
  billing: '/app/billing',
  help: '/app/help',
} as const

/** Prefix that scopes every authenticated screen inside the dashboard layout. */
export const APP_BASE = '/app'
