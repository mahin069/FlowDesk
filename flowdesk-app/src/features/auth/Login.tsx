import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Eye, EyeOff, Mail, ShieldCheck } from 'lucide-react'
import { AuthLayout } from '@/layouts/AuthLayout'
import { appPaths, publicPaths } from '@/constants/routes'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Checkbox } from '@/components/ui/Checkbox'
import { loginSchema, type LoginValues } from './schemas'

const brandPoints = [
  'SOC 2 Type II certified & GDPR compliant',
  '99.99% uptime with global edge delivery',
  'Enterprise SSO, SCIM & fine-grained roles',
  'Real-time sync across every device you use',
]

function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47a5.54 5.54 0 0 1-2.4 3.63v3h3.86c2.26-2.09 3.56-5.17 3.56-8.87Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09A12 12 0 0 0 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.27 14.29a7.2 7.2 0 0 1 0-4.58V6.62H1.29a12 12 0 0 0 0 10.76l3.98-3.09Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.29 6.62l3.98 3.09C6.22 6.86 8.87 4.75 12 4.75Z"
      />
    </svg>
  )
}

export function Login() {
  const navigate = useNavigate()
  const [showPassword, setShowPassword] = useState(false)
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: 'alex.liu@northwind.studio', password: 'flowdesk-demo', remember: true },
  })

  const onSubmit = handleSubmit(() => {
    // Authentication is wired in a later step; for now route into the workspace shell.
    navigate(appPaths.root)
  })

  return (
    <AuthLayout
      brand={{
        badgeIcon: <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />,
        badgeLabel: 'Trusted by 12,000+ product teams',
        title: 'Everything flows together.',
        subtitle:
          'One calm workspace for projects, tasks and teams — built for the way modern enterprises ship.',
        points: brandPoints,
        footer: '© 2026 FlowDesk, Inc. · Northwind Studio workspace',
      }}
    >
      <div className="mb-6">
        <h1 className="text-3xl font-semibold tracking-[-0.02em] text-gray-900">Welcome back</h1>
        <p className="mt-1.5 text-sm text-gray-500">Sign in to continue to your workspace.</p>
      </div>

      <form onSubmit={onSubmit} className="space-y-5" noValidate>
        <Input
          label="Email"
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
          autoComplete="current-password"
          placeholder="Enter your password"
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

        <div className="flex items-center justify-between">
          <Checkbox label="Remember me" defaultChecked />
          <Link
            to={publicPaths.forgotPassword}
            className="text-sm font-medium text-indigo-600 transition-colors hover:text-indigo-700"
          >
            Forgot password?
          </Link>
        </div>

        <Button type="submit" size="lg" fullWidth loading={isSubmitting}>
          Sign in
        </Button>
      </form>

      <div className="my-6 flex items-center gap-3">
        <span className="h-px flex-1 bg-gray-200" />
        <span className="text-2xs font-medium uppercase tracking-wider text-gray-400">or continue with</span>
        <span className="h-px flex-1 bg-gray-200" />
      </div>

      <Button variant="secondary" size="lg" fullWidth leftIcon={<GoogleIcon />}>
        Continue with Google
      </Button>

      <p className="mt-6 text-center text-sm text-gray-500">
        Don&apos;t have an account?{' '}
        <Link to={publicPaths.register} className="font-medium text-indigo-600 transition-colors hover:text-indigo-700">
          Sign up
        </Link>
      </p>
    </AuthLayout>
  )
}
