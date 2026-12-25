import { lazy, Suspense } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import { DashboardLayout } from '@/layouts/DashboardLayout'
import { LoadingState } from '@/components/ui/Spinner'
import { appPaths, publicPaths } from '@/constants/routes'

// Public
const Landing = lazy(() => import('@/pages/public/Landing').then((m) => ({ default: m.Landing })))
const NotFound = lazy(() => import('@/pages/public/NotFound').then((m) => ({ default: m.NotFound })))

// Auth
const Login = lazy(() => import('@/features/auth/Login').then((m) => ({ default: m.Login })))
const Register = lazy(() => import('@/features/auth/Register').then((m) => ({ default: m.Register })))
const ForgotPassword = lazy(() =>
  import('@/features/auth/ForgotPassword').then((m) => ({ default: m.ForgotPassword })),
)

// Application
const Dashboard = lazy(() => import('@/features/dashboard/Dashboard').then((m) => ({ default: m.Dashboard })))
const MyTasks = lazy(() => import('@/features/tasks/MyTasks').then((m) => ({ default: m.MyTasks })))
const KanbanBoard = lazy(() => import('@/features/tasks/KanbanBoard').then((m) => ({ default: m.KanbanBoard })))
const Projects = lazy(() => import('@/features/projects/Projects').then((m) => ({ default: m.Projects })))
const ProjectDetail = lazy(() =>
  import('@/features/projects/ProjectDetail').then((m) => ({ default: m.ProjectDetail })),
)
const Calendar = lazy(() => import('@/features/calendar/Calendar').then((m) => ({ default: m.Calendar })))
const TeamMembers = lazy(() => import('@/features/team/TeamMembers').then((m) => ({ default: m.TeamMembers })))
const Inbox = lazy(() => import('@/features/notifications/Inbox').then((m) => ({ default: m.Inbox })))
const Analytics = lazy(() => import('@/features/analytics/Analytics').then((m) => ({ default: m.Analytics })))
const Activity = lazy(() => import('@/pages/app/Activity').then((m) => ({ default: m.Activity })))
const Files = lazy(() => import('@/pages/app/Files').then((m) => ({ default: m.Files })))
const WorkspaceSettings = lazy(() =>
  import('@/pages/app/WorkspaceSettings').then((m) => ({ default: m.WorkspaceSettings })),
)
const UserProfile = lazy(() => import('@/pages/app/UserProfile').then((m) => ({ default: m.UserProfile })))
const Billing = lazy(() => import('@/pages/app/Billing').then((m) => ({ default: m.Billing })))
const HelpSupport = lazy(() => import('@/pages/app/HelpSupport').then((m) => ({ default: m.HelpSupport })))

const pageFallback = <LoadingState fill label="Loading workspace…" />

/**
 * Top-level route table.
 *
 * Public + auth screens render standalone; every authenticated screen is nested
 * under `/app` inside the DashboardLayout. Screens are code-split so the initial
 * bundle stays small. Real auth guarding arrives in a later step.
 */
export function AppRoutes() {
  return (
    <Suspense fallback={pageFallback}>
      <Routes>
        {/* Public */}
        <Route path={publicPaths.home} element={<Landing />} />
        <Route path={publicPaths.login} element={<Login />} />
        <Route path={publicPaths.register} element={<Register />} />
        <Route path={publicPaths.forgotPassword} element={<ForgotPassword />} />

        {/* Application shell */}
        <Route path={appPaths.root} element={<DashboardLayout />}>
          <Route index element={<Dashboard />} />
          <Route path="tasks" element={<MyTasks />} />
          <Route path="board" element={<KanbanBoard />} />
          <Route path="projects" element={<Projects />} />
          <Route path="projects/:projectId" element={<ProjectDetail />} />
          <Route path="calendar" element={<Calendar />} />
          <Route path="team" element={<TeamMembers />} />
          <Route path="inbox" element={<Inbox />} />
          <Route path="activity" element={<Activity />} />
          <Route path="files" element={<Files />} />
          <Route path="reports" element={<Analytics />} />
          <Route path="settings" element={<WorkspaceSettings />} />
          <Route path="profile" element={<UserProfile />} />
          <Route path="billing" element={<Billing />} />
          <Route path="help" element={<HelpSupport />} />
          <Route path="dashboard" element={<Navigate to={appPaths.root} replace />} />
          <Route path="*" element={<NotFound />} />
        </Route>

        {/* Fallback */}
        <Route path="*" element={<NotFound />} />
      </Routes>
    </Suspense>
  )
}
