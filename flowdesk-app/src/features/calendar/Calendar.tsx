import { useState } from 'react'
import { Link } from 'react-router-dom'
import { CalendarClock, CalendarDays, ChevronLeft, ChevronRight, Plus } from 'lucide-react'
import { appPaths } from '@/constants/routes'
import { cn } from '@/lib/cn'
import { getProject, projects, tasks, upcomingDeadlines } from '@/lib/data'
import {
  addDays,
  addMonths,
  formatDateShort,
  formatLongDate,
  formatMonthYear,
  formatTime,
  formatWeekday,
  isSameDay,
  isToday,
  startOfDay,
} from '@/lib/format'
import { EmptyState, Modal, PageHeader } from '@/components/common'
import { SectionCard } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'
import { Button, IconButton } from '@/components/ui/Button'
import { Input, NativeSelect } from '@/components/ui/Input'
import { Segmented } from '@/components/ui/Checkbox'

type CalView = 'month' | 'week' | 'day'
type EventType = 'task' | 'project' | 'milestone'

interface CalItem {
  id: string
  title: string
  date: string
  type: EventType
  projectId?: string
}

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

const TYPE_META: Record<EventType, { label: string; dot: string; color: 'accent' | 'indigo' | 'warning' }> = {
  task: { label: 'Task', dot: 'bg-accent-500', color: 'accent' },
  project: { label: 'Project deadline', dot: 'bg-indigo-500', color: 'indigo' },
  milestone: { label: 'Milestone', dot: 'bg-warning-500', color: 'warning' },
}

/** Tasks, project deadlines and workspace deadlines flattened into a single calendar feed. */
const CALENDAR_ITEMS: CalItem[] = (() => {
  const map = new Map<string, CalItem>()
  for (const task of tasks) {
    map.set(`task-${task.id}`, {
      id: task.id,
      title: task.title,
      date: task.dueDate,
      type: 'task',
      projectId: task.projectId,
    })
  }
  for (const project of projects) {
    map.set(`project-${project.id}`, {
      id: project.id,
      title: `${project.name} — final delivery`,
      date: project.deadline,
      type: 'project',
      projectId: project.id,
    })
  }
  for (const deadline of upcomingDeadlines) {
    const type: EventType =
      deadline.type === 'milestone' ? 'milestone' : deadline.type === 'project' ? 'project' : 'task'
    const key = `${type}-${deadline.id}`
    if (!map.has(key)) {
      map.set(key, {
        id: deadline.id,
        title: deadline.title,
        date: deadline.date,
        type,
        projectId: deadline.projectId,
      })
    }
  }
  return [...map.values()]
})()

function toInputDate(date: Date): string {
  const month = `${date.getMonth() + 1}`.padStart(2, '0')
  const day = `${date.getDate()}`.padStart(2, '0')
  return `${date.getFullYear()}-${month}-${day}`
}

