import { useState, type ReactNode } from 'react'
import {
  AlertTriangle,
  Archive,
  ArrowRightLeft,
  Check,
  Copy,
  Settings,
  ShieldCheck,
  SlidersHorizontal,
  Trash2,
  Upload,
  UserPlus,
  Users,
} from 'lucide-react'
import { cn } from '@/lib/cn'
import { users, workspace } from '@/lib/data'
import { formatDate } from '@/lib/format'
import { presenceMeta } from '@/lib/swatch'
import type { MemberRole, Presence, Swatch, User } from '@/types'
import { Avatar, UserCell } from '@/components/ui/Avatar'
import { Badge } from '@/components/ui/Badge'
import { Button, IconButton } from '@/components/ui/Button'
import { SectionCard } from '@/components/ui/Card'
import { Checkbox, Switch } from '@/components/ui/Checkbox'
import { Input, NativeSelect, Textarea } from '@/components/ui/Input'
import { Select } from '@/components/ui/Select'
import { InviteMemberModal, PageHeader, Modal } from '@/components/common'

type Section = 'general' | 'members' | 'roles' | 'preferences' | 'danger'

const WORKSPACE_ID = 'ws_4f9c2e7b81a3'

const ROLE_OPTIONS = [
  { value: 'Owner', label: 'Owner' },
  { value: 'Admin', label: 'Admin' },
  { value: 'Member', label: 'Member' },
  { value: 'Viewer', label: 'Viewer' },
]

const MATRIX_ROLES: MemberRole[] = ['Owner', 'Admin', 'Member', 'Viewer']
const CAPABILITIES = ['Create projects', 'Edit tasks', 'Invite members', 'Manage billing', 'Delete workspace']

const DEFAULT_PERMISSIONS: Record<string, boolean> = {
  'Create projects:Owner': true,
  'Create projects:Admin': true,
  'Create projects:Member': true,
  'Create projects:Viewer': false,
  'Edit tasks:Owner': true,
  'Edit tasks:Admin': true,
  'Edit tasks:Member': true,
  'Edit tasks:Viewer': false,
  'Invite members:Owner': true,
  'Invite members:Admin': true,
  'Invite members:Member': false,
  'Invite members:Viewer': false,
  'Manage billing:Owner': true,
  'Manage billing:Admin': false,
  'Manage billing:Member': false,
  'Manage billing:Viewer': false,
  'Delete workspace:Owner': true,
  'Delete workspace:Admin': false,
  'Delete workspace:Member': false,
  'Delete workspace:Viewer': false,
}

function presenceColor(presence: Presence): Swatch | 'gray' {
  return presence === 'online' ? 'success' : presence === 'away' ? 'warning' : presence === 'busy' ? 'danger' : 'gray'
}

