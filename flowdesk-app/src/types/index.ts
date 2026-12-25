export type Priority = 'urgent' | 'high' | 'medium' | 'low'

export type TaskStatus = 'todo' | 'in-progress' | 'in-review' | 'completed'

export type ProjectStatus = 'planning' | 'active' | 'on-hold' | 'completed' | 'archived'

export type MemberRole = 'Owner' | 'Admin' | 'Member' | 'Viewer'

export type Presence = 'online' | 'away' | 'busy' | 'offline'

/** Named swatch keys that map to the FlowDesk brand ramps. */
export type Swatch = 'indigo' | 'accent' | 'navy' | 'success' | 'warning' | 'danger'

export interface User {
  id: string
  name: string
  email: string
  role: MemberRole
  title: string
  department: string
  location: string
  timezone: string
  joinedAt: string
  presence: Presence
  swatch: Swatch
}

export interface Project {
  id: string
  key: string
  name: string
  description: string
  status: ProjectStatus
  priority: Priority
  managerId: string
  memberIds: string[]
  startDate: string
  deadline: string
  progress: number
  taskCount: number
  completedTaskCount: number
  swatch: Swatch
  tags: string[]
  budget: number
  spent: number
}

export interface Task {
  id: string
  code: string
  title: string
  description: string
  status: TaskStatus
  priority: Priority
  assigneeId: string
  reporterId: string
  projectId: string
  dueDate: string
  createdAt: string
  comments: number
  attachments: number
  labels: string[]
  estimate: number
}

export interface Notification {
  id: string
  category: 'tasks' | 'projects' | 'team' | 'mentions' | 'system'
  title: string
  body: string
  actorId: string
  createdAt: string
  read: boolean
  projectId?: string
  taskId?: string
}

export interface ActivityEvent {
  id: string
  actorId: string
  action: string
  target: string
  targetType: 'project' | 'task' | 'member' | 'file' | 'comment' | 'workspace'
  createdAt: string
  projectId?: string
  meta?: string
}

export interface FileItem {
  id: string
  name: string
  extension: string
  category: 'documents' | 'images' | 'design' | 'spreadsheets' | 'archives' | 'video'
  size: number
  ownerId: string
  uploadedAt: string
  projectId?: string
}

export interface Plan {
  id: string
  name: string
  price: number
  period: 'month' | 'year'
  tagline: string
  features: string[]
  highlighted?: boolean
}

export interface Invoice {
  id: string
  number: string
  date: string
  amount: number
  status: 'paid' | 'open' | 'failed'
  plan: string
}

export interface PaymentMethod {
  id: string
  brand: string
  last4: string
  expiry: string
  isDefault: boolean
}

export interface Deadline {
  id: string
  title: string
  date: string
  projectId: string
  type: 'task' | 'project' | 'milestone' | 'meeting'
}
