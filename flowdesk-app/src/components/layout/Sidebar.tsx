import { useState } from 'react'
import { NavLink, useNavigate } from 'react-router-dom'
import {
  Building2,
  ChevronsUpDown,
  LifeBuoy,
  LogOut,
  Plus,
  Settings2,
  UserRound,
} from 'lucide-react'
import { cn } from '@/lib/cn'
import { currentUser, workspace } from '@/lib/data'
import { primaryNav, secondaryNav, settingsNav, type NavItem } from '@/constants/nav'
import { appPaths, publicPaths } from '@/constants/routes'
import { Logo } from '@/components/brand/Logo'
import { Avatar } from '@/components/ui/Avatar'
import { Dropdown, MenuItem, MenuLabel, MenuSeparator } from '@/components/ui/Dropdown'

interface SidebarProps {
  collapsed: boolean
  onNavigate?: () => void
  /** Mobile drawer always renders in expanded form. */
  variant?: 'desktop' | 'mobile'
}

/** Demo workspace list for the switcher; the first entry mirrors the live workspace. */
const WORKSPACES = [
  { id: 'northwind', name: workspace.name, plan: `${workspace.plan} plan` },
  { id: 'meridian', name: 'Meridian Labs', plan: 'Starter plan' },
  { id: 'atlas', name: 'Atlas Collective', plan: 'Enterprise plan' },
]

function itemClasses(active: boolean, collapsed: boolean) {
  return cn(
    'group relative flex items-center gap-3 rounded-lg text-sm font-medium transition-colors duration-150',
    collapsed ? 'h-10 w-10 justify-center mx-auto' : 'h-10 px-3',
    active
      ? 'bg-white/10 text-white'
      : 'text-navy-200 hover:bg-white/5 hover:text-white',
  )
}

function NavRow({
  item,
  collapsed,
  onNavigate,
}: {
  item: NavItem
  collapsed: boolean
  onNavigate?: () => void
}) {
  const Icon = item.icon
  return (
    <NavLink
      to={item.to}
      end={item.to === appPaths.root}
      onClick={onNavigate}
      title={collapsed ? item.label : undefined}
      className={({ isActive }) => itemClasses(isActive, collapsed)}
    >
      {({ isActive }) => (
        <>
          {isActive && !collapsed && (
            <span className="absolute left-0 top-1/2 h-5 w-1 -translate-y-1/2 rounded-r-full bg-indigo-400" />
          )}
          <Icon className={cn('h-[18px] w-[18px] shrink-0', isActive ? 'text-white' : 'text-navy-300')} />
          {!collapsed && <span className="flex-1 truncate">{item.label}</span>}
          {!collapsed && item.badge && (
            <span
              className={cn(
                'rounded-full px-1.5 py-0.5 text-2xs font-semibold tabular-nums',
                isActive ? 'bg-indigo-500 text-white' : 'bg-white/10 text-navy-200',
              )}
            >
              {item.badge}
            </span>
          )}
        </>
      )}
    </NavLink>
  )
}