export function WorkspaceSettings() {
  const [section, setSection] = useState<Section>('general')
  const [inviteOpen, setInviteOpen] = useState(false)

  const [name, setName] = useState(workspace.name)
  const [slug, setSlug] = useState(workspace.slug)
  const [description, setDescription] = useState(workspace.description)
  const [copied, setCopied] = useState(false)
  const [saved, setSaved] = useState(false)

  const [members, setMembers] = useState<User[]>(() => users)
  const [permissions, setPermissions] = useState<Record<string, boolean>>(DEFAULT_PERMISSIONS)
  const [prefs, setPrefs] = useState({
    digest: true,
    publicLinks: false,
    autoArchive: true,
    guestAccess: false,
  })
  const [visibility, setVisibility] = useState('workspace')
  const [timezone, setTimezone] = useState('GMT+8')

  const [dangerAction, setDangerAction] = useState<null | 'transfer' | 'archive' | 'delete'>(null)
  const [confirmName, setConfirmName] = useState('')

  function handleCopy() {
    void navigator.clipboard?.writeText(WORKSPACE_ID)
    setCopied(true)
    window.setTimeout(() => setCopied(false), 2000)
  }

  function handleSave() {
    setSaved(true)
    window.setTimeout(() => setSaved(false), 2000)
  }

  function updateRole(id: string, role: MemberRole) {
    setMembers((current) => current.map((member) => (member.id === id ? { ...member, role } : member)))
  }

  function removeMember(id: string) {
    setMembers((current) => current.filter((member) => member.id !== id))
  }

  function togglePermission(capability: string, role: MemberRole) {
    const key = `${capability}:${role}`
    setPermissions((current) => ({ ...current, [key]: !current[key] }))
  }

  function closeDanger() {
    setDangerAction(null)
    setConfirmName('')
  }

  const navItems: { value: Section; label: string; icon: ReactNode }[] = [
    { value: 'general', label: 'General', icon: <Settings /> },
    { value: 'members', label: 'Members', icon: <Users /> },
    { value: 'roles', label: 'Roles & permissions', icon: <ShieldCheck /> },
    { value: 'preferences', label: 'Preferences', icon: <SlidersHorizontal /> },
    { value: 'danger', label: 'Danger zone', icon: <AlertTriangle /> },
  ]

  return (
    <>
      <PageHeader
        eyebrow="Settings"
        title="Workspace settings"
        description="Manage your workspace profile, members, permissions and preferences."
      />

      <div className="mx-auto w-full max-w-content px-4 py-6 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-6 lg:flex-row">
          <nav className="no-scrollbar flex gap-1 overflow-x-auto lg:w-56 lg:shrink-0 lg:flex-col lg:overflow-visible">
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
            {section === 'general' && (
              <SectionCard
                title="Workspace profile"
                description={`Created on ${formatDate(workspace.createdAt)}`}
                footer={
                  <div className="flex items-center gap-3">
                    <Button onClick={handleSave}>Save changes</Button>
                    {saved && (
                      <span className="inline-flex items-center gap-1 text-sm font-medium text-success-700">
                        <Check className="h-4 w-4" /> Changes saved
                      </span>
                    )}
                  </div>
                }
              >
                <div className="space-y-5">
                  <div className="flex items-center gap-4">
                    <Avatar name={workspace.name} color="indigo" size="2xl" />
                    <div>
                      <p className="text-sm font-medium text-gray-900">Workspace logo</p>
                      <p className="mb-2 text-xs text-gray-500">PNG or SVG, up to 1 MB.</p>
                      <Button size="sm" variant="secondary" leftIcon={<Upload className="h-4 w-4" />}>
                        Change logo
                      </Button>
                    </div>
                  </div>

                  <Input label="Workspace name" value={name} onChange={(event) => setName(event.target.value)} />

                  <div className="flex flex-col gap-1.5">
                    <label htmlFor="ws-slug" className="text-sm font-medium text-gray-700">
                      Workspace URL
                    </label>
                    <div className="flex items-stretch rounded-md border border-gray-300 bg-white shadow-xs transition-colors focus-within:border-indigo-500 focus-within:ring-4 focus-within:ring-indigo-100">
                      <span className="inline-flex items-center border-r border-gray-200 bg-gray-50 px-3 text-sm text-gray-500">
                        flowdesk.app/
                      </span>
                      <input
                        id="ws-slug"
                        value={slug}
                        onChange={(event) => setSlug(event.target.value)}
                        placeholder="workspace-slug"
                        className="h-10 flex-1 rounded-r-md bg-transparent px-3 text-sm text-gray-900 outline-none"
                      />
                    </div>
                    <p className="text-xs text-gray-500">Used for public links to your workspace.</p>
                  </div>

                  <Textarea
                    label="Description"
                    rows={3}
                    value={description}
                    onChange={(event) => setDescription(event.target.value)}
                  />

                  <div className="flex flex-col gap-1.5">
                    <span className="text-sm font-medium text-gray-700">Workspace ID</span>
                    <div className="flex items-center gap-2 rounded-md border border-gray-300 bg-gray-50 px-3">
                      <code className="flex-1 truncate py-2 font-mono text-sm text-gray-600">{WORKSPACE_ID}</code>
                      <Button
                        size="xs"
                        variant={copied ? 'soft' : 'secondary'}
                        leftIcon={copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                        onClick={handleCopy}
                      >
                        {copied ? 'Copied' : 'Copy'}
                      </Button>
                    </div>
                    <p className="text-xs text-gray-500">Share this ID with support to identify your workspace.</p>
                  </div>
                </div>
              </SectionCard>
            )}

            {section === 'members' && (
              <SectionCard
                title="Members"
                description={`${members.length} people in this workspace`}
                bodyClassName="p-0"
                action={
                  <Button size="sm" leftIcon={<UserPlus className="h-4 w-4" />} onClick={() => setInviteOpen(true)}>
                    Invite member
                  </Button>
                }
              >
                <ul className="divide-y divide-gray-100">
                  {members.map((member) => (
                    <li key={member.id} className="flex flex-wrap items-center gap-3 px-5 py-3.5">
                      <UserCell user={member} secondary={member.email} className="min-w-[200px] flex-1" />
                      <div className="w-36">
                        <Select
                          size="sm"
                          value={member.role}
                          options={ROLE_OPTIONS}
                          onChange={(value) => updateRole(member.id, value as MemberRole)}
                          aria-label={`Role for ${member.name}`}
                          menuWidthClass="min-w-[160px]"
                        />
                      </div>
                      <Badge color={presenceColor(member.presence)} dot size="sm">
                        {presenceMeta[member.presence].label}
                      </Badge>
                      <IconButton
                        aria-label={`Remove ${member.name}`}
                        size="sm"
                        icon={<Trash2 className="h-4 w-4" />}
                        className="text-gray-400 hover:text-danger-600"
                        onClick={() => removeMember(member.id)}
                      />
                    </li>
                  ))}
                </ul>
              </SectionCard>
            )}

            {section === 'roles' && (
              <SectionCard
                title="Roles & permissions"
                description="Control what each role can do across the workspace."
                bodyClassName="p-0"
              >
                <div className="fd-scroll overflow-x-auto">
                  <table className="w-full min-w-[640px] text-left text-sm">
                    <thead>
                      <tr className="border-b border-gray-200">
                        <th className="px-5 py-3 text-2xs font-semibold uppercase tracking-wider text-gray-400">
                          Capability
                        </th>
                        {MATRIX_ROLES.map((role) => (
                          <th
                            key={role}
                            className="px-5 py-3 text-center text-2xs font-semibold uppercase tracking-wider text-gray-400"
                          >
                            {role}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {CAPABILITIES.map((capability) => (
                        <tr key={capability}>
                          <td className="px-5 py-3 font-medium text-gray-700">{capability}</td>
                          {MATRIX_ROLES.map((role) => (
                            <td key={role} className="px-5 py-3">
                              <span className="flex justify-center">
                                <Checkbox
                                  checked={permissions[`${capability}:${role}`]}
                                  onChange={() => togglePermission(capability, role)}
                                  aria-label={`${capability} for ${role}`}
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

            {section === 'preferences' && (
              <>
                <SectionCard title="Workspace preferences" description="Defaults applied across the workspace.">
                  <div className="space-y-4">
                    <Switch
                      label="Weekly digest email"
                      hint="Send a Monday summary of work completed and upcoming deadlines."
                      checked={prefs.digest}
                      onChange={(event) => setPrefs((current) => ({ ...current, digest: event.target.checked }))}
                    />
                    <Switch
                      label="Public project links"
                      hint="Allow projects to be shared with people outside the workspace."
                      checked={prefs.publicLinks}
                      onChange={(event) => setPrefs((current) => ({ ...current, publicLinks: event.target.checked }))}
                    />
                    <Switch
                      label="Auto-archive completed tasks"
                      hint="Move tasks to the archive 30 days after completion."
                      checked={prefs.autoArchive}
                      onChange={(event) => setPrefs((current) => ({ ...current, autoArchive: event.target.checked }))}
                    />
                    <Switch
                      label="Allow guest access"
                      hint="Let members invite guests with limited, project-scoped access."
                      checked={prefs.guestAccess}
                      onChange={(event) => setPrefs((current) => ({ ...current, guestAccess: event.target.checked }))}
                    />
                  </div>
                </SectionCard>

                <SectionCard title="Defaults" description="New projects and scheduling.">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <Select
                      label="Default project visibility"
                      value={visibility}
                      onChange={setVisibility}
                      className="w-full"
                      options={[
                        { value: 'private', label: 'Private — invited members only' },
                        { value: 'workspace', label: 'Workspace — visible to everyone' },
                        { value: 'public', label: 'Public — anyone with the link' },
                      ]}
                    />
                    <NativeSelect
                      label="Timezone"
                      value={timezone}
                      onChange={(event) => setTimezone(event.target.value)}
                    >
                      <option value="GMT-8">GMT-8 — Pacific Time</option>
                      <option value="GMT-5">GMT-5 — Eastern Time</option>
                      <option value="GMT+0">GMT+0 — London</option>
                      <option value="GMT+1">GMT+1 — Berlin</option>
                      <option value="GMT+8">GMT+8 — Singapore</option>
                      <option value="GMT+9">GMT+9 — Tokyo</option>
                    </NativeSelect>
                  </div>
                </SectionCard>
              </>
            )}

            {section === 'danger' && (
              <div className="rounded-xl border border-danger-200 bg-white shadow-xs">
                <div className="border-b border-danger-100 px-5 py-4">
                  <h3 className="text-md font-semibold text-danger-700">Danger zone</h3>
                  <p className="mt-0.5 text-sm text-gray-500">
                    Irreversible and destructive actions for this workspace.
                  </p>
                </div>
                <ul className="divide-y divide-gray-100">
                  <li className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-gray-900">Transfer ownership</p>
                      <p className="text-xs text-gray-500">Hand this workspace to another admin. You become an admin.</p>
                    </div>
                    <Button
                      variant="secondary"
                      leftIcon={<ArrowRightLeft className="h-4 w-4" />}
                      onClick={() => setDangerAction('transfer')}
                    >
                      Transfer ownership
                    </Button>
                  </li>
                  <li className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-gray-900">Archive workspace</p>
                      <p className="text-xs text-gray-500">Make the workspace read-only. You can restore it later.</p>
                    </div>
                    <Button
                      variant="secondary"
                      leftIcon={<Archive className="h-4 w-4" />}
                      onClick={() => setDangerAction('archive')}
                    >
                      Archive workspace
                    </Button>
                  </li>
                  <li className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-gray-900">Delete workspace</p>
                      <p className="text-xs text-gray-500">Permanently remove this workspace and all of its data.</p>
                    </div>
                    <Button
                      variant="danger"
                      leftIcon={<Trash2 className="h-4 w-4" />}
                      onClick={() => setDangerAction('delete')}
                    >
                      Delete workspace
                    </Button>
                  </li>
                </ul>
              </div>
            )}
          </div>
        </div>
      </div>

      <InviteMemberModal open={inviteOpen} onClose={() => setInviteOpen(false)} />

      <Modal
        open={dangerAction !== null}
        onClose={closeDanger}
        title={
          dangerAction === 'transfer'
            ? 'Transfer ownership'
            : dangerAction === 'archive'
              ? 'Archive workspace'
              : 'Delete workspace'
        }
        description={
          dangerAction === 'transfer'
            ? 'Choose a new owner for this workspace.'
            : dangerAction === 'archive'
              ? 'This workspace will become read-only.'
              : 'This action cannot be undone.'
        }
        footer={
          <>
            <Button variant="secondary" onClick={closeDanger}>
              Cancel
            </Button>
            {dangerAction === 'delete' ? (
              <Button variant="danger" disabled={confirmName !== workspace.name} onClick={closeDanger}>
                Delete workspace
              </Button>
            ) : dangerAction === 'transfer' ? (
              <Button variant="neutral" onClick={closeDanger}>
                Transfer
              </Button>
            ) : (
              <Button variant="neutral" onClick={closeDanger}>
                Archive
              </Button>
            )}
          </>
        }
      >
        {dangerAction === 'delete' ? (
          <div className="space-y-4">
            <div className="flex items-start gap-3 rounded-lg border border-danger-200 bg-danger-50 p-3">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-danger-600" />
              <p className="text-sm text-danger-700">
                All projects, tasks and files will be permanently deleted. There is no way to recover this data.
              </p>
            </div>
            <Input
              label={`Type “${workspace.name}” to confirm`}
              value={confirmName}
              onChange={(event) => setConfirmName(event.target.value)}
              placeholder={workspace.name}
            />
          </div>
        ) : dangerAction === 'transfer' ? (
          <NativeSelect label="New owner" defaultValue={members[1]?.id ?? members[0]?.id}>
            {members
              .filter((member) => member.role === 'Admin')
              .map((member) => (
                <option key={member.id} value={member.id}>
                  {member.name}
                </option>
              ))}
          </NativeSelect>
        ) : (
          <p className="text-sm text-gray-600">
            Archiving “{workspace.name}” makes it read-only for all members. You can reactivate it at any time from
            this screen.
          </p>
        )}
      </Modal>
    </>
  )
}
