const ROWS = 15

/** Planted rows that run from a point on the hill towards you. `side` 0 are the wires, 1 the vines. */
const planted = (side) =>
  Array.from({ length: ROWS * 2 + 1 }, (_, i) => i - ROWS)
    .filter((i) => Math.abs(i) % 2 === side)
    .map((i) => `M${500 + i * 7} ${Math.abs(i)}Q${500 + i * 58} 150 ${500 + i * 160} 500`)
    .join('')

/** The rows of a vineyard, drawn over a vine green ground. The middle of the top edge is where they start. */
export function Rows({ className = '' }) {
  return (
    <svg viewBox="0 0 1000 500" preserveAspectRatio="xMidYMin slice" fill="none" className={`stroke-lime pointer-events-none ${className}`} aria-hidden>
      <path d={planted(0)} strokeWidth="1.6" strokeOpacity="0.75" />
      <path d={planted(1)} strokeWidth="4.5" strokeOpacity="0.85" strokeLinecap="round" strokeDasharray="0.1 11" />
    </svg>
  )
}

/** The bunch of the app icon in front of the sun, on the line of the hill. `className` says where it stands, `part` adds the classes that make it jump. */
export function Sunrise({ className = '', part = () => '', onReady }) {
  return (
    <div className={`flex justify-center ${className}`} aria-hidden>
      {/* A little room above, for when it comes up too far */}
      <div className="absolute inset-x-0 -top-8 bottom-0 overflow-hidden">
        <div className={`bg-lime absolute top-8 left-0 aspect-square w-full rounded-full ${part('sun')}`} />
      </div>
      <img src="/grapes.webp" alt="" onLoad={onReady} onError={onReady} className={`relative mt-auto h-[90%] w-auto ${part('bunch')}`} />
    </div>
  )
}
