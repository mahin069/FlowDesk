import type { MemberRole, Presence, Priority, ProjectStatus, Swatch, TaskStatus } from '@/types'

export interface SwatchClasses {
  /** Soft tinted chip: light background + strong text. */
  soft: string
  /** Filled chip: solid background + white text. */
  solid: string
  /** Avatar wash: light background + strong text. */
  avatar: string
  /** Solid dot / bar fill. */
  fill: string
  /** Strong text colour. */
  text: string
  /** Tinted border. */
  border: string
  /** Chart stroke / accent. */
  chart: string
}

export const swatch: Record<Swatch, SwatchClasses> = {
  indigo: {
    soft: 'bg-indigo-50 text-indigo-700',
    solid: 'bg-indigo-600 text-white',
    avatar: 'bg-indigo-50 text-indigo-700',
    fill: 'bg-indigo-600',
    text: 'text-indigo-600',
    border: 'border-indigo-200',
    chart: '#4F46E5',
  },
  accent: {
    soft: 'bg-accent-50 text-accent-700',
    solid: 'bg-accent-600 text-white',
    avatar: 'bg-accent-50 text-accent-700',
    fill: 'bg-accent-500',
    text: 'text-accent-600',
    border: 'border-accent-200',
    chart: '#3B82F6',
  },
  navy: {
    soft: 'bg-navy-50 text-navy-700',
    solid: 'bg-navy-900 text-white',
    avatar: 'bg-navy-100 text-navy-700',
    fill: 'bg-navy-500',
    text: 'text-navy-700',
    border: 'border-navy-200',
    chart: '#4B5667',
  },
  success: {
    soft: 'bg-success-50 text-success-700',
    solid: 'bg-success-600 text-white',
    avatar: 'bg-success-50 text-success-700',
    fill: 'bg-success-500',
    text: 'text-success-700',
    border: 'border-success-200',
    chart: '#12B76A',
  },
  warning: {
    soft: 'bg-warning-50 text-warning-700',
    solid: 'bg-warning-500 text-warning-800',
    avatar: 'bg-warning-50 text-warning-700',
    fill: 'bg-warning-500',
    text: 'text-warning-700',
    border: 'border-warning-200',
    chart: '#F79009',
  },
  danger: {
    soft: 'bg-danger-50 text-danger-700',
    solid: 'bg-danger-600 text-white',
    avatar: 'bg-danger-50 text-danger-700',
    fill: 'bg-danger-500',
    text: 'text-danger-600',
    border: 'border-danger-200',
    chart: '#F04438',
  },
}

export interface Meta {
  label: string
  chip: string
  dot: string
  fill: string
  swatch: Swatch
}

export const priorityMeta: Record<Priority, Meta> = {
  urgent: {
    label: 'Urgent',
    chip: 'bg-danger-50 text-danger-700 border-danger-200',
    dot: 'bg-danger-500',
    fill: 'bg-danger-500',
    swatch: 'danger',
  },
  high: {
    label: 'High',
    chip: 'bg-warning-50 text-warning-700 border-warning-200',
    dot: 'bg-warning-500',
    fill: 'bg-warning-500',
    swatch: 'warning',
  },
  medium: {
    label: 'Medium',
    chip: 'bg-accent-50 text-accent-700 border-accent-200',
    dot: 'bg-accent-500',
    fill: 'bg-accent-500',
    swatch: 'accent',
  },
  low: {
    label: 'Low',
    chip: 'bg-navy-50 text-navy-600 border-navy-200',
    dot: 'bg-navy-400',
    fill: 'bg-navy-400',
    swatch: 'navy',
  },
}

export const taskStatusMeta: Record<TaskStatus, Meta> = {
  todo: {
    label: 'To do',
    chip: 'bg-navy-50 text-navy-600 border-navy-200',
    dot: 'bg-navy-400',
    fill: 'bg-navy-300',
    swatch: 'navy',
  },
  'in-progress': {
    label: 'In progress',
    chip: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    dot: 'bg-indigo-500',
    fill: 'bg-indigo-500',
    swatch: 'indigo',
  },
  'in-review': {
    label: 'In review',
    chip: 'bg-accent-50 text-accent-700 border-accent-200',
    dot: 'bg-accent-500',
    fill: 'bg-accent-500',
    swatch: 'accent',
  },
  completed: {
    label: 'Completed',
    chip: 'bg-success-50 text-success-700 border-success-200',
    dot: 'bg-success-500',
    fill: 'bg-success-500',
    swatch: 'success',
  },
}

export const projectStatusMeta: Record<ProjectStatus, Meta> = {
  planning: {
    label: 'Planning',
    chip: 'bg-accent-50 text-accent-700 border-accent-200',
    dot: 'bg-accent-500',
    fill: 'bg-accent-500',
    swatch: 'accent',
  },
  active: {
    label: 'Active',
    chip: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    dot: 'bg-indigo-500',
    fill: 'bg-indigo-600',
    swatch: 'indigo',
  },
  'on-hold': {
    label: 'On hold',
    chip: 'bg-warning-50 text-warning-700 border-warning-200',
    dot: 'bg-warning-500',
    fill: 'bg-warning-500',
    swatch: 'warning',
  },
  completed: {
    label: 'Completed',
    chip: 'bg-success-50 text-success-700 border-success-200',
    dot: 'bg-success-500',
    fill: 'bg-success-600',
    swatch: 'success',
  },
  archived: {
    label: 'Archived',
    chip: 'bg-navy-50 text-navy-600 border-navy-200',
    dot: 'bg-navy-400',
    fill: 'bg-navy-400',
    swatch: 'navy',
  },
}

export const roleMeta: Record<MemberRole, { chip: string; dot: string }> = {
  Owner: { chip: 'bg-indigo-50 text-indigo-700 border-indigo-200', dot: 'bg-indigo-500' },
  Admin: { chip: 'bg-accent-50 text-accent-700 border-accent-200', dot: 'bg-accent-500' },
  Member: { chip: 'bg-navy-50 text-navy-600 border-navy-200', dot: 'bg-navy-400' },
  Viewer: { chip: 'bg-gray-100 text-gray-600 border-gray-300', dot: 'bg-gray-400' },
}

export const presenceMeta: Record<Presence, { label: string; dot: string }> = {
  online: { label: 'Online', dot: 'bg-success-500' },
  away: { label: 'Away', dot: 'bg-warning-500' },
  busy: { label: 'Busy', dot: 'bg-danger-500' },
  offline: { label: 'Offline', dot: 'bg-gray-400' },
}
