import { prisma } from '../../config/database.js'
import { env } from '../../config/env.js'
import type { WorkspaceRole } from '../../generated/prisma/enums.js'
import { buildInvitationUrl, sendWorkspaceInvitationEmail } from '../../services/email.service.js'
import { ApiError } from '../../utils/ApiError.js'
import { generateOpaqueToken, hashToken, invitationExpiresAt } from '../../utils/token.js'
import { rankOf } from '../workspaces/workspace.types.js'
import type {
  AcceptedInvitation,
  CreateInvitationInput,
  InvitationView,
} from './invitation.types.js'

/**
 * Invitation service — the lifecycle of a workspace invitation.
 *
 * Invitations are token-based: the raw token is generated here, mailed to the
 * invitee, and never persisted — only its SHA-256 hash is. Every state change
 * is a compare-and-swap on `status = PENDING`, so an invitation can be acted
 * on exactly once even under concurrent requests.
 */

/** Prisma's unique-constraint violation code. */
const isUniqueConstraintError = (error: unknown): boolean =>
  typeof error === 'object' && error !== null && (error as { code?: string }).code === 'P2002'

// ---------------------------------------------------------------------------
// Create
// ---------------------------------------------------------------------------

/**
 * Invite somebody to a workspace by email.
 *
 * Rules enforced here:
 *  - an inviter may only grant a role strictly below their own, so nobody can
 *    invite their way to a peer or superior;
 *  - existing members cannot be invited;
 *  - only one *pending* invitation per email per workspace may exist.
 */
export const createInvitation = async (params: {
  workspaceId: string
  inviter: { userId: string; role: WorkspaceRole }
  input: CreateInvitationInput
}): Promise<InvitationView> => {
  const { workspaceId, inviter, input } = params

  if (rankOf(input.role) >= rankOf(inviter.role)) {
    throw ApiError.forbidden('You cannot invite someone with a role equal to or higher than your own')
  }

  const workspace = await prisma.workspace.findUnique({
    where: { id: workspaceId },
    select: { id: true, name: true, slug: true },
  })

  if (!workspace) {
    throw ApiError.notFound('Workspace not found')
  }

  const existingMember = await prisma.workspaceMember.findFirst({
    where: { workspaceId, user: { email: input.email } },
    select: { id: true },
  })

  if (existingMember) {
    throw ApiError.conflict('That person is already a member of this workspace')
  }

  const now = new Date()

  // Retire any stale invitations first so their slot is freed, then refuse if a
  // genuinely active one remains.
  await prisma.invitation.updateMany({
    where: { workspaceId, email: input.email, status: 'PENDING', expiresAt: { lte: now } },
    data: { status: 'EXPIRED' },
  })

  const activeInvitation = await prisma.invitation.findFirst({
    where: { workspaceId, email: input.email, status: 'PENDING', expiresAt: { gt: now } },
    select: { id: true },
  })

  if (activeInvitation) {
    throw ApiError.conflict('An active invitation has already been sent to this email address')
  }

  const rawToken = generateOpaqueToken()

  let invitation

  try {
    invitation = await prisma.invitation.create({
      data: {
        workspaceId,
        email: input.email,
        role: input.role,
        tokenHash: hashToken(rawToken),
        invitedById: inviter.userId,
        expiresAt: invitationExpiresAt(now),
      },
    })
  } catch (error) {
    // The partial unique index on (workspaceId, email) WHERE status='PENDING'
    // is the true guard against duplicate live invitations under concurrency.
    if (isUniqueConstraintError(error)) {
      throw ApiError.conflict('An active invitation has already been sent to this email address')
    }

    throw error
  }

  const inviterUser = await prisma.user.findUnique({
    where: { id: inviter.userId },
    select: { fullName: true },
  })

  // The raw token leaves the server only inside the email body.
  await sendWorkspaceInvitationEmail({
    to: input.email,
    inviterName: inviterUser?.fullName ?? 'A teammate',
    workspaceName: workspace.name,
    role: input.role,
    acceptUrl: buildInvitationUrl(rawToken),
    expiresInDays: env.WORKSPACE_INVITATION_EXPIRES_DAYS,
  })

  return {
    id: invitation.id,
    workspaceId: invitation.workspaceId,
    email: invitation.email,
    role: invitation.role,
    status: invitation.status,
    expiresAt: invitation.expiresAt,
    createdAt: invitation.createdAt,
    workspace,
  }
}

// ---------------------------------------------------------------------------
// Read
// ---------------------------------------------------------------------------

