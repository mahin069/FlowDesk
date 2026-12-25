import { Router } from 'express'
import { requireAuth } from '../../middleware/auth.middleware.js'
import {
  acceptInvitationHandler,
  listInvitationsHandler,
  rejectInvitationHandler,
} from './invitation.controller.js'

/**
 * Invitation routes.
 *
 * Mounted at `{API_PREFIX}/invitations` (default: `/api/v1/invitations`).
 *
 * These endpoints operate on the *authenticated* user's own email address —
 * there is no route that accepts an email from the client, so a user can only
 * ever see or act on invitations addressed to them.
 */
export const invitationRouter = Router()

invitationRouter.use(requireAuth)

invitationRouter.get('/', listInvitationsHandler)
invitationRouter.post('/:token/accept', acceptInvitationHandler)
invitationRouter.post('/:token/reject', rejectInvitationHandler)
