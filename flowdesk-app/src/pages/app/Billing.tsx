import { useState } from 'react'
import { Check, CreditCard, Download, Pencil, Plus, Sparkles, Trash2 } from 'lucide-react'
import { cn } from '@/lib/cn'
import { invoices, paymentMethods, plans, usage, workspace } from '@/lib/data'
import { formatCurrency, formatDate, formatNumber } from '@/lib/format'
import type { Invoice, PaymentMethod, Plan } from '@/types'
import { Badge } from '@/components/ui/Badge'
import { Button, IconButton } from '@/components/ui/Button'
import { SectionCard } from '@/components/ui/Card'
import { Segmented } from '@/components/ui/Checkbox'
import { Input, NativeSelect } from '@/components/ui/Input'
import { Modal, PageHeader, ProgressBar } from '@/components/common'

type Cycle = 'monthly' | 'yearly'

const USAGE_ROWS = [
  { key: 'Seats', used: usage.seats.used, total: usage.seats.total, label: `${usage.seats.used} / ${usage.seats.total}`, color: 'indigo' as const },
  {
    key: 'Storage',
    used: usage.storage.used,
    total: usage.storage.total,
    label: `${usage.storage.used} / ${usage.storage.total} GB`,
    color: 'accent' as const,
  },
  {
    key: 'Automations',
    used: usage.automations.used,
    total: usage.automations.total,
    label: `${formatNumber(usage.automations.used)} / ${formatNumber(usage.automations.total)}`,
    color: 'warning' as const,
  },
  {
    key: 'API calls',
    used: usage.apiCalls.used,
    total: usage.apiCalls.total,
    label: `${formatNumber(usage.apiCalls.used)} / ${formatNumber(usage.apiCalls.total)}`,
    color: 'success' as const,
  },
]

function planPrice(plan: Plan, cycle: Cycle): number {
  return cycle === 'yearly' ? plan.price * 10 : plan.price
}

function invoiceStatus(status: Invoice['status']): { color: 'success' | 'warning' | 'danger'; label: string } {
  if (status === 'paid') return { color: 'success', label: 'Paid' }
  if (status === 'open') return { color: 'warning', label: 'Open' }
  return { color: 'danger', label: 'Failed' }
}

