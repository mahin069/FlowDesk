import { useState, type ReactNode } from 'react'
import {
  Bell,
  CalendarDays,
  Camera,
  Clock,
  Download,
  KeyRound,
  Lock,
  LogOut,
  Mail,
  MapPin,
  Monitor,
  Settings,
  Smartphone,
  Trash2,
  User,
} from 'lucide-react'
import { cn } from '@/lib/cn'
import { currentUser, myTasks, projects, teamProductivity } from '@/lib/data'
import { formatDate } from '@/lib/format'
import { presenceMeta } from '@/lib/swatch'
import type { MemberRole, Presence, Swatch } from '@/types'
import { Avatar } from '@/components/ui/Avatar'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { SectionCard } from '@/components/ui/Card'
import { Segmented, Switch } from '@/components/ui/Checkbox'
import { Input, NativeSelect, Textarea } from '@/components/ui/Input'
import { Select } from '@/components/ui/Select'
import { Modal, PageHeader } from '@/components/common'

type Section = 'profile' | 'security' | 'notifications' | 'account'
type Channel = 'email' | 'push' | 'inApp'

const NOTIFICATION_ROWS = ['Mentions', 'Assignments', 'Deadlines', 'Project updates', 'Weekly digest', 'Marketing']

const DEFAULT_NOTIFICATIONS: Record<string, Record<Channel, boolean>> = NOTIFICATION_ROWS.reduce<
  Record<string, Record<Channel, boolean>>
>((accumulator, row) => {
  accumulator[row] = {
    email: row !== 'Marketing',
    push: row === 'Mentions' || row === 'Assignments',
    inApp: true,
  }
  return accumulator
}, {})

const SESSIONS = [
  { id: 's1', device: 'MacBook Pro · Chrome', location: 'Singapore, SG', last: 'Active now', current: true, icon: Monitor },
  { id: 's2', device: 'iPhone 15 · FlowDesk app', location: 'Singapore, SG', last: '2 hours ago', current: false, icon: Smartphone },
  { id: 's3', device: 'Windows · Edge', location: 'London, UK', last: '3 days ago', current: false, icon: Monitor },
]

function roleSwatch(role: MemberRole): Swatch | 'gray' {
  return role === 'Owner' ? 'indigo' : role === 'Admin' ? 'accent' : role === 'Member' ? 'navy' : 'gray'
}

function presenceColor(presence: Presence): Swatch | 'gray' {
  return presence === 'online' ? 'success' : presence === 'away' ? 'warning' : presence === 'busy' ? 'danger' : 'gray'
}

