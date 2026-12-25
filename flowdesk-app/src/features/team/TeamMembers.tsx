import { useState } from 'react'
import { Link } from 'react-router-dom'
import { appPaths } from '@/constants/routes'
import {
  Armchair,
  Clock,
  Ellipsis,
  LayoutGrid,
  List,
  Mail,
  MapPin,
  MessageSquare,
  UserCog,
  UserMinus,
  UserPlus,
  Users,
  ShieldCheck,
  Wifi,
} from 'lucide-react'
import { cn } from '@/lib/cn'
import type { MemberRole, User } from '@/types'
import { projects, users, workspace } from '@/lib/data'
import { formatDate } from '@/lib/format'
import { presenceMeta, roleMeta } from '@/lib/swatch'
import { EmptyState, InviteMemberModal, Modal, PageHeader, StatCard } from '@/components/common'
import { Card } from '@/components/ui/Card'
import { Avatar, UserCell } from '@/components/ui/Avatar'
import { Button, IconButton } from '@/components/ui/Button'
import { Dropdown, MenuItem, MenuSeparator } from '@/components/ui/Dropdown'
import { Textarea } from '@/components/ui/Input'
import { FilterChip } from '@/components/ui/Select'
import { SearchInput } from '@/components/ui/SearchInput'
import { Segmented } from '@/components/ui/Checkbox'

const ROLE_ORDER: MemberRole[] = ['Owner', 'Admin', 'Member', 'Viewer']

const ROLE_FILTER_OPTIONS = [
  { value: 'all', label: 'All' },
  { value: 'Owner', label: 'Owner' },
  { value: 'Admin', label: 'Admin' },
  { value: 'Member', label: 'Member' },
  { value: 'Viewer', label: 'Viewer' },
]

function RoleBadge({ role }: { role: MemberRole }) {
  return (
    <span
      className={cn(
        'inline-flex h-6 items-center gap-1.5 rounded-full border px-2 text-xs font-medium',
        roleMeta[role].chip,
      )}
    >
      <span className={cn('h-1.5 w-1.5 rounded-full', roleMeta[role].dot)} />
      {role}
    </span>
  )
}

