import { z } from 'zod'
import { assignableWorkspaceRole } from '../workspaces/workspace.validation.js'

/**
 * Request schemas for the invitations module.
 *
 * The set of assignable roles is imported from the workspaces module so the
 * two cannot drift: `OWNER` is not assignable anywhere, which is what keeps a
 * workspace to a single owner.
 */

/** Email: trimmed, lower-cased, and syntactically valid. */
const emailSchema = z.string().trim().toLowerCase().email('A valid email address is required')

export const createInvitationSchema = z.object({
  email: emailSchema,
  role: assignableWorkspaceRole.default('MEMBER'),
})

/** Accept / reject carry the opaque token in the path. */
export const invitationTokenSchema = z.object({
  token: z
    .string()
    .trim()
    .min(16, 'Invalid invitation token')
    .max(512, 'Invalid invitation token'),
})
