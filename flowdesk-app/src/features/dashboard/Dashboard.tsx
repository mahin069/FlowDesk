import { useState } from 'react'
import { Link } from 'react-router-dom'
import { appPaths } from '@/constants/routes'
import {
  ArrowUpRight,
  CalendarClock,
  CheckCircle2,
  CircleDashed,
  FolderKanban,
  ListTodo,
  Plus,
  Sparkles,
} from 'lucide-react'
import { cn } from '@/lib/cn'
import {
  activity,
  completionTrend,
  currentUser,
  dashboardStats,
  getUser,
  myTasks,
  projectById,
  projects,
  statusBreakdown,
  statusBreakdown as statusData,
  teamProductivity,
  upcomingDeadlines,
} from '@/lib/data'
import { dueLabel, formatDateShort, getGreeting, relativeTime } from '@/lib/format'
import { priorityMeta, taskStatusMeta } from '@/lib/swatch'
import { Avatar } from '@/components/ui/Avatar'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { SectionCard } from '@/components/ui/Card'
import { Segmented } from '@/components/ui/Checkbox'
import { PageHeader, ProgressBar, StatCard } from '@/components/common'
import { CreateProjectModal } from '@/components/common/Modals'
import { AreaChart, DonutChart, HorizontalBarList } from '@/components/charts'

