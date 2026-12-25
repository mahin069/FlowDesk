import { useState, type ReactNode } from 'react'
import { useParams } from 'react-router-dom'
import {
  Activity,
  Archive,
  CalendarClock,
  CalendarDays,
  Copy,
  Ellipsis,
  FileSpreadsheet,
  FileText,
  Film,
  FolderOpen,
  Image,
  Inbox,
  LayoutDashboard,
  ListChecks,
  MessageSquare,
  Palette,
  Paperclip,
  Pencil,
  Plus,
  SquareKanban,
  Trash,
  UserPlus,
} from 'lucide-react'
import { cn } from '@/lib/cn'
import {
  activity,
  files,
  getProjectMembers,
  getProjectTasks,
  getUser,
  projectById,
  projects,
  upcomingDeadlines,
} from '@/lib/data'
import type { FileItem, TaskStatus } from '@/types'
import {
  daysUntil,
  dueLabel,
  formatBytes,
  formatCurrency,
  formatDate,
  formatMonthYear,
  isSameDay,
  pluralize,
  relativeTime,
} from '@/lib/format'
import { priorityMeta, projectStatusMeta, roleMeta, swatch, taskStatusMeta } from '@/lib/swatch'
import { Button, IconButton } from '@/components/ui/Button'
import { Badge } from '@/components/ui/Badge'
import { Avatar, AvatarGroup, UserCell } from '@/components/ui/Avatar'
import { Input, NativeSelect, Textarea } from '@/components/ui/Input'
import { Dropdown, MenuItem, MenuSeparator } from '@/components/ui/Dropdown'
import { SectionCard } from '@/components/ui/Card'
import { EmptyState, Modal, ProgressBar, ProgressRing, Tabs, type TabItem } from '@/components/common'

type ProjectTab = 'overview' | 'board' | 'list' | 'calendar' | 'files' | 'activity'

const BOARD_COLUMNS: TaskStatus[] = ['todo', 'in-progress', 'in-review', 'completed']
const WEEKDAYS = ['S', 'M', 'T', 'W', 'T', 'F', 'S']

/** Icon + tint for a file category tile. */
function fileMeta(category: FileItem['category']): { icon: ReactNode; tone: string } {
  switch (category) {
    case 'images':
      return { icon: <Image />, tone: 'border-accent-200 bg-accent-50 text-accent-600' }
    case 'design':
      return { icon: <Palette />, tone: 'border-indigo-200 bg-indigo-50 text-indigo-600' }
    case 'spreadsheets':
      return { icon: <FileSpreadsheet />, tone: 'border-success-200 bg-success-50 text-success-700' }
    case 'archives':
      return { icon: <Archive />, tone: 'border-warning-200 bg-warning-50 text-warning-700' }
    case 'video':
      return { icon: <Film />, tone: 'border-danger-200 bg-danger-50 text-danger-600' }
    default:
      return { icon: <FileText />, tone: 'border-gray-200 bg-gray-50 text-gray-600' }
  }
}

