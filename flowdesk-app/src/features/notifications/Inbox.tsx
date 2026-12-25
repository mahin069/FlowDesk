import { useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { appPaths } from '@/constants/routes'
import {
  Archive,
  AtSign,
  Bell,
  BellOff,
  Check,
  CheckCheck,
  Ellipsis,
  FolderKanban,
  Inbox as InboxIcon,
  ListTodo,
  Settings,
  Users,
} from 'lucide-react'
import { cn } from '@/lib/cn'
import type { Notification } from '@/types'
import { getUser, notifications } from '@/lib/data'
import { relativeTime } from '@/lib/format'
import { EmptyState, PageHeader, Tabs } from '@/components/common'
import { Avatar } from '@/components/ui/Avatar'
import { Badge } from '@/components/ui/Badge'
import { Button, IconButton } from '@/components/ui/Button'
import { Dropdown, MenuItem, MenuSeparator } from '@/components/ui/Dropdown'

type FilterValue = 'all' | 'unread' | Notification['category']

const CATEGORY_META: Record<
  Notification['category'],
  { label: string; color: 'accent' | 'indigo' | 'success' | 'warning' | 'gray'; icon: ReactNode }
> = {
  tasks: { label: 'Tasks', color: 'accent', icon: <ListTodo className="h-4 w-4" /> },
  projects: { label: 'Projects', color: 'indigo', icon: <FolderKanban className="h-4 w-4" /> },
  team: { label: 'Team', color: 'success', icon: <Users className="h-4 w-4" /> },
  mentions: { label: 'Mentions', color: 'warning', icon: <AtSign className="h-4 w-4" /> },
  system: { label: 'System', color: 'gray', icon: <Settings className="h-4 w-4" /> },
}

const FILTERS: { value: FilterValue; label: string; icon: ReactNode }[] = [
  { value: 'all', label: 'All', icon: <InboxIcon className="h-4 w-4" /> },
  { value: 'unread', label: 'Unread', icon: <Bell className="h-4 w-4" /> },
  ...(Object.keys(CATEGORY_META) as Notification['category'][]).map((category) => ({
    value: category as FilterValue,
    label: CATEGORY_META[category].label,
    icon: CATEGORY_META[category].icon,
  })),
]

export function Inbox() {
  const [items, setItems] = useState<Notification[]>(notifications)
  const [filter, setFilter] = useState<FilterValue>('all')

  const unreadCount = items.filter((item) => !item.read).length

  const filtered = items.filter((item) => {
    if (filter === 'all') return true
    if (filter === 'unread') return !item.read
    return item.category === filter
  })

  function countFor(value: FilterValue): number {
    if (value === 'all') return items.length
    if (value === 'unread') return unreadCount
    return items.filter((item) => item.category === value).length
  }

  function toggleRead(id: string) {
    setItems((current) => current.map((item) => (item.id === id ? { ...item, read: !item.read } : item)))
  }

  function markRead(id: string, read: boolean) {
    setItems((current) => current.map((item) => (item.id === id ? { ...item, read } : item)))
  }

  function archive(id: string) {
    setItems((current) => current.filter((item) => item.id !== id))
  }

  function markAllRead() {
    setItems((current) => current.map((item) => ({ ...item, read: true })))
  }

  return (
    <>
      <PageHeader
        eyebrow="Workspace"
        title="Inbox"
        description="Mentions, assignments and updates that need your attention."
        actions={
          <Button variant="secondary" leftIcon={<CheckCheck className="h-4 w-4" />} onClick={markAllRead}>
            Mark all as read
          </Button>
        }
      />

      <div className="mx-auto w-full max-w-content space-y-6 px-4 py-6 sm:px-6 lg:px-8">
        <div className="grid gap-6 lg:grid-cols-[220px_minmax(0,1fr)]">
          <div className="lg:hidden">
            <div className="fd-scroll -mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
              <Tabs
                variant="pill"
                value={filter}
                onChange={setFilter}
                items={FILTERS.map((item) => ({
                  value: item.value,
                  label: item.label,
                  icon: item.icon,
                  count: countFor(item.value),
                }))}
              />
            </div>
          </div>

          <nav className="hidden lg:block">
            <ul className="space-y-1">
              {FILTERS.map((item) => {
                const active = filter === item.value
                return (
                  <li key={item.value}>
                    <button
                      type="button"
                      onClick={() => setFilter(item.value)}
                      className={cn(
                        'flex w-full items-center gap-2.5 rounded-md px-3 py-2 text-sm font-medium transition-colors',
                        active ? 'bg-indigo-50 text-indigo-700' : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900',
                      )}
                    >
                      <span className={cn('[&_svg]:h-4 [&_svg]:w-4', active ? 'text-indigo-600' : 'text-gray-400')}>
                        {item.icon}
                      </span>
                      <span className="flex-1 text-left">{item.label}</span>
                      <span
                        className={cn(
                          'rounded-full px-1.5 py-0.5 text-2xs font-semibold tabular-nums',
                          active ? 'bg-indigo-100 text-indigo-700' : 'bg-gray-100 text-gray-500',
                        )}
                      >
                        {countFor(item.value)}
                      </span>
                    </button>
                  </li>
                )
              })}
            </ul>
            <div className="mt-4 rounded-lg border border-gray-200 bg-gray-25 p-3">
              <p className="text-xs text-gray-500">
                <span className="font-semibold text-gray-900">{unreadCount}</span> unread notifications
              </p>
            </div>
          </nav>

          <div className="min-w-0">
            {filtered.length === 0 ? (
              <div className="rounded-xl border border-gray-200 bg-white shadow-xs">
                <EmptyState
                  icon={<CheckCheck />}
                  title="You're all caught up"
                  description="No notifications match this filter."
                />
              </div>
            ) : (
              <ul className="divide-y divide-gray-100 overflow-hidden rounded-xl border border-gray-200 bg-white shadow-xs">
                {filtered.map((item) => {
                  const actor = getUser(item.actorId)
                  const meta = CATEGORY_META[item.category]
                  return (
                    <li
                      key={item.id}
                      onClick={() => toggleRead(item.id)}
                      className={cn(
                        'group flex cursor-pointer items-start gap-3 px-4 py-3.5 transition-colors sm:px-5',
                        item.read ? 'bg-white hover:bg-gray-25' : 'bg-indigo-25 hover:bg-indigo-50',
                      )}
                    >
                      <span className="mt-2 flex h-2 w-2 shrink-0 items-center justify-center">
                        {!item.read && <span className="h-2 w-2 rounded-full bg-indigo-600" />}
                      </span>
                      <Avatar name={actor.name} color={actor.swatch} size="lg" />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <p className={cn('truncate text-sm', item.read ? 'font-medium text-gray-700' : 'font-semibold text-gray-900')}>
                              {item.title}
                            </p>
                            <p className="mt-0.5 line-clamp-2 text-sm text-gray-500">{item.body}</p>
                          </div>
                          <span className="shrink-0 whitespace-nowrap text-2xs text-gray-400">
                            {relativeTime(item.createdAt)}
                          </span>
                        </div>
                        <div className="mt-2 flex flex-wrap items-center gap-2">
                          <Badge size="xs" color={meta.color} dot>
                            {meta.label}
                          </Badge>
                          {item.projectId && (
                            <Link
                              to={appPaths.projectDetail(item.projectId)}
                              onClick={(event) => event.stopPropagation()}
                              className="text-xs font-medium text-indigo-600 hover:text-indigo-700"
                            >
                              View project →
                            </Link>
                          )}
                        </div>
                      </div>
                      <div
                        className="flex shrink-0 items-center gap-1 transition-opacity lg:opacity-0 lg:group-hover:opacity-100 lg:focus-within:opacity-100"
                        onClick={(event) => event.stopPropagation()}
                      >
                        <IconButton
                          aria-label={item.read ? 'Mark as unread' : 'Mark as read'}
                          size="sm"
                          icon={item.read ? <Bell className="h-4 w-4" /> : <Check className="h-4 w-4" />}
                          onClick={() => markRead(item.id, !item.read)}
                        />
                        <Dropdown
                          widthClass="min-w-[184px]"
                          trigger={({ open, toggle }) => (
                            <IconButton
                              aria-label={`Actions for ${item.title}`}
                              size="sm"
                              active={open}
                              icon={<Ellipsis className="h-4 w-4" />}
                              onClick={toggle}
                            />
                          )}
                        >
                          <MenuItem icon={<Check />} onClick={() => markRead(item.id, true)}>
                            Mark as read
                          </MenuItem>
                          <MenuItem icon={<Archive />} onClick={() => archive(item.id)}>
                            Archive
                          </MenuItem>
                          <MenuSeparator />
                          <MenuItem icon={<BellOff />} onClick={() => archive(item.id)}>
                            Mute
                          </MenuItem>
                        </Dropdown>
                      </div>
                    </li>
                  )
                })}
              </ul>
            )}
          </div>
        </div>
      </div>
    </>
  )
}
