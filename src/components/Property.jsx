import { useEffect, useRef, useState } from 'react'
import { Bath, Cctv, ChevronLeft, ChevronRight, Droplets, Gauge, KeyRound, Truck, X } from 'lucide-react'

const photos = {
  boat: ['/images/enclosed-boat-1600.webp', 'Backing a center console into an enclosed unit'],
  keypad: ['/images/gate-keypad-1000.webp', 'Keypad at the entry gate'],
  parking: ['/images/open-parking-1200.webp', 'Motorhomes in open parking'],
  drive: ['/images/drive-1000.webp', 'The drive in from FM 359'],
  row: ['/images/unit-row-1600.webp', 'Enclosed units along the concrete lane'],
  vaults: ['/images/vaults-900.webp', 'Self storage vaults'],
}
const order = Object.keys(photos)

/* Photos and amenities share one wall. `span` sets each tile’s footprint on the 4-column grid. */
const wall = [
  { photo: 'boat', span: 'col-span-2 row-span-2' },
  { icon: KeyRound, title: '24/7 secure gate access', text: 'Come and go at any hour, any day of the week.' },
  { photo: 'keypad', span: 'row-span-2' },
  { icon: Cctv, title: 'Surveillance and lighting', text: 'Digital surveillance, and well lit after dark.' },
  { icon: Droplets, title: 'On-site wash bay', text: 'Rinse off the boat, RV or work truck before you park it.' },
  { icon: Gauge, title: 'Tire air station', text: 'Top up trailer and RV tires before you head out.' },
  { photo: 'parking', span: 'col-span-2 row-span-2' },
  { photo: 'drive', span: 'col-span-2' },
  { photo: 'vaults', span: 'col-span-2' },
  { icon: Bath, title: 'Customer restroom', text: 'On the property when you need it.' },
  { icon: Truck, title: 'Wide, easy lanes', text: 'Room to swing a long trailer around and back it in.' },
]

function Lightbox({ photo, onChange, onClose }) {
  const ref = useRef(null)
  useEffect(() => ref.current.showModal(), [])
  const step = (by) => onChange(order[(order.indexOf(photo) + by + order.length) % order.length])
  const [src, caption] = photos[photo]

  return (
    <dialog
      ref={ref}
      aria-label="Photo viewer"
      onClose={onClose}
      onMouseDown={(e) => e.target === ref.current && ref.current.close()}
      onKeyDown={(e) => {
        if (e.key === 'ArrowRight') step(1)
        if (e.key === 'ArrowLeft') step(-1)
      }}
      className="lightbox on-dark rise m-auto w-fit max-w-[min(1160px,calc(100vw-1.5rem))] overflow-visible bg-transparent p-0 text-white"
    >
      <img src={src} alt={caption} className="max-h-[calc(100dvh-8rem)] max-w-full rounded-3xl" />
      <div className="mt-3 flex items-center justify-between gap-4">
        <p className="font-medium" aria-live="polite">
          {caption}
        </p>
        <div className="flex gap-1.5">
          {[
            ['Previous photo', ChevronLeft, () => step(-1)],
            ['Next photo', ChevronRight, () => step(1)],
            ['Close', X, () => ref.current.close()],
          ].map(([label, Icon, act]) => (
            <button key={label} type="button" aria-label={label} onClick={act} className="grid size-12 place-items-center rounded-full bg-white text-ink transition-colors hover:bg-tile">
              <Icon size={20} />
            </button>
          ))}
        </div>
      </div>
    </dialog>
  )
}

export default function Property() {
  const [viewing, setViewing] = useState(null)

  return (
    <section id="amenities" className="wrap pb-16 lg:pb-24">
      <h2 className="mb-9 max-w-[18ch] text-[clamp(2rem,3.9vw,3.4rem)] leading-[1.06]">Look around the property</h2>
      <ul className="grid auto-rows-[minmax(170px,auto)] grid-cols-2 gap-2.5 sm:gap-4 lg:auto-rows-[232px] lg:grid-cols-4">
        {wall.map((tile) =>
          tile.photo ? (
            <li key={tile.photo} className={`relative ${tile.span}`}>
              <button
                type="button"
                onClick={() => setViewing(tile.photo)}
                aria-label={`View photo: ${photos[tile.photo][1]}`}
                className="group absolute inset-0 overflow-hidden rounded-3xl bg-tile"
              >
                <img src={photos[tile.photo][0]} alt="" loading="lazy" className="absolute inset-0 size-full object-cover transition-transform duration-700 group-hover:scale-[1.04]" />
                <span className="absolute bottom-4 left-4 hidden rounded-full bg-white px-3.5 py-1.5 text-sm font-medium opacity-0 transition-opacity duration-200 group-hover:opacity-100 group-focus-visible:opacity-100 sm:block">
                  {photos[tile.photo][1]}
                </span>
              </button>
            </li>
          ) : (
            <li key={tile.title} className="flex flex-col justify-between gap-5 rounded-3xl bg-paper p-5 lg:p-6">
              <tile.icon size={26} strokeWidth={1.6} className="text-sign" aria-hidden="true" />
              <div>
                <h3 className="text-lg leading-snug">{tile.title}</h3>
                <p className="mt-1 text-[15px] leading-snug text-pretty text-muted">{tile.text}</p>
              </div>
            </li>
          ),
        )}
      </ul>
      {viewing && <Lightbox photo={viewing} onChange={setViewing} onClose={() => setViewing(null)} />}
    </section>
  )
}
