import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Check, Eye, EyeOff, Lock, Mail, ShieldCheck, User, X } from 'lucide-react'
import { cn } from '@/lib/cn'
import { AuthLayout } from '@/layouts/AuthLayout'
import { appPaths, publicPaths } from '@/constants/routes'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Checkbox } from '@/components/ui/Checkbox'
import { registerSchema, type RegisterValues } from './schemas'

const brandPoints = [
  'Free 14-day trial — no credit card required',
  'Unlimited projects on every paid plan',
  'Granular roles, SSO and audit logging',
  'Onboard your whole team in minutes',
]

export function Register() {
  const navigate = useNavigate()
  const [showPassword, setShowPassword] = useState(false)
  const {
    register,
    handleSubmit,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<RegisterValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      fullName: '',
      email: '',
      password: '',
      confirmPassword: '',
      terms: false,
    },
  })

  const password = watch('password')
  const confirm = watch('confirmPassword')
  const hasConfirm = confirm.length > 0
  const passwordsMatch = hasConfirm && confirm === password

  const onSubmit = handleSubmit(() => {
    // Authentication is wired in a later step; for now route into the workspace shell.
    navigate(appPaths.root)
  })

  return (
    <AuthLayout
      brand={{
        badgeIcon: <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />,
        badgeLabel: 'Start free in under two minutes',
        title: 'Bring your work into flow.',
        subtitle: 'Create a workspace, invite your team, and move from scattered tools to one source of truth.',
        points: brandPoints,
        footer: '© 2026 FlowDesk, Inc. · Northwind Studio workspace',
      }}
    >
      <div className="mb-6">
        <h1 className="text-3xl font-semibold tracking-[-0.02em] text-gray-900">Create your account</h1>
        <p className="mt-1.5 text-sm text-gray-500">Get your team flowing in a few clicks.</p>
      </div>

      <form onSubmit={onSubmit} className="space-y-5" noValidate>
        <Input
          label="Full name"
          type="text"
          autoComplete="name"
          placeholder="Alex Liu"
          leftIcon={<User className="h-4 w-4" />}
          error={errors.fullName?.message}
          {...register('fullName')}
        />

        <Input
          label="Work email"
          type="email"
          autoComplete="email"
          placeholder="you@company.com"
          leftIcon={<Mail className="h-4 w-4" />}
          error={errors.email?.message}
          {...register('email')}
        />

        <Input
          label="Password"
          type={showPassword ? 'text' : 'password'}
          autoComplete="new-password"
          placeholder="At least 8 characters"
          leftIcon={<Lock className="h-4 w-4" />}
          error={errors.password?.message}
          rightAddon={
            <button
              type="button"
              onClick={() => setShowPassword((value) => !value)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              className="rounded p-1 text-gray-400 transition-colors hover:text-gray-600"
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          }
          {...register('password')}
        />

        <div>
          <Input
            label="Confirm password"
            type={showPassword ? 'text' : 'password'}
            autoComplete="new-password"
            placeholder="Re-enter your password"
            leftIcon={<Lock className="h-4 w-4" />}
            error={errors.confirmPassword?.message}
            {...register('confirmPassword')}
          />
          {hasConfirm && !errors.confirmPassword && (
            <p
              className={cn(
                'mt-1.5 flex items-center gap-1.5 text-xs font-medium',
                passwordsMatch ? 'text-success-600' : 'text-danger-600',
              )}
            >
              {passwordsMatch ? (
                <Check className="h-3.5 w-3.5" strokeWidth={3} aria-hidden="true" />
              ) : (
                <X className="h-3.5 w-3.5" strokeWidth={3} aria-hidden="true" />
              )}
              {passwordsMatch ? 'Passwords match' : 'Passwords do not match'}
            </p>
          )}
        </div>

        <div>
          <Checkbox
            label={
              <span className="font-normal text-gray-600">
                I agree to the{' '}
                <Link to="#" className="font-medium text-indigo-600 hover:text-indigo-700">
                  Terms of Service
                </Link>{' '}
                and{' '}
                <Link to="#" className="font-medium text-indigo-600 hover:text-indigo-700">
                  Privacy Policy
                </Link>
              </span>
            }
            {...register('terms')}
          />
          {errors.terms && <p className="mt-1.5 text-xs text-danger-600">{errors.terms.message}</p>}
        </div>

        <Button type="submit" size="lg" fullWidth loading={isSubmitting}>
          Create account
        </Button>
      </form>

      <p className="mt-6 text-center text-sm text-gray-500">
        Already have an account?{' '}
        <Link to={publicPaths.login} className="font-medium text-indigo-600 transition-colors hover:text-indigo-700">
          Sign in
        </Link>
      </p>
    </AuthLayout>
  )
}
