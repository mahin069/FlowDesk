import type { Request, Response } from 'express'
import { getAuthUserId } from '../../middleware/auth.middleware.js'
import { getWorkspaceContext } from '../../middleware/workspace.middleware.js'
import { ApiError } from '../../utils/ApiError.js'
import {
  acceptInvitation,
  createInvitation,
  listPendingInvitationsForEmail,
  rejectInvitation,
} from './invitation.service.js'
import { createInvitationSchema, invitationTokenSchema } from './invitation.validation.js'

/**
 * Invitation controllers.
 *
 * `POST /workspaces/:workspaceId/invitations` is mounted on the workspace
 * router (it is a workspace-scoped action) but lives here, next to the rest of
 * the invitation lifecycle it belongs to.
 */

/** Read the authenticated user's email inside a protected handler. */
const getAuthEmail = (req: Request): string => {
  if (!req.auth) {
    throw ApiError.internal('Authentication context is missing on a protected route')
  }

  return req.auth.email
}

/** `POST /workspaces/:workspaceId/invitations` — invite by email. */
export const createInvitationHandler = async (req: Request, res: Response): Promise<void> => {
  const input = createInvitationSchema.parse(req.body)
  const { id: workspaceId, role } = getWorkspaceContext(req)

  const invitation = await createInvitation({
    workspaceId,
    inviter: { userId: getAuthUserId(req), role },
    input,
  })

  res.status(201).json({
    success: true,
    message: 'Invitation sent successfully',
    data: { invitation },
  })
}

/** `GET /invitations` — pending invitations for the caller's email. */
export const listInvitationsHandler = async (req: Request, res: Response): Promise<void> => {
  const invitations = await listPendingInvitationsForEmail(getAuthEmail(req))

  res.status(200).json({
    success: true,
    data: { invitations },
  })
}

/** `POST /invitations/:token/accept` — join the workspace. */
export const acceptInvitationHandler = async (req: Request, res: Response): Promise<void> => {
  const { token } = invitationTokenSchema.parse(req.params)

  const result = await acceptInvitation({
    token,
    userId: getAuthUserId(req),
    userEmail: getAuthEmail(req),
  })

  res.status(200).json({
    success: true,
    message: 'Invitation accepted successfully',
    data: result,
  })
}

/** `POST /invitations/:token/reject` — decline the invitation. */
export const rejectInvitationHandler = async (req: Request, res: Response): Promise<void> => {
  const { token } = invitationTokenSchema.parse(req.params)

  await rejectInvitation({ token, userEmail: getAuthEmail(req) })

  res.status(200).json({
    success: true,
    message: 'Invitation rejected',
  })
}
