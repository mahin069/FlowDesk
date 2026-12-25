import { Router } from 'express'
import { requireAuth } from '../../middleware/auth.middleware.js'
import { updateMeHandler } from './user.controller.js'

/**
 * Users routes.
 *
 * Mounted at `{API_PREFIX}/users` (default: `/api/v1/users`).
 * Every route here operates on the *authenticated* user only — there is no
 * route that accepts a user id from the client.
 */
export const userRouter = Router()

userRouter.use(requireAuth)

userRouter.patch('/me', updateMeHandler)
