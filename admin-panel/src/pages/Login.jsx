import { Button, ErrorNote, Input } from '../components/ui'
import { Rows } from '../components/Vineyard'
import { useAuth } from '../lib/auth'
import { cleanMobile } from '../lib/format'
import { useForm } from '../lib/useForm'

export default function Login() {
  const { login } = useAuth()
  const form = useForm({ mobile: '', password: '' }, ({ mobile, password }) => login(cleanMobile(mobile), password))
  return (
    <main className="grid min-h-dvh grid-rows-[auto_1fr] bg-white lg:grid-cols-[1.25fr_1fr] lg:grid-rows-1">
      <title>Log in | AgriConnect</title>
      <div className="bg-vine relative flex min-h-[44dvh] flex-col justify-end overflow-hidden text-white">
        <img src="/farm.webp" alt="" className="absolute inset-x-0 top-0 h-[58%] w-full object-cover" />
        {/* The hill in front of the photo */}
        <div className="bg-vine border-lime absolute -left-[15%] top-[36%] -bottom-2 w-[150%] overflow-hidden rounded-t-[50%_3.5rem] border-t-4 lg:top-[38%] lg:rounded-t-[50%_6rem]">
          <Rows className="absolute inset-0 size-full [mask-image:linear-gradient(105deg,transparent_42%,black_75%)]" />
        </div>
        <div className="relative px-6 pt-6 pb-7 lg:p-14">
          <img src="/icon.png" alt="" className="leafy-sm border-lime size-16 border-3 lg:size-24" />
          <p className="mt-3 text-4xl leading-[1.1] font-bold [font-stretch:112%] lg:mt-5 lg:text-6xl">AgriConnect</p>
          <p className="mt-1 max-w-md text-lg lg:mt-2 lg:text-xl">Every farmer, visit and recommendation in one place.</p>
        </div>
      </div>
      <div className="flex items-start px-6 py-8 lg:items-center lg:justify-center lg:p-14">
        <form onSubmit={form.submit} className="w-full max-w-sm space-y-5">
          <h1>Consultant login</h1>
          <Input label="Mobile number" type="tel" inputMode="tel" autoComplete="username" className="min-h-13 text-lg" {...form.bind('mobile')} />
          <Input label="Password" type="password" autoComplete="current-password" className="min-h-13 text-lg" {...form.bind('password')} />
          <ErrorNote>{form.error}</ErrorNote>
          <Button type="submit" className="min-h-13 w-full text-lg" disabled={form.saving}>
            {form.saving ? 'Logging in…' : 'Log in'}
          </Button>
        </form>
      </div>
    </main>
  )
}
