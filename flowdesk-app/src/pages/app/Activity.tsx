import { useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { appPaths } from '@/constants/routes'
import {
  Activity as ActivityIcon,
  Building,
  FileText,
  FolderKanban,
  ListTodo,
  MessageSquare,
  UserPlus,
} from 'lucide-react'
import type { ActivityEvent } from '@/types'
import { activity, getUser, workspace } from '@/lib/data'
import { addDays, formatDate, isSameDay, isToday, relativeTime, startOfDay } from '@/lib/format'
import { swatch } from '@/lib/swatch'
import { EmptyState, PageHeader, SectionCard } from '@/components/common'
import { Avatar } from '@/components/ui/Avatar'
import { FilterChip } from '@/components/ui/Select'
import { SearchInput } from '@/components/ui/SearchInput'
import { HorizontalBarList } from '@/components/charts'

const TYPE_META: Record<
  ActivityEvent['targetType'],
  { label: string; color: string; icon: ReactNode }
> = {
  project: { label: 'Projects', color: swatch.indigo.chart, icon: <FolderKanban className="h-4 w-4" /> },
  task: { label: 'Tasks', color: swatch.accent.chart, icon: <ListTodo className="h-4 w-4" /> },
  member: { label: 'Members', color: swatch.success.chart, icon: <UserPlus className="h-4 w-4" /> },
  file: { label: 'Files', color: swatch.warning.chart, icon: <FileText className="h-4 w-4" /> },
  comment: { label: 'Comments', color: swatch.navy.chart, icon: <MessageSquare className="h-4 w-4" /> },
  workspace: { label: 'Workspace', color: '#667085', icon: <Building className="h-4 w-4" /> },
}

const CATEGORY_OPTIONS = [
  { value: 'all', label: 'All' },
  { value: 'projects', label: 'Projects' },
  { value: 'tasks', label: 'Tasks' },
  { value: 'members', label: 'Members' },
  { value: 'files', label: 'Files' },
  { value: 'comments', label: 'Comments' },
]

const CATEGORY_TYPE: Record<string, ActivityEvent['targetType']> = {
  projects: 'project',
  tasks: 'task',
  members: 'member',
  files: 'file',
  comments: 'comment',
}

export function Activity() {
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('all')

  const filtered = activity.filter((event) => {
    const term = query.trim().toLowerCase()
    const actor = getUser(event.actorId)
    const matchesQuery =
      term === '' ||
      event.action.toLowerCase().includes(term) ||
      event.target.toLowerCase().includes(term) ||
      actor.name.toLowerCase().includes(term)
    const matchesCategory = category === 'all' || event.targetType === CATEGORY_TYPE[category]
    return matchesQuery && matchesCategory
  })

  const sorted = [...filtered].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
  )

  const groups: { key: string; date: Date; items: ActivityEvent[] }[] = []
  for (const event of sorted) {
    const day = startOfDay(event.createdAt)
    const existing = groups.find((group) => isSameDay(group.date, day))
    if (existing) existing.items.push(event)
    else groups.push({ key: day.toISOString(), date: day, items: [event] })
  }

  function dayLabel(date: Date): string {
    if (isToday(date)) return 'Today'
    if (isSameDay(date, addDays(new Date(), -1))) return 'Yesterday'
    return formatDate(date)
  }

  const summary = (Object.keys(TYPE_META) as ActivityEvent['targetType'][])
    .map((type) => ({
      label: TYPE_META[type].label,
      value: activity.filter((event) => event.targetType === type).length,
      color: TYPE_META[type].color,
    }))
    .filter((item) => item.value > 0)

  const actorCounts = new Map<string, number>()
  for (const event of activity) {
    actorCounts.set(event.actorId, (actorCounts.get(event.actorId) ?? 0) + 1)
  }
  const mostActive = [...actorCounts.entries()]
    .map(([userId, value]) => ({ userId, value }))
    .sort((a, b) => b.value - a.value)
    .slice(0, 5)

  return (
    <>
      <PageHeader
        eyebrow="Workspace"
        title="Activity"
        description={`Everything that's happened across ${workspace.name}.`}
        actions={<FilterChip label="Category" value={category} options={CATEGORY_OPTIONS} onChange={setCategory} />}
      />

      <div className="mx-auto w-full max-w-content space-y-6 px-4 py-6 sm:px-6 lg:px-8">
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="lg:col-span-2">
            <SearchInput
              value={query}
              onValueChange={setQuery}
              searchSize="sm"
              placeholder="Search by action, target or person…"
              className="mb-4 max-w-sm"
            />

            {groups.length === 0 ? (
              <div className="rounded-xl border border-gray-200 bg-white shadow-xs">
                <EmptyState
                  icon={<ActivityIcon />}
                  title="No activity found"
                  description="Try a different search term or category filter."
                />
              </div>
            ) : (
              <div className="relative">
                <div className="absolute bottom-2 left-[19px] top-2 w-px bg-gray-200" aria-hidden="true" />
                {groups.map((group) => (
                  <div key={group.key} className="relative">
                    <div className="sticky top-0 z-10 bg-gray-50 py-2">
                      <span className="fd-eyebrow">{dayLabel(group.date)}</span>
                    </div>
                    <ul className="space-y-4 pb-4">
                      {group.items.map((event) => {
                        const actor = getUser(event.actorId)
                        const meta = TYPE_META[event.targetType]
                        return (
                          <li key={event.id} className="relative flex gap-4">
                            <Avatar
                              name={actor.name}
                              color={actor.swatch}
                              size="lg"
                              className="relative z-10 ring-4 ring-gray-50"
                            />
                            <div className="min-w-0 flex-1 pt-1">
                              <p className="text-sm leading-6 text-gray-600">
                                <span className="font-semibold text-gray-900">{actor.name}</span>{' '}
                                <span>{event.action}</span>{' '}
                                {event.projectId ? (
                                  <Link
                                    to={appPaths.projectDetail(event.projectId)}
                                    className="font-medium text-gray-800 transition-colors hover:text-indigo-600"
                                  >
                                    {event.target}
                                  </Link>
                                ) : (
                                  <span className="font-medium text-gray-800">{event.target}</span>
                                )}
                              </p>
                              {event.meta && <p className="mt-0.5 text-xs text-gray-500">{event.meta}</p>}
                              <p className="mt-1 flex items-center gap-2 text-2xs text-gray-400">
                                <span
                                  className="h-1.5 w-1.5 rounded-full"
                                  style={{ backgroundColor: meta.color }}
                                />
                                {meta.label} · {relativeTime(event.createdAt)}
                              </p>
                            </div>
                          </li>
                        )
                      })}
                    </ul>
                  </div>
                ))}
              </div>
            )}
          </div>

          <aside className="space-y-4">
            <SectionCard title="Activity summary" description="Events by type">
              <HorizontalBarList items={summary} />
            </SectionCard>

            <SectionCard title="Most active" description="Team members by activity" bodyClassName="p-0">
              <ul className="divide-y divide-gray-100">
                {mostActive.map(({ userId, value }) => {
                  const user = getUser(userId)
                  return (
                    <li key={userId} className="flex items-center gap-3 px-5 py-3">
                      <Avatar name={user.name} color={user.swatch} size="md" presence={user.presence} />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium text-gray-900">{user.name}</p>
                        <p className="truncate text-xs text-gray-500">{user.title}</p>
                      </div>
                      <span className="shrink-0 text-sm font-semibold tabular-nums text-gray-900">{value}</span>
                    </li>
                  )
                })}
              </ul>
            </SectionCard>
          </aside>
        </div>
      </div>
    </>
  )
}
