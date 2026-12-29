import { ChevronRight } from 'lucide-react'
import { Link } from 'react-router'
import { morePages } from '../components/Layout'
import { PageHeader, Sheet } from '../components/ui'

export default function More() {
  return (
    <>
      <PageHeader title="More" />
      <Sheet>
        <ul className="divide-line divide-y">
          {morePages.map(({ to, label, icon: Icon }) => (
            <li key={to}>
              <Link to={to} className="flex min-h-14 items-center gap-4 px-4 text-lg">
                <Icon className="text-grape" size={22} aria-hidden />
                <span className="flex-1">{label}</span>
                <ChevronRight className="text-soft" size={20} aria-hidden />
              </Link>
            </li>
          ))}
        </ul>
      </Sheet>
    </>
  )
}
