import {
  CalendarDays,
  ClipboardList,
  ClipboardPen,
  FlaskConical,
  IndianRupee,
  LayoutDashboard,
  MapPin,
  Menu,
  MessageSquare,
  Sprout,
  UserRound,
  UsersRound,
} from 'lucide-react'
import { useEffect } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router'
import PageError from './PageError'
import { LinkButton } from './ui'
import { Rows } from './Vineyard'

const daily = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/farmers', label: 'Farmers', icon: UsersRound },
  { to: '/next-visits', label: 'Next visits', icon: CalendarDays },
  { to: '/payments', label: 'Payments', icon: IndianRupee },
  { to: '/visits', label: 'Past visits', icon: ClipboardList },
  { to: '/feedback', label: 'Feedback', icon: MessageSquare },
]
const lists = [
  { to: '/villages', label: 'Villages', icon: MapPin },
  { to: '/crops', label: 'Crops and fees', icon: Sprout },
  { to: '/products', label: 'Products', icon: FlaskConical },
]
const account = { to: '/account', label: 'My account', icon: UserRound }

/** Pages that do not fit in the phone's bottom bar */
export const morePages = [daily[3], daily[4], daily[5], ...lists, account]

function SideLink({ to, label, icon: Icon }) {
  return (
    <NavLink
      to={to}
      end={to === '/' || to === '/visits'}
      className={({ isActive }) =>
        `flex min-h-11 items-center gap-3 leafy-sm px-3 focus-visible:outline-white ${
          isActive ? 'text-vine bg-white font-semibold' : 'text-white hover:bg-white/12'
        }`
      }
    >
      <Icon size={20} aria-hidden />
      {label}
    </NavLink>
  )
}

function BottomLink({ to, label, icon: Icon, active }) {
  return (
    <NavLink
      to={to}
      end={to === '/'}
      className={({ isActive }) =>
        `flex min-h-16 flex-1 flex-col items-center justify-center gap-0.5 text-[0.9rem] ${
          isActive || active ? 'text-vine font-semibold' : 'text-soft'
        }`
      }
    >
      <Icon size={22} aria-hidden />
      {label}
    </NavLink>
  )
}

export default function Layout() {
  const { pathname } = useLocation()
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])
  const writingVisit = /^\/visits\/(new|\d+\/edit)$/.test(pathname)

  return (
    <div className="lg:grid lg:grid-cols-[15rem_1fr]">
      <aside className="bg-vine sticky top-0 isolate hidden h-dvh flex-col gap-6 overflow-y-auto p-4 lg:flex">
        <Rows className="absolute inset-x-0 bottom-0 -z-10 h-64 w-full opacity-45 [mask-image:linear-gradient(transparent,black)]" />
        <Link to="/" className="flex items-center gap-3 px-1 pt-2 text-xl font-semibold text-white [font-stretch:112%] focus-visible:outline-white">
          <img src="/icon.png" alt="" className="leafy-sm border-lime size-11 border-2" />
          AgriConnect
        </Link>
        <LinkButton look="bright" to="/visits/new">
          <ClipboardPen size={20} aria-hidden /> Record visit
        </LinkButton>
        <nav aria-label="Main" className="flex flex-1 flex-col gap-1">
          {daily.map((page) => (
            <SideLink key={page.to} {...page} />
          ))}
          <hr className="my-3 border-white/25" />
          {lists.map((page) => (
            <SideLink key={page.to} {...page} />
          ))}
          <div className="mt-auto pt-3">
            <SideLink {...account} />
          </div>
        </nav>
      </aside>

      <main className="mx-auto w-full max-w-6xl px-4 pt-5 pb-28 sm:px-6 lg:px-10 lg:pt-9 lg:pb-12">
        <PageError key={pathname}>
          <Outlet />
        </PageError>
      </main>

      <nav
        aria-label="Main"
        className="border-line fixed inset-x-0 bottom-0 z-40 flex items-end border-t bg-white pb-[env(safe-area-inset-bottom)] lg:hidden"
      >
        <BottomLink {...daily[0]} />
        <BottomLink {...daily[1]} />
        <Link
          to="/visits/new"
          aria-current={writingVisit ? 'page' : undefined}
          className="text-vine flex flex-1 flex-col items-center gap-0.5 pb-1.5 text-[0.9rem] font-semibold"
        >
          <span className="bg-vine -mt-5 flex size-14 items-center justify-center rounded-full border-4 border-white text-lime">
            <ClipboardPen size={24} aria-hidden />
          </span>
          Visit
        </Link>
        <BottomLink {...daily[2]} />
        <BottomLink to="/more" label="More" icon={Menu} active={!writingVisit && morePages.some((p) => pathname.startsWith(p.to))} />
      </nav>
    </div>
  )
}
