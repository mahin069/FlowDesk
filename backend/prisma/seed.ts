/**
 * FlowDesk — database seed (STEP 05).
 *
 * Creates a realistic, *multi-tenant* demonstration data set:
 *
 *   - two users, each owning a different workspace, and each also belonging to
 *     the other workspace with a different role (proves that membership — not
 *     the client — is what separates tenants);
 *   - projects, tasks, subtasks, comments, labels and supporting billing rows.
 *
 * The script is idempotent: every row is written with a fixed UUID and an
 * `upsert`, so running it repeatedly never creates duplicates and always leaves
 * the database in the same state.
 *
 * Run with:  npm run prisma:seed
 */

import bcrypt from 'bcrypt'

import { prisma, disconnectDatabase } from '../src/config/database.js'
import {
  BillingInterval,
  NotificationType,
  PaymentStatus,
  Priority,
  ProjectStatus,
  SubscriptionPlan,
  SubscriptionStatus,
  TaskStatus,
  WorkspaceRole,
} from '../src/generated/prisma/enums.js'

// ---------------------------------------------------------------------------
// Demonstration credentials.
// ---------------------------------------------------------------------------
// These are throwaway values for local development only. In a real deployment
// users are created through the sign-up flow and passwords are never seeded.
const DEMO_PASSWORD = 'FlowDesk#Demo2026'
const DEMO_PASSWORD_HASH = bcrypt.hashSync(DEMO_PASSWORD, 10)

// Deterministic timestamps keep the seeded data stable between runs.
const at = (iso: string): Date => new Date(iso)

// ---------------------------------------------------------------------------
// Stable identifiers
// ---------------------------------------------------------------------------
const USER = {
  maya: '11111111-1111-4111-8111-000000000001',
  daniel: '11111111-1111-4111-8111-000000000002',
} as const

const WORKSPACE = {
  northwind: '22222222-2222-4222-8222-000000000001',
  orbit: '22222222-2222-4222-8222-000000000002',
} as const

const MEMBER = {
  mayaNorthwind: '33333333-3333-4333-8333-000000000001',
  danielNorthwind: '33333333-3333-4333-8333-000000000002',
  danielOrbit: '33333333-3333-4333-8333-000000000003',
  mayaOrbit: '33333333-3333-4333-8333-000000000004',
} as const

const PROJECT = {
  websiteRedesign: '44444444-4444-4444-8444-000000000001',
  mobileAppV2: '44444444-4444-4444-8444-000000000002',
  dataPlatform: '44444444-4444-4444-8444-000000000003',
} as const

const PROJECT_MEMBER = {
  websiteMaya: '55555555-5555-4555-8555-000000000001',
  websiteDaniel: '55555555-5555-4555-8555-000000000002',
  mobileMaya: '55555555-5555-4555-8555-000000000003',
  dataPlatformDaniel: '55555555-5555-4555-8555-000000000004',
} as const

const TASK = {
  landingDesign: '66666666-6666-4666-8666-000000000001',
  heroSection: '66666666-6666-4666-8666-000000000002',
  analytics: '66666666-6666-4666-8666-000000000003',
  onboardingCopy: '66666666-6666-4666-8666-000000000004',
  navigationArchitecture: '66666666-6666-4666-8666-000000000005',
  legacyAudit: '66666666-6666-4666-8666-000000000006',
  cdcPipeline: '66666666-6666-4666-8666-000000000007',
  historicalBackfill: '66666666-6666-4666-8666-000000000008',
} as const

const SUBTASK = {
  desktopBreakpoint: '77777777-7777-4777-8777-000000000001',
  mobileBreakpoint: '77777777-7777-4777-8777-000000000002',
} as const

const COMMENT = {
  landingKickoff: '88888888-8888-4888-8888-000000000001',
  heroProgress: '88888888-8888-4888-8888-000000000002',
  analyticsReview: '88888888-8888-4888-8888-000000000003',
} as const

