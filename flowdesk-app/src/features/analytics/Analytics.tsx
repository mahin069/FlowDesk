import { useMemo, useState } from 'react'
import {
  AlertTriangle,
  CalendarDays,
  CheckCircle2,
  Download,
  Timer,
  TrendingUp,
} from 'lucide-react'
import { cn } from '@/lib/cn'
import {
  completionTrend,
  dashboardStats,
  getUser,
  priorityBreakdown,
  projects,
  statusBreakdown,
  tasks,
  teamProductivity,
  weeklyActivity,
} from '@/lib/data'
import { formatDateShort } from '@/lib/format'
import { projectStatusMeta, swatch } from '@/lib/swatch'
import { Avatar, UserCell } from '@/components/ui/Avatar'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { SectionCard } from '@/components/ui/Card'
import { Segmented, Switch } from '@/components/ui/Checkbox'
import { Select } from '@/components/ui/Select'
import { Modal, PageHeader, ProgressBar, StatCard, Tabs } from '@/components/common'
import { AreaChart, BarChart, DonutChart, HorizontalBarList, Sparkline } from '@/components/charts'

const RANGE_LABELS: Record<string, string> = {
  '7d': 'the last 7 days',
  '30d': 'the last 30 days',
  quarter: 'this quarter',
  year: 'the last 12 months',
}

function progressTrend(progress: number): number[] {
  return Array.from({ length: 7 }, (_, index) =>
    Math.max(3, Math.round((progress / 7) * (index + 1) + (index % 2 === 0 ? 2 : -2))),
  )
}

