import { z } from 'zod'

/**
 * Request-body schemas for the users module.
 */

/** Profile fields a user is allowed to change about themselves. */
export const updateProfileSchema = z
  .object({
    fullName: z
      .string()
      .trim()
      .min(2, 'Full name must be at least 2 characters long')
      .max(120, 'Full name must be at most 120 characters long')
      .optional(),

    /** `null` clears the avatar; a string must be a valid absolute URL. */
    avatar: z
      .string()
      .trim()
      .url('Avatar must be a valid URL')
      .max(512, 'Avatar URL must be at most 512 characters long')
      .nullable()
      .optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'Provide at least one field to update',
  })

export type UpdateProfileInput = z.infer<typeof updateProfileSchema>
