import { LogOut } from 'lucide-react'
import { Button, ErrorNote, Input, Loaded, PageHeader, Sheet, useToast } from '../components/ui'
import { api } from '../lib/api'
import { useAuth } from '../lib/auth'
import { cleanMobile } from '../lib/format'
import { useApi, useSaved } from '../lib/queries'
import { useForm } from '../lib/useForm'

const blank = { current: '', next: '', repeat: '' }

/** Farmers see no number until the consultant saves one. The login number is only suggested. */
function ContactForm({ saved, suggested }) {
  const done = useSaved()
  const form = useForm({ mobile: saved ?? suggested }, async ({ mobile }) => {
    const number = cleanMobile(mobile)
    await api.put('/contact', { mobile: number })
    done(number ? 'Farmers can call you now' : 'Your number is hidden from farmers')
  })
  return (
    <form onSubmit={form.submit} className="space-y-4">
      <p>{saved ? <>Farmers see <strong>{saved}</strong> in the app.</> : <strong>Farmers do not see a number yet.</strong>}</p>
      <Input label="Your phone and WhatsApp number" optional type="tel" inputMode="tel" hint="To hide your number, empty this and save." {...form.bind('mobile')} />
      <ErrorNote>{form.error}</ErrorNote>
      <Button type="submit" busy={form.saving}>
        Save number
      </Button>
    </form>
  )
}

export default function Account() {
  const contact = useApi('/contact')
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
          <h2 className="mb-1">Number for farmers</h2>
          <p className="text-soft mb-4">Farmers can call you or write on WhatsApp from their app.</p>
          <Loaded queries={contact}>{({ mobile }) => <ContactForm key={mobile} saved={mobile} suggested={user.mobile} />}</Loaded>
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
