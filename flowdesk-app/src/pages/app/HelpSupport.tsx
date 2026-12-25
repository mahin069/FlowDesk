import { useState, type ComponentType } from 'react'
import {
  Blocks,
  ChevronDown,
  Clock,
  CreditCard,
  FileText,
  FolderKanban,
  MessagesSquare,
  PhoneCall,
  Rocket,
  ShieldCheck,
  Users,
} from 'lucide-react'
import { cn } from '@/lib/cn'
import { swatch } from '@/lib/swatch'
import type { Swatch } from '@/types'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { Input, Textarea } from '@/components/ui/Input'
import { SearchInput } from '@/components/ui/SearchInput'
import { EmptyState, Modal, PageHeader, SectionCard } from '@/components/common'

interface Topic {
  id: string
  icon: ComponentType<{ className?: string }>
  title: string
  description: string
  color: Swatch
}

const topics: Topic[] = [
  {
    id: 'getting-started',
    icon: Rocket,
    title: 'Getting started',
    description: 'Set up your workspace, invite your team, and ship your first project.',
    color: 'indigo',
  },
  {
    id: 'projects',
    icon: FolderKanban,
    title: 'Projects & tasks',
    description: 'Organise work, track progress, and keep every deadline on schedule.',
    color: 'accent',
  },
  {
    id: 'team',
    icon: Users,
    title: 'Team & permissions',
    description: 'Manage roles, seats, and access across your entire organisation.',
    color: 'navy',
  },
  {
    id: 'billing',
    icon: CreditCard,
    title: 'Billing',
    description: 'Plans, invoices, payment methods, and usage limits.',
    color: 'success',
  },
  {
    id: 'integrations',
    icon: Blocks,
    title: 'Integrations',
    description: 'Connect Slack, GitHub, Figma, and 40+ tools your team already uses.',
    color: 'warning',
  },
  {
    id: 'security',
    icon: ShieldCheck,
    title: 'Security',
    description: 'SSO, audit logs, data residency, and compliance certifications.',
    color: 'danger',
  },
]

const quickSearches = ['Invite teammates', 'SSO setup', 'Reset password', 'Change plan']

interface Article {
  id: string
  topicId: string
  title: string
  summary: string
  readTime: string
}

const articles: Article[] = [
  {
    id: 'a1',
    topicId: 'getting-started',
    title: 'Getting started with your workspace',
    summary:
      'A guided tour of the navigation, your inbox, and the fastest way to move work from idea to done.',
    readTime: '4 min read',
  },
  {
    id: 'a2',
    topicId: 'team',
    title: 'Invite and manage your team',
    summary: 'Send invitations, assign seats, and set roles so everyone sees exactly what they should.',
    readTime: '3 min read',
  },
  {
    id: 'a3',
    topicId: 'projects',
    title: 'Create and structure your first project',
    summary: 'Set a project key, define milestones, and choose between list, board, and calendar views.',
    readTime: '5 min read',
  },
  {
    id: 'a4',
    topicId: 'security',
    title: 'Set up SSO and SCIM provisioning',
    summary: 'Connect your identity provider, enforce MFA, and automate user lifecycle with SCIM.',
    readTime: '6 min read',
  },
  {
    id: 'a5',
    topicId: 'integrations',
    title: 'Connect Slack notifications',
    summary: 'Route mentions, due-date reminders, and project updates into the right Slack channels.',
    readTime: '3 min read',
  },
  {
    id: 'a6',
    topicId: 'billing',
    title: 'Update billing and payment methods',
    summary: 'Change your plan, download invoices, and manage the card used for your subscription.',
    readTime: '2 min read',
  },
]

const callSlots = ['Today, 2:30 PM', 'Tomorrow, 10:00 AM', 'Friday, 3:15 PM']

type Dialog = 'contact' | 'call' | null

