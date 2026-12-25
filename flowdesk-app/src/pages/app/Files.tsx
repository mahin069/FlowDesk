import { useMemo, useState } from 'react'
import type { LucideIcon } from 'lucide-react'
import {
  Database,
  Download,
  File,
  FileArchive,
  FileCode,
  FileImage,
  FileSpreadsheet,
  FileText,
  FileVideo,
  FolderInput,
  FolderOpen,
  HardDrive,
  LayoutGrid,
  List,
  MoreHorizontal,
  Palette,
  Pencil,
  Share2,
  Trash2,
  Upload,
  UploadCloud,
  UserRound,
} from 'lucide-react'
import { cn } from '@/lib/cn'
import { files, getUser, users, usage } from '@/lib/data'
import { formatBytes, pluralize, relativeTime } from '@/lib/format'
import type { FileItem, Swatch } from '@/types'
import { Avatar } from '@/components/ui/Avatar'
import { Badge } from '@/components/ui/Badge'
import { Button, IconButton } from '@/components/ui/Button'
import { Segmented } from '@/components/ui/Checkbox'
import { Dropdown, MenuItem, MenuSeparator } from '@/components/ui/Dropdown'
import { FilterChip } from '@/components/ui/Select'
import { SearchInput } from '@/components/ui/SearchInput'
import {
  EmptyState,
  Modal,
  PageHeader,
  ProgressBar,
  StatCard,
  Tabs,
  type TabItem,
} from '@/components/common'

type Category = FileItem['category']
type CategoryFilter = 'all' | Category

const CATEGORY_ORDER: Category[] = ['documents', 'images', 'design', 'spreadsheets', 'archives', 'video']

const CATEGORY_LABELS: Record<Category, string> = {
  documents: 'Documents',
  images: 'Images',
  design: 'Design',
  spreadsheets: 'Spreadsheets',
  archives: 'Archives',
  video: 'Video',
}

const CATEGORY_BADGE: Record<Category, Swatch> = {
  documents: 'indigo',
  images: 'accent',
  design: 'navy',
  spreadsheets: 'success',
  archives: 'warning',
  video: 'danger',
}

function fileVisual(extension: string): { tile: string; Icon: LucideIcon } {
  switch (extension) {
    case 'pdf':
      return { tile: 'bg-danger-50 text-danger-600 border-danger-200', Icon: FileText }
    case 'fig':
      return { tile: 'bg-purple-50 text-purple-600 border-purple-200', Icon: Palette }
    case 'xlsx':
    case 'csv':
      return { tile: 'bg-success-50 text-success-700 border-success-200', Icon: FileSpreadsheet }
    case 'png':
    case 'jpg':
    case 'jpeg':
      return { tile: 'bg-accent-50 text-accent-600 border-accent-200', Icon: FileImage }
    case 'zip':
      return { tile: 'bg-warning-50 text-warning-700 border-warning-200', Icon: FileArchive }
    case 'mov':
    case 'mp4':
      return { tile: 'bg-navy-100 text-navy-700 border-navy-200', Icon: FileVideo }
    case 'docx':
      return { tile: 'bg-indigo-50 text-indigo-600 border-indigo-200', Icon: FileText }
    case 'json':
    case 'dbml':
      return { tile: 'bg-gray-100 text-gray-600 border-gray-200', Icon: FileCode }
    default:
      return { tile: 'bg-gray-100 text-gray-600 border-gray-200', Icon: File }
  }
}

function FileTile({ file, size = 'md' }: { file: FileItem; size?: 'md' | 'lg' }) {
  const { tile, Icon } = fileVisual(file.extension)
  return (
    <span
      className={cn(
        'flex shrink-0 flex-col items-center justify-center gap-0.5 rounded-lg border',
        size === 'lg' ? 'h-12 w-12' : 'h-11 w-11',
        tile,
      )}
    >
      <Icon className="h-4 w-4" aria-hidden="true" />
      <span className="text-[9px] font-bold uppercase leading-none tracking-wide">{file.extension}</span>
    </span>
  )
}

