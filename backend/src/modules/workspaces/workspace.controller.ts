import type { Request, Response } from 'express'
import { getAuthUserId } from '../../middleware/auth.middleware.js'
import { getPathParam, getWorkspaceContext } from '../../middleware/workspace.middleware.js'
import { ApiError } from '../../utils/ApiError.js'
import {
  createWorkspace,
  deleteWorkspace,
  getWorkspaceDetail,
  leaveWorkspace,
  listWorkspaceMembers,
  listUserWorkspaces,
  removeMember,
  transferOwnership,
  updateMemberRole,
  updateWorkspace,
} from './workspace.service.js'
import {
  createWorkspaceSchema,
  deleteWorkspaceSchema,
  transferOwnershipSchema,
  updateMemberRoleSchema,
  updateWorkspaceSchema,
} from './workspace.validation.js'

/**
 * Workspace controllers.
 *
 * Controllers are the HTTP boundary: they validate the body, call a service,
 * translate the result into a JSON envelope, and nothing else. Errors are
 * thrown, never caught — the centralised error handler formats them.
 *
 * Where a handler needs the caller's role, it reads the *trusted*
 * `req.workspace` context that `loadWorkspaceMembership` populated.
 */

/** Read the `:memberId` route parameter, failing as "not found" when absent. */
const requireMemberId = (req: Request): string => {
  const memberId = getPathParam(req, 'memberId')

  if (!memberId) {
    throw ApiError.notFound('Workspace member not found')
  }

  return memberId
}

// ---------------------------------------------------------------------------
// Workspaces
// ---------------------------------------------------------------------------

/** `POST /workspaces` — create a workspace; the caller becomes its OWNER. */
export const createWorkspaceHandler = async (req: Request, res: Response): Promise<void> => {
  const input = createWorkspaceSchema.parse(req.body)
  const workspace = await createWorkspace(getAuthUserId(req), input)

  res.status(201).json({
    success: true,
    message: 'Workspace created successfully',
    data: { workspace },
  })
}

/** `GET /workspaces` — every workspace the caller belongs to. */
export const listWorkspacesHandler = async (req: Request, res: Response): Promise<void> => {
  const workspaces = await listUserWorkspaces(getAuthUserId(req))

  res.status(200).json({
    success: true,
    data: { workspaces },
  })
}

/** `GET /workspaces/:workspaceId` — detail, visible to members only. */
export const getWorkspaceHandler = async (req: Request, res: Response): Promise<void> => {
  const { id, role } = getWorkspaceContext(req)
  const workspace = await getWorkspaceDetail(id, role)

  res.status(200).json({
    success: true,
    data: { workspace },
  })
}

/** `PATCH /workspaces/:workspaceId` — update name/description/logo. */
export const updateWorkspaceHandler = async (req: Request, res: Response): Promise<void> => {
  const input = updateWorkspaceSchema.parse(req.body)
  const { id, role } = getWorkspaceContext(req)
  const workspace = await updateWorkspace(id, role, input)

  res.status(200).json({
    success: true,
    message: 'Workspace updated successfully',
    data: { workspace },
  })
}

/** `DELETE /workspaces/:workspaceId` — owner-only, explicitly confirmed. */
export const deleteWorkspaceHandler = async (req: Request, res: Response): Promise<void> => {
  // Throws a 400 unless the body contains `{ "confirm": true }`.
  deleteWorkspaceSchema.parse(req.body)

  const { id } = getWorkspaceContext(req)
  await deleteWorkspace(id)

  res.status(200).json({
    success: true,
    message: 'Workspace deleted successfully',
  })
}

/**
 * `POST /workspaces/:workspaceId/switch` — resolve a workspace the caller
 * wants to work in.
 *
 * Switching is stateless on the server: the endpoint proves membership and
 * returns the workspace plus the caller's role, and every subsequent
 * workspace-scoped request carries the id in its path, where it is
 * re-authorised from scratch. A stored "current workspace" would be a cached
 * permission decision, which is exactly what this API refuses to trust.
 */
export const switchWorkspaceHandler = async (req: Request, res: Response): Promise<void> => {
  const { id, role } = getWorkspaceContext(req)
  const workspace = await getWorkspaceDetail(id, role)

  res.status(200).json({
    success: true,
    message: 'Workspace switched successfully',
    data: { workspace },
  })
}

// ---------------------------------------------------------------------------
// Members
// ---------------------------------------------------------------------------

/** `GET /workspaces/:workspaceId/members` — list members and their roles. */
export const listMembersHandler = async (req: Request, res: Response): Promise<void> => {
  const { id } = getWorkspaceContext(req)
  const members = await listWorkspaceMembers(id)

  res.status(200).json({
    success: true,
    data: { members },
  })
}

/** `PATCH /workspaces/:workspaceId/members/:memberId/role` — change a role. */
export const updateMemberRoleHandler = async (req: Request, res: Response): Promise<void> => {
  const input = updateMemberRoleSchema.parse(req.body)
  const { id: workspaceId, role } = getWorkspaceContext(req)
  const member = await updateMemberRole(
    workspaceId,
    { userId: getAuthUserId(req), role },
    requireMemberId(req),
    input,
  )

  res.status(200).json({
    success: true,
    message: 'Member role updated successfully',
    data: { member },
  })
}

/** `DELETE /workspaces/:workspaceId/members/:memberId` — remove a member. */
export const removeMemberHandler = async (req: Request, res: Response): Promise<void> => {
  const { id: workspaceId, role } = getWorkspaceContext(req)
  await removeMember(workspaceId, { userId: getAuthUserId(req), role }, requireMemberId(req))

  res.status(200).json({
    success: true,
    message: 'Member removed successfully',
  })
}

/** `POST /workspaces/:workspaceId/leave` — leave a workspace. */
export const leaveWorkspaceHandler = async (req: Request, res: Response): Promise<void> => {
  const { id } = getWorkspaceContext(req)
  await leaveWorkspace(id, getAuthUserId(req))

  res.status(200).json({
    success: true,
    message: 'You have left the workspace',
  })
}

/** `POST /workspaces/:workspaceId/transfer-ownership` — hand over ownership. */
export const transferOwnershipHandler = async (req: Request, res: Response): Promise<void> => {
  const input = transferOwnershipSchema.parse(req.body)
  const { id } = getWorkspaceContext(req)
  const workspace = await transferOwnership(id, getAuthUserId(req), input.newOwnerId)

  res.status(200).json({
    success: true,
    message: 'Workspace ownership transferred successfully',
    data: { workspace },
  })
}
