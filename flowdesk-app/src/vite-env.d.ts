/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Base URL for the FlowDesk API (falls back to `/api`). */
  readonly VITE_API_BASE_URL?: string
  /** Product name shown in the UI shell. */
  readonly VITE_APP_NAME?: string
  /** Environment label — `development` | `staging` | `production`. */
  readonly VITE_APP_ENV?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