const LABEL = {
  designNorthwind: '99999999-9999-4999-8999-000000000001',
  frontendNorthwind: '99999999-9999-4999-8999-000000000002',
  copywritingNorthwind: '99999999-9999-4999-8999-000000000003',
  backendOrbit: '99999999-9999-4999-8999-000000000004',
  dataOrbit: '99999999-9999-4999-8999-000000000005',
} as const

const SUBSCRIPTION = {
  northwind: 'aaaaaaaa-aaaa-4aaa-8aaa-000000000001',
  orbit: 'aaaaaaaa-aaaa-4aaa-8aaa-000000000002',
} as const

const PAYMENT = {
  orbitStarter: 'bbbbbbbb-bbbb-4bbb-8bbb-000000000001',
} as const

const NOTIFICATION = {
  danielAssigned: 'cccccccc-cccc-4ccc-8ccc-000000000001',
  mayaComment: 'cccccccc-cccc-4ccc-8ccc-000000000002',
} as const

const ACTIVITY = {
  workspaceCreated: 'dddddddd-dddd-4ddd-8ddd-000000000001',
  projectCreated: 'dddddddd-dddd-4ddd-8ddd-000000000002',
  taskCompleted: 'dddddddd-dddd-4ddd-8ddd-000000000003',
} as const