export function UserProfile() {
  const [section, setSection] = useState<Section>('profile')

  const [name, setName] = useState(currentUser.name)
  const [title, setTitle] = useState(currentUser.title)
  const [email, setEmail] = useState(currentUser.email)
  const [phone, setPhone] = useState('+65 8123 4567')
  const [location, setLocation] = useState(currentUser.location)
  const [timezone, setTimezone] = useState(currentUser.timezone)
  const [bio, setBio] = useState(
    'Product lead at Northwind Studio. Focused on shipping calm, reliable software with a small team.',
  )
  const [saved, setSaved] = useState(false)

  const [twoFactor, setTwoFactor] = useState(true)
  const [sessions, setSessions] = useState(SESSIONS)
  const [notifications, setNotifications] = useState(DEFAULT_NOTIFICATIONS)

  const [landing, setLanding] = useState('dashboard')
  const [language, setLanguage] = useState('en-US')
  const [theme, setTheme] = useState<'light' | 'dark' | 'system'>('light')
  const [exported, setExported] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)

  const memberProjects = projects.filter((project) => project.memberIds.includes(currentUser.id)).length
  const productivity = teamProductivity.find((member) => member.userId === currentUser.id)
  const onTime = productivity?.onTime ?? 0

  function handleSave() {
    setSaved(true)
    window.setTimeout(() => setSaved(false), 2000)
  }

  function toggleChannel(row: string, channel: Channel) {
    setNotifications((current) => ({
      ...current,
      [row]: { ...current[row], [channel]: !current[row][channel] },
    }))
  }

  const navItems: { value: Section; label: string; icon: ReactNode }[] = [
    { value: 'profile', label: 'Profile', icon: <User /> },
    { value: 'security', label: 'Security', icon: <Lock /> },
    { value: 'notifications', label: 'Notifications', icon: <Bell /> },
    { value: 'account', label: 'Account', icon: <Settings /> },
  ]

  return (
    <>
      <PageHeader
        eyebrow="Account"
        title={currentUser.name}
        description={`${currentUser.title} · ${currentUser.department}`}
      />

      <div className="mx-auto w-full max-w-content space-y-6 px-4 py-6 sm:px-6 lg:px-8">
        <div className="fd-card p-6">
          <div className="flex flex-col gap-6 sm:flex-row sm:items-start">
            <div className="relative shrink-0">
              <Avatar name={currentUser.name} color={currentUser.swatch} size="2xl" presence={currentUser.presence} />
              <button
                type="button"
                aria-label="Change photo"
                className="absolute -bottom-1 -right-1 flex h-8 w-8 items-center justify-center rounded-full border border-gray-200 bg-white text-gray-600 shadow-xs transition-colors hover:bg-gray-50"
              >
                <Camera className="h-4 w-4" />
              </button>
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-xl font-semibold tracking-[-0.02em] text-gray-900">{currentUser.name}</h2>
                <Badge color={roleSwatch(currentUser.role)} dot>
                  {currentUser.role}
                </Badge>
                <Badge color={presenceColor(currentUser.presence)} dot>
                  {presenceMeta[currentUser.presence].label}
                </Badge>
              </div>
              <p className="mt-0.5 text-sm font-medium text-gray-700">{currentUser.title}</p>
              <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-sm text-gray-500">
                <span className="inline-flex items-center gap-1.5">
                  <Mail className="h-4 w-4" /> {currentUser.email}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="h-4 w-4" /> {currentUser.location}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Clock className="h-4 w-4" /> {currentUser.timezone}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CalendarDays className="h-4 w-4" /> Member since {formatDate(currentUser.joinedAt)}
                </span>
              </div>
            </div>

            <div className="grid shrink-0 grid-cols-3 gap-3 sm:w-64">
              {[
                { label: 'Projects', value: memberProjects },
                { label: 'Tasks', value: myTasks.length },
                { label: 'On time', value: `${onTime}%` },
              ].map((stat) => (
                <div key={stat.label} className="rounded-lg border border-gray-200 bg-gray-25 p-3 text-center">
                  <p className="text-xl font-semibold tracking-[-0.02em] text-gray-900">{stat.value}</p>
                  <p className="text-2xs font-medium uppercase tracking-wide text-gray-500">{stat.label}</p>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-6 lg:flex-row">
          <nav className="no-scrollbar flex gap-1 overflow-x-auto lg:w-52 lg:shrink-0 lg:flex-col lg:overflow-visible">
            {navItems.map((item) => (
              <button
                key={item.value}
                type="button"
                onClick={() => setSection(item.value)}
                className={cn(
                  'inline-flex shrink-0 items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors lg:w-full',
                  section === item.value
                    ? 'bg-indigo-50 text-indigo-700'
                    : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900',
                )}
              >
                <span className="[&_svg]:h-4 [&_svg]:w-4">{item.icon}</span>
                {item.label}
              </button>
            ))}
          </nav>

          <div className="min-w-0 flex-1 space-y-6">
            {section === 'profile' && (
              <SectionCard
                title="Personal information"
                description="This information is visible to everyone in the workspace."
                footer={
                  <div className="flex items-center gap-3">
                    <Button variant="secondary">Cancel</Button>
                    <Button onClick={handleSave}>Save changes</Button>
                    {saved && <span className="text-sm font-medium text-success-700">Saved</span>}
                  </div>
                }
              >
                <div className="space-y-5">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <Input label="Full name" value={name} onChange={(event) => setName(event.target.value)} />
                    <Input label="Title" value={title} onChange={(event) => setTitle(event.target.value)} />
                    <Input
                      label="Email"
                      type="email"
                      value={email}
                      onChange={(event) => setEmail(event.target.value)}
                    />
                    <Input label="Phone" value={phone} onChange={(event) => setPhone(event.target.value)} />
                    <Input label="Location" value={location} onChange={(event) => setLocation(event.target.value)} />
                    <NativeSelect label="Timezone" value={timezone} onChange={(event) => setTimezone(event.target.value)}>
                      <option value="GMT-8">GMT-8 — Pacific Time</option>
                      <option value="GMT-5">GMT-5 — Eastern Time</option>
                      <option value="GMT+0">GMT+0 — London</option>
                      <option value="GMT+1">GMT+1 — Berlin</option>
                      <option value="GMT+8">GMT+8 — Singapore</option>
                      <option value="GMT+9">GMT+9 — Tokyo</option>
                    </NativeSelect>
                  </div>
                  <Textarea label="Bio" rows={3} value={bio} onChange={(event) => setBio(event.target.value)} />
                </div>
              </SectionCard>
            )}

            {section === 'security' && (
              <>
                <SectionCard title="Change password" description="Use at least 8 characters with a mix of letters and numbers.">
                  <form
                    className="grid gap-4 sm:grid-cols-3"
                    onSubmit={(event) => {
                      event.preventDefault()
                    }}
                  >
                    <Input label="Current password" type="password" placeholder="••••••••" />
                    <Input label="New password" type="password" placeholder="••••••••" />
                    <Input label="Confirm password" type="password" placeholder="••••••••" />
                    <div className="sm:col-span-3">
                      <Button type="submit" leftIcon={<KeyRound className="h-4 w-4" />}>
                        Update password
                      </Button>
                    </div>
                  </form>
                </SectionCard>

                <SectionCard title="Two-factor authentication" description="Add an extra layer of security to your account.">
                  <Switch
                    label="Require a verification code at sign-in"
                    hint="Use an authenticator app to generate a one-time code."
                    checked={twoFactor}
                    onChange={(event) => setTwoFactor(event.target.checked)}
                  />
                </SectionCard>

                <SectionCard title="Active sessions" description="Devices currently signed in to your account." bodyClassName="p-0">
                  <ul className="divide-y divide-gray-100">
                    {sessions.map((session) => {
                      const DeviceIcon = session.icon
                      return (
                        <li key={session.id} className="flex items-center gap-4 px-5 py-3.5">
                          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-gray-200 bg-gray-25 text-gray-500">
                            <DeviceIcon className="h-4 w-4" />
                          </span>
                          <div className="min-w-0 flex-1">
                            <p className="flex items-center gap-2 text-sm font-medium text-gray-900">
                              <span className="truncate">{session.device}</span>
                              {session.current && (
                                <Badge size="xs" color="success" dot>
                                  This device
                                </Badge>
                              )}
                            </p>
                            <p className="text-xs text-gray-500">
                              {session.location} · {session.last}
                            </p>
                          </div>
                          <Button
                            size="sm"
                            variant="secondary"
                            leftIcon={<LogOut className="h-4 w-4" />}
                            disabled={session.current}
                            onClick={() => setSessions((current) => current.filter((item) => item.id !== session.id))}
                          >
                            Revoke
                          </Button>
                        </li>
                      )
                    })}
                  </ul>
                </SectionCard>
              </>
            )}

            {section === 'notifications' && (
              <SectionCard
                title="Notification preferences"
                description="Choose how you want to be notified about each category."
                bodyClassName="p-0"
              >
                <div className="fd-scroll overflow-x-auto">
                  <table className="w-full min-w-[480px] text-left text-sm">
                    <thead>
                      <tr className="border-b border-gray-200">
                        <th className="px-5 py-3 text-2xs font-semibold uppercase tracking-wider text-gray-400">
                          Category
                        </th>
                        {(['email', 'push', 'inApp'] as Channel[]).map((channel) => (
                          <th
                            key={channel}
                            className="px-5 py-3 text-center text-2xs font-semibold uppercase tracking-wider text-gray-400"
                          >
                            {channel === 'inApp' ? 'In-app' : channel}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {NOTIFICATION_ROWS.map((row) => (
                        <tr key={row}>
                          <td className="px-5 py-3 font-medium text-gray-700">{row}</td>
                          {(['email', 'push', 'inApp'] as Channel[]).map((channel) => (
                            <td key={channel} className="px-5 py-3">
                              <span className="flex justify-center">
                                <Switch
                                  checked={notifications[row][channel]}
                                  onChange={() => toggleChannel(row, channel)}
                                  aria-label={`${row} via ${channel}`}
                                />
                              </span>
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </SectionCard>
            )}

            {section === 'account' && (
              <>
                <SectionCard title="Preferences" description="Personalise your FlowDesk experience.">
                  <div className="space-y-5">
                    <div className="grid gap-4 sm:grid-cols-2">
                      <Select
                        label="Default landing page"
                        value={landing}
                        onChange={setLanding}
                        className="w-full"
                        options={[
                          { value: 'dashboard', label: 'Dashboard' },
                          { value: 'tasks', label: 'My tasks' },
                          { value: 'projects', label: 'Projects' },
                          { value: 'inbox', label: 'Inbox' },
                        ]}
                      />
                      <Select
                        label="Language"
                        value={language}
                        onChange={setLanguage}
                        className="w-full"
                        options={[
                          { value: 'en-US', label: 'English (US)' },
                          { value: 'en-GB', label: 'English (UK)' },
                          { value: 'de-DE', label: 'Deutsch' },
                          { value: 'ja-JP', label: '日本語' },
                        ]}
                      />
                    </div>
                    <div className="flex items-center justify-between gap-4">
                      <div>
                        <p className="text-sm font-medium text-gray-900">Theme</p>
                        <p className="text-xs text-gray-500">Choose how FlowDesk looks on this device.</p>
                      </div>
                      <Segmented
                        value={theme}
                        onChange={setTheme}
                        items={[
                          { value: 'light', label: 'Light' },
                          { value: 'dark', label: 'Dark' },
                          { value: 'system', label: 'System' },
                        ]}
                      />
                    </div>
                  </div>
                </SectionCard>

                <div className="rounded-xl border border-gray-200 bg-white shadow-xs">
                  <div className="border-b border-gray-100 px-5 py-4">
                    <h3 className="text-md font-semibold text-gray-900">Data & account</h3>
                    <p className="mt-0.5 text-sm text-gray-500">Export or permanently remove your account.</p>
                  </div>
                  <ul className="divide-y divide-gray-100">
                    <li className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-gray-900">Export my data</p>
                        <p className="text-xs text-gray-500">Download a copy of your profile, tasks and activity.</p>
                      </div>
                      <div className="flex items-center gap-3">
                        {exported && <span className="text-sm font-medium text-success-700">Export started</span>}
                        <Button
                          variant="secondary"
                          leftIcon={<Download className="h-4 w-4" />}
                          onClick={() => {
                            setExported(true)
                            window.setTimeout(() => setExported(false), 2000)
                          }}
                        >
                          Export my data
                        </Button>
                      </div>
                    </li>
                    <li className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-gray-900">Delete account</p>
                        <p className="text-xs text-gray-500">
                          Remove your account and personal data from this workspace.
                        </p>
                      </div>
                      <Button
                        variant="danger-secondary"
                        leftIcon={<Trash2 className="h-4 w-4" />}
                        onClick={() => setDeleteOpen(true)}
                      >
                        Delete account
                      </Button>
                    </li>
                  </ul>
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      <Modal
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        title="Delete account"
        description="This will permanently remove your account."
        footer={
          <>
            <Button variant="secondary" onClick={() => setDeleteOpen(false)}>
              Cancel
            </Button>
            <Button variant="danger" onClick={() => setDeleteOpen(false)}>
              Delete account
            </Button>
          </>
        }
      >
        <div className="flex items-start gap-3 rounded-lg border border-danger-200 bg-danger-50 p-3">
          <Trash2 className="mt-0.5 h-4 w-4 shrink-0 text-danger-600" />
          <p className="text-sm text-danger-700">
            You will be removed from all projects and your assignments will be reassigned. This action cannot be undone.
          </p>
        </div>
      </Modal>
    </>
  )
}
