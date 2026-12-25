import { Router } from 'express'
import { authRouter } from '../modules/auth/auth.routes.js'
import { healthRouter } from '../modules/health/health.routes.js'
import { invitationRouter } from '../modules/invitations/invitation.routes.js'
import { userRouter } from '../modules/users/user.routes.js'
import { workspaceRouter } from '../modules/workspaces/workspace.routes.js'

/**
 * Root API router.
 *
 * Every domain module (auth, projects, tasks, calendar, …) will be mounted
 * here, keeping the API surface modular and easy to extend in later steps.
 *
 * This router is mounted once, under `env.API_PREFIX`, in `app.ts`.
 */
export const apiRouter = Router()

apiRouter.use('/health', healthRouter)
apiRouter.use('/auth', authRouter)
apiRouter.use('/users', userRouter)
apiRouter.use('/workspaces', workspaceRouter)
apiRouter.use('/invitations', invitationRouter)
