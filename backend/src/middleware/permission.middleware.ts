import type { RequestHandler } from 'express'
import type { WorkspaceRole } from '../generated/prisma/enums.js'
import { ApiError } from '../utils/ApiError.js'
import { getWorkspaceContext } from './workspace.middleware.js'

/**
 * Role-based access control for workspace routes.
 *
 * This is a *coarse* gate: it answers "is the caller's workspace role one of
 * the roles allowed to touch this route at all?". Fine-grained rules — such as
 * "an admin may not change another admin" — live in the service layer, where
 * they have access to the target member.
 *
 * It must always run *after* `loadWorkspaceMembership`, which is what makes
 * `req.workspace` trustworthy. Because membership has already been proven,
 * a role mismatch is a genuine permission problem, so the response is `403`
 * (never `404`).
 */
export const requireWorkspaceRole = (...allowedRoles: WorkspaceRole[]): RequestHandler => {
  if (allowedRoles.length === 0) {
    // Fail at wiring time rather than silently allowing everything.
    throw new Error('requireWorkspaceRole() must be called with at least one role')
  }

  const allowed = new Set<WorkspaceRole>(allowedRoles)

  return (req, _res, next) => {
    let role: WorkspaceRole

    try {
      role = getWorkspaceContext(req).role
    } catch (error) {
      next(error)
      return
    }

    if (!allowed.has(role)) {
      next(ApiError.forbidden('You do not have permission to perform this action'))
      return
    }

    next()
  }
}
