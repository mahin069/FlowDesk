import { useState } from 'react'
import { Button } from '@/components/ui/Button'
import { Input, NativeSelect, Textarea } from '@/components/ui/Input'
import { Modal } from './Modal'
import { users } from '@/lib/data'

interface CreateProjectModalProps {
  open: boolean
  onClose: () => void
}

/** “New project” flow shared by the top bar and the Projects screen. */
export function CreateProjectModal({ open, onClose }: CreateProjectModalProps) {
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault()
    onClose()
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="lg"
      title="Create a new project"
      description="Set up the basics — you can add tasks and members afterwards."
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" form="create-project-form">
            Create project
          </Button>
        </>
      }
    >
      <form id="create-project-form" onSubmit={handleSubmit} className="space-y-4">
        <Input
          label="Project name"
          required
          placeholder="e.g. Website Relaunch"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
        <Textarea
          label="Description"
          rows={3}
          placeholder="What is this project for and what does done look like?"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <NativeSelect label="Status" defaultValue="planning">
            <option value="planning">Planning</option>
            <option value="active">Active</option>
            <option value="on-hold">On hold</option>
          </NativeSelect>
          <NativeSelect label="Priority" defaultValue="medium">
            <option value="urgent">Urgent</option>
            <option value="high">High</option>
            <option value="medium">Medium</option>
            <option value="low">Low</option>
          </NativeSelect>
          <NativeSelect label="Project manager" defaultValue="u-maya">
            {users.map((user) => (
              <option key={user.id} value={user.id}>
                {user.name}
              </option>
            ))}
          </NativeSelect>
          <Input label="Deadline" type="date" />
        </div>
      </form>
    </Modal>
  )
}

interface InviteMemberModalProps {
  open: boolean
  onClose: () => void
}

/** “Invite teammates” flow shared by the top bar, team and settings screens. */
export function InviteMemberModal({ open, onClose }: InviteMemberModalProps) {
  const [emails, setEmails] = useState('')

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault()
    onClose()
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="md"
      title="Invite teammates"
      description="Send an email invitation to join this workspace."
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" form="invite-member-form">
            Send invites
          </Button>
        </>
      }
    >
      <form id="invite-member-form" onSubmit={handleSubmit} className="space-y-4">
        <Textarea
          label="Email addresses"
          required
          rows={3}
          placeholder="name@company.com, teammate@company.com"
          hint="Separate multiple addresses with a comma or a new line."
          value={emails}
          onChange={(e) => setEmails(e.target.value)}
        />
        <NativeSelect label="Role" defaultValue="Member">
          <option value="Admin">Admin — manage projects and members</option>
          <option value="Member">Member — create and edit work</option>
          <option value="Viewer">Viewer — read-only access</option>
        </NativeSelect>
        <Textarea label="Message (optional)" rows={2} placeholder="Add a short note to your invitation." />
      </form>
    </Modal>
  )
}