export function Analytics() {
  const [tab, setTab] = useState<'overview' | 'team'>('overview')
  const [range, setRange] = useState('30d')
  const [exportOpen, setExportOpen] = useState(false)
  const [exportFormat, setExportFormat] = useState<'pdf' | 'csv'>('pdf')

  const projectCompletion = Math.round(
    projects.reduce((sum, project) => sum + project.progress, 0) / projects.length,
  )
  const avgEstimate = tasks.reduce((sum, task) => sum + task.estimate, 0) / tasks.length
  const avgCycle = Math.round((avgEstimate / 2.2) * 10) / 10

  const statusData = useMemo(
    () => statusBreakdown.map((item) => ({ label: item.label, value: item.value, color: swatch[item.swatch].chart })),
    [],
  )
  const priorityTotal = priorityBreakdown.reduce((sum, item) => sum + item.value, 0)
  const priorityItems = priorityBreakdown.map((item) => ({
    label: item.label,
    value: item.value,
    color: swatch[item.swatch].chart,
    hint: `${Math.round((item.value / priorityTotal) * 100)}%`,
  }))

  const teamItems = teamProductivity.map((member) => {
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
  })

  const rangeOptions = [
    { value: '7d', label: 'Last 7 days' },
    { value: '30d', label: 'Last 30 days' },
    { value: 'quarter', label: 'This quarter' },
    { value: 'year', label: 'Last 12 months' },
  ]

  return (
    <>
      <PageHeader
        eyebrow="Workspace"
        title="Reports & Analytics"
        description={`How the team is performing across projects · Showing data for ${RANGE_LABELS[range]}.`}
        actions={
          <>
            <div className="w-44">
              <Select value={range} onChange={setRange} options={rangeOptions} leadingIcon={<CalendarDays />} />
            </div>
            <Button variant="secondary" leftIcon={<Download className="h-4 w-4" />} onClick={() => setExportOpen(true)}>
              Export report
            </Button>
          </>
        }
        tabs={
          <Tabs
            value={tab}
            onChange={setTab}
            items={[
              { value: 'overview', label: 'Overview' },
              { value: 'team', label: 'Team' },
            ]}
          />
        }
      />

      <div className="mx-auto w-full max-w-content space-y-6 px-4 py-6 sm:px-6 lg:px-8">
        {tab === 'overview' ? (
          <>
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <StatCard
                label="Project completion"
                value={`${projectCompletion}%`}
                icon={<TrendingUp />}
                color="indigo"
                delta={6}
                deltaLabel="vs previous period"
              />
              <StatCard
                label="Task completion"
                value={`${dashboardStats.completionRate}%`}
                icon={<CheckCircle2 />}
                color="success"
                delta={4}
                deltaLabel="vs previous period"
              />
              <StatCard
                label="Overdue tasks"
                value={dashboardStats.overdueTasks}
                icon={<AlertTriangle />}
                color="danger"
                delta={dashboardStats.overdueTasks > 0 ? -5 : 0}
                invertDelta
                deltaLabel="vs previous period"
              />
              <StatCard
                label="Avg. cycle time"
                value={`${avgCycle}d`}
                icon={<Timer />}
                color="accent"
                delta={-8}
                invertDelta
                deltaLabel="vs previous period"
              />
            </div>

            <div className="grid gap-4 lg:grid-cols-3">
              <SectionCard
                className="lg:col-span-2"
                title="Completion trend"
                description={`Tasks completed vs created · ${RANGE_LABELS[range]}`}
              >
                <AreaChart
                  labels={completionTrend.map((point) => point.label)}
                  series={[
                    { label: 'Completed', color: '#4F46E5', values: completionTrend.map((point) => point.completed) },
                    { label: 'Created', color: '#3B82F6', values: completionTrend.map((point) => point.created) },
                  ]}
                  height={252}
                />
              </SectionCard>
              <SectionCard title="Task status" description="Across all workspace tasks">
                <DonutChart
                  data={statusData}
                  centerValue={`${dashboardStats.completionRate}%`}
                  centerLabel="Complete"
                />
              </SectionCard>
            </div>

            <div className="grid gap-4 lg:grid-cols-3">
              <SectionCard
                className="lg:col-span-2"
                title="Weekly activity"
                description="Tasks moved vs reviews submitted"
              >
                <BarChart
                  labels={weeklyActivity.map((day) => day.label)}
                  series={[
                    { label: 'Tasks', color: '#4F46E5', values: weeklyActivity.map((day) => day.tasks) },
                    { label: 'Reviews', color: '#3B82F6', values: weeklyActivity.map((day) => day.reviews) },
                  ]}
                  height={252}
                />
              </SectionCard>
              <SectionCard title="Priority mix" description="Open work by priority">
                <HorizontalBarList items={priorityItems} />
              </SectionCard>
            </div>

            <SectionCard title="Project progress" description="Delivery health across every project" bodyClassName="p-0">
              <div className="fd-scroll overflow-x-auto">
                <table className="w-full min-w-[820px] text-left text-sm">
                  <thead>
                    <tr className="border-b border-gray-200 text-2xs font-semibold uppercase tracking-wider text-gray-400">
                      <th className="px-5 py-3">Project</th>
                      <th className="px-5 py-3">Status</th>
                      <th className="px-5 py-3">Progress</th>
                      <th className="px-5 py-3 text-right">Tasks</th>
                      <th className="px-5 py-3">Deadline</th>
                      <th className="px-5 py-3">Trend</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {projects.map((project) => {
                      const meta = projectStatusMeta[project.status]
                      return (
                        <tr key={project.id} className="transition-colors hover:bg-gray-25">
                          <td className="px-5 py-3.5">
                            <span className="flex items-center gap-3">
                              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-navy-900 text-2xs font-bold text-white">
                                {project.key}
                              </span>
                              <span className="truncate font-medium text-gray-900">{project.name}</span>
                            </span>
                          </td>
                          <td className="px-5 py-3.5">
                            <Badge size="xs" color={meta.swatch} dot>
                              {meta.label}
                            </Badge>
                          </td>
                          <td className="px-5 py-3.5">
                            <span className="flex items-center gap-3">
                              <ProgressBar value={project.progress} color={project.swatch} className="max-w-[160px]" />
                              <span className="w-9 shrink-0 text-right text-xs tabular-nums text-gray-500">
                                {project.progress}%
                              </span>
                            </span>
                          </td>
                          <td className="px-5 py-3.5 text-right tabular-nums text-gray-600">
                            {project.completedTaskCount}/{project.taskCount}
                          </td>
                          <td className="px-5 py-3.5 text-gray-600">{formatDateShort(project.deadline)}</td>
                          <td className="px-5 py-3.5">
                            <div className="w-28">
                              <Sparkline values={progressTrend(project.progress)} color="#4F46E5" />
                            </div>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            </SectionCard>
          </>
        ) : (
          <div className="grid gap-4 lg:grid-cols-2">
            <SectionCard title="Team productivity" description="Completed tasks this period">
              <HorizontalBarList items={teamItems} />
            </SectionCard>
            <SectionCard title="Leaderboard" description="Ranked by completed tasks" bodyClassName="p-0">
              <ul className="divide-y divide-gray-100">
                {teamProductivity.map((member, index) => {
                  const user = getUser(member.userId)
                  return (
                    <li key={member.userId} className="flex items-center gap-4 px-5 py-3.5">
                      <span
                        className={cn(
                          'flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-semibold',
                          index === 0 ? 'bg-indigo-600 text-white' : 'bg-gray-100 text-gray-600',
                        )}
                      >
                        {index + 1}
                      </span>
                      <UserCell user={user} secondary={user.title} className="min-w-0 flex-1" />
                      <span className="hidden w-24 shrink-0 sm:block">
                        <ProgressBar value={member.onTime} color="success" size="xs" />
                      </span>
                      <span className="w-14 shrink-0 text-right text-sm tabular-nums text-gray-600">
                        {member.onTime}%
                      </span>
                      <span className="w-10 shrink-0 text-right text-sm font-semibold tabular-nums text-gray-900">
                        {member.completed}
                      </span>
                    </li>
                  )
                })}
              </ul>
            </SectionCard>
          </div>
        )}
      </div>

      <Modal
        open={exportOpen}
        onClose={() => setExportOpen(false)}
        title="Export report"
        description="Generate a shareable snapshot of the current analytics."
        footer={
          <>
            <Button variant="secondary" onClick={() => setExportOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" form="export-report-form" leftIcon={<Download className="h-4 w-4" />}>
              Export
            </Button>
          </>
        }
      >
        <form
          id="export-report-form"
          className="space-y-5"
          onSubmit={(event) => {
            event.preventDefault()
            setExportOpen(false)
          }}
        >
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-sm font-medium text-gray-900">File format</p>
              <p className="text-xs text-gray-500">Choose how the report is delivered.</p>
            </div>
            <Segmented
              value={exportFormat}
              onChange={setExportFormat}
              items={[
                { value: 'pdf', label: 'PDF' },
                { value: 'csv', label: 'CSV' },
              ]}
            />
          </div>
          <div className="w-full">
            <Select value={range} onChange={setRange} options={rangeOptions} label="Date range" />
          </div>
          <div className="space-y-3 rounded-lg border border-gray-200 p-4">
            <p className="text-sm font-medium text-gray-900">Include sections</p>
            <Switch label="Charts and trends" defaultChecked />
            <Switch label="Project breakdown" defaultChecked />
            <Switch label="Team performance" />
          </div>
        </form>
      </Modal>
    </>
  )
}
