import { env, isProduction } from '../config/env.js'
import { logger } from '../utils/logger.js'

/**
 * Email service abstraction.
 *
 * The application never talks to an SMTP provider directly — it hands a
 * message to `sendEmail`. Swapping in a real provider later (Resend, SES,
 * Postmark, …) means implementing this one function and nothing else.
 *
 * Until a provider is wired up, messages are written to an in-memory
 * *development outbox*. The outbox is disabled in production, so reset tokens
 * — which only ever exist inside the email body — can never be read back or
 * end up in production logs.
 */

export interface EmailMessage {
  to: string
  subject: string
  /** Plain-text body. Always provided so logs and tests stay readable. */
  text: string
  html?: string
  /**
   * Development-only metadata (e.g. the raw reset token) that lets the outbox
   * be inspected programmatically. Never persisted, never logged in production.
   */
  meta?: Record<string, string>
}

export interface OutboxEntry extends EmailMessage {
  sentAt: Date
}

/** The outbox only exists outside production. */
const outboxEnabled = !isProduction

const outbox: OutboxEntry[] = []

/**
 * Deliver an email.
 *
 * With no provider configured this records the message in the development
 * outbox and emits a redacted log line. Production logs deliberately contain
 * only the recipient and subject — never the body.
 */
export const sendEmail = async (message: EmailMessage): Promise<void> => {
  if (outboxEnabled) {
    outbox.push({ ...message, sentAt: new Date() })

    // Development convenience: surface the body so a developer can click the
    // reset link straight from the terminal.
    logger.info(
      { to: message.to, subject: message.subject, preview: message.text },
      'Development outbox: email captured (not actually sent)',
    )

    return
  }

  logger.info({ to: message.to, subject: message.subject }, 'Email queued for delivery')
}

/** Build and "send" the password-reset email. */
export const sendPasswordResetEmail = async (params: {
  to: string
  fullName: string
  resetUrl: string
  expiresInMinutes: number
}): Promise<void> => {
  const { to, fullName, resetUrl, expiresInMinutes } = params

  await sendEmail({
    to,
    subject: 'Reset your FlowDesk password',
    text: [
      `Hi ${fullName},`,
      '',
      'We received a request to reset your FlowDesk password.',
      `This link expires in ${expiresInMinutes} minutes and can only be used once:`,
      '',
      resetUrl,
      '',
      "If you didn't request this, you can safely ignore this email.",
      '',
      '— The FlowDesk team',
    ].join('\n'),
    html: [
      `<p>Hi ${fullName},</p>`,
      '<p>We received a request to reset your FlowDesk password.</p>',
      `<p>This link expires in ${expiresInMinutes} minutes and can only be used once:</p>`,
      `<p><a href="${resetUrl}">Reset your password</a></p>`,
      "<p>If you didn't request this, you can safely ignore this email.</p>",
      '<p>— The FlowDesk team</p>',
    ].join(''),
    meta: { resetUrl },
  })
}

/**
 * Build and "send" a workspace invitation email.
 *
 * The raw invitation token exists only inside this message — it is never
 * logged in production and never returned by the API. A database leak exposes
 * only its SHA-256 hash.
 */
export const sendWorkspaceInvitationEmail = async (params: {
  to: string
  inviterName: string
  workspaceName: string
  role: string
  acceptUrl: string
  expiresInDays: number
}): Promise<void> => {
  const { to, inviterName, workspaceName, role, acceptUrl, expiresInDays } = params

  await sendEmail({
    to,
    subject: `${inviterName} invited you to ${workspaceName} on FlowDesk`,
    text: [
      'Hi,',
      '',
      `${inviterName} has invited you to join the "${workspaceName}" workspace on FlowDesk as ${role}.`,
      `This invitation expires in ${expiresInDays} day(s):`,
      '',
      acceptUrl,
      '',
      "If you weren't expecting this invitation, you can safely ignore this email.",
      '',
      '— The FlowDesk team',
    ].join('\n'),
    html: [
      '<p>Hi,</p>',
      `<p><strong>${inviterName}</strong> has invited you to join the "${workspaceName}" workspace on FlowDesk as <strong>${role}</strong>.</p>`,
      `<p>This invitation expires in ${expiresInDays} day(s):</p>`,
      `<p><a href="${acceptUrl}">Accept the invitation</a></p>`,
      "<p>If you weren't expecting this invitation, you can safely ignore this email.</p>",
      '<p>— The FlowDesk team</p>',
    ].join(''),
    meta: { acceptUrl },
  })
}

/**
 * Development-only inspection of the outbox.
 *
 * Returns an empty list in production so this can never become a side channel
 * for reading live reset tokens.
 */
export const peekOutbox = (to?: string): OutboxEntry[] => {
  if (!outboxEnabled) {
    return []
  }

  return to ? outbox.filter((entry) => entry.to.toLowerCase() === to.toLowerCase()) : [...outbox]
}

/** Development-only: return the most recent message for a recipient. */
export const peekLatestEmail = (to: string): OutboxEntry | undefined => peekOutbox(to).at(-1)

/** Development-only: empty the outbox (used between tests). */
export const clearOutbox = (): void => {
  if (outboxEnabled) {
    outbox.length = 0
  }
}

/** Absolute link a user clicks to open the reset form. */
export const buildPasswordResetUrl = (rawToken: string): string =>
  `${env.FRONTEND_URL.replace(/\/$/, '')}/reset-password?token=${encodeURIComponent(rawToken)}`

/** Absolute link a user clicks to accept a workspace invitation. */
export const buildInvitationUrl = (rawToken: string): string =>
  `${env.FRONTEND_URL.replace(/\/$/, '')}/invitations/accept?token=${encodeURIComponent(rawToken)}`
