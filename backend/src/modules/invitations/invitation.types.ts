import type { z } from 'zod'
import type { InvitationStatus, WorkspaceRole } from '../../generated/prisma/enums.js'
import type { createInvitationSchema, invitationTokenSchema } from './invitation.validation.js'

/** Types for the invitations module. */

export type CreateInvitationInput = z.infer<typeof createInvitationSchema>
export type InvitationTokenInput = z.infer<typeof invitationTokenSchema>

/** Minimal workspace projection embedded in invitation responses. */
export interface InvitationWorkspaceView {
  id: string
  name: string
  slug: string
}

/**
 * An invitation as returned to a client.
 *
 * Note the absence of `tokenHash` — and of the raw token, which only ever
 * travels inside the invitation email.
 */
export interface InvitationView {
  id: string
  workspaceId: string
  email: string
  role: WorkspaceRole
  status: InvitationStatus
  expiresAt: Date
  createdAt: Date
  workspace?: InvitationWorkspaceView
  invitedBy?: { id: string; fullName: string; email: string } | null
}

/** Result of accepting an invitation. */
export interface AcceptedInvitation {
  workspace: InvitationWorkspaceView
  role: WorkspaceRole
}
