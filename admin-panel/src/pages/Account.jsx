import { LogOut } from 'lucide-react'
import { Button, ErrorNote, Input, PageHeader, Sheet, useToast } from '../components/ui'
import { useAuth } from '../lib/auth'
import { useForm } from '../lib/useForm'

const blank = { current: '', next: '', repeat: '' }

export default function Account() {
  const { user, logout, changePassword } = useAuth()
  const toast = useToast()
  const form = useForm(blank, async ({ current, next, repeat }) => {
    if (next !== repeat) throw new Error('The two new passwords are not the same')
    await changePassword(current, next)
    form.setValues(blank)
    toast('Password changed')
  })
  return (
    <>
      <PageHeader title="My account" />
      <div className="grid max-w-xl gap-5">
        <Sheet className="flex flex-wrap items-center justify-between gap-4 p-5">
          <div>
            <p className="text-lg font-semibold">{user.fullName}</p>
            <p className="text-soft">{user.mobile}</p>
          </div>
          <Button look="quiet" onClick={logout}>
            <LogOut size={19} aria-hidden /> Log out
          </Button>
        </Sheet>
        <Sheet className="p-5">
          <h2 className="mb-1">Change password</h2>
          <p className="text-soft mb-4">You will be logged out on your other devices.</p>
          <form onSubmit={form.submit} className="space-y-4">
            <Input label="Current password" type="password" autoComplete="current-password" {...form.bind('current')} />
            <Input label="New password" type="password" autoComplete="new-password" minLength={6} hint="At least 6 characters" {...form.bind('next')} />
            <Input label="New password again" type="password" autoComplete="new-password" {...form.bind('repeat')} />
            <ErrorNote>{form.error}</ErrorNote>
            <Button type="submit" busy={form.saving}>
              Change password
            </Button>
          </form>
        </Sheet>
      </div>
    </>
  )
}
