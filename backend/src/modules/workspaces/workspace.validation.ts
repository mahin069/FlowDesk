import { z } from 'zod'

/**
 * Request schemas for the workspaces module.
 *
 * Every endpoint validates its input here before any business logic runs, so
 * services can assume well-formed data. Zod failures are thrown as
 * `ZodError`, which the centralised error handler renders as a 400 with
 * per-field messages.
 */

const nameSchema = z
  .string()
  .trim()
  .min(2, 'Workspace name must be at least 2 characters long')
  .max(120, 'Workspace name must be at most 120 characters long')

/** `null` clears the value; a string must be a non-empty absolute URL. */
const logoSchema = z
  .string()
  .trim()
  .url('Logo must be a valid URL')
  .max(512, 'Logo URL must be at most 512 characters long')
  .nullable()
  .optional()

const descriptionSchema = z
  .string()
  .trim()
  .max(2000, 'Description must be at most 2000 characters long')
  .nullable()
  .optional()

export const createWorkspaceSchema = z.object({
  name: nameSchema,
  description: descriptionSchema,
  logo: logoSchema,
})

export const updateWorkspaceSchema = z
  .object({
    name: nameSchema.optional(),
    description: descriptionSchema,
    logo: logoSchema,
  })
  .refine(
    (data) => data.name !== undefined || data.description !== undefined || data.logo !== undefined,
    { message: 'Provide at least one field to update' },
  )

/**
 * Deleting a workspace is destructive and irreversible, so it demands an
 * explicit acknowledgement in the body. `z.literal(true)` rejects anything
 * other than the boolean `true` (including the string `"true"`).
 */
export const deleteWorkspaceSchema = z.object({
  confirm: z.literal(true, {
    error: 'Workspace deletion must be explicitly confirmed by sending { "confirm": true }',
  }),
})

/**
 * Roles that may be *assigned* through the API.
 *
 * `OWNER` is deliberately absent: a workspace has exactly one owner, and
 * ownership moves only through the dedicated transfer endpoint. This is what
 * makes "nobody can assign themselves OWNER" true by construction.
 */
export const assignableWorkspaceRole = z.enum(['ADMIN', 'PROJECT_MANAGER', 'MEMBER'])

export const updateMemberRoleSchema = z.object({
  role: assignableWorkspaceRole,
})

export const transferOwnershipSchema = z.object({
  newOwnerId: z.string().trim().uuid('A valid user id is required'),
})
