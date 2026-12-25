import 'express-serve-static-core'
import type { WorkspaceRole } from '../generated/prisma/enums.js'

/**
 * Request context added by the authentication middleware.
 *
 * Only `requireAuth` ever writes `req.auth`; route handlers read it. User ids
 * are therefore always derived from a verified JWT — never from the request
 * body, query string or headers supplied by the client.
 */
declare module 'express-serve-static-core' {
  interface Request {
    auth?: {
      userId: string
      email: string
    }

    /**
     * Workspace authorisation context.
     *
     * Written exclusively by the workspace membership middleware, after it has
     * confirmed — against the database — that the authenticated user really is
     * a member of the workspace named in the URL. A `workspaceId` from the
     * client is therefore never trusted on its own.
     */
    workspace?: {
      id: string
      role: WorkspaceRole
    }
  }
}
