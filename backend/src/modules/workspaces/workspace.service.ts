import { randomBytes } from 'node:crypto'
import { prisma } from '../../config/database.js'
import { WorkspaceRole } from '../../generated/prisma/enums.js'
import { ApiError } from '../../utils/ApiError.js'
import type {
  CreateWorkspaceInput,
  UpdateMemberRoleInput,
  UpdateWorkspaceInput,
  WorkspaceDetail,
  WorkspaceMemberView,
  WorkspaceSummary,
} from './workspace.types.js'
import { rankOf } from './workspace.types.js'

/**
 * Workspace service — tenancy, membership and the authorisation rules that
 * govern them.
 *
 * Controllers stay thin: they validate input, call these functions and shape
 * the HTTP response. Nothing here trusts a role or an id supplied by the
 * client; every decision is derived from rows the middleware already loaded
 * from the database.
 */

/** Prisma's unique-constraint violation code. */
const isUniqueConstraintError = (error: unknown): boolean =>
  typeof error === 'object' && error !== null && (error as { code?: string }).code === 'P2002'

/** How many times a slug collision is retried before giving up. */
const MAX_SLUG_ATTEMPTS = 5

/** Turn a human name into a URL-safe slug fragment. */
const slugify = (value: string): string =>
  value
    .normalize('NFKD')
    // Strip diacritics so "Résumé" becomes "resume".
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 120)

/** Short random suffix used to disambiguate colliding slugs. */
const randomSlugSuffix = (): string => randomBytes(3).toString('hex')

interface MemberWithUser {
  id: string
  userId: string
  role: WorkspaceRole
  joinedAt: Date
  user: { id: string; fullName: string; email: string; avatar: string | null }
}

const toMemberView = (member: MemberWithUser): WorkspaceMemberView => ({
  id: member.id,
  userId: member.userId,
  fullName: member.user.fullName,
  email: member.user.email,
  avatar: member.user.avatar,
  role: member.role,
  joinedAt: member.joinedAt,
})

// ---------------------------------------------------------------------------
// Creation & listing
// ---------------------------------------------------------------------------

/**
 * Create a workspace and make the caller its owner.
 *
 * The workspace row and the owner membership are written in a single
 * transaction, so a workspace can never exist without an owner.
 */
export const createWorkspace = async (
  userId: string,
  input: CreateWorkspaceInput,
): Promise<WorkspaceSummary> => {
  const baseSlug = slugify(input.name) || 'workspace'

  for (let attempt = 0; attempt < MAX_SLUG_ATTEMPTS; attempt += 1) {
    const slug = attempt === 0 ? baseSlug : `${baseSlug}-${randomSlugSuffix()}`

    try {
      const workspace = await prisma.$transaction(async (tx) => {
        const created = await tx.workspace.create({
          data: {
            name: input.name,
            slug,
            description: input.description ?? null,
            logo: input.logo ?? null,
            ownerId: userId,
          },
        })

        await tx.workspaceMember.create({
          data: { userId, workspaceId: created.id, role: WorkspaceRole.OWNER },
        })

        return created
      })

      return {
        id: workspace.id,
        name: workspace.name,
        slug: workspace.slug,
        description: workspace.description,
        logo: workspace.logo,
        role: WorkspaceRole.OWNER,
        memberCount: 1,
        createdAt: workspace.createdAt,
        updatedAt: workspace.updatedAt,
      }
    } catch (error) {
      // Two requests can pass the uniqueness check at the same time; the
      // unique index on `slug` is the real guard, so retry with a suffix.
      if (isUniqueConstraintError(error)) {
        continue
      }

      throw error
    }
  }

  throw ApiError.internal('Could not allocate a unique workspace slug')
}

/**
 * List every workspace the caller belongs to — and only those. The join runs
 * through `WorkspaceMember`, so membership is the sole source of visibility.
 */
export const listUserWorkspaces = async (userId: string): Promise<WorkspaceSummary[]> => {
  const memberships = await prisma.workspaceMember.findMany({
    where: { userId },
    orderBy: { joinedAt: 'asc' },
    include: {
      workspace: { include: { _count: { select: { members: true } } } },
    },
  })

  return memberships.map((membership) => ({
    id: membership.workspace.id,
    name: membership.workspace.name,
    slug: membership.workspace.slug,
    description: membership.workspace.description,
    logo: membership.workspace.logo,
    role: membership.role,
    memberCount: membership.workspace._count.members,
    createdAt: membership.workspace.createdAt,
    updatedAt: membership.workspace.updatedAt,
  }))
}

