export function toDate(value: string | Date): Date {
  return value instanceof Date ? value : new Date(value)
}

export function startOfDay(value: string | Date): Date {
  const d = toDate(value)
  return new Date(d.getFullYear(), d.getMonth(), d.getDate())
}

export function addDays(value: string | Date, amount: number): Date {
  const d = toDate(value)
  const next = new Date(d)
  next.setDate(next.getDate() + amount)
  return next
}

export function addMonths(value: string | Date, amount: number): Date {
  const d = toDate(value)
  return new Date(d.getFullYear(), d.getMonth() + amount, 1)
}

export function isSameDay(a: string | Date, b: string | Date): boolean {
  const da = toDate(a)
  const db = toDate(b)
  return (
    da.getFullYear() === db.getFullYear() &&
    da.getMonth() === db.getMonth() &&
    da.getDate() === db.getDate()
  )
}

export function isToday(value: string | Date): boolean {
  return isSameDay(value, new Date())
}

export function daysUntil(value: string | Date): number {
  const target = startOfDay(value).getTime()
  const today = startOfDay(new Date()).getTime()
  return Math.round((target - today) / 86_400_000)
}

export function formatDate(value: string | Date): string {
  return toDate(value).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
}

export function formatDateShort(value: string | Date): string {
  return toDate(value).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
}

export function formatMonthYear(value: string | Date): string {
  return toDate(value).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
}

export function formatWeekday(value: string | Date): string {
  return toDate(value).toLocaleDateString('en-US', { weekday: 'short' })
}

export function formatLongDate(value: string | Date): string {
  return toDate(value).toLocaleDateString('en-US', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })
}

export function formatTime(value: string | Date): string {
  return toDate(value).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })
}

export function relativeTime(value: string | Date): string {
  const diff = toDate(value).getTime() - Date.now()
  const abs = Math.abs(diff)
  const past = diff < 0
  const minutes = Math.round(abs / 60_000)

  if (minutes < 1) return 'just now'
  let label: string
  if (minutes < 60) label = `${minutes}m`
  else if (minutes < 1440) label = `${Math.round(minutes / 60)}h`
  else if (minutes < 10_080) label = `${Math.round(minutes / 1440)}d`
  else label = `${Math.round(minutes / 10_080)}w`

  return past ? `${label} ago` : `in ${label}`
}

export type DueTone = 'overdue' | 'soon' | 'normal' | 'done'

export function dueLabel(value: string | Date, completed = false): { text: string; tone: DueTone } {
  const days = daysUntil(value)
  if (completed) return { text: formatDateShort(value), tone: 'done' }
  if (days < 0) return { text: `${Math.abs(days)}d overdue`, tone: 'overdue' }
  if (days === 0) return { text: 'Due today', tone: 'soon' }
  if (days === 1) return { text: 'Due tomorrow', tone: 'soon' }
  if (days <= 3) return { text: `Due in ${days}d`, tone: 'soon' }
  return { text: formatDateShort(value), tone: 'normal' }
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  const units = ['KB', 'MB', 'GB', 'TB']
  let value = bytes / 1024
  let unit = 0
  while (value >= 1024 && unit < units.length - 1) {
    value /= 1024
    unit += 1
  }
  return `${value < 10 ? value.toFixed(1) : Math.round(value)} ${units[unit]}`
}

export function formatCurrency(amount: number, currency = 'USD'): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency,
    minimumFractionDigits: amount % 1 === 0 ? 0 : 2,
  }).format(amount)
}

export function formatNumber(value: number): string {
  return new Intl.NumberFormat('en-US').format(value)
}

export function formatPercent(value: number, digits = 0): string {
  return `${value.toFixed(digits)}%`
}

export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return '?'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
}

export function pluralize(count: number, singular: string, plural?: string): string {
  return `${count} ${count === 1 ? singular : (plural ?? `${singular}s`)}`
}

export function getGreeting(date: Date = new Date()): string {
  const hour = date.getHours()
  if (hour < 12) return 'Good morning'
  if (hour < 18) return 'Good afternoon'
  return 'Good evening'
}

/** Build a six-point month label array for charts. */
export function lastMonths(count: number, from: Date = new Date()): string[] {
  const labels: string[] = []
  for (let i = count - 1; i >= 0; i -= 1) {
    const d = new Date(from.getFullYear(), from.getMonth() - i, 1)
    labels.push(d.toLocaleDateString('en-US', { month: 'short' }))
  }
  return labels
}
