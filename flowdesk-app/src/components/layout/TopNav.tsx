import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import {
  Bell,
  ChevronRight,
  CircleUser,
  CreditCard,
  FolderPlus,
  LogOut,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  Search,
  Settings,
  SquarePen,
  Upload,
  UserPlus,
} from 'lucide-react'
import { cn } from '@/lib/cn'
import { currentUser, notifications } from '@/lib/data'
import { relativeTime } from '@/lib/format'
import { resolveCrumbs } from '@/constants/nav'
import { appPaths, publicPaths } from '@/constants/routes'
import { Logo } from '@/components/brand/Logo'
import { Avatar } from '@/components/ui/Avatar'
import { IconButton } from '@/components/ui/Button'
import { SearchInput } from '@/components/ui/SearchInput'
import { Dropdown, MenuItem, MenuLabel, MenuSeparator } from '@/components/ui/Dropdown'
import { InviteMemberModal, CreateProjectModal } from '@/components/common/Modals'

interface TopNavProps {
  collapsed: boolean
  onToggleCollapsed: () => void
  onOpenMobileNav: () => void
}

/** Global application header: breadcrumb, search, create, notifications and profile. */
export function TopNav({ collapsed, onToggleCollapsed, onOpenMobileNav }: TopNavProps) {
  const location = useLocation()
  const navigate = useNavigate()
  const crumbs = resolveCrumbs(location.pathname)
  const unread = notifications.filter((n) => !n.read)
  const recent = notifications.slice(0, 4)

  const [search, setSearch] = useState('')
  const [mobileSearch, setMobileSearch] = useState(false)
  const [createProject, setCreateProject] = useState(false)
  const [invite, setInvite] = useState(false)

  return (
    <header className="sticky top-0 z-30 flex h-header shrink-0 items-center gap-3 border-b border-gray-200 bg-white/90 px-3 backdrop-blur-md sm:px-4 lg:px-6">
      {/* Mobile: logo + drawer trigger */}
      <div className="flex items-center gap-2 lg:hidden">
        <IconButton aria-label="Open navigation" icon={<Menu className="h-5 w-5" />} onClick={onOpenMobileNav} />
        <Logo size="sm" />
      </div>

      {/* Desktop: collapse toggle */}
      <IconButton
        aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        className="hidden lg:inline-flex"
        icon={collapsed ? <PanelLeftOpen className="h-5 w-5" /> : <PanelLeftClose className="h-5 w-5" />}
        onClick={onToggleCollapsed}
      />

      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="hidden min-w-0 items-center gap-1.5 text-sm md:flex">
        {crumbs.map((crumb, index) => (
          <span key={`${crumb.label}-${index}`} className="flex min-w-0 items-center gap-1.5">
            {index > 0 && <ChevronRight className="h-3.5 w-3.5 shrink-0 text-gray-300" />}
            {crumb.to ? (
              <Link to={crumb.to} className="truncate text-gray-500 transition-colors hover:text-gray-900">
                {crumb.label}
              </Link>
            ) : (
              <span className="truncate font-medium text-gray-900">{crumb.label}</span>
            )}
          </span>
        ))}
      </nav>

      <div className="flex-1" />

      {/* Global search */}
      <div className="hidden w-full max-w-sm lg:block">
        <SearchInput
          value={search}
          onValueChange={setSearch}
          placeholder="Search projects, tasks, people…"
          shortcut="⌘K"
        />
      </div>
      <IconButton
        aria-label="Search"
        className="lg:hidden"
        icon={<Search className="h-5 w-5" />}
        onClick={() => setMobileSearch((v) => !v)}
      />

      {/* Create new */}
      <Dropdown
        align="end"
        widthClass="min-w-[220px]"
        trigger={({ open, toggle }) => (
          <button
            type="button"
            onClick={toggle}
            className={cn(
              'inline-flex h-9 items-center gap-1.5 rounded-md bg-indigo-600 px-2.5 text-sm font-medium text-white shadow-xs transition-colors hover:bg-indigo-700 sm:px-3',
              open && 'bg-indigo-700',
            )}
          >
            <Plus className="h-4 w-4" />
            <span className="hidden sm:inline">Create</span>
          </button>
        )}
      >
        <MenuLabel>Create new</MenuLabel>
        <MenuItem icon={<FolderPlus />} onClick={() => setCreateProject(true)}>
          Project
        </MenuItem>
        <MenuItem icon={<SquarePen />} shortcut="T" onClick={() => navigate(appPaths.tasks)}>
          Task
        </MenuItem>
        <MenuItem icon={<UserPlus />} onClick={() => setInvite(true)}>
          Invite member
        </MenuItem>
        <MenuItem icon={<Upload />} onClick={() => navigate(appPaths.files)}>
          Upload file
        </MenuItem>
      </Dropdown>

      {/* Notifications */}
      <Dropdown
        align="end"
        widthClass="w-[340px]"
        menuClassName="p-0"
        trigger={({ open, toggle }) => (
          <span className="relative inline-flex">
            <IconButton
              aria-label={`Notifications, ${unread.length} unread`}
              active={open}
              icon={<Bell className="h-5 w-5" />}
              onClick={toggle}
            />
            {unread.length > 0 && (
              <span className="pointer-events-none absolute right-1.5 top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-danger-500 px-1 text-[9px] font-bold text-white ring-2 ring-white">
                {unread.length}
              </span>
            )}
          </span>
        )}
      >
        <div className="flex items-center justify-between border-b border-gray-100 px-4 py-3">
          <span className="text-sm font-semibold text-gray-900">Notifications</span>
          <span className="text-xs text-gray-500">{unread.length} unread</span>
        </div>
        <div className="max-h-80 overflow-y-auto fd-scroll">
          {recent.map((n) => {
            return (
              <Link
                key={n.id}
                to={appPaths.inbox}
                className={cn(
                  'flex gap-3 border-b border-gray-50 px-4 py-3 transition-colors last:border-0 hover:bg-gray-25',
                  !n.read && 'bg-indigo-25/40',
                )}
              >
                <span className={cn('mt-1.5 h-2 w-2 shrink-0 rounded-full', n.read ? 'bg-gray-200' : 'bg-indigo-500')} />
                <span className="min-w-0">
                  <span className="block text-sm font-medium text-gray-900">{n.title}</span>
                  <span className="mt-0.5 block line-clamp-2 text-xs text-gray-500">{n.body}</span>
                  <span className="mt-1 block text-2xs text-gray-400">{relativeTime(n.createdAt)}</span>
                </span>
              </Link>
            )
          })}
        </div>
        <div className="border-t border-gray-100 p-1">
          <MenuItem icon={<Bell />} onClick={() => navigate(appPaths.inbox)}>
            View all notifications
          </MenuItem>
        </div>
      </Dropdown>

      {/* Profile */}
      <Dropdown
        align="end"
        widthClass="min-w-[236px]"
        trigger={({ open, toggle }) => (
          <button
            type="button"
            onClick={toggle}
            className={cn(
              'rounded-full transition-shadow',
              open && 'ring-4 ring-indigo-100',
            )}
            aria-label="Open profile menu"
          >
            <Avatar name={currentUser.name} color={currentUser.swatch} size="md" presence={currentUser.presence} />
          </button>
        )}
      >
        <div className="flex items-center gap-2.5 px-2.5 py-2">
          <Avatar name={currentUser.name} color={currentUser.swatch} size="lg" />
          <span className="min-w-0">
            <span className="block truncate text-sm font-semibold text-gray-900">{currentUser.name}</span>
            <span className="block truncate text-xs text-gray-500">{currentUser.email}</span>
          </span>
        </div>
        <MenuSeparator />
        <MenuItem icon={<CircleUser />} onClick={() => navigate(appPaths.profile)}>
          Your profile
        </MenuItem>
        <MenuItem icon={<Settings />} onClick={() => navigate(appPaths.settings)}>
          Workspace settings
        </MenuItem>
        <MenuItem icon={<CreditCard />} onClick={() => navigate(appPaths.billing)}>
          Subscription & billing
        </MenuItem>
        <MenuSeparator />
        <MenuItem icon={<LogOut />} danger onClick={() => navigate(publicPaths.login)}>
          Log out
        </MenuItem>
      </Dropdown>

      {/* Mobile search overlay */}
      {mobileSearch && (
        <div className="absolute inset-x-0 top-header z-20 border-b border-gray-200 bg-white p-3 lg:hidden">
          <SearchInput value={search} onValueChange={setSearch} placeholder="Search projects, tasks, people…" autoFocus />
        </div>
      )}

      <CreateProjectModal open={createProject} onClose={() => setCreateProject(false)} />
      <InviteMemberModal open={invite} onClose={() => setInvite(false)} />
    </header>
  )
}