export function TeamMembers() {
  const [members, setMembers] = useState<User[]>(users)
  const [query, setQuery] = useState('')
  const [role, setRole] = useState('all')
  const [view, setView] = useState<'cards' | 'table'>('cards')
  const [inviteOpen, setInviteOpen] = useState(false)
  const [messageUser, setMessageUser] = useState<User | null>(null)

  const filtered = members.filter((user) => {
    const term = query.trim().toLowerCase()
    const matchesQuery =
      term === '' ||
      user.name.toLowerCase().includes(term) ||
      user.email.toLowerCase().includes(term) ||
      user.title.toLowerCase().includes(term)
    const matchesRole = role === 'all' || user.role === role
    return matchesQuery && matchesRole
  })

  const onlineCount = members.filter((user) => user.presence === 'online').length
  const adminCount = members.filter((user) => user.role === 'Admin').length
  const availableSeats = workspace.seats - workspace.members

  function projectsFor(userId: string) {
    return projects.filter((project) => project.managerId === userId || project.memberIds.includes(userId))
  }

  function cycleRole(userId: string) {
    setMembers((current) =>
      current.map((user) =>
        user.id === userId
          ? { ...user, role: ROLE_ORDER[(ROLE_ORDER.indexOf(user.role) + 1) % ROLE_ORDER.length] }
          : user,
      ),
    )
  }

  function removeMember(userId: string) {
    setMembers((current) => current.filter((user) => user.id !== userId))
  }

  function renderActions(user: User) {
    return (
      <Dropdown
        widthClass="min-w-[190px]"
        trigger={({ open, toggle }) => (
          <IconButton
            aria-label={`Actions for ${user.name}`}
            size="sm"
            active={open}
            icon={<Ellipsis className="h-4 w-4" />}
            onClick={toggle}
          />
        )}
      >
        <MenuItem icon={<MessageSquare />} onClick={() => setMessageUser(user)}>
          Message
        </MenuItem>
        <MenuItem icon={<UserCog />} onClick={() => cycleRole(user.id)}>
          Assign role
        </MenuItem>
        <MenuSeparator />
        <MenuItem danger icon={<UserMinus />} onClick={() => removeMember(user.id)}>
          Remove
        </MenuItem>
      </Dropdown>
    )
  }

  return (
    <>
      <PageHeader
        eyebrow="Workspace"
        title="Team Members"
        description={`Manage who's in ${workspace.name} and what they can do.`}
        actions={
          <Button leftIcon={<UserPlus className="h-4 w-4" />} onClick={() => setInviteOpen(true)}>
            Invite member
          </Button>
        }
      />

      <div className="mx-auto w-full max-w-content space-y-6 px-4 py-6 sm:px-6 lg:px-8">
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard label="Total members" value={workspace.members} icon={<Users />} color="indigo" />
          <StatCard label="Online now" value={onlineCount} icon={<Wifi />} color="success" />
          <StatCard label="Admins" value={adminCount} icon={<ShieldCheck />} color="accent" />
          <StatCard
            label="Available seats"
            value={availableSeats}
            icon={<Armchair />}
            color="warning"
            footer={`${workspace.members} of ${workspace.seats} seats used`}
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-1 flex-wrap items-center gap-2">
            <SearchInput
              value={query}
              onValueChange={setQuery}
              searchSize="sm"
              placeholder="Search by name, email or title…"
              className="max-w-xs"
            />
            <FilterChip label="Role" value={role} options={ROLE_FILTER_OPTIONS} onChange={setRole} />
          </div>
          <Segmented
            size="sm"
            value={view}
            onChange={setView}
            items={[
              { value: 'cards', label: 'Cards', icon: <LayoutGrid className="h-4 w-4" /> },
              { value: 'table', label: 'Table', icon: <List className="h-4 w-4" /> },
            ]}
          />
        </div>

        {filtered.length === 0 ? (
          <div className="rounded-xl border border-gray-200 bg-white shadow-xs">
            <EmptyState
              icon={<Users />}
              title="No members found"
              description="Try a different search term or role filter."
            />
          </div>
        ) : view === 'cards' ? (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {filtered.map((user) => {
              const userProjects = projectsFor(user.id)
              return (
                <Card key={user.id} className="flex flex-col gap-4">
                  <div className="flex items-start gap-3">
                    <Avatar name={user.name} color={user.swatch} presence={user.presence} size="2xl" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-md font-semibold text-gray-900">{user.name}</p>
                      <p className="truncate text-sm text-gray-500">{user.title}</p>
                      <div className="mt-1.5">
                        <RoleBadge role={user.role} />
                      </div>
                    </div>
                    {renderActions(user)}
                  </div>

                  <div className="space-y-1.5 text-sm text-gray-600">
                    <p className="flex items-center gap-2">
                      <Mail className="h-4 w-4 shrink-0 text-gray-400" />
                      <span className="truncate">{user.email}</span>
                    </p>
                    <p className="flex items-center gap-2">
                      <MapPin className="h-4 w-4 shrink-0 text-gray-400" />
                      <span className="truncate">
                        {user.location} · {user.timezone}
                      </span>
                    </p>
                    <p className="flex items-center gap-2">
                      <Clock className="h-4 w-4 shrink-0 text-gray-400" />
                      <span className="truncate">{user.department} · joined {formatDate(user.joinedAt)}</span>
                    </p>
                  </div>

                  <div>
                    <p className="mb-1.5 text-2xs font-semibold uppercase tracking-wider text-gray-400">
                      {userProjects.length === 1 ? '1 project' : `${userProjects.length} projects`}
                    </p>
                    <div className="flex flex-wrap items-center gap-1.5">
                      {userProjects.slice(0, 3).map((project) => (
                        <span
                          key={project.id}
                          className="inline-flex items-center rounded-sm bg-navy-900 px-1.5 py-0.5 text-2xs font-bold text-white"
                        >
                          {project.key}
                        </span>
                      ))}
                      {userProjects.length > 3 && (
                        <span className="text-2xs font-medium text-gray-400">+{userProjects.length - 3}</span>
                      )}
                      {userProjects.length === 0 && <span className="text-2xs text-gray-400">No projects yet</span>}
                    </div>
                  </div>

                  <div className="mt-auto border-t border-gray-100 pt-3">
                    <Link
                      to={appPaths.profile}
                      className="inline-flex h-8 items-center gap-1.5 rounded-md border border-gray-300 bg-white px-3 text-sm font-medium text-gray-700 shadow-xs transition-colors hover:bg-gray-50"
                    >
                      View profile
                    </Link>
                  </div>
                </Card>
              )
            })}
          </div>
        ) : (
          <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-xs">
            <div className="fd-scroll overflow-x-auto">
              <table className="w-full min-w-[860px] text-left">
                <thead>
                  <tr className="border-b border-gray-200 bg-gray-25 text-2xs font-semibold uppercase tracking-wider text-gray-400">
                    <th className="px-4 py-3 font-semibold">Member</th>
                    <th className="px-4 py-3 font-semibold">Role</th>
                    <th className="px-4 py-3 font-semibold">Department</th>
                    <th className="px-4 py-3 font-semibold">Location</th>
                    <th className="px-4 py-3 font-semibold">Projects</th>
                    <th className="px-4 py-3 font-semibold">Status</th>
                    <th className="px-4 py-3 text-right font-semibold">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {filtered.map((user) => (
                    <tr key={user.id} className="transition-colors hover:bg-gray-25">
                      <td className="px-4 py-3">
                        <UserCell user={user} secondary={user.email} />
                      </td>
                      <td className="px-4 py-3">
                        <RoleBadge role={user.role} />
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-600">{user.department}</td>
                      <td className="px-4 py-3 text-sm text-gray-600">{user.location}</td>
                      <td className="px-4 py-3 text-sm tabular-nums text-gray-600">{projectsFor(user.id).length}</td>
                      <td className="px-4 py-3">
                        <span className="inline-flex items-center gap-2 text-sm text-gray-600">
                          <span className={cn('h-2 w-2 rounded-full', presenceMeta[user.presence].dot)} />
                          {presenceMeta[user.presence].label}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex justify-end">{renderActions(user)}</div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      <InviteMemberModal open={inviteOpen} onClose={() => setInviteOpen(false)} />

      <Modal
        open={messageUser !== null}
        onClose={() => setMessageUser(null)}
        title={messageUser ? `Message ${messageUser.name}` : 'Message'}
        description="Send a direct message to this teammate."
        footer={
          <>
            <Button variant="secondary" onClick={() => setMessageUser(null)}>
              Cancel
            </Button>
            <Button onClick={() => setMessageUser(null)}>Send message</Button>
          </>
        }
      >
        <Textarea
          label="Message"
          rows={4}
          placeholder={messageUser ? `Write a message to ${messageUser.name}…` : 'Write a message…'}
        />
      </Modal>
    </>
  )
}
