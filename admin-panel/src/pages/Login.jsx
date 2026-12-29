import { Button, ErrorNote, Input } from '../components/ui'
import { useAuth } from '../lib/auth'
import { cleanMobile } from '../lib/format'
import { useForm } from '../lib/useForm'

export default function Login() {
  const { login } = useAuth()
  const form = useForm({ mobile: '', password: '' }, ({ mobile, password }) => login(cleanMobile(mobile), password))
  return (
    <main className="grid min-h-dvh lg:grid-cols-[1.1fr_1fr]">
      <title>Log in | AgriConnect</title>
      <div className="bg-grape flex flex-col justify-end gap-3 px-6 py-10 text-white lg:p-14">
        <img src="/icon.svg" alt="" className="size-14 rounded-xl ring-1 ring-white/30 lg:mb-auto lg:size-20" />
        <p className="text-4xl leading-[1.1] font-semibold [font-stretch:115%] lg:text-6xl">AgriConnect</p>
        <p className="max-w-md text-lg text-white/85 lg:text-xl">Every farmer, visit and recommendation in one place.</p>
      </div>
      <div className="flex items-start px-6 py-10 lg:items-center lg:p-14">
        <form onSubmit={form.submit} className="w-full max-w-sm space-y-4">
          <h1>Consultant login</h1>
          <Input label="Mobile number" type="tel" inputMode="tel" autoComplete="username" {...form.bind('mobile')} />
          <Input label="Password" type="password" autoComplete="current-password" {...form.bind('password')} />
          <ErrorNote>{form.error}</ErrorNote>
          <Button type="submit" className="w-full" disabled={form.saving}>
            {form.saving ? 'Logging in…' : 'Log in'}
          </Button>
        </form>
      </div>
    </main>
  )
}
