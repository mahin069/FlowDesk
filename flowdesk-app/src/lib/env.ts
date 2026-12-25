/**
 * Centralised, typed access to build-time environment variables.
 *
 * Never read `import.meta.env` directly elsewhere — import `appEnv` instead so
 * defaults and types stay in one place.
 */
export const appEnv = {
  apiBaseUrl: import.meta.env.VITE_API_BASE_URL ?? '/api',
  appName: import.meta.env.VITE_APP_NAME ?? 'FlowDesk',
  environment: import.meta.env.VITE_APP_ENV ?? import.meta.env.MODE,
  isDev: import.meta.env.DEV,
  isProd: import.meta.env.PROD,
} as const
