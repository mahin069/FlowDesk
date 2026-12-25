import { Router } from 'express'

/**
 * Health module.
 *
 * Mounted at `{API_PREFIX}/health` (default: `/api/v1/health`) and used as a
 * liveness probe by clients, load balancers and monitoring tools.
 */
export const healthRouter = Router()

healthRouter.get('/', (_req, res) => {
  res.status(200).json({
    success: true,
    message: 'FlowDesk API is running',
    status: 'healthy',
  })
})