export function Calendar() {
  const [view, setView] = useState<CalView>('month')
  const [anchor, setAnchor] = useState<Date>(() => startOfDay(new Date()))
  const [selected, setSelected] = useState<Date>(() => startOfDay(new Date()))
  const [newOpen, setNewOpen] = useState(false)

  const monthStart = new Date(anchor.getFullYear(), anchor.getMonth(), 1)
  const leadingBlanks = monthStart.getDay()
  const daysInMonth = new Date(anchor.getFullYear(), anchor.getMonth() + 1, 0).getDate()
  const totalCells = Math.ceil((leadingBlanks + daysInMonth) / 7) * 7
  const monthCells: Date[] = Array.from({ length: totalCells }, (_, index) =>
    addDays(monthStart, index - leadingBlanks),
  )

  const weekStart = addDays(anchor, -anchor.getDay())
  const weekDays = Array.from({ length: 7 }, (_, index) => addDays(weekStart, index))

  function itemsOn(date: Date): CalItem[] {
    return CALENDAR_ITEMS.filter((item) => isSameDay(item.date, date))
  }

  function shift(direction: number) {
    setAnchor((current) => {
      if (view === 'month') return addMonths(current, direction)
      if (view === 'week') return addDays(current, direction * 7)
      return addDays(current, direction)
    })
  }

  function goToday() {
    const today = startOfDay(new Date())
    setAnchor(today)
    setSelected(today)
  }

  function selectDay(date: Date) {
    setSelected(date)
    if (date.getMonth() !== anchor.getMonth() || date.getFullYear() !== anchor.getFullYear()) {
      setAnchor(date)
    }
  }

  const periodLabel =
    view === 'month'
      ? formatMonthYear(anchor)
      : view === 'week'
        ? `${formatDateShort(weekStart)} – ${formatDateShort(addDays(weekStart, 6))}`
        : formatLongDate(anchor)

  const selectedItems = itemsOn(selected)

  return (
    <>
      <PageHeader
        eyebrow="Workspace"
        title="Calendar"
        description="Deadlines, tasks and milestones across the workspace."
        actions={
          <>
            <Segmented
              size="sm"
              value={view}
              onChange={setView}
              items={[
                { value: 'month', label: 'Month' },
                { value: 'week', label: 'Week' },
                { value: 'day', label: 'Day' },
              ]}
            />
            <div className="flex items-center gap-0.5 rounded-md border border-gray-300 bg-white p-0.5 shadow-xs">
              <Button variant="ghost" size="sm" onClick={goToday}>
                Today
              </Button>
              <IconButton
                aria-label="Previous period"
                size="sm"
                icon={<ChevronLeft className="h-4 w-4" />}
                onClick={() => shift(-1)}
              />
              <span className="min-w-[140px] px-2 text-center text-sm font-semibold tabular-nums text-gray-900">
                {periodLabel}
              </span>
              <IconButton
                aria-label="Next period"
                size="sm"
                icon={<ChevronRight className="h-4 w-4" />}
                onClick={() => shift(1)}
              />
            </div>
            <Button leftIcon={<Plus className="h-4 w-4" />} onClick={() => setNewOpen(true)}>
              New event
            </Button>
          </>
        }
      />

      <div className="mx-auto w-full max-w-content space-y-6 px-4 py-6 sm:px-6 lg:px-8">
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
          <div className="min-w-0">
            {view === 'month' && (
              <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-xs">
                <div className="fd-scroll overflow-x-auto">
                  <div className="min-w-[720px]">
                    <div className="grid grid-cols-7 border-b border-gray-200 bg-gray-25">
                      {WEEKDAYS.map((day) => (
                        <div
                          key={day}
                          className="px-3 py-2 text-center text-2xs font-semibold uppercase tracking-wider text-gray-400"
                        >
                          {day}
                        </div>
                      ))}
                    </div>
                    <div className="grid grid-cols-7 gap-px bg-gray-200">
                      {monthCells.map((cell) => {
                        const inMonth =
                          cell.getMonth() === anchor.getMonth() && cell.getFullYear() === anchor.getFullYear()
                        const cellItems = itemsOn(cell)
                        const isSelected = isSameDay(cell, selected)
                        const isTodayCell = isToday(cell)
                        const cellBg = isSelected ? 'bg-indigo-25' : inMonth ? 'bg-white' : 'bg-gray-25'
                        return (
                          <div
                            key={cell.toISOString()}
                            onClick={() => selectDay(cell)}
                            className={cn('min-h-[104px] cursor-pointer p-2 transition-colors hover:bg-gray-50', cellBg)}
                          >
                            <div className="flex items-center justify-between">
                              <span
                                className={cn(
                                  'flex h-6 w-6 items-center justify-center rounded-full text-xs font-semibold tabular-nums',
                                  isTodayCell
                                    ? 'bg-indigo-600 text-white'
                                    : !inMonth
                                      ? 'text-gray-400'
                                      : isSelected
                                        ? 'bg-indigo-100 text-indigo-700'
                                        : 'text-gray-700',
                                )}
                              >
                                {cell.getDate()}
                              </span>
                              {cellItems.length > 0 && (
                                <span className="text-2xs font-medium tabular-nums text-gray-400">
                                  {cellItems.length}
                                </span>
                              )}
                            </div>
                            <div className="mt-1.5 space-y-1">
                              {cellItems.slice(0, 3).map((item) => (
                                <div key={`${item.type}-${item.id}`} className="flex items-center gap-1.5">
                                  <span className={cn('h-1.5 w-1.5 shrink-0 rounded-full', TYPE_META[item.type].dot)} />
                                  <span className="truncate text-2xs text-gray-600">{item.title}</span>
                                </div>
                              ))}
                              {cellItems.length > 3 && (
                                <span className="block pl-3 text-2xs font-medium text-indigo-600">
                                  +{cellItems.length - 3} more
                                </span>
                              )}
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {view === 'week' && (
              <div className="fd-scroll overflow-x-auto">
                <div className="grid min-w-[760px] grid-cols-7 gap-3">
                  {weekDays.map((day) => {
                    const dayItems = itemsOn(day)
                    const isTodayDay = isToday(day)
                    const isSelected = isSameDay(day, selected)
                    return (
                      <div
                        key={day.toISOString()}
                        onClick={() => selectDay(day)}
                        className={cn(
                          'cursor-pointer rounded-xl border bg-white p-3 shadow-xs transition-colors',
                          isSelected ? 'border-indigo-300 ring-4 ring-indigo-50' : 'border-gray-200 hover:border-gray-300',
                        )}
                      >
                        <div className="mb-2 flex items-center justify-between">
                          <span className="text-2xs font-semibold uppercase tracking-wider text-gray-400">
                            {formatWeekday(day)}
                          </span>
                          <span
                            className={cn(
                              'flex h-6 w-6 items-center justify-center rounded-full text-xs font-semibold tabular-nums',
                              isTodayDay ? 'bg-indigo-600 text-white' : 'text-gray-700',
                            )}
                          >
                            {day.getDate()}
                          </span>
                        </div>
                        {dayItems.length > 0 ? (
                          <div className="space-y-1.5">
                            {dayItems.map((item) => (
                              <div key={`${item.type}-${item.id}`} className="flex items-start gap-1.5">
                                <span className={cn('mt-1 h-1.5 w-1.5 shrink-0 rounded-full', TYPE_META[item.type].dot)} />
                                <span className="line-clamp-2 text-2xs leading-4 text-gray-600">{item.title}</span>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <p className="py-1 text-2xs text-gray-400">No events</p>
                        )}
                      </div>
                    )
                  })}
                </div>
              </div>
            )}

            {view === 'day' && (
              <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-xs">
                <div className="border-b border-gray-200 px-5 py-4">
                  <p className="text-md font-semibold text-gray-900">{formatLongDate(anchor)}</p>
                  <p className="text-sm text-gray-500">
                    {itemsOn(anchor).length === 1 ? '1 event scheduled' : `${itemsOn(anchor).length} events scheduled`}
                  </p>
                </div>
                {itemsOn(anchor).length > 0 ? (
                  <ul className="divide-y divide-gray-100">
                    {itemsOn(anchor).map((item) => (
                      <li key={`${item.type}-${item.id}`} className="flex items-start gap-4 px-5 py-4">
                        <span className="w-16 shrink-0 pt-0.5 text-sm font-medium tabular-nums text-gray-500">
                          {formatTime(item.date)}
                        </span>
                        <span className={cn('mt-1.5 h-2 w-2 shrink-0 rounded-full', TYPE_META[item.type].dot)} />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-medium text-gray-900">{item.title}</p>
                          <div className="mt-1 flex flex-wrap items-center gap-2">
                            <Badge size="xs" color={TYPE_META[item.type].color}>
                              {TYPE_META[item.type].label}
                            </Badge>
                            {item.projectId && (
                              <Link
                                to={appPaths.projectDetail(item.projectId)}
                                className="text-xs font-medium text-indigo-600 hover:text-indigo-700"
                              >
                                {getProject(item.projectId).name}
                              </Link>
                            )}
                          </div>
                        </div>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <EmptyState
                    icon={<CalendarDays />}
                    title="Nothing scheduled"
                    description="There are no deadlines or tasks on this day."
                  />
                )}
              </div>
            )}
          </div>

          <aside className="space-y-4">
            <SectionCard
              title="Event details"
              description={formatLongDate(selected)}
              bodyClassName="p-0"
            >
              {selectedItems.length > 0 ? (
                <ul className="divide-y divide-gray-100">
                  {selectedItems.map((item) => (
                    <li key={`${item.type}-${item.id}`} className="flex items-start gap-3 px-5 py-3.5">
                      <span className={cn('mt-1 h-2 w-2 shrink-0 rounded-full', TYPE_META[item.type].dot)} />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium text-gray-900">{item.title}</p>
                        <div className="mt-1 flex flex-wrap items-center gap-2">
                          <Badge size="xs" color={TYPE_META[item.type].color}>
                            {TYPE_META[item.type].label}
                          </Badge>
                          {item.projectId && (
                            <Link
                              to={appPaths.projectDetail(item.projectId)}
                              className="truncate text-xs font-medium text-indigo-600 hover:text-indigo-700"
                            >
                              {getProject(item.projectId).name}
                            </Link>
                          )}
                        </div>
                      </div>
                      <span className="shrink-0 text-2xs tabular-nums text-gray-400">{formatTime(item.date)}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <EmptyState
                  className="py-8"
                  icon={<CalendarDays />}
                  title="No events"
                  description="Pick a day with activity to see its details."
                />
              )}
            </SectionCard>

            <SectionCard
              title="Upcoming"
              description="Next deadlines"
              action={<CalendarClock className="h-4 w-4 text-gray-400" />}
              bodyClassName="p-0"
            >
              <ul className="divide-y divide-gray-100">
                {upcomingDeadlines.map((deadline) => (
                  <li key={`${deadline.type}-${deadline.id}`} className="flex items-start gap-3 px-5 py-3">
                    <span
                      className={cn(
                        'mt-1 h-2 w-2 shrink-0 rounded-full',
                        deadline.type === 'project' ? 'bg-indigo-500' : 'bg-accent-500',
                      )}
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-gray-900">{deadline.title}</p>
                      <p className="text-xs text-gray-500">
                        {formatDateShort(deadline.date)} · {getProject(deadline.projectId).name}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            </SectionCard>
          </aside>
        </div>
      </div>

      <Modal
        open={newOpen}
        onClose={() => setNewOpen(false)}
        title="New event"
        description="Add a deadline or milestone to the calendar."
        footer={
          <>
            <Button variant="secondary" onClick={() => setNewOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" form="new-event-form">
              Create event
            </Button>
          </>
        }
      >
        <form
          id="new-event-form"
          onSubmit={(event) => {
            event.preventDefault()
            setNewOpen(false)
          }}
          className="space-y-4"
        >
          <Input label="Title" required placeholder="e.g. Design review" />
          <div className="grid gap-4 sm:grid-cols-2">
            <NativeSelect label="Type" defaultValue="milestone">
              <option value="task">Task</option>
              <option value="project">Project deadline</option>
              <option value="milestone">Milestone</option>
            </NativeSelect>
            <Input label="Date" type="date" defaultValue={toInputDate(selected)} />
          </div>
        </form>
      </Modal>
    </>
  )
}