// ---------------------------------------------------------------------------
// Seed
// ---------------------------------------------------------------------------
async function seed(): Promise<void> {
  console.log('Seeding FlowDesk demonstration data ...')

  // --- Users ---------------------------------------------------------------
  const maya = await prisma.user.upsert({
    where: { email: 'maya.chen@flowdesk.dev' },
    update: { fullName: 'Maya Chen', passwordHash: DEMO_PASSWORD_HASH, emailVerified: true },
    create: {
      id: USER.maya,
      fullName: 'Maya Chen',
      email: 'maya.chen@flowdesk.dev',
      passwordHash: DEMO_PASSWORD_HASH,
      avatar: 'https://i.pravatar.cc/160?img=47',
      emailVerified: true,
    },
  })

  const daniel = await prisma.user.upsert({
    where: { email: 'daniel.okafor@flowdesk.dev' },
    update: { fullName: 'Daniel Okafor', passwordHash: DEMO_PASSWORD_HASH, emailVerified: true },
    create: {
      id: USER.daniel,
      fullName: 'Daniel Okafor',
      email: 'daniel.okafor@flowdesk.dev',
      passwordHash: DEMO_PASSWORD_HASH,
      avatar: 'https://i.pravatar.cc/160?img=12',
      emailVerified: true,
    },
  })

  // --- Workspaces ----------------------------------------------------------
  const northwind = await prisma.workspace.upsert({
    where: { slug: 'northwind-studio' },
    update: { name: 'Northwind Studio', ownerId: maya.id },
    create: {
      id: WORKSPACE.northwind,
      name: 'Northwind Studio',
      slug: 'northwind-studio',
      description: 'Product design studio focused on marketing sites and B2C apps.',
      ownerId: maya.id,
    },
  })

  const orbit = await prisma.workspace.upsert({
    where: { slug: 'orbit-labs' },
    update: { name: 'Orbit Labs', ownerId: daniel.id },
    create: {
      id: WORKSPACE.orbit,
      name: 'Orbit Labs',
      slug: 'orbit-labs',
      description: 'Data engineering team building the analytics platform.',
      ownerId: daniel.id,
    },
  })

  // --- Memberships ---------------------------------------------------------
  // Each user belongs to *both* workspaces with a different role, which is the
  // scenario multi-tenant isolation must handle correctly.
  const memberships: Array<{
    id: string
    userId: string
    workspaceId: string
    role: WorkspaceRole
    joinedAt: Date
  }> = [
    { id: MEMBER.mayaNorthwind, userId: maya.id, workspaceId: northwind.id, role: WorkspaceRole.OWNER, joinedAt: at('2025-11-03T09:00:00Z') },
    { id: MEMBER.danielNorthwind, userId: daniel.id, workspaceId: northwind.id, role: WorkspaceRole.MEMBER, joinedAt: at('2025-11-18T11:30:00Z') },
    { id: MEMBER.danielOrbit, userId: daniel.id, workspaceId: orbit.id, role: WorkspaceRole.OWNER, joinedAt: at('2025-12-01T08:15:00Z') },
    { id: MEMBER.mayaOrbit, userId: maya.id, workspaceId: orbit.id, role: WorkspaceRole.ADMIN, joinedAt: at('2025-12-02T14:45:00Z') },
  ]

  for (const membership of memberships) {
    await prisma.workspaceMember.upsert({
      where: { userId_workspaceId: { userId: membership.userId, workspaceId: membership.workspaceId } },
      update: { role: membership.role },
      create: membership,
    })
  }

  // --- Projects ------------------------------------------------------------
  const websiteRedesign = await prisma.project.upsert({
    where: { id: PROJECT.websiteRedesign },
    update: { name: 'Website Redesign', status: ProjectStatus.ACTIVE },
    create: {
      id: PROJECT.websiteRedesign,
      workspaceId: northwind.id,
      name: 'Website Redesign',
      description: 'Rebuild the marketing site with the new brand system.',
      status: ProjectStatus.ACTIVE,
      priority: Priority.HIGH,
      startDate: at('2025-12-08T00:00:00Z'),
      dueDate: at('2026-02-27T00:00:00Z'),
      managerId: daniel.id,
      createdById: maya.id,
    },
  })

  const mobileAppV2 = await prisma.project.upsert({
    where: { id: PROJECT.mobileAppV2 },
    update: { name: 'Mobile App v2', status: ProjectStatus.PLANNING },
    create: {
      id: PROJECT.mobileAppV2,
      workspaceId: northwind.id,
      name: 'Mobile App v2',
      description: 'Define scope and navigation for the second major app release.',
      status: ProjectStatus.PLANNING,
      priority: Priority.MEDIUM,
      startDate: at('2026-01-12T00:00:00Z'),
      dueDate: at('2026-04-30T00:00:00Z'),
      managerId: maya.id,
      createdById: maya.id,
    },
  })

  const dataPlatform = await prisma.project.upsert({
    where: { id: PROJECT.dataPlatform },
    update: { name: 'Data Platform Migration', status: ProjectStatus.ACTIVE },
    create: {
      id: PROJECT.dataPlatform,
      workspaceId: orbit.id,
      name: 'Data Platform Migration',
      description: 'Move the warehouse to a modern columnar store with CDC.',
      status: ProjectStatus.ACTIVE,
      priority: Priority.URGENT,
      startDate: at('2025-12-15T00:00:00Z'),
      dueDate: at('2026-03-31T00:00:00Z'),
      managerId: daniel.id,
      createdById: daniel.id,
    },
  })

  // --- Project members -----------------------------------------------------
  const projectMembers: Array<{ id: string; projectId: string; userId: string }> = [
    { id: PROJECT_MEMBER.websiteMaya, projectId: websiteRedesign.id, userId: maya.id },
    { id: PROJECT_MEMBER.websiteDaniel, projectId: websiteRedesign.id, userId: daniel.id },
    { id: PROJECT_MEMBER.mobileMaya, projectId: mobileAppV2.id, userId: maya.id },
    { id: PROJECT_MEMBER.dataPlatformDaniel, projectId: dataPlatform.id, userId: daniel.id },
  ]

  for (const member of projectMembers) {
    await prisma.projectMember.upsert({
      where: { projectId_userId: { projectId: member.projectId, userId: member.userId } },
      update: {},
      create: member,
    })
  }

  // --- Tasks ---------------------------------------------------------------
  // Note how every task repeats its project's workspaceId: the composite foreign
  // key (projectId, workspaceId) makes a cross-workspace task impossible.
  const tasks = [
    {
      id: TASK.landingDesign,
      workspaceId: northwind.id,
      projectId: websiteRedesign.id,
      title: 'Design new landing page',
      description: 'High-fidelity comps for the hero, features and pricing sections.',
      status: TaskStatus.TODO,
      priority: Priority.HIGH,
      assigneeId: daniel.id,
      createdById: maya.id,
      startDate: at('2025-12-10T00:00:00Z'),
      dueDate: at('2026-01-09T00:00:00Z'),
      completedAt: null,
    },
    {
      id: TASK.heroSection,
      workspaceId: northwind.id,
      projectId: websiteRedesign.id,
      title: 'Implement hero section',
      description: 'Responsive hero with animated product preview.',
      status: TaskStatus.IN_PROGRESS,
      priority: Priority.URGENT,
      assigneeId: maya.id,
      createdById: maya.id,
      startDate: at('2025-12-12T00:00:00Z'),
      dueDate: at('2026-01-05T00:00:00Z'),
      completedAt: null,
    },
    {
      id: TASK.analytics,
      workspaceId: northwind.id,
      projectId: websiteRedesign.id,
      title: 'Set up product analytics',
      description: 'Wire up event tracking for the marketing funnel.',
      status: TaskStatus.IN_REVIEW,
      priority: Priority.MEDIUM,
      assigneeId: daniel.id,
      createdById: maya.id,
      startDate: at('2025-12-09T00:00:00Z'),
      dueDate: at('2025-12-24T00:00:00Z'),
      completedAt: null,
    },
    {
      id: TASK.onboardingCopy,
      workspaceId: northwind.id,
      projectId: websiteRedesign.id,
      title: 'Write onboarding copy',
      description: 'Landing-page and in-app copy for first-run experience.',
      status: TaskStatus.COMPLETED,
      priority: Priority.LOW,
      assigneeId: maya.id,
      createdById: daniel.id,
      startDate: at('2025-12-05T00:00:00Z'),
      dueDate: at('2025-12-19T00:00:00Z'),
      completedAt: at('2025-12-18T16:20:00Z'),
    },
    {
      id: TASK.navigationArchitecture,
      workspaceId: northwind.id,
      projectId: mobileAppV2.id,
      title: 'Define navigation architecture',
      description: 'Decide on tab structure and deep-link strategy.',
      status: TaskStatus.TODO,
      priority: Priority.MEDIUM,
      assigneeId: maya.id,
      createdById: maya.id,
      startDate: at('2026-01-12T00:00:00Z'),
      dueDate: at('2026-01-30T00:00:00Z'),
      completedAt: null,
    },
    {
      id: TASK.legacyAudit,
      workspaceId: orbit.id,
      projectId: dataPlatform.id,
      title: 'Audit legacy schemas',
      description: 'Catalogue every legacy table, owner and downstream consumer.',
      status: TaskStatus.IN_PROGRESS,
      priority: Priority.HIGH,
      assigneeId: daniel.id,
      createdById: daniel.id,
      startDate: at('2025-12-16T00:00:00Z'),
      dueDate: at('2026-01-16T00:00:00Z'),
      completedAt: null,
    },
    {
      id: TASK.cdcPipeline,
      workspaceId: orbit.id,
      projectId: dataPlatform.id,
      title: 'Design CDC pipeline',
      description: 'Change-data-capture from OLTP into the warehouse.',
      status: TaskStatus.TODO,
      priority: Priority.URGENT,
      assigneeId: daniel.id,
      createdById: daniel.id,
      startDate: at('2026-01-05T00:00:00Z'),
      dueDate: at('2026-02-06T00:00:00Z'),
      completedAt: null,
    },
    {
      id: TASK.historicalBackfill,
      workspaceId: orbit.id,
      projectId: dataPlatform.id,
      title: 'Backfill historical data',
      description: 'One-off import of five years of historical records.',
      status: TaskStatus.COMPLETED,
      priority: Priority.MEDIUM,
      assigneeId: daniel.id,
      createdById: daniel.id,
      startDate: at('2025-12-18T00:00:00Z'),
      dueDate: at('2026-01-02T00:00:00Z'),
      completedAt: at('2025-12-30T09:05:00Z'),
    },
  ] as const

  for (const task of tasks) {
    const { id, ...rest } = task
    await prisma.task.upsert({
      where: { id },
      update: rest,
      create: task,
    })
  }

  // --- Subtasks ------------------------------------------------------------
  const subtasks = [
    { id: SUBTASK.desktopBreakpoint, taskId: TASK.heroSection, title: 'Desktop breakpoint', isCompleted: true, assigneeId: maya.id, dueDate: at('2026-01-03T00:00:00Z') },
    { id: SUBTASK.mobileBreakpoint, taskId: TASK.heroSection, title: 'Mobile breakpoint', isCompleted: false, assigneeId: maya.id, dueDate: at('2026-01-05T00:00:00Z') },
  ]

  for (const subtask of subtasks) {
    const { id, ...rest } = subtask
    await prisma.subtask.upsert({ where: { id }, update: rest, create: subtask })
  }

  // --- Comments ------------------------------------------------------------
  const comments = [
    { id: COMMENT.landingKickoff, taskId: TASK.landingDesign, userId: maya.id, content: 'Kicked off the design sprint — first comps expected by Friday.', createdAt: at('2025-12-10T10:12:00Z') },
    { id: COMMENT.heroProgress, taskId: TASK.heroSection, userId: maya.id, content: 'Hero is live on the staging branch; needs a final motion pass.', createdAt: at('2025-12-22T15:40:00Z') },
    { id: COMMENT.analyticsReview, taskId: TASK.analytics, userId: daniel.id, content: 'Analytics ready for review — added funnel events we discussed.', createdAt: at('2025-12-21T09:05:00Z') },
  ]

  for (const comment of comments) {
    const { id, ...rest } = comment
    await prisma.taskComment.upsert({ where: { id }, update: rest, create: comment })
  }

  // --- Labels --------------------------------------------------------------
  const labels = [
    { id: LABEL.designNorthwind, workspaceId: northwind.id, name: 'design', color: '#6366F1' },
    { id: LABEL.frontendNorthwind, workspaceId: northwind.id, name: 'frontend', color: '#22C55E' },
    { id: LABEL.copywritingNorthwind, workspaceId: northwind.id, name: 'copywriting', color: '#F59E0B' },
    { id: LABEL.backendOrbit, workspaceId: orbit.id, name: 'backend', color: '#0EA5E9' },
    { id: LABEL.dataOrbit, workspaceId: orbit.id, name: 'data', color: '#8B5CF6' },
  ]

  for (const label of labels) {
    const { id, ...rest } = label
    await prisma.label.upsert({
      where: { workspaceId_name: { workspaceId: label.workspaceId, name: label.name } },
      update: { color: label.color },
      create: { id, ...rest },
    })
  }

  // --- Task ↔ Label associations -------------------------------------------
  const taskLabels = [
    { taskId: TASK.landingDesign, labelId: LABEL.designNorthwind },
    { taskId: TASK.heroSection, labelId: LABEL.frontendNorthwind },
    { taskId: TASK.heroSection, labelId: LABEL.designNorthwind },
    { taskId: TASK.onboardingCopy, labelId: LABEL.copywritingNorthwind },
    { taskId: TASK.legacyAudit, labelId: LABEL.backendOrbit },
    { taskId: TASK.cdcPipeline, labelId: LABEL.dataOrbit },
  ]

  for (const taskLabel of taskLabels) {
    await prisma.taskLabel.upsert({
      where: { taskId_labelId: { taskId: taskLabel.taskId, labelId: taskLabel.labelId } },
      update: {},
      create: taskLabel,
    })
  }

  // --- Subscriptions & payments (structure demo only) ----------------------
  await prisma.subscription.upsert({
    where: { workspaceId: northwind.id },
    update: { plan: SubscriptionPlan.STARTER, status: SubscriptionStatus.ACTIVE },
    create: {
      id: SUBSCRIPTION.northwind,
      workspaceId: northwind.id,
      plan: SubscriptionPlan.STARTER,
      status: SubscriptionStatus.ACTIVE,
      billingInterval: BillingInterval.MONTHLY,
      currentPeriodStart: at('2026-01-01T00:00:00Z'),
      currentPeriodEnd: at('2026-02-01T00:00:00Z'),
    },
  })

  const orbitSubscription = await prisma.subscription.upsert({
    where: { workspaceId: orbit.id },
    update: { plan: SubscriptionPlan.PROFESSIONAL, status: SubscriptionStatus.TRIALING },
    create: {
      id: SUBSCRIPTION.orbit,
      workspaceId: orbit.id,
      plan: SubscriptionPlan.PROFESSIONAL,
      status: SubscriptionStatus.TRIALING,
      billingInterval: BillingInterval.ANNUAL,
      currentPeriodStart: at('2025-12-01T00:00:00Z'),
      currentPeriodEnd: at('2026-12-01T00:00:00Z'),
    },
  })

  await prisma.payment.upsert({
    where: { id: PAYMENT.orbitStarter },
    update: { status: PaymentStatus.SUCCEEDED },
    create: {
      id: PAYMENT.orbitStarter,
      subscriptionId: orbitSubscription.id,
      amount: '2900.00',
      currency: 'USD',
      status: PaymentStatus.SUCCEEDED,
      providerPaymentId: 'demo_pi_0001',
      paidAt: at('2025-12-01T08:20:00Z'),
    },
  })

  // --- Notifications -------------------------------------------------------
  const notifications = [
    {
      id: NOTIFICATION.danielAssigned,
      userId: daniel.id,
      workspaceId: northwind.id,
      type: NotificationType.TASK_ASSIGNED,
      title: 'You were assigned a task',
      message: 'Maya Chen assigned you “Design new landing page”.',
      isRead: false,
      relatedEntityId: TASK.landingDesign,
    },
    {
      id: NOTIFICATION.mayaComment,
      userId: maya.id,
      workspaceId: northwind.id,
      type: NotificationType.COMMENT_ADDED,
      title: 'New comment on your task',
      message: 'Daniel Okafor commented on “Set up product analytics”.',
      isRead: true,
      relatedEntityId: TASK.analytics,
    },
  ]

  for (const notification of notifications) {
    const { id, ...rest } = notification
    await prisma.notification.upsert({ where: { id }, update: rest, create: notification })
  }

  // --- Activity log --------------------------------------------------------
  const activityLogs = [
    {
      id: ACTIVITY.workspaceCreated,
      workspaceId: northwind.id,
      userId: maya.id,
      action: 'workspace.created',
      entityType: 'Workspace',
      entityId: northwind.id,
      metadata: { name: northwind.name, slug: northwind.slug },
    },
    {
      id: ACTIVITY.projectCreated,
      workspaceId: northwind.id,
      userId: maya.id,
      action: 'project.created',
      entityType: 'Project',
      entityId: websiteRedesign.id,
      metadata: { name: websiteRedesign.name, status: ProjectStatus.ACTIVE },
    },
    {
      id: ACTIVITY.taskCompleted,
      workspaceId: orbit.id,
      userId: daniel.id,
      action: 'task.completed',
      entityType: 'Task',
      entityId: TASK.historicalBackfill,
      metadata: { title: 'Backfill historical data', status: TaskStatus.COMPLETED },
    },
  ]

  for (const log of activityLogs) {
    const { id, ...rest } = log
    await prisma.activityLog.upsert({ where: { id }, update: rest, create: log })
  }

  // --- Summary -------------------------------------------------------------
  const [userCount, workspaceCount, projectCount, taskCount] = await Promise.all([
    prisma.user.count(),
    prisma.workspace.count(),
    prisma.project.count(),
    prisma.task.count(),
  ])

  console.log('Seed complete.')
  console.log(`  users:      ${userCount}`)
  console.log(`  workspaces: ${workspaceCount}`)
  console.log(`  projects:   ${projectCount}`)
  console.log(`  tasks:      ${taskCount}`)
  console.log(`  demo login: maya.chen@flowdesk.dev / daniel.okafor@flowdesk.dev`)
  console.log(`  password:   ${DEMO_PASSWORD}`)
}

seed()
  .catch((error) => {
    console.error('Seed failed:', error)
    process.exitCode = 1
  })
  .finally(async () => {
    await disconnectDatabase()
  })
