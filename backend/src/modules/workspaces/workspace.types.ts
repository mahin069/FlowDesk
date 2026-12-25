import type { z } from 'zod'
import type { WorkspaceRole } from '../../generated/prisma/enums.js'
import type {
  createWorkspaceSchema,
  deleteWorkspaceSchema,
  transferOwnershipSchema,
  updateMemberRoleSchema,
  updateWorkspaceSchema,
} from './workspace.validation.js'

/**
 * Types for the workspaces module.
 *
 * Input types are inferred from the Zod schemas so the validated shape and the
 * type a service receives can never drift apart.
 */
export type CreateWorkspaceInput = z.infer<typeof createWorkspaceSchema>
export type UpdateWorkspaceInput = z.infer<typeof updateWorkspaceSchema>
export type DeleteWorkspaceInput = z.infer<typeof deleteWorkspaceSchema>
export type UpdateMemberRoleInput = z.infer<typeof updateMemberRoleSchema>
export type TransferOwnershipInput = z.infer<typeof transferOwnershipSchema>

/**
 * Relative weight of each workspace role. Higher means more authority.
 *
 * A single table keeps every "can A act on B?" decision consistent across the
 * member and invitation modules instead of scattering ad-hoc comparisons.
 */
export const ROLE_RANK: Record<WorkspaceRole, number> = {
  OWNER: 3,
  ADMIN: 2,
  PROJECT_MANAGER: 1,
  MEMBER: 0,
}

export const rankOf = (role: WorkspaceRole): number => ROLE_RANK[role]

/** A workspace as it appears in a list, annotated with the caller's role. */
export interface WorkspaceSummary {
  id: string
  name: string
  slug: string
  description: string | null
  logo: string | null
  /** The requesting user's role in this workspace. */
  role: WorkspaceRole
  memberCount: number
  createdAt: Date
  updatedAt: Date
}

/** A member row, joined with the underlying user's public profile. */
export interface WorkspaceMemberView {
  id: string
  userId: string
  fullName: string
  email: string
  avatar: string | null
  role: WorkspaceRole
  joinedAt: Date
}

/** Public profile of the workspace owner. */
export interface WorkspaceOwnerView {
  id: string
  fullName: string
  email: string
  avatar: string | null
}

/** Full workspace detail returned by the detail / switch endpoints. */
export interface WorkspaceDetail {
  id: string
  name: string
  slug: string
  description: string | null
  logo: string | null
  /** The requesting user's role in this workspace. */
  role: WorkspaceRole
  memberCount: number
  owner: WorkspaceOwnerView
  members: WorkspaceMemberView[]
  createdAt: Date
  updatedAt: Date
}