export function Billing() {
  const [cycle, setCycle] = useState<Cycle>('monthly')
  const [currentPlanId, setCurrentPlanId] = useState(
    () => plans.find((plan) => plan.name === workspace.plan)?.id ?? 'business',
  )
  const [upgradeOpen, setUpgradeOpen] = useState(false)
  const [pendingPlanId, setPendingPlanId] = useState<string>('')
  const [addCardOpen, setAddCardOpen] = useState(false)
  const [cancelOpen, setCancelOpen] = useState(false)
  const [methods, setMethods] = useState<PaymentMethod[]>(paymentMethods)
  const [notice, setNotice] = useState<string | null>(null)

  function flash(message: string) {
    setNotice(message)
    window.setTimeout(() => setNotice(null), 2200)
  }

  const currentPlan = plans.find((plan) => plan.id === currentPlanId) ?? plans[1]

  const renewal = new Date()
  renewal.setMonth(renewal.getMonth() + 1)
  const renewalDate = formatDate(renewal)

  const nextPlanId = plans.find((plan) => plan.price > currentPlan.price)?.id

  function openUpgrade(planId?: string) {
    setPendingPlanId(planId ?? nextPlanId ?? plans.find((plan) => plan.highlighted)?.id ?? plans[0].id)
    setUpgradeOpen(true)
  }

  function confirmUpgrade() {
    setCurrentPlanId(pendingPlanId)
    setUpgradeOpen(false)
    const plan = plans.find((item) => item.id === pendingPlanId)
    if (plan) flash(`Switched to the ${plan.name} plan`)
  }

  return (
    <>
      <PageHeader
        eyebrow="Workspace"
        title="Subscription & Billing"
        description="Manage your plan, usage and payment methods."
        actions={
          <Button leftIcon={<Sparkles className="h-4 w-4" />} onClick={() => openUpgrade()}>
            Upgrade plan
          </Button>
        }
      />

      <div className="mx-auto w-full max-w-content space-y-6 px-4 py-6 sm:px-6 lg:px-8">
        <SectionCard
          title="Current subscription"
          description={`Renews on ${renewalDate}`}
          action={
            <Badge color="success" dot>
              Active
            </Badge>
          }
        >
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="flex items-center gap-3">
              <span className="flex h-11 w-11 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
                <Sparkles className="h-5 w-5" />
              </span>
              <div>
                <p className="text-lg font-semibold tracking-[-0.01em] text-gray-900">{currentPlan.name}</p>
                <p className="text-sm text-gray-500">
                  {formatCurrency(planPrice(currentPlan, cycle))}/{cycle === 'yearly' ? 'yr' : 'mo'} ·{' '}
                  {usage.seats.used} of {usage.seats.total} seats used
                </p>
              </div>
            </div>
            <Button variant="secondary" onClick={() => openUpgrade()}>
              Manage plan
            </Button>
          </div>
        </SectionCard>

        <SectionCard title="Usage overview" description="This billing period">
          <div className="grid gap-5 sm:grid-cols-2">
            {USAGE_ROWS.map((row) => (
              <div key={row.key}>
                <div className="mb-1.5 flex items-center justify-between gap-3 text-sm">
                  <span className="font-medium text-gray-700">{row.key}</span>
                  <span className="tabular-nums text-gray-500">{row.label}</span>
                </div>
                <ProgressBar value={(row.used / row.total) * 100} color={row.color} />
              </div>
            ))}
          </div>
        </SectionCard>

        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold tracking-[-0.01em] text-gray-900">Available plans</h2>
              <p className="text-sm text-gray-500">Switch plans at any time — changes are prorated.</p>
            </div>
            <div className="flex flex-col items-end gap-1">
              <Segmented
                value={cycle}
                onChange={setCycle}
                items={[
                  { value: 'monthly', label: 'Monthly' },
                  { value: 'yearly', label: 'Yearly' },
                ]}
              />
              {cycle === 'yearly' && <span className="text-xs font-medium text-success-700">2 months free</span>}
            </div>
          </div>

          <div className="grid gap-4 lg:grid-cols-3">
            {plans.map((plan) => {
              const isCurrent = plan.id === currentPlanId
              return (
                <div
                  key={plan.id}
                  className={cn(
                    'relative flex flex-col rounded-xl border bg-white p-5 shadow-xs',
                    plan.highlighted ? 'border-indigo-300 ring-4 ring-indigo-50' : 'border-gray-200',
                  )}
                >
                  {plan.highlighted && (
                    <Badge color="indigo" variant="solid" className="absolute -top-2.5 left-5">
                      Most popular
                    </Badge>
                  )}
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-md font-semibold text-gray-900">{plan.name}</h3>
                    {isCurrent && (
                      <Badge color="success" dot>
                        Current plan
                      </Badge>
                    )}
                  </div>
                  <p className="mt-1 text-sm text-gray-500">{plan.tagline}</p>
                  <div className="mt-4 flex items-baseline gap-1">
                    <span className="text-3xl font-semibold tracking-[-0.02em] text-gray-900">
                      {formatCurrency(planPrice(plan, cycle))}
                    </span>
                    <span className="text-sm text-gray-500">/{cycle === 'yearly' ? 'yr' : 'mo'}</span>
                  </div>
                  <p className="mt-1 text-xs text-gray-400">
                    {cycle === 'yearly'
                      ? `${formatCurrency(plan.price)}/mo equivalent`
                      : 'Billed monthly, cancel anytime'}
                  </p>
                  <ul className="mt-5 flex-1 space-y-2.5">
                    {plan.features.map((feature) => (
                      <li key={feature} className="flex items-start gap-2 text-sm text-gray-600">
                        <Check className="mt-0.5 h-4 w-4 shrink-0 text-indigo-600" />
                        {feature}
                      </li>
                    ))}
                  </ul>
                  <div className="mt-5">
                    {isCurrent ? (
                      <Button variant="secondary" fullWidth disabled>
                        Current plan
                      </Button>
                    ) : (
                      <Button
                        fullWidth
                        variant={plan.highlighted ? 'primary' : 'secondary'}
                        onClick={() => openUpgrade(plan.id)}
                      >
                        {plan.price > currentPlan.price ? 'Upgrade' : 'Choose'}
                      </Button>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        <SectionCard title="Billing history" description="Invoices and receipts" bodyClassName="p-0">
          <div className="fd-scroll overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead>
                <tr className="border-b border-gray-200 text-2xs font-semibold uppercase tracking-wider text-gray-400">
                  <th className="px-5 py-3">Invoice</th>
                  <th className="px-5 py-3">Date</th>
                  <th className="px-5 py-3">Description</th>
                  <th className="px-5 py-3 text-right">Amount</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3 text-right">Receipt</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {invoices.map((invoice) => {
                  const status = invoiceStatus(invoice.status)
                  return (
                    <tr key={invoice.id} className="transition-colors hover:bg-gray-25">
                      <td className="px-5 py-3.5 font-medium text-gray-900">{invoice.number}</td>
                      <td className="px-5 py-3.5 text-gray-600">{formatDate(invoice.date)}</td>
                      <td className="px-5 py-3.5 text-gray-600">{invoice.plan}</td>
                      <td className="px-5 py-3.5 text-right tabular-nums text-gray-900">
                        {formatCurrency(invoice.amount)}
                      </td>
                      <td className="px-5 py-3.5">
                        <Badge color={status.color} dot>
                          {status.label}
                        </Badge>
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <IconButton
                          aria-label={`Download invoice ${invoice.number}`}
                          size="sm"
                          icon={<Download className="h-4 w-4" />}
                          onClick={() => flash(`Downloading ${invoice.number}`)}
                        />
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </SectionCard>

        <SectionCard
          title="Payment methods"
          description="Cards on file for this workspace"
          action={
            <Button size="sm" variant="secondary" leftIcon={<Plus className="h-4 w-4" />} onClick={() => setAddCardOpen(true)}>
              Add payment method
            </Button>
          }
        >
          <div className="grid gap-4 sm:grid-cols-2">
            {methods.map((method) => (
              <div key={method.id} className="flex items-start justify-between gap-3 rounded-lg border border-gray-200 p-4">
                <div className="flex items-center gap-3">
                  <span className="flex h-10 w-14 items-center justify-center rounded-md bg-navy-900 text-[11px] font-bold uppercase tracking-wider text-white">
                    {method.brand}
                  </span>
                  <div>
                    <p className="flex items-center gap-2 text-sm font-medium text-gray-900">
                      •••• {method.last4}
                      {method.isDefault && (
                        <Badge size="xs" color="indigo">
                          Default
                        </Badge>
                      )}
                    </p>
                    <p className="text-xs text-gray-500">Expires {method.expiry}</p>
                  </div>
                </div>
                <div className="flex items-center gap-1">
                  <IconButton
                    aria-label={`Edit ${method.brand} card`}
                    size="sm"
                    icon={<Pencil className="h-3.5 w-3.5" />}
                    onClick={() => flash('Editing card details')}
                  />
                  <IconButton
                    aria-label={`Remove ${method.brand} card`}
                    size="sm"
                    className="text-gray-400 hover:text-danger-600"
                    icon={<Trash2 className="h-3.5 w-3.5" />}
                    onClick={() => {
                      setMethods((current) => current.filter((item) => item.id !== method.id))
                      flash('Payment method removed')
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </SectionCard>

        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-gray-200 bg-white p-5 shadow-xs">
          <div className="min-w-0">
            <p className="text-sm font-medium text-gray-900">Cancel subscription</p>
            <p className="text-xs text-gray-500">
              Your plan stays active until {renewalDate}, then moves to the free tier.
            </p>
          </div>
          <Button variant="danger-secondary" onClick={() => setCancelOpen(true)}>
            Cancel subscription
          </Button>
        </div>
      </div>

      <Modal
        open={upgradeOpen}
        onClose={() => setUpgradeOpen(false)}
        title="Change plan"
        description="Switch your workspace plan — changes take effect immediately."
        footer={
          <>
            <Button variant="secondary" onClick={() => setUpgradeOpen(false)}>
              Cancel
            </Button>
            <Button onClick={confirmUpgrade} leftIcon={<Sparkles className="h-4 w-4" />}>
              Confirm change
            </Button>
          </>
        }
      >
        <div className="space-y-2">
          {plans.map((plan) => {
            const selected = plan.id === pendingPlanId
            return (
              <button
                key={plan.id}
                type="button"
                onClick={() => setPendingPlanId(plan.id)}
                className={cn(
                  'flex w-full items-center justify-between gap-3 rounded-lg border p-3 text-left transition-colors',
                  selected ? 'border-indigo-300 bg-indigo-50' : 'border-gray-200 hover:bg-gray-50',
                )}
              >
                <span className="min-w-0">
                  <span className="flex items-center gap-2">
                    <span className="text-sm font-semibold text-gray-900">{plan.name}</span>
                    {plan.id === currentPlanId && (
                      <Badge size="xs" color="success" dot>
                        Current
                      </Badge>
                    )}
                  </span>
                  <span className="mt-0.5 block text-xs text-gray-500">{plan.tagline}</span>
                </span>
                <span className="shrink-0 text-right">
                  <span className="block text-sm font-semibold text-gray-900">
                    {formatCurrency(planPrice(plan, cycle))}
                  </span>
                  <span className="text-xs text-gray-500">/{cycle === 'yearly' ? 'yr' : 'mo'}</span>
                </span>
              </button>
            )
          })}
        </div>
      </Modal>

      <Modal
        open={addCardOpen}
        onClose={() => setAddCardOpen(false)}
        title="Add payment method"
        description="Your card details are stored securely."
        footer={
          <>
            <Button variant="secondary" onClick={() => setAddCardOpen(false)}>
              Cancel
            </Button>
            <Button
              type="submit"
              form="add-card-form"
              leftIcon={<CreditCard className="h-4 w-4" />}
            >
              Add card
            </Button>
          </>
        }
      >
        <form
          id="add-card-form"
          className="space-y-4"
          onSubmit={(event) => {
            event.preventDefault()
            setAddCardOpen(false)
            flash('Payment method added')
          }}
        >
          <NativeSelect label="Card brand" defaultValue="Visa">
            <option value="Visa">Visa</option>
            <option value="Mastercard">Mastercard</option>
            <option value="Amex">American Express</option>
          </NativeSelect>
          <Input label="Card number" placeholder="1234 5678 9012 3456" inputMode="numeric" />
          <div className="grid gap-4 sm:grid-cols-2">
            <Input label="Expiry" placeholder="MM/YY" />
            <Input label="CVC" placeholder="123" inputMode="numeric" />
          </div>
          <Input label="Name on card" placeholder="Alex Liu" />
        </form>
      </Modal>

      <Modal
        open={cancelOpen}
        onClose={() => setCancelOpen(false)}
        title="Cancel subscription"
        description="We're sorry to see you go."
        footer={
          <>
            <Button variant="secondary" onClick={() => setCancelOpen(false)}>
              Keep subscription
            </Button>
            <Button variant="danger" onClick={() => setCancelOpen(false)}>
              Cancel subscription
            </Button>
          </>
        }
      >
        <p className="text-sm text-gray-600">
          Your workspace will stay on the {currentPlan.name} plan until {renewalDate}. After that, billing stops and
          you move to the free tier — projects become read-only.
        </p>
      </Modal>

      {notice && (
        <div className="fixed bottom-6 left-1/2 z-50 -translate-x-1/2 animate-scale-in rounded-lg bg-navy-900 px-4 py-2 text-sm font-medium text-white shadow-lg">
          {notice}
        </div>
      )}
    </>
  )
}
