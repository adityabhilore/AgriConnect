import { useEffect, useState } from 'react'
import { Rows, Sunrise } from './Vineyard'

const SEEN = 'agriconnect.opened'
const part = (name) => `opening-${name}`

/** The first moment of the panel, once in every new browser tab. A click ends it. The movement is in index.css. */
export default function Opening() {
  const [state, setState] = useState(() => (sessionStorage.getItem(SEEN) || matchMedia('(prefers-reduced-motion: reduce)').matches ? 'over' : 'waiting'))
  useEffect(() => sessionStorage.setItem(SEEN, '1'), [])
  if (state === 'over') return null
  return (
    <div
      aria-hidden
      data-testid="opening"
      onClick={() => setState('skip')}
      onAnimationEnd={(e) => e.target === e.currentTarget && setState('over')}
      className={`opening bg-vine fixed inset-0 z-50 ${state}`}
    >
      <Sunrise className="absolute bottom-[42dvh] left-1/2 h-[min(17rem,36dvh)] w-[min(20rem,42dvh)] -translate-x-1/2" part={part} onReady={() => setState((now) => (now === 'waiting' ? 'running' : now))} />
      <div className={`bg-lime absolute inset-x-0 top-[58dvh] h-[3px] ${part('hill')}`} />
      <div className="absolute inset-x-0 top-[58dvh] bottom-0 overflow-hidden">
        <Rows className={`absolute inset-0 size-full [mask-image:linear-gradient(transparent_35%,black)] ${part('rows')}`} />
        <p className={`relative pt-8 text-center text-5xl font-bold text-white [font-stretch:112%] ${part('name')}`}>AgriConnect</p>
      </div>
      <svg viewBox="0 0 100 10" preserveAspectRatio="none" className="absolute top-full left-0 -mt-px h-16 w-full" aria-hidden>
        <path d="M0 0H100Q50 19 0 0Z" className="fill-vine" />
        <path d="M0 0Q50 19 100 0" fill="none" strokeWidth="4" vectorEffect="non-scaling-stroke" className="stroke-lime" />
      </svg>
    </div>
  )
}