/** Dark navy primary navigation rail — collapsible on desktop, drawer on mobile. */
export function Sidebar({ collapsed, onNavigate, variant = 'desktop' }: SidebarProps) {
  const isCollapsed = variant === 'desktop' && collapsed
  const navigate = useNavigate()
  const [activeWorkspaceId, setActiveWorkspaceId] = useState(WORKSPACES[0].id)
  const activeWorkspace = WORKSPACES.find((ws) => ws.id === activeWorkspaceId) ?? WORKSPACES[0]

  const go = (path: string) => {
    navigate(path)
    onNavigate?.()
  }

  return (
    <aside
      className={cn(
        'flex h-full flex-col bg-navy-900 text-navy-100',
        isCollapsed ? 'w-sidebar-collapsed' : 'w-sidebar',
      )}
    >
      {/* Brand */}
      <div className={cn('flex h-header shrink-0 items-center border-b border-white/5', isCollapsed ? 'justify-center' : 'gap-2 px-4')}>
        {isCollapsed ? <Logo onDark markOnly size="md" /> : <Logo onDark size="md" />}
      </div>

      {/* Workspace selector */}
      <div className={cn('shrink-0 pt-3', isCollapsed ? 'px-2' : 'px-3')}>
        <Dropdown
          align="start"
          widthClass={isCollapsed ? 'min-w-[240px]' : 'w-[228px]'}
          trigger={({ open, toggle }) => (
            <button
              type="button"
              onClick={toggle}
              className={cn(
                'flex w-full items-center rounded-lg border border-white/10 bg-white/5 text-left transition-colors hover:bg-white/10',
                isCollapsed ? 'h-10 justify-center' : 'gap-2.5 px-2.5 py-2',
                open && 'bg-white/10',
              )}
            >
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-gradient-to-br from-indigo-500 to-accent-500 text-xs font-bold text-white">
                {activeWorkspace.name.slice(0, 2).toUpperCase()}
              </span>
              {!isCollapsed && (
                <>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold text-white">{activeWorkspace.name}</span>
                    <span className="block truncate text-2xs text-navy-300">{activeWorkspace.plan}</span>
                  </span>
                  <ChevronsUpDown className="h-4 w-4 shrink-0 text-navy-300" />
                </>
              )}
            </button>
          )}
        >
          <MenuLabel>Workspaces</MenuLabel>
          {WORKSPACES.map((ws) => (
            <MenuItem
              key={ws.id}
              icon={<Building2 />}
              selected={ws.id === activeWorkspaceId}
              onClick={() => {
                setActiveWorkspaceId(ws.id)
                onNavigate?.()
              }}
            >
              {ws.name}
            </MenuItem>
          ))}
          <MenuSeparator />
          <MenuItem icon={<Plus />} onClick={() => go(appPaths.settings)}>
            Create workspace
          </MenuItem>
          <MenuItem icon={<Settings2 />} onClick={() => go(appPaths.settings)}>
            Workspace settings
          </MenuItem>
        </Dropdown>
      </div>

      {/* Navigation */}
      <nav className={cn('fd-scroll flex-1 overflow-y-auto py-4', isCollapsed ? 'px-2' : 'px-3')}>
        {primaryNav.map((group, groupIndex) => (
          <div key={group.label ?? groupIndex} className={cn(groupIndex > 0 && 'mt-5')}>
            {group.label && !isCollapsed && (
              <p className="px-3 pb-1.5 text-2xs font-semibold uppercase tracking-wider text-navy-400">
                {group.label}
              </p>
            )}
            {group.label && isCollapsed && <div className="mx-auto mb-2 h-px w-6 bg-white/10" />}
            <div className="space-y-1">
              {group.items.map((item) => (
                <div key={item.to}>
                  <NavRow item={item} collapsed={isCollapsed} onNavigate={onNavigate} />
                </div>
              ))}
            </div>
          </div>
        ))}

        <div className="mt-5">
          {!isCollapsed && (
            <p className="px-3 pb-1.5 text-2xs font-semibold uppercase tracking-wider text-navy-400">Manage</p>
          )}
          <NavRow item={settingsNav} collapsed={isCollapsed} onNavigate={onNavigate} />
        </div>
      </nav>

      {/* Footer */}
      <div className={cn('shrink-0 border-t border-white/5 py-3', isCollapsed ? 'px-2' : 'px-3')}>
        <div className="space-y-1">
          {secondaryNav.map((item) => (
            <NavRow key={item.to} item={item} collapsed={isCollapsed} onNavigate={onNavigate} />
          ))}
        </div>

        <div className={cn('mt-3', isCollapsed ? 'flex justify-center' : 'px-1')}>
          <Dropdown
            align={isCollapsed ? 'start' : 'end'}
            widthClass="min-w-[228px]"
            className="w-full"
            trigger={({ open, toggle }) => (
              <button
                type="button"
                onClick={toggle}
                className={cn(
                  'flex w-full items-center rounded-lg transition-colors hover:bg-white/5',
                  isCollapsed ? 'justify-center p-1' : 'gap-2.5 px-2 py-2',
                  open && 'bg-white/5',
                )}
              >
                <Avatar name={currentUser.name} color={currentUser.swatch} size="md" presence={currentUser.presence} onDark />
                {!isCollapsed && (
                  <>
                    <span className="min-w-0 flex-1 text-left">
                      <span className="block truncate text-sm font-semibold text-white">{currentUser.name}</span>
                      <span className="block truncate text-2xs text-navy-300">{currentUser.title}</span>
                    </span>
                    <ChevronsUpDown className="h-4 w-4 shrink-0 text-navy-300" />
                  </>
                )}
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
            <MenuItem icon={<UserRound />} onClick={() => go(appPaths.profile)}>
              My profile
            </MenuItem>
            <MenuItem icon={<Settings2 />} onClick={() => go(appPaths.settings)}>
              Account settings
            </MenuItem>
            <MenuItem icon={<LifeBuoy />} onClick={() => go(appPaths.help)}>
              Help & support
            </MenuItem>
            <MenuSeparator />
            <MenuItem icon={<LogOut />} danger onClick={() => go(publicPaths.login)}>
              Log out
            </MenuItem>
          </Dropdown>
        </div>
      </div>
    </aside>
  )
}
