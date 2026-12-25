import { Router } from 'express'
import { requireAuth } from '../../middleware/auth.middleware.js'
import { requireWorkspaceRole } from '../../middleware/permission.middleware.js'
import { loadWorkspaceMembership } from '../../middleware/workspace.middleware.js'
import { createInvitationHandler } from '../invitations/invitation.controller.js'
import {
  createWorkspaceHandler,
  deleteWorkspaceHandler,
  getWorkspaceHandler,
  leaveWorkspaceHandler,
  listMembersHandler,
  listWorkspacesHandler,
  removeMemberHandler,
  switchWorkspaceHandler,
  transferOwnershipHandler,
  updateMemberRoleHandler,
  updateWorkspaceHandler,
} from './workspace.controller.js'

/**
 * Workspace routes.
 *
 * Mounted at `{API_PREFIX}/workspaces` (default: `/api/v1/workspaces`).
 *
 * Every route requires authentication. Routes that name a workspace load the
 * caller's membership first (`loadWorkspaceMembership`) — this is what makes
 * the client-supplied `:workspaceId` safe to use — then apply a coarse role
 * gate (`requireWorkspaceRole`). Fine-grained rules live in the service.
 *
 * `/:workspaceId` routes are declared after the collection routes so a bare
 * `/workspaces` never matches them.
 */
export const workspaceRouter = Router()

workspaceRouter.use(requireAuth)

// --- Collection ----------------------------------------------------------
workspaceRouter.post('/', createWorkspaceHandler)
workspaceRouter.get('/', listWorkspacesHandler)

// --- Workspace-scoped ----------------------------------------------------
workspaceRouter.get('/:workspaceId', loadWorkspaceMembership, getWorkspaceHandler)

workspaceRouter.patch(
  '/:workspaceId',
  loadWorkspaceMembership,
  requireWorkspaceRole('OWNER', 'ADMIN'),
  updateWorkspaceHandler,
)

workspaceRouter.delete(
  '/:workspaceId',
  loadWorkspaceMembership,
  requireWorkspaceRole('OWNER'),
  deleteWorkspaceHandler,
)

workspaceRouter.post('/:workspaceId/switch', loadWorkspaceMembership, switchWorkspaceHandler)

// --- Invitations (creation) ----------------------------------------------
workspaceRouter.post(
  '/:workspaceId/invitations',
  loadWorkspaceMembership,
  requireWorkspaceRole('OWNER', 'ADMIN'),
  createInvitationHandler,
)

// --- Members -------------------------------------------------------------
workspaceRouter.get('/:workspaceId/members', loadWorkspaceMembership, listMembersHandler)

workspaceRouter.patch(
  '/:workspaceId/members/:memberId/role',
  loadWorkspaceMembership,
  requireWorkspaceRole('OWNER', 'ADMIN'),
  updateMemberRoleHandler,
)

workspaceRouter.delete(
  '/:workspaceId/members/:memberId',
  loadWorkspaceMembership,
  requireWorkspaceRole('OWNER', 'ADMIN'),
  removeMemberHandler,
)

workspaceRouter.post('/:workspaceId/leave', loadWorkspaceMembership, leaveWorkspaceHandler)

workspaceRouter.post(
  '/:workspaceId/transfer-ownership',
  loadWorkspaceMembership,
  requireWorkspaceRole('OWNER'),
  transferOwnershipHandler,
)