/** Full detail for a single workspace, including its members and owner. */
export const getWorkspaceDetail = async (
  workspaceId: string,
  viewerRole: WorkspaceRole,
): Promise<WorkspaceDetail> => {
  const workspace = await prisma.workspace.findUnique({
    where: { id: workspaceId },
    include: {
      owner: { select: { id: true, fullName: true, email: true, avatar: true } },
      members: {
        orderBy: { joinedAt: 'asc' },
        include: { user: { select: { id: true, fullName: true, email: true, avatar: true } } },
      },
      _count: { select: { members: true } },
    },
  })

  if (!workspace) {
    throw ApiError.notFound('Workspace not found')
  }

  return {
    id: workspace.id,
    name: workspace.name,
    slug: workspace.slug,
    description: workspace.description,
    logo: workspace.logo,
    role: viewerRole,
    memberCount: workspace._count.members,
    owner: workspace.owner,
    members: workspace.members.map(toMemberView),
    createdAt: workspace.createdAt,
    updatedAt: workspace.updatedAt,
  }
}

// ---------------------------------------------------------------------------
// Update & delete
// ---------------------------------------------------------------------------

/** Update the editable workspace fields. Only whitelisted columns are written. */
export const updateWorkspace = async (
  workspaceId: string,
  viewerRole: WorkspaceRole,
  input: UpdateWorkspaceInput,
): Promise<WorkspaceDetail> => {
  const data: { name?: string; description?: string | null; logo?: string | null } = {}

  if (input.name !== undefined) data.name = input.name
  if (input.description !== undefined) data.description = input.description
  if (input.logo !== undefined) data.logo = input.logo

  await prisma.workspace.update({ where: { id: workspaceId }, data })

  return getWorkspaceDetail(workspaceId, viewerRole)
}

/**
 * Hard-delete a workspace and everything inside it.
 *
 * Members, invitations, projects (and through them tasks, comments and
 * attachments), labels, notifications, activity logs and the subscription all
 * reference the workspace with `ON DELETE CASCADE`, so removing this one row
 * tears the tenant down atomically. Wrapping it in a transaction keeps the
 * cascade and the delete on the same unit of work.
 */
export const deleteWorkspace = async (workspaceId: string): Promise<void> => {
  await prisma.$transaction(async (tx) => {
    await tx.workspace.delete({ where: { id: workspaceId } })
  })
}

// ---------------------------------------------------------------------------
// Members
// ---------------------------------------------------------------------------

/** Every member of a workspace, joined with their public profile. */
export const listWorkspaceMembers = async (workspaceId: string): Promise<WorkspaceMemberView[]> => {
  const members = await prisma.workspaceMember.findMany({
    where: { workspaceId },
    orderBy: { joinedAt: 'asc' },
    include: { user: { select: { id: true, fullName: true, email: true, avatar: true } } },
  })

  return members.map(toMemberView)
}

/**
 * Change a member's role.
 *
 * Rules (all enforced here, never only on the client):
 *  - the owner's own membership is immutable;
 *  - a user cannot change their own role;
 *  - only the owner may grant `ADMIN` or touch an existing `ADMIN`;
 *  - an actor may only manage members ranked strictly below them.
 *
 * Because `OWNER` is not assignable through this endpoint, the workspace can
 * never end up without an owner.
 */
