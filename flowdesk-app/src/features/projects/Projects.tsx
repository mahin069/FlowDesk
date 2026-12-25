import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { FolderKanban, LayoutGrid, List, Plus } from 'lucide-react'
import { appPaths } from '@/constants/routes'
import { cn } from '@/lib/cn'
import { getProjectMembers, getUser, projects } from '@/lib/data'
import { daysUntil, formatDateShort } from '@/lib/format'
import { priorityMeta, projectStatusMeta } from '@/lib/swatch'
import { Avatar, AvatarGroup } from '@/components/ui/Avatar'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Segmented } from '@/components/ui/Checkbox'
import { SearchInput } from '@/components/ui/SearchInput'
import { FilterChip } from '@/components/ui/Select'
import { CreateProjectModal, EmptyState, PageHeader, ProgressBar } from '@/components/common'

type ViewMode = 'grid' | 'table'

export function Projects() {
  const [view, setView] = useState<ViewMode>('grid')
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState('all')
  const [priority, setPriority] = useState('all')
  const [createOpen, setCreateOpen] = useState(false)

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return projects.filter((project) => {
      if (
        q &&
        !project.name.toLowerCase().includes(q) &&
        !project.key.toLowerCase().includes(q) &&
        !project.description.toLowerCase().includes(q)
      ) {
        return false
      }
      if (status !== 'all' && project.status !== status) return false
      if (priority !== 'all' && project.priority !== priority) return false
      return true
    })
  }, [query, status, priority])

  const statusOptions = [
    { value: 'all', label: 'All statuses' },
    ...(['planning', 'active', 'on-hold', 'completed', 'archived'] as const).map((item) => ({
      value: item,
      label: projectStatusMeta[item].label,
    })),
  ]
  const priorityOptions = [
    { value: 'all', label: 'All priorities' },
    ...(['urgent', 'high', 'medium', 'low'] as const).map((item) => ({
      value: item,
      label: priorityMeta[item].label,
    })),
  ]

  function resetFilters() {
    setQuery('')
    setStatus('all')
    setPriority('all')
  }

  return (
    <>
      <PageHeader
        eyebrow="Workspace"
        title="Projects"
        description="Plan, run and ship everything your team is working on."
        actions={
          <>
            <Segmented
              value={view}
              onChange={setView}
              items={[
                { value: 'grid', label: 'Grid', icon: <LayoutGrid className="h-4 w-4" /> },
                { value: 'table', label: 'Table', icon: <List className="h-4 w-4" /> },
              ]}
            />
            <Button leftIcon={<Plus className="h-4 w-4" />} onClick={() => setCreateOpen(true)}>
              Create project
            </Button>
          </>
        }
      />

      <div className="mx-auto w-full max-w-content space-y-6 px-4 py-6 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <SearchInput
              value={query}
              onValueChange={setQuery}
              placeholder="Search projects by name, key or description…"
              className="sm:max-w-sm"
            />
            <FilterChip label="Status" value={status} options={statusOptions} onChange={setStatus} />
            <FilterChip label="Priority" value={priority} options={priorityOptions} onChange={setPriority} />
          </div>
          <p className="text-sm text-gray-500">
            Showing <span className="font-semibold text-gray-900">{filtered.length}</span> of {projects.length} projects
          </p>
        </div>

        {filtered.length === 0 ? (
          <div className="rounded-xl border border-gray-200 bg-white shadow-xs">
            <EmptyState
              icon={<FolderKanban />}
              title="No projects found"
              description="Try a different search term or clear your filters to see everything."
              action={
                <Button variant="secondary" onClick={resetFilters}>
                  Clear filters
                </Button>
              }
            />
          </div>
        ) : view === 'grid' ? (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {filtered.map((project) => {
              const manager = getUser(project.managerId)
              const members = getProjectMembers(project.id)
              const overdue = project.status !== 'completed' && daysUntil(project.deadline) < 0

              return (
                <Link
                  key={project.id}
                  to={appPaths.projectDetail(project.id)}
                  className="group flex flex-col rounded-xl border border-gray-200 bg-white p-5 shadow-xs transition-all duration-150 hover:-translate-y-px hover:border-gray-300 hover:shadow-md"
                >
                  <div className="flex items-start justify-between gap-3">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-navy-900 text-2xs font-bold text-white">
                      {project.key}
                    </span>
                    <div className="flex flex-wrap items-center justify-end gap-1.5">
                      <Badge size="xs" color={priorityMeta[project.priority].swatch}>
                        {priorityMeta[project.priority].label}
                      </Badge>
                      <Badge size="xs" color={projectStatusMeta[project.status].swatch} dot>
                        {projectStatusMeta[project.status].label}
                      </Badge>
                    </div>
                  </div>

                  <h3 className="mt-3 truncate text-md font-semibold text-gray-900 transition-colors group-hover:text-indigo-700">
                    {project.name}
                  </h3>
                  <p className="mt-1 line-clamp-2 text-sm text-gray-500">{project.description}</p>

                  <div className="mt-4">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-gray-500">Progress</span>
                      <span className="font-semibold tabular-nums text-gray-700">{project.progress}%</span>
                    </div>
                    <ProgressBar value={project.progress} color={project.swatch} className="mt-1.5" />
                    <span className="mt-1.5 block text-xs text-gray-400">
                      {project.completedTaskCount} of {project.taskCount} tasks completed
                    </span>
                  </div>

                  <div className="mt-4 flex items-center justify-between border-t border-gray-100 pt-3">
                    <span className="flex min-w-0 items-center gap-2">
                      <Avatar name={manager.name} color={manager.swatch} size="sm" />
                      <span className="min-w-0">
                        <span className="block truncate text-xs font-medium text-gray-700">{manager.name}</span>
                        <span className="block text-2xs text-gray-400">Manager</span>
                      </span>
                    </span>
                    <AvatarGroup users={members} size="xs" max={4} />
                  </div>

                  <div className="mt-3 flex items-center justify-between gap-2">
                    <div className="flex flex-wrap gap-1.5">
                      {project.tags.map((tag) => (
                        <Badge key={tag} size="xs" square color="gray">
                          {tag}
                        </Badge>
                      ))}
                    </div>
                    <span
                      className={cn(
                        'shrink-0 text-xs font-medium tabular-nums',
                        overdue ? 'text-danger-600' : 'text-gray-500',
                      )}
                    >
                      {formatDateShort(project.deadline)}
                    </span>
                  </div>
                </Link>
              )
            })}
          </div>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-gray-200 bg-white shadow-xs">
            <table className="w-full min-w-[900px] border-collapse text-left">
              <thead>
                <tr className="border-b border-gray-200 bg-gray-25 text-2xs font-semibold uppercase tracking-wider text-gray-500">
                  <th scope="col" className="px-5 py-3">
                    Project
                  </th>
                  <th scope="col" className="px-5 py-3">
                    Status
                  </th>
                  <th scope="col" className="px-5 py-3">
                    Priority
                  </th>
                  <th scope="col" className="px-5 py-3">
                    Manager
                  </th>
                  <th scope="col" className="px-5 py-3">
                    Members
                  </th>
                  <th scope="col" className="px-5 py-3">
                    Progress
                  </th>
                  <th scope="col" className="px-5 py-3 text-right">
                    Deadline
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filtered.map((project) => {
                  const manager = getUser(project.managerId)
                  const members = getProjectMembers(project.id)
                  const overdue = project.status !== 'completed' && daysUntil(project.deadline) < 0

                  return (
                    <tr key={project.id} className="transition-colors hover:bg-gray-25">
                      <td className="px-5 py-3">
                        <Link to={appPaths.projectDetail(project.id)} className="flex items-center gap-3">
                          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-navy-900 text-2xs font-bold text-white">
                            {project.key}
                          </span>
                          <span className="min-w-0">
                            <span className="block truncate text-sm font-medium text-gray-900 hover:text-indigo-600">
                              {project.name}
                            </span>
                            <span className="block truncate text-xs text-gray-500">{project.key}</span>
                          </span>
                        </Link>
                      </td>
                      <td className="px-5 py-3">
                        <Badge size="xs" color={projectStatusMeta[project.status].swatch} dot>
                          {projectStatusMeta[project.status].label}
                        </Badge>
                      </td>
                      <td className="px-5 py-3">
                        <Badge size="xs" color={priorityMeta[project.priority].swatch}>
                          {priorityMeta[project.priority].label}
                        </Badge>
                      </td>
                      <td className="px-5 py-3">
                        <span className="flex items-center gap-2">
                          <Avatar name={manager.name} color={manager.swatch} size="sm" />
                          <span className="truncate text-sm text-gray-700">{manager.name}</span>
                        </span>
                      </td>
                      <td className="px-5 py-3">
                        <AvatarGroup users={members} size="xs" max={4} />
                      </td>
                      <td className="px-5 py-3">
                        <span className="flex items-center gap-2">
                          <ProgressBar value={project.progress} color={project.swatch} size="xs" className="w-24" />
                          <span className="text-xs font-medium tabular-nums text-gray-600">{project.progress}%</span>
                        </span>
                      </td>
                      <td className="px-5 py-3 text-right">
                        <span
                          className={cn(
                            'text-xs font-medium tabular-nums',
                            overdue ? 'text-danger-600' : 'text-gray-500',
                          )}
                        >
                          {formatDateShort(project.deadline)}
                        </span>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <CreateProjectModal open={createOpen} onClose={() => setCreateOpen(false)} />
    </>
  )
}
