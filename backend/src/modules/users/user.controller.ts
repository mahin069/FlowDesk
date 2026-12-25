import type { Request, Response } from 'express'
import { getAuthUserId } from '../../middleware/auth.middleware.js'
import { updateUserProfile } from './user.service.js'
import { updateProfileSchema } from './user.validation.js'

/** Users controllers — HTTP boundary for the users module. */

/** `PATCH /users/me` — update the caller's own profile. */
export const updateMeHandler = async (req: Request, res: Response): Promise<void> => {
  const input = updateProfileSchema.parse(req.body)
  const user = await updateUserProfile(getAuthUserId(req), input)

  res.status(200).json({
    success: true,
    message: 'Profile updated successfully',
    data: { user },
  })
}
