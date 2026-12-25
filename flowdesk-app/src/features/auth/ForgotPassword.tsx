import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { ArrowLeft, MailCheck, ShieldCheck } from 'lucide-react'
import { AuthLayout } from '@/layouts/AuthLayout'
import { publicPaths } from '@/constants/routes'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { forgotPasswordSchema, type ForgotPasswordValues } from './schemas'

const brandPoints = [
  'Reset in seconds, no support ticket needed',
  'Security codes expire automatically',
  'Every session is logged for your admins',
  'Your data stays encrypted end to end',
]

export function ForgotPassword() {
  const [sentTo, setSentTo] = useState<string | null>(null)
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ForgotPasswordValues>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: '' },
  })

  const onSubmit = handleSubmit((values) => {
    // No backend yet — surface the confirmation state locally.
    setSentTo(values.email)
  })

  return (
    <AuthLayout
      brand={{
        badgeIcon: <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />,
        badgeLabel: 'Secure account recovery',
        title: 'Locked out? Let’s get you back.',
        subtitle: 'We’ll email you a secure link to choose a new password for your FlowDesk account.',
        points: brandPoints,
        footer: '© 2026 FlowDesk, Inc. · Northwind Studio workspace',
      }}
    >
      {sentTo ? (
        <div className="text-center">
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-success-50 text-success-600">
            <MailCheck className="h-6 w-6" aria-hidden="true" />
          </span>
          <h1 className="mt-4 text-2xl font-semibold tracking-[-0.02em] text-gray-900">Check your inbox</h1>
          <p className="mt-1.5 text-sm text-gray-500">
            We sent a password reset link to <span className="font-medium text-gray-700">{sentTo}</span>. The link
            expires in 30 minutes.
          </p>
          <Button
            variant="secondary"
            size="lg"
            fullWidth
            className="mt-6"
            leftIcon={<ArrowLeft className="h-4 w-4" />}
            onClick={() => setSentTo(null)}
          >
            Use a different email
          </Button>
          <p className="mt-6 text-center text-sm text-gray-500">
            <Link
              to={publicPaths.login}
              className="font-medium text-indigo-600 transition-colors hover:text-indigo-700"
            >
              Back to sign in
            </Link>
          </p>
        </div>
      ) : (
        <>
          <div className="mb-6">
            <h1 className="text-3xl font-semibold tracking-[-0.02em] text-gray-900">Forgot password?</h1>
            <p className="mt-1.5 text-sm text-gray-500">
              Enter the email connected to your workspace and we&apos;ll send a reset link.
            </p>
          </div>

          <form onSubmit={onSubmit} className="space-y-5" noValidate>
            <Input
              label="Email"
              type="email"
              autoComplete="email"
              placeholder="you@company.com"
              leftIcon={<MailCheck className="h-4 w-4" />}
              error={errors.email?.message}
              {...register('email')}
            />

            <Button type="submit" size="lg" fullWidth loading={isSubmitting}>
              Send reset link
            </Button>
          </form>

          <p className="mt-6 text-center text-sm text-gray-500">
            Remembered it?{' '}
            <Link
              to={publicPaths.login}
              className="font-medium text-indigo-600 transition-colors hover:text-indigo-700"
            >
              Back to sign in
            </Link>
          </p>
        </>
      )}
    </AuthLayout>
  )
}