export const updateMemberRole = async (
  workspaceId: string,
  actor: { userId: string; role: WorkspaceRole },
  memberId: string,
  input: UpdateMemberRoleInput,
): Promise<WorkspaceMemberView> => {
  const target = await prisma.workspaceMember.findFirst({
    where: { id: memberId, workspaceId },
    include: { user: { select: { id: true, fullName: true, email: true, avatar: true } } },
  })

  if (!target) {
    throw ApiError.notFound('Workspace member not found')
  }

  if (target.userId === actor.userId) {
    throw ApiError.forbidden('You cannot change your own workspace role')
  }

  if (target.role === WorkspaceRole.OWNER) {
    throw ApiError.forbidden("The workspace owner's role cannot be changed")
  }

  if (input.role === WorkspaceRole.ADMIN && actor.role !== WorkspaceRole.OWNER) {
    throw ApiError.forbidden('Only the workspace owner can grant the ADMIN role')
  }

  if (target.role === WorkspaceRole.ADMIN && actor.role !== WorkspaceRole.OWNER) {
    throw ApiError.forbidden("Only the workspace owner can change an administrator's role")
  }

  if (rankOf(actor.role) <= rankOf(target.role)) {
    throw ApiError.forbidden('You cannot manage a member whose role is equal to or higher than your own')
  }

  if (input.role === target.role) {
    return toMemberView(target)
  }

  const updated = await prisma.workspaceMember.update({
    where: { id: target.id },
    data: { role: input.role },
    include: { user: { select: { id: true, fullName: true, email: true, avatar: true } } },
  })

  return toMemberView(updated)
}

/**
 * Remove a member from a workspace.
 *
 * Rules:
 *  - the owner can never be removed;
 *  - an admin can only remove members ranked below them (never the owner or a
 *    fellow admin);
 *  - nobody can remove themselves through this endpoint — that is what the
 *    leave endpoint is for.
 */
export const removeMember = async (
  workspaceId: string,
  actor: { userId: string; role: WorkspaceRole },
  memberId: string,
): Promise<void> => {
  const target = await prisma.workspaceMember.findFirst({
    where: { id: memberId, workspaceId },
    select: { id: true, userId: true, role: true },
  })

  if (!target) {
    throw ApiError.notFound('Workspace member not found')
  }

  if (target.userId === actor.userId) {
    throw ApiError.badRequest('Use the leave endpoint to remove yourself from a workspace')
  }

  if (target.role === WorkspaceRole.OWNER) {
    throw ApiError.forbidden('The workspace owner cannot be removed')
  }

  if (target.role === WorkspaceRole.ADMIN && actor.role !== WorkspaceRole.OWNER) {
    throw ApiError.forbidden('Only the workspace owner can remove an administrator')
  }

  if (rankOf(actor.role) <= rankOf(target.role)) {
    throw ApiError.forbidden('You cannot remove a member whose role is equal to or higher than your own')
  }

  await prisma.workspaceMember.delete({ where: { id: target.id } })
}

/**
 * Leave a workspace.
 *
 * The owner may not leave: a workspace must always have an owner, so ownership
 * has to be transferred first.
 */
export const leaveWorkspace = async (workspaceId: string, userId: string): Promise<void> => {
  const membership = await prisma.workspaceMember.findUnique({
    where: { userId_workspaceId: { userId, workspaceId } },
    select: { id: true, role: true },
  })

  if (!membership) {
    throw ApiError.notFound('Workspace not found')
  }

  if (membership.role === WorkspaceRole.OWNER) {
    throw ApiError.badRequest(
      'The workspace owner cannot leave. Transfer ownership to another member first.',
    )
  }

  await prisma.workspaceMember.delete({ where: { id: membership.id } })
}

/**
 * Transfer ownership to another member.
 *
 * Ownership is a single-writer invariant: the new owner is promoted and the
 * previous owner is demoted to `ADMIN` in the same transaction, so the
 * workspace never has two owners and never has none.
 */
export const transferOwnership = async (
  workspaceId: string,
  actorUserId: string,
  newOwnerUserId: string,
): Promise<WorkspaceDetail> => {
  if (newOwnerUserId === actorUserId) {
    throw ApiError.badRequest('You already own this workspace')
  }

  const target = await prisma.workspaceMember.findUnique({
    where: { userId_workspaceId: { userId: newOwnerUserId, workspaceId } },
    select: { id: true, role: true },
  })

  if (!target) {
    throw ApiError.notFound('That user is not a member of this workspace')
  }

  await prisma.$transaction(async (tx) => {
    await tx.workspace.update({ where: { id: workspaceId }, data: { ownerId: newOwnerUserId } })
    await tx.workspaceMember.update({ where: { id: target.id }, data: { role: WorkspaceRole.OWNER } })
    await tx.workspaceMember.updateMany({
      where: { userId: actorUserId, workspaceId },
      data: { role: WorkspaceRole.ADMIN },
    })
  })

  // The caller is now an ADMIN of this workspace.
  return getWorkspaceDetail(workspaceId, WorkspaceRole.ADMIN)
}
