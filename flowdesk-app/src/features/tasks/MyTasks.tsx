import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { appPaths } from '@/constants/routes'
import {
  AlertTriangle,
  CheckCircle2,
  Inbox,
  ListTodo,
  MessageSquare,
  Paperclip,
  PenLine,
  Plus,
  UserCheck,
} from 'lucide-react'
import { cn } from '@/lib/cn'
import {
  getUser,
  myReportedTasks,
  myTasks,
  overdueTasks,
  projectById,
  projects,
  tasks,
} from '@/lib/data'
import { dueLabel } from '@/lib/format'
import { priorityMeta, taskStatusMeta } from '@/lib/swatch'
import { Avatar } from '@/components/ui/Avatar'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Checkbox } from '@/components/ui/Checkbox'
import { SearchInput } from '@/components/ui/SearchInput'
import { FilterChip } from '@/components/ui/Select'
import { EmptyState, PageHeader, StatCard, Tabs, type TabItem } from '@/components/common'

type ViewTab = 'all' | 'assigned' | 'created' | 'completed' | 'overdue'

export function MyTasks() {
  const [tab, setTab] = useState<ViewTab>('all')
  const [query, setQuery] = useState('')
  const [priority, setPriority] = useState('all')
  const [status, setStatus] = useState('all')
  const [project, setProject] = useState('all')
  const [completedIds, setCompletedIds] = useState<Set<string>>(() => new Set())

  const completedCount = tasks.filter((task) => task.status === 'completed').length

  const tabItems: TabItem<ViewTab>[] = [
    { value: 'all', label: 'All', count: tasks.length },
    { value: 'assigned', label: 'Assigned to me', count: myTasks.length },
    { value: 'created', label: 'Created by me', count: myReportedTasks.length },
    { value: 'completed', label: 'Completed', count: completedCount },
    { value: 'overdue', label: 'Overdue', count: overdueTasks.length },
  ]

  const baseList = useMemo(() => {
    switch (tab) {
      case 'assigned':
        return myTasks
      case 'created':
        return myReportedTasks
      case 'completed':
        return tasks.filter((task) => task.status === 'completed')
      case 'overdue':
        return overdueTasks
      default:
        return tasks
    }
  }, [tab])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return baseList.filter((task) => {
      if (q && !task.title.toLowerCase().includes(q) && !task.code.toLowerCase().includes(q)) return false
      if (priority !== 'all' && task.priority !== priority) return false
      if (status !== 'all' && task.status !== status) return false
      if (project !== 'all' && task.projectId !== project) return false
      return true
    })
  }, [baseList, query, priority, status, project])

  const priorityOptions = [
    { value: 'all', label: 'All priorities' },
    { value: 'urgent', label: priorityMeta.urgent.label },
    { value: 'high', label: priorityMeta.high.label },
    { value: 'medium', label: priorityMeta.medium.label },
    { value: 'low', label: priorityMeta.low.label },
  ]
  const statusOptions = [
    { value: 'all', label: 'All statuses' },
    { value: 'todo', label: taskStatusMeta.todo.label },
    { value: 'in-progress', label: taskStatusMeta['in-progress'].label },
    { value: 'in-review', label: taskStatusMeta['in-review'].label },
    { value: 'completed', label: taskStatusMeta.completed.label },
  ]
  const projectOptions = [
    { value: 'all', label: 'All projects' },
    ...projects.map((item) => ({ value: item.id, label: item.name })),
  ]

  function toggleTask(id: string) {
    setCompletedIds((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  function resetFilters() {
    setQuery('')
    setPriority('all')
    setStatus('all')
    setProject('all')
  }

  return (
    <>
      <PageHeader
        eyebrow="Workspace"
        title="My Tasks"
        description="Every task assigned to you across all projects."
        actions={
          <Button leftIcon={<Plus className="h-4 w-4" />}>
            New task
          </Button>
        }
      />

      <div className="mx-auto w-full max-w-content space-y-6 px-4 py-6 sm:px-6 lg:px-8">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
          <StatCard label="All tasks" value={tasks.length} icon={<ListTodo />} color="navy" />
          <StatCard label="Assigned to me" value={myTasks.length} icon={<UserCheck />} color="indigo" />
          <StatCard label="Created by me" value={myReportedTasks.length} icon={<PenLine />} color="accent" />
          <StatCard label="Completed" value={completedCount} icon={<CheckCircle2 />} color="success" />
          <StatCard label="Overdue" value={overdueTasks.length} icon={<AlertTriangle />} color="danger" />
        </div>

        <Tabs variant="pill" items={tabItems} value={tab} onChange={setTab} />

        <div className="flex flex-col gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <SearchInput
              value={query}
              onValueChange={setQuery}
              placeholder="Search tasks by title or code…"
              className="sm:max-w-sm"
            />
            <FilterChip label="Priority" value={priority} options={priorityOptions} onChange={setPriority} />
            <FilterChip label="Status" value={status} options={statusOptions} onChange={setStatus} />
            <FilterChip label="Project" value={project} options={projectOptions} onChange={setProject} />
          </div>
          <p className="text-sm text-gray-500">
            Showing <span className="font-semibold text-gray-900">{filtered.length}</span> of {baseList.length} tasks
          </p>
        </div>

        <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-xs">
          {filtered.length === 0 ? (
            <EmptyState
              icon={<Inbox />}
              title="No tasks found"
              description="Try adjusting your search or filters to find what you're looking for."
              action={
                <Button variant="secondary" onClick={resetFilters}>
                  Clear filters
                </Button>
              }
            />
          ) : (
            <ul className="divide-y divide-gray-100">
              {filtered.map((task) => {
                const done = completedIds.has(task.id) || task.status === 'completed'
                const due = dueLabel(task.dueDate, task.status === 'completed')
                const projectRef = projectById.get(task.projectId)
                const assignee = getUser(task.assigneeId)
                const dueToneClass =
                  due.tone === 'overdue'
                    ? 'text-danger-600'
                    : due.tone === 'soon'
                      ? 'text-warning-600'
                      : due.tone === 'done'
                        ? 'text-gray-400'
                        : 'text-gray-500'

                return (
                  <li
                    key={task.id}
                    className="flex items-center gap-3 px-4 py-3 transition-colors hover:bg-gray-25 sm:px-5"
                  >
                    <Checkbox
                      checked={done}
                      onChange={() => toggleTask(task.id)}
                      aria-label={`Mark ${task.title} as complete`}
                      className="shrink-0"
                    />
                    <span
                      className={cn('h-2 w-2 shrink-0 rounded-full', priorityMeta[task.priority].dot)}
                      title={`${priorityMeta[task.priority].label} priority`}
                    />
                    <div className="min-w-0 flex-1">
                      <span
                        className={cn(
                          'block truncate text-sm font-medium',
                          done ? 'text-gray-400 line-through' : 'text-gray-900',
                        )}
                      >
                        {task.title}
                      </span>
                      <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-gray-500">
                        <span className="font-medium">{task.code}</span>
                        <span className="text-gray-300">·</span>
                        <Link
                          to={appPaths.projectDetail(task.projectId)}
                          className="truncate hover:text-indigo-600 hover:underline"
                        >
                          {projectRef?.name ?? 'Unknown project'}
                        </Link>
                        {task.labels.map((label) => (
                          <Badge key={label} size="xs" square color="gray">
                            {label}
                          </Badge>
                        ))}
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-3 sm:gap-4">
                      <span className="hidden items-center gap-3 md:flex">
                        <span className="inline-flex items-center gap-1 text-xs text-gray-400">
                          <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />
                          {task.comments}
                        </span>
                        <span className="inline-flex items-center gap-1 text-xs text-gray-400">
                          <Paperclip className="h-3.5 w-3.5" aria-hidden="true" />
                          {task.attachments}
                        </span>
                      </span>
                      <span className={cn('hidden w-24 text-right text-xs font-medium tabular-nums sm:block', dueToneClass)}>
                        {due.text}
                      </span>
                      <Badge size="xs" color={taskStatusMeta[task.status].swatch}>
                        {taskStatusMeta[task.status].label}
                      </Badge>
                      <Avatar name={assignee.name} color={assignee.swatch} size="sm" />
                    </div>
                  </li>
                )
              })}
            </ul>
          )}
        </div>
      </div>
    </>
  )
}
