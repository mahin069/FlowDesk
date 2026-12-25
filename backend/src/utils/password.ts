import bcrypt from 'bcrypt'
import { env } from '../config/env.js'

/**
 * Password hashing helpers.
 *
 * bcrypt is deliberately slow — the work factor (`BCRYPT_ROUNDS`) is the knob
 * that trades CPU time for brute-force resistance. Plaintext passwords never
 * leave this module other than as a hash.
 */

/** Hash a plaintext password with the configured bcrypt work factor. */
export const hashPassword = (plainPassword: string): Promise<string> =>
  bcrypt.hash(plainPassword, env.BCRYPT_ROUNDS)

/** Constant-time comparison of a plaintext password against a stored hash. */
export const verifyPassword = (plainPassword: string, passwordHash: string): Promise<boolean> =>
  bcrypt.compare(plainPassword, passwordHash)

/**
 * A throwaway hash used only to equalise response timing when an email does
 * not exist, so login cannot be used to enumerate accounts.
 */
export const DUMMY_PASSWORD_HASH =
  '$2b$10$BH/AJGj83LmVorbD.82t.OLghFCEhaKht/M93olwsO0reK8P2yxpi'
