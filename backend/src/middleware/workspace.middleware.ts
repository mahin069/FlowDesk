import type { Request, RequestHandler } from 'express'
import { prisma } from '../config/database.js'
import type { WorkspaceRole } from '../generated/prisma/enums.js'
import { ApiError } from '../utils/ApiError.js'
import { getAuthUserId } from './auth.middleware.js'

/**
 * Workspace authorisation middleware — the single place that turns a
 * client-supplied `:workspaceId` into a *trusted* workspace context.
 *
 * Every workspace-scoped route is mounted behind this middleware, so a
 * handler can assume that:
 *
 *   1. the caller is authenticated (`requireAuth` ran first), and
 *   2. the caller really is a member of that workspace, per the database.
 *
 * Non-members receive a `404`, not a `403`: a workspace the caller cannot see
 * must be indistinguishable from one that does not exist, otherwise the API
 * becomes an oracle for probing other tenants' workspace ids.
 */

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

/**
 * Read a single string out of `req.params`.
 *
 * Express types route parameters as `string | string[]`; a route such as
 * `/:workspaceId` never yields an array, but coercing here keeps callers free
 * of casts.
 */
export const getPathParam = (req: Request, name: string): string | undefined => {
  const value = (req.params as Record<string, string | string[] | undefined>)[name]
  return Array.isArray(value) ? value[0] : value
}

/**
 * Resolve the caller's membership of the workspace named in the URL.
 *
 * On success `req.workspace = { id, role }` is populated. On failure the
 * request is rejected with a generic 404.
 */
export const loadWorkspaceMembership: RequestHandler = async (req, _res, next) => {
  try {
    const userId = getAuthUserId(req)
    const workspaceId = getPathParam(req, 'workspaceId')

    // A malformed id can never match a real workspace; reject it as "not
    // found" rather than letting it reach Prisma as a validation error.
    if (!workspaceId || !UUID_PATTERN.test(workspaceId)) {
      throw ApiError.notFound('Workspace not found')
    }

    const membership = await prisma.workspaceMember.findUnique({
      where: { userId_workspaceId: { userId, workspaceId } },
      select: { role: true },
    })

    if (!membership) {
      throw ApiError.notFound('Workspace not found')
    }

    req.workspace = { id: workspaceId, role: membership.role }
    next()
  } catch (error) {
    next(error)
  }
}

/**
 * Read the trusted workspace context inside a protected handler.
 *
 * Throws when the middleware was not applied — a programming error, not a
 * client one — so it fails loudly instead of silently trusting input.
 */
export const getWorkspaceContext = (req: Request): { id: string; role: WorkspaceRole } => {
  if (!req.workspace) {
    throw ApiError.internal('Workspace context is missing on a protected route')
  }

  return req.workspace
}
