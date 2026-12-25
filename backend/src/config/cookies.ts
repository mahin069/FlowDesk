import type { CookieOptions, Request, Response } from 'express'
import { env, isProduction } from './env.js'

/**
 * Refresh-token cookie handling.
 *
 * The refresh token is the only credential the browser stores. It is kept in
 * an HttpOnly cookie so JavaScript — and therefore any XSS payload — can never
 * read it. The cookie is *signed* with `COOKIE_SECRET`, which makes tampering
 * detectable without a database round-trip.
 */

export const REFRESH_COOKIE_NAME = 'flowdesk_refresh_token'

/**
 * Scoping the cookie to the auth endpoints means it is not attached to every
 * unrelated API call, shrinking its exposure surface.
 */
const cookiePath = `${env.API_PREFIX}/auth`

/** Lifetime matches the refresh-token record in the database. */
export const refreshCookieMaxAgeMs = env.REFRESH_TOKEN_EXPIRES_DAYS * 24 * 60 * 60 * 1000

const baseCookieOptions: CookieOptions = {
  httpOnly: true,
  // `secure` requires HTTPS; local development runs over plain HTTP.
  secure: isProduction,
  // `lax` keeps the cookie on top-level navigations while blocking cross-site
  // POSTs, which is the right default for a same-site SPA.
  sameSite: 'lax',
  path: cookiePath,
}

/** Attach a signed, HttpOnly refresh-token cookie to the response. */
export const setRefreshCookie = (res: Response, token: string): void => {
  res.cookie(REFRESH_COOKIE_NAME, token, {
    ...baseCookieOptions,
    signed: true,
    maxAge: refreshCookieMaxAgeMs,
  })
}

/**
 * Expire the refresh-token cookie.
 *
 * The options (path, sameSite, secure, httpOnly) must match those used when the
 * cookie was set, otherwise the browser keeps the original. The value is
 * written empty rather than signed — signing an empty string would leave a
 * non-empty cookie behind.
 */
export const clearRefreshCookie = (res: Response): void => {
  res.clearCookie(REFRESH_COOKIE_NAME, { ...baseCookieOptions, signed: false })
}

/**
 * Read the (signature-verified) refresh token from the request.
 * Returns `null` when the cookie is absent or its signature did not validate.
 */
export const getRefreshTokenFromRequest = (req: Request): string | null => {
  const value = (req.signedCookies as Record<string, unknown> | undefined)?.[REFRESH_COOKIE_NAME]

  return typeof value === 'string' && value.length > 0 ? value : null
}