/** Pending, unexpired invitations addressed to the given email. */
export const listPendingInvitationsForEmail = async (email: string): Promise<InvitationView[]> => {
  const invitations = await prisma.invitation.findMany({
    where: { email, status: 'PENDING', expiresAt: { gt: new Date() } },
    orderBy: { createdAt: 'desc' },
    include: {
      workspace: { select: { id: true, name: true, slug: true } },
      invitedBy: { select: { id: true, fullName: true, email: true } },
    },
  })

  return invitations.map((invitation) => ({
    id: invitation.id,
    workspaceId: invitation.workspaceId,
    email: invitation.email,
    role: invitation.role,
    status: invitation.status,
    expiresAt: invitation.expiresAt,
    createdAt: invitation.createdAt,
    workspace: invitation.workspace,
    invitedBy: invitation.invitedBy,
  }))
}

// ---------------------------------------------------------------------------
// Shared validation
// ---------------------------------------------------------------------------

interface LoadedInvitation {
  id: string
  workspaceId: string
  email: string
  role: WorkspaceRole
  status: 'PENDING' | 'ACCEPTED' | 'REJECTED' | 'EXPIRED'
  expiresAt: Date
}

/**
 * Load an invitation by raw token and enforce the checks that are common to
 * accept and reject: existence, ownership of the email, and validity.
 */
const loadActionableInvitation = async (token: string, userEmail: string): Promise<LoadedInvitation> => {
  const invitation = await prisma.invitation.findUnique({
    where: { tokenHash: hashToken(token) },
    select: { id: true, workspaceId: true, email: true, role: true, status: true, expiresAt: true },
  })

  if (!invitation) {
    throw ApiError.notFound('Invitation not found or no longer valid')
  }

  if (invitation.email.toLowerCase() !== userEmail.toLowerCase()) {
    throw ApiError.forbidden('This invitation was issued to a different email address')
  }

  if (invitation.status === 'ACCEPTED') {
    throw ApiError.conflict('This invitation has already been accepted')
  }

  if (invitation.status === 'REJECTED') {
    throw ApiError.conflict('This invitation has already been rejected')
  }

  if (invitation.status === 'EXPIRED' || invitation.expiresAt.getTime() <= Date.now()) {
    // Persist the terminal state if it has not been recorded yet.
    if (invitation.status === 'PENDING') {
      await prisma.invitation.update({ where: { id: invitation.id }, data: { status: 'EXPIRED' } })
    }

    throw ApiError.badRequest('This invitation has expired')
  }

  return invitation
}

// ---------------------------------------------------------------------------
// Accept / reject
// ---------------------------------------------------------------------------

/**
 * Accept an invitation: add the caller to the workspace with the invited role
 * and mark the invitation used — all in one transaction.
 */
export const acceptInvitation = async (params: {
  token: string
  userId: string
  userEmail: string
}): Promise<AcceptedInvitation> => {
  const { token, userId, userEmail } = params

  const invitation = await loadActionableInvitation(token, userEmail)

  const workspace = await prisma.workspace.findUnique({
    where: { id: invitation.workspaceId },
    select: { id: true, name: true, slug: true },
  })

  if (!workspace) {
    throw ApiError.notFound('Invitation not found or no longer valid')
  }

  await prisma.$transaction(async (tx) => {
    // Single-use guard: only the request that flips PENDING -> ACCEPTED wins.
    const claimed = await tx.invitation.updateMany({
      where: { id: invitation.id, status: 'PENDING' },
      data: { status: 'ACCEPTED', acceptedAt: new Date() },
    })

    if (claimed.count === 0) {
      throw ApiError.conflict('This invitation has already been processed')
    }

    const existingMembership = await tx.workspaceMember.findUnique({
      where: { userId_workspaceId: { userId, workspaceId: workspace.id } },
      select: { id: true },
    })

    if (!existingMembership) {
      await tx.workspaceMember.create({
        data: { userId, workspaceId: workspace.id, role: invitation.role },
      })
    }
  })

  return { workspace, role: invitation.role }
}

/** Reject an invitation: mark it resolved so it can never be used. */
export const rejectInvitation = async (params: {
  token: string
  userEmail: string
}): Promise<void> => {
  const invitation = await loadActionableInvitation(params.token, params.userEmail)

  const claimed = await prisma.invitation.updateMany({
    where: { id: invitation.id, status: 'PENDING' },
    data: { status: 'REJECTED', rejectedAt: new Date() },
  })

  if (claimed.count === 0) {
    throw ApiError.conflict('This invitation has already been processed')
  }
}
