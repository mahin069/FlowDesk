import axios, { AxiosError } from 'axios'
import { appEnv } from '@/lib/env'

/** Normalised error shape every service rejects with. */
export interface ApiError {
  status: number
  message: string
  details?: unknown
}

/**
 * Configured Axios instance shared by every service module.
 *
 * Interceptors are ready for auth-token injection and error normalisation; no
 * endpoint logic lives here so the backend can be wired up in a later step.
 */
export const apiClient = axios.create({
  baseURL: appEnv.apiBaseUrl,
  timeout: 15_000,
  headers: { 'Content-Type': 'application/json' },
})

apiClient.interceptors.response.use(
  (response) => response,
  (error: AxiosError) => Promise.reject(normalizeApiError(error)),
)

function normalizeApiError(error: AxiosError): ApiError {
  const status = error.response?.status ?? 0
  const data = error.response?.data

  const message =
    (typeof data === 'object' && data !== null && 'message' in data && typeof data.message === 'string'
      ? data.message
      : undefined) ??
    error.message ??
    'Something went wrong. Please try again.'

  return { status, message, details: data }
}