export function Dashboard() {
  const [createOpen, setCreateOpen] = useState(false)
  const [range, setRange] = useState<'6m' | '12m'>('6m')

  const firstName = currentUser.name.split(' ')[0]
  const today = new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  })

  const recentProjects = [...projects]
    .filter((p) => p.status !== 'archived')
    .sort((a, b) => new Date(b.startDate).getTime() - new Date(a.startDate).getTime())
    .slice(0, 4)

  const statusChart = statusData.map((s) => ({
    label: s.label,
    value: s.value,
    color:
      s.swatch === 'success'
        ? '#12B76A'
        : s.swatch === 'indigo'
          ? '#4F46E5'
          : s.swatch === 'accent'
            ? '#3B82F6'
            : '#4B5667',
  }))

  return (
    <>
      <PageHeader
        eyebrow="Overview"
        title={`${getGreeting()}, ${firstName}`}
        description={`${today} · Here's what's moving across ${statusBreakdown.length} workstreams today.`}
        actions={
          <>
            <Button variant="secondary" leftIcon={<Sparkles className="h-4 w-4" />}>
              Ask FlowDesk
            </Button>
            <Button leftIcon={<Plus className="h-4 w-4" />} onClick={() => setCreateOpen(true)}>
              New project
            </Button>
          </>
        }
      />

      <div className="mx-auto w-full max-w-content space-y-6 px-4 py-6 sm:px-6 lg:px-8">
        {/* KPI row */}
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            label="Total projects"
            value={dashboardStats.totalProjects}
            icon={<FolderKanban />}
            color="indigo"
            delta={12}
          />
          <StatCard
            label="Active projects"
            value={dashboardStats.activeProjects}
            icon={<CircleDashed />}
            color="accent"
            delta={4}
          />
          <StatCard
            label="Completed projects"
            value={dashboardStats.completedProjects}
            icon={<CheckCircle2 />}
            color="success"
            delta={8}
          />
          <StatCard
            label="Pending tasks"
            value={dashboardStats.pendingTasks}
            icon={<ListTodo />}
            color="warning"
            delta={dashboardStats.overdueTasks}
            deltaLabel={`${dashboardStats.overdueTasks} overdue`}
            invertDelta
          />
        </div>

        {/* Charts */}
        <div className="grid gap-4 lg:grid-cols-3">
          <SectionCard
            className="lg:col-span-2"
            title="Project progress overview"
            description="Tasks completed vs created across the workspace"
            action={
              <Segmented
                size="sm"
                value={range}
                onChange={setRange}
                items={[
                  { value: '6m', label: '6 months' },
                  { value: '12m', label: '12 months' },
                ]}
              />
            }
          >
            <AreaChart
              labels={completionTrend.map((d) => d.label)}
              series={[
                { label: 'Completed', color: '#4F46E5', values: completionTrend.map((d) => d.completed) },
                { label: 'Created', color: '#3B82F6', values: completionTrend.map((d) => d.created) },
              ]}
              height={252}
            />
          </SectionCard>

          <SectionCard title="Task distribution" description="Across all open and closed work">
            <DonutChart
              data={statusChart}
              centerValue={`${dashboardStats.completionRate}%`}
              centerLabel="Complete"
            />
          </SectionCard>
        </div>

        {/* Two-column main content */}
        <div className="grid gap-4 lg:grid-cols-3">
          <div className="space-y-4 lg:col-span-2">
            {/* Recent projects */}
            <SectionCard
              title="Recent projects"
              description="Most recently started work"
              bodyClassName="p-0"
              action={
                <Link
                  to={appPaths.projects}
                  className="inline-flex items-center gap-1 text-sm font-medium text-indigo-600 hover:text-indigo-700"
                >
                  View all <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
              }
            >
              <ul className="divide-y divide-gray-100">
                {recentProjects.map((project) => {
                  const manager = getUser(project.managerId)
                  return (
                    <li key={project.id}>
                      <Link
                        to={appPaths.projectDetail(project.id)}
                        className="flex items-center gap-4 px-5 py-3.5 transition-colors hover:bg-gray-25"
                      >
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-navy-900 text-2xs font-bold text-white">
                          {project.key}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="flex items-center gap-2">
                            <span className="truncate text-sm font-medium text-gray-900">{project.name}</span>
                            <Badge
                              size="xs"
                              color={
                                project.status === 'active'
                                  ? 'indigo'
                                  : project.status === 'completed'
                                    ? 'success'
                                    : project.status === 'on-hold'
                                      ? 'warning'
                                      : 'accent'
                              }
                              dot
                            >
                              {project.status === 'on-hold' ? 'On hold' : project.status}
                            </Badge>
                          </span>
                          <span className="mt-1.5 flex items-center gap-3">
                            <ProgressBar
                              value={project.progress}
                              color={project.swatch}
                              size="xs"
                              className="max-w-[220px]"
                            />
                            <span className="text-xs tabular-nums text-gray-500">{project.progress}%</span>
                          </span>
                        </span>
                        <span className="hidden items-center gap-3 sm:flex">
                          <Avatar name={manager.name} color={manager.swatch} size="sm" title={`Manager: ${manager.name}`} />
                          <span className="text-xs text-gray-500">{formatDateShort(project.deadline)}</span>
                        </span>
                      </Link>
                    </li>
                  )
                })}
              </ul>
            </SectionCard>

            {/* My tasks */}
            <SectionCard
              title="My tasks"
              description={`${myTasks.length} tasks assigned to you`}
              bodyClassName="p-0"
              action={
                <Link
                  to={appPaths.tasks}
                  className="inline-flex items-center gap-1 text-sm font-medium text-indigo-600 hover:text-indigo-700"
                >
                  Open list <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
              }
            >
              <ul className="divide-y divide-gray-100">
                {myTasks.slice(0, 5).map((task) => {
                  const due = dueLabel(task.dueDate, task.status === 'completed')
                  const project = projectById.get(task.projectId)
                  return (
                    <li key={task.id} className="flex items-center gap-3 px-5 py-3 transition-colors hover:bg-gray-25">
                      <span className={cn('h-2 w-2 shrink-0 rounded-full', priorityMeta[task.priority].dot)} />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-medium text-gray-900">{task.title}</span>
                        <span className="mt-0.5 flex items-center gap-2 text-xs text-gray-500">
                          <span className="font-medium">{task.code}</span>
                          <span className="text-gray-300">·</span>
                          <span className="truncate">{project?.name}</span>
                        </span>
                      </span>
                      <Badge size="xs" color={taskStatusMeta[task.status].swatch}>
                        {taskStatusMeta[task.status].label}
                      </Badge>
                      <span
                        className={cn(
                          'hidden w-24 text-right text-xs font-medium tabular-nums sm:block',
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
            </SectionCard>
          </div>

          {/* Right rail */}
          <div className="space-y-4">
            <SectionCard
              title="Upcoming deadlines"
              description="Next dates on the calendar"
              bodyClassName="p-0"
              action={<CalendarClock className="h-4 w-4 text-gray-400" />}
            >
              <ul className="divide-y divide-gray-100">
                {upcomingDeadlines.slice(0, 5).map((deadline) => {
                  const due = dueLabel(deadline.date)
                  const project = projectById.get(deadline.projectId)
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
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-medium text-gray-900">{deadline.title}</span>
                        <span className="mt-0.5 flex items-center gap-1.5 text-xs text-gray-500">
                          <span
                            className={cn(
                              'inline-flex h-1.5 w-1.5 rounded-full',
                              deadline.type === 'project' ? 'bg-indigo-500' : 'bg-gray-300',
                            )}
                          />
                          {project?.name}
                        </span>
                      </span>
                    </li>
                  )
                })}
              </ul>
            </SectionCard>

            <SectionCard title="Team activity" description="Completed tasks this week">
              <HorizontalBarList
                items={teamProductivity.slice(0, 5).map((member) => {
                  const user = getUser(member.userId)
                  return {
                    label: (
                      <span className="flex items-center gap-2">
                        <Avatar name={user.name} color={user.swatch} size="xs" />
                        <span className="truncate">{user.name}</span>
                      </span>
                    ),
                    value: member.completed,
                    color: '#4F46E5',
                    hint: `${member.onTime}% on time`,
                  }
                })}
              />
            </SectionCard>

            <SectionCard title="Recent activity" bodyClassName="p-0">
              <ul className="divide-y divide-gray-100">
                {activity.slice(0, 4).map((event) => {
                  const actor = getUser(event.actorId)
                  return (
                    <li key={event.id} className="flex gap-3 px-5 py-3">
                      <Avatar name={actor.name} color={actor.swatch} size="sm" />
                      <span className="min-w-0 text-xs leading-5 text-gray-600">
                        <span className="font-semibold text-gray-900">{actor.name}</span> {event.action}{' '}
                        <span className="font-medium text-gray-700">{event.target}</span>
                        <span className="mt-0.5 block text-2xs text-gray-400">{relativeTime(event.createdAt)}</span>
                      </span>
                    </li>
                  )
                })}
              </ul>
            </SectionCard>
          </div>
        </div>
      </div>

      <CreateProjectModal open={createOpen} onClose={() => setCreateOpen(false)} />
    </>
  )
}