export function ProjectDetail() {
  const { projectId } = useParams()
  const project = (projectId ? projectById.get(projectId) : undefined) ?? projects[0]

  const tasks = getProjectTasks(project.id)
  const members = getProjectMembers(project.id)
  const manager = getUser(project.managerId)
  const projectActivity = activity.filter((event) => event.projectId === project.id)
  const projectFiles = files.filter((file) => file.projectId === project.id)
  const projectDeadlines = upcomingDeadlines.filter((deadline) => deadline.projectId === project.id)

  const [tab, setTab] = useState<ProjectTab>('overview')
  const [inviteOpen, setInviteOpen] = useState(false)
  const [newTaskOpen, setNewTaskOpen] = useState(false)

  const now = new Date()
  const total = tasks.length
  const completed = tasks.filter((task) => task.status === 'completed').length
  const openCount = total - completed
  const overdueCount = tasks.filter((task) => task.status !== 'completed' && daysUntil(task.dueDate) < 0).length
  const budgetPct = project.budget > 0 ? Math.round((project.spent / project.budget) * 100) : 0
  const deadlineOverdue = project.status !== 'completed' && daysUntil(project.deadline) < 0

  const summaryStats = [
    { label: 'Total tasks', value: total },
    { label: 'Completed', value: completed },
    { label: 'Open', value: openCount },
    { label: 'Overdue', value: overdueCount },
  ]

  const tabItems: TabItem<ProjectTab>[] = [
    { value: 'overview', label: 'Overview', icon: <LayoutDashboard /> },
    { value: 'board', label: 'Board', icon: <SquareKanban /> },
    { value: 'list', label: 'List', icon: <ListChecks />, count: total },
    { value: 'calendar', label: 'Calendar', icon: <CalendarDays /> },
    { value: 'files', label: 'Files', icon: <FolderOpen />, count: projectFiles.length },
    { value: 'activity', label: 'Activity', icon: <Activity />, count: projectActivity.length },
  ]

  function renderOverview() {
    return (
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <SectionCard title="Project summary" description="Where the work stands today">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {summaryStats.map((stat) => (
                <div key={stat.label} className="rounded-lg border border-gray-200 bg-gray-25 px-3 py-2.5">
                  <p className="text-2xl font-semibold tracking-[-0.02em] text-gray-900">{stat.value}</p>
                  <p className="mt-0.5 text-xs text-gray-500">{stat.label}</p>
                </div>
              ))}
            </div>

            <div className="mt-5">
              <div className="flex items-center justify-between text-sm">
                <span className="text-gray-500">Overall progress</span>
                <span className="font-medium text-gray-900">{project.progress}%</span>
              </div>
              <ProgressBar value={project.progress} color={project.swatch} className="mt-2" />
            </div>

            <div className="mt-5 border-t border-gray-100 pt-4">
              <div className="flex items-center justify-between text-sm">
                <span className="text-gray-500">Budget used</span>
                <span className="font-medium text-gray-900">
                  {formatCurrency(project.spent)}
                  <span className="font-normal text-gray-400"> of {formatCurrency(project.budget)}</span>
                </span>
              </div>
              <ProgressBar value={budgetPct} color={budgetPct > 90 ? 'danger' : 'success'} className="mt-2" />
            </div>
          </SectionCard>

          <SectionCard title="Recent activity" description="Latest updates on this project" bodyClassName="p-0">
            {projectActivity.length > 0 ? (
              <ul className="divide-y divide-gray-100">
                {projectActivity.slice(0, 6).map((event) => {
                  const actor = getUser(event.actorId)
                  return (
                    <li key={event.id} className="flex gap-3 px-5 py-3">
                      <Avatar name={actor.name} color={actor.swatch} size="sm" />
                      <div className="min-w-0 text-xs leading-5 text-gray-600">
                        <p>
                          <span className="font-semibold text-gray-900">{actor.name}</span> {event.action}{' '}
                          <span className="font-medium text-gray-700">{event.target}</span>
                        </p>
                        <p className="mt-0.5 text-2xs text-gray-400">{relativeTime(event.createdAt)}</p>
                      </div>
                    </li>
                  )
                })}
              </ul>
            ) : (
              <EmptyState icon={<Inbox />} title="No activity yet" description="Updates will appear here as the team works." />
            )}
          </SectionCard>
        </div>

        <div className="space-y-6">
          <SectionCard title="Team" description={pluralize(members.length, 'member')} bodyClassName="p-0">
            <ul className="divide-y divide-gray-100">
              {members.map((member) => (
                <li key={member.id} className="flex items-center justify-between gap-3 px-5 py-3">
                  <UserCell user={member} secondary={member.title} />
                  <span
                    className={cn(
                      'inline-flex h-6 shrink-0 items-center rounded-full border px-2 text-xs font-medium',
                      roleMeta[member.role].chip,
                    )}
                  >
                    {member.role}
                  </span>
                </li>
              ))}
            </ul>
          </SectionCard>

          <SectionCard title="Upcoming deadlines" description="Next dates for this project" bodyClassName="p-0">
            {projectDeadlines.length > 0 ? (
              <ul className="divide-y divide-gray-100">
                {projectDeadlines.map((deadline) => {
                  const due = dueLabel(deadline.date)
                  return (
                    <li key={`${deadline.id}-${deadline.type}`} className="flex items-start gap-3 px-5 py-3">
                      <span
                        className={cn(
                          'mt-0.5 flex h-9 w-9 shrink-0 flex-col items-center justify-center rounded-lg border text-center',
                          due.tone === 'overdue'
                            ? 'border-danger-200 bg-danger-50 text-danger-700'
                            : due.tone === 'soon'
                              ? 'border-warning-200 bg-warning-50 text-warning-700'
                              : 'border-gray-200 bg-gray-25 text-gray-600',
                        )}
                      >
                        <span className="text-[10px] font-semibold uppercase leading-none">
                          {new Date(deadline.date).toLocaleDateString('en-US', { month: 'short' })}
                        </span>
                        <span className="text-sm font-semibold leading-tight tabular-nums">
                          {new Date(deadline.date).getDate()}
                        </span>
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium text-gray-900">{deadline.title}</p>
                        <p className="mt-0.5 text-xs text-gray-500">{due.text}</p>
                      </div>
                    </li>
                  )
                })}
              </ul>
            ) : (
              <EmptyState icon={<CalendarClock />} title="Nothing scheduled" description="No upcoming dates for this project." />
            )}
          </SectionCard>
        </div>
      </div>
    )
  }

  function renderBoard() {
    return (
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {BOARD_COLUMNS.map((status) => {
          const columnTasks = tasks.filter((task) => task.status === status)
          return (
            <div key={status} className="flex flex-col rounded-xl border border-gray-200 bg-gray-50/70">
              <div className="flex items-center justify-between gap-2 px-3 py-2.5">
                <span className="flex items-center gap-2 text-sm font-semibold text-gray-700">
                  <span className={cn('h-2 w-2 rounded-full', taskStatusMeta[status].dot)} />
                  {taskStatusMeta[status].label}
                </span>
                <span className="rounded-full bg-gray-200/70 px-1.5 py-0.5 text-2xs font-semibold tabular-nums text-gray-600">
                  {columnTasks.length}
                </span>
              </div>
              <div className="flex flex-1 flex-col gap-2 px-2.5 pb-2.5">
                {columnTasks.map((task) => {
                  const assignee = getUser(task.assigneeId)
                  const due = dueLabel(task.dueDate, task.status === 'completed')
                  return (
                    <div key={task.id} className="rounded-lg border border-gray-200 bg-white p-2.5 shadow-xs">
                      <div className="flex items-start gap-2">
                        <span className={cn('mt-1.5 h-2 w-2 shrink-0 rounded-full', priorityMeta[task.priority].dot)} />
                        <p className="line-clamp-2 text-sm font-medium text-gray-900">{task.title}</p>
                      </div>
                      <div className="mt-2.5 flex items-center justify-between gap-2">
                        <span className="font-mono text-2xs text-gray-400">{task.code}</span>
                        <div className="flex items-center gap-2">
                          <span
                            className={cn(
                              'text-xs font-medium',
                              due.tone === 'overdue'
                                ? 'text-danger-600'
                                : due.tone === 'soon'
                                  ? 'text-warning-600'
                                  : 'text-gray-500',
                            )}
                          >
                            {due.text}
                          </span>
                          <Avatar name={assignee.name} color={assignee.swatch} size="xs" />
                        </div>
                      </div>
                    </div>
                  )
                })}
                {columnTasks.length === 0 && (
                  <p className="rounded-lg border border-dashed border-gray-200 px-3 py-6 text-center text-xs text-gray-400">
                    No tasks
                  </p>
                )}
              </div>
            </div>
          )
        })}
      </div>
    )
  }

  function renderList() {
    return (
      <SectionCard
        title="All tasks"
        description={`${pluralize(total, 'task')} in this project`}
        bodyClassName="p-0"
      >
        {tasks.length > 0 ? (
          <div className="overflow-x-auto fd-scroll">
            <table className="w-full min-w-[760px] border-collapse text-left">
              <thead>
                <tr className="border-b border-gray-200 bg-gray-25 text-2xs font-semibold uppercase tracking-wider text-gray-500">
                  <th className="px-5 py-3 font-semibold">Task</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 font-semibold">Priority</th>
                  <th className="px-4 py-3 font-semibold">Assignee</th>
                  <th className="px-4 py-3 font-semibold">Due</th>
                  <th className="px-5 py-3 font-semibold">Comments / Files</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {tasks.map((task) => {
                  const assignee = getUser(task.assigneeId)
                  const due = dueLabel(task.dueDate, task.status === 'completed')
                  return (
                    <tr key={task.id} className="transition-colors hover:bg-gray-25">
                      <td className="px-5 py-3">
                        <div className="flex items-center gap-2">
                          <span className={cn('h-2 w-2 shrink-0 rounded-full', priorityMeta[task.priority].dot)} />
                          <div className="min-w-0">
                            <p className="truncate text-sm font-medium text-gray-900">{task.title}</p>
                            <p className="font-mono text-2xs text-gray-400">{task.code}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <Badge size="xs" color={taskStatusMeta[task.status].swatch} dot>
                          {taskStatusMeta[task.status].label}
                        </Badge>
                      </td>
                      <td className="px-4 py-3">
                        <Badge size="xs" color={priorityMeta[task.priority].swatch} variant="outline">
                          {priorityMeta[task.priority].label}
                        </Badge>
                      </td>
                      <td className="px-4 py-3">
                        <UserCell user={assignee} size="xs" />
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={cn(
                            'text-xs font-medium',
                            due.tone === 'overdue'
                              ? 'text-danger-600'
                              : due.tone === 'soon'
                                ? 'text-warning-600'
                                : 'text-gray-500',
                          )}
                        >
                          {due.text}
                        </span>
                      </td>
                      <td className="px-5 py-3">
                        <span className="flex items-center gap-3 text-xs text-gray-500">
                          <span className="inline-flex items-center gap-1">
                            <MessageSquare className="h-3.5 w-3.5 text-gray-400" />
                            {task.comments}
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <Paperclip className="h-3.5 w-3.5 text-gray-400" />
                            {task.attachments}
                          </span>
                        </span>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState icon={<ListChecks />} title="No tasks yet" description="Tasks created for this project will show up here." />
        )}
      </SectionCard>
    )
  }

  function renderCalendar() {
    const year = now.getFullYear()
    const month = now.getMonth()
    const firstWeekday = new Date(year, month, 1).getDay()
    const daysInMonth = new Date(year, month + 1, 0).getDate()
    const cells: (number | null)[] = [
      ...Array.from({ length: firstWeekday }, () => null),
      ...Array.from({ length: daysInMonth }, (_, index) => index + 1),
    ]
    while (cells.length % 7 !== 0) cells.push(null)

    const dated = [...tasks].sort((a, b) => new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime())

    return (
      <div className="grid gap-6 lg:grid-cols-3">
        <SectionCard className="lg:col-span-2" title="Due this month" description={formatMonthYear(now)}>
          <div className="grid grid-cols-7 gap-1 text-center">
            {WEEKDAYS.map((label, index) => (
              <span key={`${label}-${index}`} className="py-1 text-2xs font-semibold uppercase tracking-wider text-gray-400">
                {label}
              </span>
            ))}
            {cells.map((day, index) => {
              if (day === null) return <span key={`empty-${index}`} />
              const date = new Date(year, month, day)
              const dayTasks = tasks.filter((task) => isSameDay(task.dueDate, date))
              const isTodayCell = isSameDay(date, now)
              return (
                <div
                  key={day}
                  title={dayTasks.map((task) => task.title).join('\n')}
                  className={cn(
                    'mx-auto flex h-10 w-10 flex-col items-center justify-center rounded-lg text-sm tabular-nums',
                    dayTasks.length > 0 ? 'bg-indigo-50 font-semibold text-indigo-700' : 'text-gray-600',
                    isTodayCell && 'ring-2 ring-indigo-500 ring-offset-1',
                  )}
                >
                  {day}
                  {dayTasks.length > 0 && <span className="mt-0.5 h-1 w-1 rounded-full bg-indigo-500" />}
                </div>
              )
            })}
          </div>
        </SectionCard>

        <SectionCard title="Dated items" description="Ordered by due date" bodyClassName="p-0">
          {dated.length > 0 ? (
            <ul className="divide-y divide-gray-100">
              {dated.map((task) => {
                const due = dueLabel(task.dueDate, task.status === 'completed')
                return (
                  <li key={task.id} className="flex items-start justify-between gap-3 px-5 py-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-gray-900">{task.title}</p>
                      <p className="font-mono text-2xs text-gray-400">{task.code}</p>
                    </div>
                    <span
                      className={cn(
                        'shrink-0 text-xs font-medium',
                        due.tone === 'overdue'
                          ? 'text-danger-600'
                          : due.tone === 'soon'
                            ? 'text-warning-600'
                            : 'text-gray-500',
                      )}
                    >
                      {due.text}
                    </span>
                  </li>
                )
              })}
            </ul>
          ) : (
            <EmptyState icon={<CalendarDays />} title="Nothing dated" description="Tasks with due dates will appear here." />
          )}
        </SectionCard>
      </div>
    )
  }

  function renderFiles() {
    return (
      <SectionCard
        title="Files"
        description={projectFiles.length > 0 ? `${pluralize(projectFiles.length, 'file')} shared in this project` : 'Shared assets'}
      >
        {projectFiles.length > 0 ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {projectFiles.map((file) => {
              const owner = getUser(file.ownerId)
              const meta = fileMeta(file.category)
              return (
                <div
                  key={file.id}
                  className="flex items-start gap-3 rounded-lg border border-gray-200 bg-white p-3.5 transition-all duration-150 hover:border-gray-300 hover:shadow-md"
                >
                  <span
                    className={cn(
                      'flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border [&_svg]:h-5 [&_svg]:w-5',
                      meta.tone,
                    )}
                  >
                    {meta.icon}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-gray-900">{file.name}</p>
                    <p className="mt-0.5 truncate text-xs text-gray-500">{owner.name}</p>
                    <p className="mt-1.5 flex items-center gap-1.5 text-2xs text-gray-400">
                      <span>{formatBytes(file.size)}</span>
                      <span>·</span>
                      <span>{formatDate(file.uploadedAt)}</span>
                    </p>
                  </div>
                </div>
              )
            })}
          </div>
        ) : (
          <EmptyState icon={<Inbox />} title="No files" description="Upload assets to share them with the team." />
        )}
      </SectionCard>
    )
  }

  function renderActivity() {
    return (
      <SectionCard title="Activity timeline" description="Every change on this project">
        {projectActivity.length > 0 ? (
          <ol className="relative">
            {projectActivity.map((event, index) => {
              const actor = getUser(event.actorId)
              const isLast = index === projectActivity.length - 1
              return (
                <li key={event.id} className="relative flex gap-3 pb-5 last:pb-0">
                  {!isLast && (
                    <span aria-hidden="true" className="absolute bottom-0 left-3 top-7 w-px bg-gray-200" />
                  )}
                  <Avatar name={actor.name} color={actor.swatch} size="sm" className="relative z-10" />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm text-gray-600">
                      <span className="font-semibold text-gray-900">{actor.name}</span> {event.action}{' '}
                      <span className="font-medium text-gray-700">{event.target}</span>
                    </p>
                    {event.meta && <p className="mt-0.5 text-xs text-gray-500">{event.meta}</p>}
                    <p className="mt-1 text-2xs text-gray-400">{relativeTime(event.createdAt)}</p>
                  </div>
                </li>
              )
            })}
          </ol>
        ) : (
          <EmptyState icon={<Activity />} title="No activity" description="Changes to this project will appear here." />
        )}
      </SectionCard>
    )
  }

  return (
    <>
      <div className="border-b border-gray-200 bg-white">
        <div className="mx-auto w-full max-w-content px-4 pt-6 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
            <div className="flex min-w-0 items-start gap-4">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-navy-900 text-sm font-bold tracking-wide text-white">
                {project.key}
              </span>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-2xl font-semibold tracking-[-0.02em] text-gray-900">{project.name}</h1>
                  <Badge color={projectStatusMeta[project.status].swatch} dot>
                    {projectStatusMeta[project.status].label}
                  </Badge>
                  <Badge color={priorityMeta[project.priority].swatch} variant="outline">
                    {priorityMeta[project.priority].label} priority
                  </Badge>
                </div>
                <p className="mt-1.5 max-w-2xl text-sm text-gray-500">{project.description}</p>
                {project.tags.length > 0 && (
                  <div className="mt-2 flex flex-wrap items-center gap-1.5">
                    {project.tags.map((tag) => (
                      <Badge key={tag} color="gray" square size="xs">
                        {tag}
                      </Badge>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="flex shrink-0 flex-wrap items-center gap-2">
              <Button
                variant="secondary"
                size="sm"
                leftIcon={<UserPlus className="h-4 w-4" />}
                onClick={() => setInviteOpen(true)}
              >
                Share / Invite
              </Button>
              <Button size="sm" leftIcon={<Plus className="h-4 w-4" />} onClick={() => setNewTaskOpen(true)}>
                New task
              </Button>
              <Dropdown
                align="end"
                trigger={({ toggle }) => (
                  <IconButton aria-label="Project actions" icon={<Ellipsis className="h-4 w-4" />} onClick={toggle} />
                )}
              >
                <MenuItem icon={<Pencil />}>Edit project</MenuItem>
                <MenuItem icon={<Copy />}>Duplicate</MenuItem>
                <MenuItem icon={<Archive />}>Archive</MenuItem>
                <MenuSeparator />
                <MenuItem icon={<Trash />} danger>
                  Delete project
                </MenuItem>
              </Dropdown>
            </div>
          </div>

          <div className="mt-5 flex flex-wrap items-center gap-x-8 gap-y-5 border-t border-gray-100 py-5">
            <dl className="grid flex-1 grid-cols-2 gap-x-8 gap-y-4 sm:grid-cols-4">
              <div>
                <dt className="fd-eyebrow">Project manager</dt>
                <dd className="mt-1.5 flex items-center gap-2">
                  <Avatar name={manager.name} color={manager.swatch} size="xs" presence={manager.presence} />
                  <span className="truncate text-sm font-medium text-gray-900">{manager.name}</span>
                </dd>
              </div>
              <div>
                <dt className="fd-eyebrow">Members</dt>
                <dd className="mt-1.5 flex items-center gap-2">
                  <AvatarGroup users={members} size="xs" max={4} />
                  <span className="text-sm text-gray-500">{pluralize(members.length, 'member')}</span>
                </dd>
              </div>
              <div>
                <dt className="fd-eyebrow">Start date</dt>
                <dd className="mt-1.5 text-sm font-medium text-gray-900">{formatDate(project.startDate)}</dd>
              </div>
              <div>
                <dt className="fd-eyebrow">Deadline</dt>
                <dd className={cn('mt-1.5 text-sm font-medium', deadlineOverdue ? 'text-danger-600' : 'text-gray-900')}>
                  {formatDate(project.deadline)}
                </dd>
              </div>
            </dl>
            <div className="flex items-center gap-3">
              <ProgressRing value={project.progress} size={56} strokeWidth={6} color={swatch[project.swatch].chart}>
                <span className="text-xs font-semibold text-gray-900">{project.progress}%</span>
              </ProgressRing>
            </div>
          </div>
        </div>

        <div className="mx-auto w-full max-w-content px-4 sm:px-6 lg:px-8">
          <Tabs items={tabItems} value={tab} onChange={setTab} variant="underline" />
        </div>
      </div>

      <div className="mx-auto w-full max-w-content space-y-6 px-4 py-6 sm:px-6 lg:px-8">
        {tab === 'overview' && renderOverview()}
        {tab === 'board' && renderBoard()}
        {tab === 'list' && renderList()}
        {tab === 'calendar' && renderCalendar()}
        {tab === 'files' && renderFiles()}
        {tab === 'activity' && renderActivity()}
      </div>

      <Modal
        open={inviteOpen}
        onClose={() => setInviteOpen(false)}
        size="md"
        title="Share project"
        description={`Invite teammates to collaborate on ${project.name}.`}
        footer={
          <>
            <Button variant="secondary" onClick={() => setInviteOpen(false)}>
              Cancel
            </Button>
            <Button onClick={() => setInviteOpen(false)}>Send invites</Button>
          </>
        }
      >
        <div className="space-y-4">
          <Textarea
            label="Email addresses"
            rows={3}
            placeholder="name@company.com, teammate@company.com"
            hint="Separate multiple addresses with a comma."
          />
          <NativeSelect label="Role" defaultValue="Member">
            <option value="Admin">Admin — manage projects and members</option>
            <option value="Member">Member — create and edit work</option>
            <option value="Viewer">Viewer — read-only access</option>
          </NativeSelect>
        </div>
      </Modal>

      <Modal
        open={newTaskOpen}
        onClose={() => setNewTaskOpen(false)}
        size="lg"
        title="New task"
        description={`Add a task to ${project.name}.`}
        footer={
          <>
            <Button variant="secondary" onClick={() => setNewTaskOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" form="pd-task-form">
              Create task
            </Button>
          </>
        }
      >
        <form
          id="pd-task-form"
          onSubmit={(event) => {
            event.preventDefault()
            setNewTaskOpen(false)
          }}
          className="space-y-4"
        >
          <Input label="Title" required placeholder="What needs to be done?" />
          <Textarea label="Description" rows={3} placeholder="Add context, acceptance criteria…" />
          <div className="grid gap-4 sm:grid-cols-2">
            <NativeSelect label="Priority" defaultValue="medium">
              <option value="urgent">Urgent</option>
              <option value="high">High</option>
              <option value="medium">Medium</option>
              <option value="low">Low</option>
            </NativeSelect>
            <NativeSelect label="Assignee" defaultValue={project.managerId}>
              {members.map((member) => (
                <option key={member.id} value={member.id}>
                  {member.name}
                </option>
              ))}
            </NativeSelect>
          </div>
          <Input label="Due date" type="date" />
        </form>
      </Modal>
    </>
  )
}