export function HelpSupport() {
  const [query, setQuery] = useState('')
  const [topicFilter, setTopicFilter] = useState<string | null>(null)
  const [openArticle, setOpenArticle] = useState<string | null>(null)
  const [dialog, setDialog] = useState<Dialog>(null)
  const [selectedSlot, setSelectedSlot] = useState<string | null>(null)

  const normalizedQuery = query.trim().toLowerCase()
  const filteredArticles = articles.filter((article) => {
    const matchesTopic = !topicFilter || article.topicId === topicFilter
    const matchesQuery =
      !normalizedQuery ||
      article.title.toLowerCase().includes(normalizedQuery) ||
      article.summary.toLowerCase().includes(normalizedQuery)
    return matchesTopic && matchesQuery
  })

  function toggleTopic(id: string) {
    setTopicFilter((current) => (current === id ? null : id))
  }

  function closeDialog() {
    setDialog(null)
    setSelectedSlot(null)
  }

  return (
    <>
      <PageHeader
        eyebrow="Support"
        title="Help & Support"
        description="Guides, answers, and a team of humans ready to help you get the most out of FlowDesk."
        actions={
          <Badge color="success" variant="soft" dot size="md">
            All systems operational
          </Badge>
        }
      />

      <div className="mx-auto w-full max-w-content space-y-6 px-4 py-6 sm:px-6 lg:px-8">
        {/* Hero search */}
        <div className="relative overflow-hidden rounded-xl border border-gray-200 bg-white px-6 py-10 shadow-xs sm:px-10">
          <div className="fd-grid-bg pointer-events-none absolute inset-0 opacity-[0.5]" aria-hidden="true" />
          <div className="relative mx-auto max-w-xl text-center">
            <h2 className="text-3xl font-semibold tracking-[-0.02em] text-gray-900">How can we help?</h2>
            <p className="mt-2 text-sm text-gray-500">
              Search 200+ articles, guides, and release notes across the FlowDesk workspace.
            </p>
            <div className="mt-6">
              <SearchInput
                value={query}
                onValueChange={setQuery}
                searchSize="lg"
                placeholder="Search for a topic, feature, or question…"
                aria-label="Search help articles"
              />
            </div>
            <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
              <span className="text-xs text-gray-400">Popular:</span>
              {quickSearches.map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => setQuery(item)}
                  className="rounded-full border border-gray-200 bg-white px-3 py-1 text-xs font-medium text-gray-600 transition-colors hover:border-gray-300 hover:bg-gray-50 hover:text-gray-900"
                >
                  {item}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Topics */}
        <div>
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-md font-semibold text-gray-900">Browse by topic</h3>
            {topicFilter && (
              <button
                type="button"
                onClick={() => setTopicFilter(null)}
                className="text-sm font-medium text-indigo-600 transition-colors hover:text-indigo-700"
              >
                Clear topic
              </button>
            )}
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {topics.map((topic) => {
              const Icon = topic.icon
              const active = topicFilter === topic.id
              return (
                <Card
                  key={topic.id}
                  interactive
                  selected={active}
                  onClick={() => toggleTopic(topic.id)}
                  className="flex flex-col gap-3"
                >
                  <span
                    className={cn(
                      'flex h-10 w-10 items-center justify-center rounded-lg',
                      swatch[topic.color].soft,
                    )}
                  >
                    <Icon className="h-5 w-5" />
                  </span>
                  <span>
                    <span className="block text-sm font-semibold text-gray-900">{topic.title}</span>
                    <span className="mt-1 block text-sm leading-6 text-gray-500">{topic.description}</span>
                  </span>
                </Card>
              )
            })}
          </div>
        </div>

        {/* Articles + support */}
        <div className="grid gap-4 lg:grid-cols-3">
          <SectionCard
            className="lg:col-span-2"
            title="Popular articles"
            description={`${filteredArticles.length} of ${articles.length} articles`}
            bodyClassName="p-0"
          >
            {filteredArticles.length === 0 ? (
              <div className="px-5 py-6">
                <EmptyState
                  icon={<FileText className="h-5 w-5" />}
                  title="No articles found"
                  description="Try a different keyword or clear the topic filter to see everything."
                  action={
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => {
                        setQuery('')
                        setTopicFilter(null)
                      }}
                    >
                      Reset filters
                    </Button>
                  }
                />
              </div>
            ) : (
              <ul className="divide-y divide-gray-100">
                {filteredArticles.map((article) => {
                  const open = openArticle === article.id
                  const topic = topics.find((item) => item.id === article.topicId)
                  return (
                    <li key={article.id}>
                      <button
                        type="button"
                        onClick={() => setOpenArticle(open ? null : article.id)}
                        aria-expanded={open}
                        className="flex w-full items-center gap-3 px-5 py-3.5 text-left transition-colors hover:bg-gray-25"
                      >
                        <FileText className="h-4 w-4 shrink-0 text-gray-400" aria-hidden="true" />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm font-medium text-gray-900">{article.title}</span>
                          <span className="mt-0.5 flex items-center gap-2 text-xs text-gray-500">
                            <span>{topic?.title}</span>
                            <span className="text-gray-300">·</span>
                            <span>{article.readTime}</span>
                          </span>
                        </span>
                        <ChevronDown
                          className={cn(
                            'h-4 w-4 shrink-0 text-gray-400 transition-transform duration-150',
                            open && 'rotate-180',
                          )}
                          aria-hidden="true"
                        />
                      </button>
                      {open && (
                        <p className="px-5 pb-4 pl-12 text-sm leading-6 text-gray-500">{article.summary}</p>
                      )}
                    </li>
                  )
                })}
              </ul>
            )}
          </SectionCard>

          <SectionCard title="Still need help?">
            <div className="space-y-5">
              <p className="text-sm leading-6 text-gray-500">
                Can&apos;t find what you&apos;re looking for? Our enterprise support team is here around the clock.
              </p>

              <div className="space-y-2.5">
                <Button
                  fullWidth
                  leftIcon={<MessagesSquare className="h-4 w-4" />}
                  onClick={() => setDialog('contact')}
                >
                  Contact support
                </Button>
                <Button
                  fullWidth
                  variant="secondary"
                  leftIcon={<PhoneCall className="h-4 w-4" />}
                  onClick={() => setDialog('call')}
                >
                  Book a call
                </Button>
              </div>

              <div className="flex items-center gap-2 rounded-lg border border-gray-200 bg-gray-25 px-3 py-2">
                <Clock className="h-4 w-4 shrink-0 text-gray-400" aria-hidden="true" />
                <span className="text-xs text-gray-500">
                  Average first response: <span className="font-medium text-gray-700">under 2 hours</span>
                </span>
              </div>
            </div>
          </SectionCard>
        </div>
      </div>

      <Modal
        open={dialog === 'contact'}
        onClose={closeDialog}
        title="Contact support"
        description="Tell us what you need and we'll get back to you by email."
        footer={
          <>
            <Button variant="secondary" onClick={closeDialog}>
              Cancel
            </Button>
            <Button onClick={closeDialog}>Send message</Button>
          </>
        }
      >
        <div className="space-y-4">
          <Input label="Subject" placeholder="Brief summary of your issue" />
          <Textarea label="How can we help?" placeholder="Include any steps to reproduce or relevant links…" />
        </div>
      </Modal>

      <Modal
        open={dialog === 'call'}
        onClose={closeDialog}
        title="Book a call"
        description="Pick a time that works and a solutions engineer will meet you there."
        footer={
          <>
            <Button variant="secondary" onClick={closeDialog}>
              Cancel
            </Button>
            <Button disabled={!selectedSlot} onClick={closeDialog}>
              Confirm booking
            </Button>
          </>
        }
      >
        <div className="space-y-2.5">
          {callSlots.map((slot) => (
            <button
              key={slot}
              type="button"
              onClick={() => setSelectedSlot(slot)}
              className={cn(
                'flex w-full items-center justify-between rounded-lg border px-4 py-3 text-left text-sm font-medium transition-colors',
                selectedSlot === slot
                  ? 'border-indigo-300 bg-indigo-50 text-indigo-700 ring-4 ring-indigo-50'
                  : 'border-gray-200 text-gray-700 hover:border-gray-300 hover:bg-gray-50',
              )}
            >
              {slot}
              {selectedSlot === slot && <span className="text-xs font-semibold text-indigo-600">Selected</span>}
            </button>
          ))}
        </div>
      </Modal>
    </>
  )
}
