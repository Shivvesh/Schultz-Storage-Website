import { useEffect, useRef, useState } from 'react'
import { ChevronsUpDown } from 'lucide-react'

/*
 * A drawn roll-up door over a photo of a real 14' × 40' unit.
 * All coordinates live in the photo's 481 × 640 frame; "slice" crops like object-fit: cover.
 */
const OPENING = '72,121 404,118 420,513 74,526'
const TOP = 116
const HEIGHT = 412
const SLATS = 32

export default function RollDoor() {
  const [open, setOpen] = useState(0) // 0 closed, 1 open
  const [dragging, setDragging] = useState(false)
  const svg = useRef(null)
  const drag = useRef(null)

  useEffect(() => {
    const t = setTimeout(() => setOpen(1), 700)
    return () => clearTimeout(t)
  }, [])

  const down = (e) => {
    e.currentTarget.setPointerCapture(e.pointerId)
    drag.current = { y: e.clientY, from: open, scale: svg.current.getScreenCTM().a * HEIGHT, moved: false }
    setDragging(true)
  }
  const move = (e) => {
    const d = drag.current
    if (!d) return
    const delta = (d.y - e.clientY) / d.scale
    if (Math.abs(delta) > 0.01) d.moved = true
    setOpen(Math.min(1, Math.max(0, d.from + delta)))
  }
  const up = () => {
    const d = drag.current
    if (!d) return
    drag.current = null
    setDragging(false)
    // A tap toggles. A drag settles to whichever end is closer.
    setOpen((o) => (d.moved ? (o > 0.45 ? 1 : 0) : d.from > 0.5 ? 0 : 1))
  }

  const isOpen = open > 0.9

  return (
    <div className="relative h-full overflow-hidden rounded-3xl bg-tile" id="roll-door">
      <img
        src="/images/unit-14x40-interior-1000.webp"
        alt="Inside an empty 14 by 40 foot Schultz Storage unit with a concrete floor"
        className="absolute inset-0 size-full object-cover"
        fetchPriority="high"
      />
      <svg ref={svg} viewBox="0 0 481 640" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 size-full" aria-hidden="true">
        <defs>
          <clipPath id="opening">
            <polygon points={OPENING} />
          </clipPath>
          <linearGradient id="slat" x2="0" y2="1">
            <stop offset="0" stopColor="#2f6857" />
            <stop offset=".45" stopColor="#1f4a3d" />
            <stop offset="1" stopColor="#12322a" />
          </linearGradient>
          <linearGradient id="door-light">
            <stop offset="0" stopColor="#000" stopOpacity=".28" />
            <stop offset=".25" stopColor="#fff" stopOpacity=".05" />
            <stop offset="1" stopColor="#000" stopOpacity=".12" />
          </linearGradient>
        </defs>
        <g clipPath="url(#opening)">
          <g
            onPointerDown={down}
            onPointerMove={move}
            onPointerUp={up}
            onPointerCancel={up}
            className="touch-none"
            style={{ cursor: dragging ? 'grabbing' : 'grab' }}
          >
            {/* Invisible target, so an open door can still be grabbed and pulled down. */}
            <rect x="70" y={TOP} width="352" height={HEIGHT} fill="transparent" />
            <g
              style={{
                transform: `translateY(${-open * (HEIGHT - 8)}px)`,
                transition: dragging ? 'none' : 'transform 1.3s cubic-bezier(.45,.05,.2,1)',
              }}
            >
              {Array.from({ length: SLATS }, (_, i) => (
                <rect key={i} x="70" y={TOP + (i * HEIGHT) / SLATS} width="352" height={HEIGHT / SLATS + 0.3} fill="url(#slat)" />
              ))}
              <rect x="70" y={TOP} width="352" height={HEIGHT} fill="url(#door-light)" />
              <rect x="70" y={TOP + HEIGHT - 12} width="352" height="12" fill="#c9c6ba" />
              <rect x="222" y={TOP + HEIGHT - 44} width="48" height="8" rx="4" fill="#d9d6cb" />
            </g>
          </g>
        </g>
        <g className="transition-opacity duration-500" style={{ opacity: isOpen ? 1 : 0, pointerEvents: 'none' }}>
          <path d="M76 100H402M76 92v16M402 92v16M50 124V522M42 124h16M42 522h16" stroke="#cb2229" strokeWidth="2.5" fill="none" />
          <Tag x={239} y={100} text="12' wide" />
          <Tag x={50} y={330} text="14' tall" />
        </g>
      </svg>
      <button
        type="button"
        onClick={() => setOpen(isOpen ? 0 : 1)}
        className="absolute bottom-4 left-4 flex min-h-11 items-center gap-2 rounded-full bg-white px-4 text-sm font-medium shadow-lg transition-colors hover:bg-paper sm:bottom-5 sm:left-5"
      >
        <ChevronsUpDown size={16} aria-hidden="true" />
        {isOpen ? 'Close the door' : 'Open the door'}
      </button>
    </div>
  )
}

function Tag({ x, y, text }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect x="-36" y="-13" width="72" height="26" rx="13" fill="#cb2229" />
      <text textAnchor="middle" y="5" fill="#fff" fontSize="14.5" fontWeight="600" fontFamily="var(--font-display)">
        {text}
      </text>
    </g>
  )
}
