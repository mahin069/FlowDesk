import { useState, type DragEvent, type FormEvent } from 'react'
import { Flag, FolderKanban, ListTodo, MessageSquare, Paperclip, Plus, User } from 'lucide-react'
import { cn } from '@/lib/cn'
import { currentUserId, getUser, projectById, projects, tasks, users } from '@/lib/data'
import type { Priority, Task, TaskStatus } from '@/types'
import { dueLabel } from '@/lib/format'
import { priorityMeta, taskStatusMeta } from '@/lib/swatch'
import { Avatar } from '@/components/ui/Avatar'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Input, NativeSelect, Textarea } from '@/components/ui/Input'
import { SearchInput } from '@/components/ui/SearchInput'
import { FilterChip, Select, type SelectOption } from '@/components/ui/Select'
import { EmptyState, Modal, PageHeader } from '@/components/common'

const COLUMNS: TaskStatus[] = ['todo', 'in-progress', 'in-review', 'completed']

export function KanbanBoard() {
  const [boardTasks, setBoardTasks] = useState<Task[]>(() => tasks.map((task) => ({ ...task })))
  const [projectFilter, setProjectFilter] = useState('all')
  const [assigneeFilter, setAssigneeFilter] = useState('all')
  const [priorityFilter, setPriorityFilter] = useState('all')
  const [query, setQuery] = useState('')

  const [draggingId, setDraggingId] = useState<string | null>(null)
  const [dragOver, setDragOver] = useState<TaskStatus | null>(null)

  const [addOpen, setAddOpen] = useState(false)
  const [addStatus, setAddStatus] = useState<TaskStatus>('todo')
  const [newTitle, setNewTitle] = useState('')
  const [newDescription, setNewDescription] = useState('')
  const [newPriority, setNewPriority] = useState<Priority>('medium')
  const [newAssignee, setNewAssignee] = useState(currentUserId)
  const [newDue, setNewDue] = useState('')

  const projectOptions: SelectOption[] = [
    { value: 'all', label: 'All projects' },
    ...projects.map((project) => ({ value: project.id, label: project.name })),
  ]
  const assigneeOptions: SelectOption[] = [
    { value: 'all', label: 'All' },
    ...users.map((user) => ({ value: user.id, label: user.name })),
  ]
  const priorityOptions: SelectOption[] = [
    { value: 'all', label: 'All' },
    { value: 'urgent', label: 'Urgent' },
    { value: 'high', label: 'High' },
    { value: 'medium', label: 'Medium' },
    { value: 'low', label: 'Low' },
  ]

  const normalizedQuery = query.trim().toLowerCase()
  const visibleTasks = boardTasks.filter((task) => {
    if (projectFilter !== 'all' && task.projectId !== projectFilter) return false
    if (assigneeFilter !== 'all' && task.assigneeId !== assigneeFilter) return false
    if (priorityFilter !== 'all' && task.priority !== priorityFilter) return false
    if (normalizedQuery && !task.title.toLowerCase().includes(normalizedQuery)) return false
    return true
  })

  function openAdd(status: TaskStatus) {
    setAddStatus(status)
    setNewTitle('')
    setNewDescription('')
    setNewPriority('medium')
    setNewAssignee(currentUserId)
    setNewDue('')
    setAddOpen(true)
  }

  function handleDragStart(event: DragEvent<HTMLDivElement>, id: string) {
    event.dataTransfer.effectAllowed = 'move'
    event.dataTransfer.setData('text/plain', id)
    setDraggingId(id)
  }

  function handleDragEnd() {
    setDraggingId(null)
    setDragOver(null)
  }

  function handleDragOver(event: DragEvent<HTMLDivElement>, status: TaskStatus) {
    event.preventDefault()
    event.dataTransfer.dropEffect = 'move'
    if (dragOver !== status) setDragOver(status)
  }

  function handleDragLeave(event: DragEvent<HTMLDivElement>, status: TaskStatus) {
    if (!event.currentTarget.contains(event.relatedTarget as Node)) {
      setDragOver((current) => (current === status ? null : current))
    }
  }

  function handleDrop(event: DragEvent<HTMLDivElement>, status: TaskStatus) {
    event.preventDefault()
    const id = event.dataTransfer.getData('text/plain') || draggingId
    if (id) {
      setBoardTasks((previous) => previous.map((task) => (task.id === id ? { ...task, status } : task)))
    }
    setDraggingId(null)
    setDragOver(null)
  }

  function handleCreate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const targetProject =
      projectFilter !== 'all' ? (projectById.get(projectFilter) ?? projects[0]) : projects[0]
    const timestamp = Date.now()
    const created: Task = {
      id: `t-new-${timestamp}`,
      code: `${targetProject.key}-${100 + (boardTasks.length % 800)}`,
      title: newTitle.trim() || 'Untitled task',
      description: newDescription.trim(),
      status: addStatus,
      priority: newPriority,
      assigneeId: newAssignee,
      reporterId: currentUserId,
      projectId: targetProject.id,
      dueDate: newDue
        ? new Date(`${newDue}T17:00:00`).toISOString()
        : new Date(timestamp + 7 * 86_400_000).toISOString(),
      createdAt: new Date(timestamp).toISOString(),
      comments: 0,
      attachments: 0,
      labels: [],
      estimate: 0,
    }
    setBoardTasks((previous) => [created, ...previous])
    setAddOpen(false)
  }

  function renderCard(task: Task) {
    const assignee = getUser(task.assigneeId)
    const due = dueLabel(task.dueDate, task.status === 'completed')
    return (
      <div
        key={task.id}
        draggable
        onDragStart={(event) => handleDragStart(event, task.id)}
        onDragEnd={handleDragEnd}
        className={cn(
          'cursor-grab rounded-lg border border-gray-200 bg-white p-3 shadow-xs transition-all duration-150 hover:border-gray-300 hover:shadow-md active:cursor-grabbing',
          draggingId === task.id && 'opacity-50',
        )}
      >
        <div className="flex items-start justify-between gap-2">
          <span className="font-mono text-2xs text-gray-400">{task.code}</span>
          <Badge size="xs" color={priorityMeta[task.priority].swatch} dot>
            {priorityMeta[task.priority].label}
          </Badge>
        </div>
        <p className="mt-1.5 line-clamp-2 text-sm font-medium text-gray-900">{task.title}</p>
        {task.description && <p className="mt-1 line-clamp-2 text-xs text-gray-500">{task.description}</p>}
        <div className="mt-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 text-xs text-gray-500">
            <span className="inline-flex items-center gap-1">
              <MessageSquare className="h-3.5 w-3.5 text-gray-400" />
              {task.comments}
            </span>
            <span className="inline-flex items-center gap-1">
              <Paperclip className="h-3.5 w-3.5 text-gray-400" />
              {task.attachments}
            </span>
          </div>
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
  }

  return (
    <>
      <PageHeader
        eyebrow="Workspace"
        title="Board"
        description="Drag cards between columns to update their status."
        actions={
          <>
            <Select
              value={projectFilter}
              onChange={setProjectFilter}
              options={projectOptions}
              leadingIcon={<FolderKanban />}
              className="w-full sm:w-52"
              aria-label="Filter by project"
            />
            <Button leftIcon={<Plus className="h-4 w-4" />} onClick={() => openAdd('todo')}>
              Add task
            </Button>
          </>
        }
      />

      <div className="mx-auto w-full max-w-content space-y-5 px-4 py-6 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <SearchInput
            value={query}
            onValueChange={setQuery}
            placeholder="Search tasks…"
            shortcut="/"
            className="w-full sm:max-w-sm"
          />
          <div className="flex flex-wrap items-center gap-2">
            <FilterChip
              label="Assignee"
              value={assigneeFilter}
              onChange={setAssigneeFilter}
              options={assigneeOptions}
              icon={<User />}
            />
            <FilterChip
              label="Priority"
              value={priorityFilter}
              onChange={setPriorityFilter}
              options={priorityOptions}
              icon={<Flag />}
            />
          </div>
        </div>

        <div className="overflow-x-auto fd-scroll pb-2">
          <div className="flex items-stretch gap-4">
            {COLUMNS.map((status) => {
              const columnTasks = visibleTasks.filter((task) => task.status === status)
              const isOver = dragOver === status
              return (
                <div
                  key={status}
                  onDragOver={(event) => handleDragOver(event, status)}
                  onDragLeave={(event) => handleDragLeave(event, status)}
                  onDrop={(event) => handleDrop(event, status)}
                  className={cn(
                    'flex min-w-[280px] flex-1 flex-col rounded-xl border transition-colors',
                    isOver ? 'border-indigo-300 bg-indigo-25/40' : 'border-gray-200 bg-gray-50/70',
                  )}
                >
                  <div className="flex items-center justify-between gap-2 px-3 py-2.5">
                    <span className="flex items-center gap-2 text-sm font-semibold text-gray-800">
                      <span className={cn('h-2 w-2 rounded-full', taskStatusMeta[status].dot)} />
                      {taskStatusMeta[status].label}
                    </span>
                    <span className="rounded-full bg-gray-200/70 px-1.5 py-0.5 text-2xs font-semibold tabular-nums text-gray-600">
                      {columnTasks.length}
                    </span>
                  </div>

                  <div className="flex flex-1 flex-col gap-2.5 px-2.5 pb-2.5">
                    {columnTasks.map((task) => renderCard(task))}
                    {columnTasks.length === 0 && (
                      <EmptyState
                        icon={<ListTodo />}
                        title="No tasks"
                        description="Drop a card here or add a new task."
                      />
                    )}
                  </div>

                  <div className="px-2.5 pb-2.5">
                    <button
                      type="button"
                      onClick={() => openAdd(status)}
                      className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-dashed border-gray-300 px-3 py-2 text-sm font-medium text-gray-500 transition-colors hover:border-indigo-300 hover:bg-white hover:text-indigo-600"
                    >
                      <Plus className="h-4 w-4" />
                      Add task
                    </button>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      </div>

      <Modal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        size="lg"
        title="Add task"
        description={`New task in ${taskStatusMeta[addStatus].label}.`}
        footer={
          <>
            <Button variant="secondary" onClick={() => setAddOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" form="board-task-form">
              Create task
            </Button>
          </>
        }
      >
        <form id="board-task-form" onSubmit={handleCreate} className="space-y-4">
          <Input
            label="Title"
            required
            placeholder="What needs to be done?"
            value={newTitle}
            onChange={(event) => setNewTitle(event.target.value)}
          />
          <Textarea
            label="Description"
            rows={3}
            placeholder="Add context, acceptance criteria…"
            value={newDescription}
            onChange={(event) => setNewDescription(event.target.value)}
          />
          <div className="grid gap-4 sm:grid-cols-2">
            <NativeSelect
              label="Priority"
              value={newPriority}
              onChange={(event) => setNewPriority(event.target.value as Priority)}
            >
              <option value="urgent">Urgent</option>
              <option value="high">High</option>
              <option value="medium">Medium</option>
              <option value="low">Low</option>
            </NativeSelect>
            <NativeSelect
              label="Assignee"
              value={newAssignee}
              onChange={(event) => setNewAssignee(event.target.value)}
            >
              {users.map((user) => (
                <option key={user.id} value={user.id}>
                  {user.name}
                </option>
              ))}
            </NativeSelect>
          </div>
          <Input
            label="Due date"
            type="date"
            value={newDue}
            onChange={(event) => setNewDue(event.target.value)}
          />
        </form>
      </Modal>
    </>
  )
}