function FileMenu({
  file,
  onAction,
  onDelete,
}: {
  file: FileItem
  onAction: (message: string) => void
  onDelete: (id: string) => void
}) {
  return (
    <Dropdown
      align="end"
      widthClass="min-w-[184px]"
      trigger={({ toggle }) => (
        <IconButton
          aria-label={`Actions for ${file.name}`}
          size="sm"
          icon={<MoreHorizontal className="h-4 w-4" />}
          onClick={toggle}
        />
      )}
    >
      <MenuItem icon={<Download />} onClick={() => onAction(`Preparing “${file.name}” for download…`)}>
        Download
      </MenuItem>
      <MenuItem icon={<Share2 />} onClick={() => onAction('Share link copied to clipboard')}>
        Share
      </MenuItem>
      <MenuItem icon={<Pencil />} onClick={() => onAction('Rename is disabled in this preview')}>
        Rename
      </MenuItem>
      <MenuItem icon={<FolderInput />} onClick={() => onAction('Move is disabled in this preview')}>
        Move
      </MenuItem>
      <MenuSeparator />
      <MenuItem icon={<Trash2 />} danger onClick={() => onDelete(file.id)}>
        Delete
      </MenuItem>
    </Dropdown>
  )
}

export function Files() {
  const [items, setItems] = useState<FileItem[]>(files)
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState<CategoryFilter>('all')
  const [owner, setOwner] = useState('all')
  const [view, setView] = useState<'list' | 'grid'>('list')
  const [uploadOpen, setUploadOpen] = useState(false)
  const [notice, setNotice] = useState<string | null>(null)

  function flash(message: string) {
    setNotice(message)
    window.setTimeout(() => setNotice(null), 2200)
  }

  function handleDelete(id: string) {
    setItems((current) => current.filter((file) => file.id !== id))
    flash('File moved to trash')
  }

  const totalSize = useMemo(() => items.reduce((sum, file) => sum + file.size, 0), [items])

  const counts = useMemo(() => {
    const result: Record<Category, number> = {
      documents: 0,
      images: 0,
      design: 0,
      spreadsheets: 0,
      archives: 0,
      video: 0,
    }
    items.forEach((file) => {
      result[file.category] += 1
    })
    return result
  }, [items])

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase()
    return items.filter((file) => {
      if (category !== 'all' && file.category !== category) return false
      if (owner !== 'all' && file.ownerId !== owner) return false
      if (query && !file.name.toLowerCase().includes(query)) return false
      return true
    })
  }, [items, search, category, owner])

  const groups = useMemo(() => {
    if (category !== 'all') return [{ category, items: filtered }]
    return CATEGORY_ORDER.map((value) => ({
      category: value,
      items: filtered.filter((file) => file.category === value),
    })).filter((group) => group.items.length > 0)
  }, [category, filtered])

  const categoryTabs: TabItem<CategoryFilter>[] = [
    { value: 'all', label: 'All', count: items.length },
    ...CATEGORY_ORDER.map((value) => ({ value, label: CATEGORY_LABELS[value], count: counts[value] })),
  ]

  const ownerOptions = [
    { value: 'all', label: 'All owners' },
    ...users.map((user) => ({ value: user.id, label: user.name })),
  ]

  function resetFilters() {
    setSearch('')
    setCategory('all')
    setOwner('all')
  }

  function renderList(list: FileItem[]) {
    return (
      <ul className="divide-y divide-gray-100">
        {list.map((file) => {
          const ownerUser = getUser(file.ownerId)
          return (
            <li key={file.id} className="flex items-center gap-3 px-4 py-3 transition-colors hover:bg-gray-25">
              <FileTile file={file} />
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <span className="truncate text-sm font-medium text-gray-900">{file.name}</span>
                  <Badge className="hidden shrink-0 sm:inline-flex" size="xs" color={CATEGORY_BADGE[file.category]}>
                    {CATEGORY_LABELS[file.category]}
                  </Badge>
                </div>
                <div className="mt-1 flex items-center gap-2 text-xs text-gray-500 lg:hidden">
                  <span>{CATEGORY_LABELS[file.category]}</span>
                  <span className="text-gray-300">·</span>
                  <span className="tabular-nums">{formatBytes(file.size)}</span>
                </div>
              </div>
              <span className="hidden w-40 shrink-0 items-center gap-2 lg:flex">
                <Avatar name={ownerUser.name} color={ownerUser.swatch} size="sm" />
                <span className="truncate text-sm text-gray-700">{ownerUser.name}</span>
              </span>
              <span className="hidden w-24 shrink-0 text-right text-xs text-gray-500 md:block">
                {relativeTime(file.uploadedAt)}
              </span>
              <span className="hidden w-20 shrink-0 text-right text-sm tabular-nums text-gray-600 sm:block">
                {formatBytes(file.size)}
              </span>
              <FileMenu file={file} onAction={flash} onDelete={handleDelete} />
            </li>
          )
        })}
      </ul>
    )
  }

  function renderGrid(list: FileItem[]) {
    return (
      <div className="grid gap-4 p-4 sm:grid-cols-2 xl:grid-cols-3">
        {list.map((file) => {
          const ownerUser = getUser(file.ownerId)
          return (
            <div
              key={file.id}
              className="group rounded-xl border border-gray-200 bg-white p-4 shadow-xs transition-all duration-150 hover:-translate-y-px hover:border-gray-300 hover:shadow-md"
            >
              <div className="flex items-start justify-between">
                <FileTile file={file} size="lg" />
                <FileMenu file={file} onAction={flash} onDelete={handleDelete} />
              </div>
              <p className="mt-3 truncate text-sm font-medium text-gray-900">{file.name}</p>
              <div className="mt-2 flex items-center gap-2">
                <Badge size="xs" color={CATEGORY_BADGE[file.category]}>
                  {CATEGORY_LABELS[file.category]}
                </Badge>
                <span className="text-xs tabular-nums text-gray-500">{formatBytes(file.size)}</span>
              </div>
              <div className="mt-3 flex items-center justify-between border-t border-gray-100 pt-3">
                <span className="flex min-w-0 items-center gap-2">
                  <Avatar name={ownerUser.name} color={ownerUser.swatch} size="xs" />
                  <span className="truncate text-xs text-gray-600">{ownerUser.name}</span>
                </span>
                <span className="shrink-0 text-2xs text-gray-400">{relativeTime(file.uploadedAt)}</span>
              </div>
            </div>
          )
        })}
      </div>
    )
  }

  const storagePercent = Math.round((usage.storage.used / usage.storage.total) * 100)

  return (
    <>
      <PageHeader
        eyebrow="Workspace"
        title="Files"
        description="Every asset shared across the workspace."
        actions={
          <Button leftIcon={<Upload className="h-4 w-4" />} onClick={() => setUploadOpen(true)}>
            Upload
          </Button>
        }
      />

      <div className="mx-auto w-full max-w-content space-y-6 px-4 py-6 sm:px-6 lg:px-8">
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          <StatCard
            label="Total files"
            value={items.length}
            icon={<FolderOpen />}
            color="indigo"
            footer={pluralize(CATEGORY_ORDER.length, 'category', 'categories')}
          />
          <StatCard
            label="Storage used"
            value={formatBytes(totalSize)}
            icon={<HardDrive />}
            color="accent"
            footer="Across all workspace files"
          />
          <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-xs">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-sm font-medium text-gray-500">Storage quota</p>
                <p className="mt-2 text-3xl font-semibold tracking-[-0.02em] text-gray-900">
                  {usage.storage.used}
                  <span className="ml-1 text-base font-medium text-gray-500">{usage.storage.unit}</span>
                </p>
              </div>
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600 [&_svg]:h-5 [&_svg]:w-5">
                <Database />
              </span>
            </div>
            <div className="mt-3">
              <ProgressBar value={storagePercent} color="indigo" />
              <p className="mt-1.5 text-xs text-gray-500">
                {usage.storage.used} GB of {usage.storage.total} GB used · {storagePercent}%
              </p>
            </div>
          </div>
        </div>

        <div className="fd-card p-4">
          <div className="flex flex-col gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <SearchInput
                value={search}
                onValueChange={setSearch}
                placeholder="Search files…"
                className="w-full sm:max-w-xs"
              />
              <div className="flex flex-wrap items-center gap-2 sm:ml-auto">
                <FilterChip
                  label="Owner"
                  value={owner}
                  options={ownerOptions}
                  onChange={setOwner}
                  icon={<UserRound className="h-4 w-4" />}
                />
                <Segmented
                  value={view}
                  onChange={setView}
                  items={[
                    { value: 'list', label: 'List', icon: <List className="h-4 w-4" /> },
                    { value: 'grid', label: 'Grid', icon: <LayoutGrid className="h-4 w-4" /> },
                  ]}
                />
              </div>
            </div>
            <Tabs items={categoryTabs} value={category} onChange={setCategory} />
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="fd-card">
            <EmptyState
              icon={<FolderOpen />}
              title="No files found"
              description="Try a different search term or clear the active filters."
              action={
                <Button variant="secondary" onClick={resetFilters}>
                  Clear filters
                </Button>
              }
            />
          </div>
        ) : (
          <div className="space-y-6">
            {groups.map((group) => (
              <section key={group.category}>
                <div className="mb-3 flex items-center justify-between">
                  <h2 className="text-md font-semibold text-gray-900">{CATEGORY_LABELS[group.category]}</h2>
                  <span className="text-xs text-gray-500">{pluralize(group.items.length, 'file')}</span>
                </div>
                <div className="fd-card overflow-hidden">
                  {view === 'grid' ? renderGrid(group.items) : renderList(group.items)}
                </div>
              </section>
            ))}
          </div>
        )}
      </div>

      <Modal
        open={uploadOpen}
        onClose={() => setUploadOpen(false)}
        title="Upload files"
        description="Add assets to the workspace — they inherit the folder's permissions."
        footer={
          <>
            <Button variant="secondary" onClick={() => setUploadOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" form="upload-files-form">
              Upload
            </Button>
          </>
        }
      >
        <form
          id="upload-files-form"
          onSubmit={(event) => {
            event.preventDefault()
            setUploadOpen(false)
            flash('Upload queued')
          }}
        >
          <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-gray-300 bg-gray-25 px-6 py-12 text-center transition-colors hover:border-indigo-300 hover:bg-indigo-25">
            <span className="flex h-12 w-12 items-center justify-center rounded-full border border-gray-200 bg-white text-indigo-600">
              <UploadCloud className="h-6 w-6" />
            </span>
            <span className="mt-4 text-sm font-medium text-gray-900">Drag and drop files here</span>
            <span className="mt-1 text-xs text-gray-500">PNG, JPG, PDF, Figma or ZIP up to 100 MB</span>
            <span className="mt-4 inline-flex h-9 items-center rounded-md border border-gray-300 bg-white px-3.5 text-sm font-medium text-gray-700 shadow-xs">
              Browse files
            </span>
            <input type="file" multiple className="hidden" />
          </label>
        </form>
      </Modal>

      {notice && (
        <div className="fixed bottom-6 left-1/2 z-50 -translate-x-1/2 animate-scale-in rounded-lg bg-navy-900 px-4 py-2 text-sm font-medium text-white shadow-lg">
          {notice}
        </div>
      )}
    </>
  )
}
