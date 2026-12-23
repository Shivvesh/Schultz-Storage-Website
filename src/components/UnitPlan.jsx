/*
 * Top-down unit plan. The viewBox is in feet and always 82 long, so plans shown
 * at the same width are directly comparable.
 */
const BODY = '#8b9194'
const GLASS = '#d9dcdc'

const Vehicle = ({ x, l, w = 7, cy }) => (
  <g>
    <rect x={x} y={cy - w / 2} width={l} height={w} rx="1" fill={BODY} />
    <rect x={x + 2.6} y={cy - w / 2 + 0.8} width="2.4" height={w - 1.6} rx=".5" fill={GLASS} />
  </g>
)
const Trailer = ({ x, l, w = 7, cy }) => (
  <g>
    <path d={`M${x} ${cy}L${x + 3} ${cy - 1.6}V${cy + 1.6}Z`} fill={BODY} />
    <rect x={x + 3} y={cy - w / 2} width={l - 3} height={w} fill={BODY} />
  </g>
)
const Boat = ({ x, l, w = 8, cy }) => (
  <g>
    <path
      d={`M${x} ${cy}C${x + l * 0.15} ${cy - w / 2} ${x + l * 0.4} ${cy - w / 2} ${x + l} ${cy - w / 2 + 0.4}V${cy + w / 2 - 0.4}C${x + l * 0.4} ${cy + w / 2} ${x + l * 0.15} ${cy + w / 2} ${x} ${cy}Z`}
      fill={BODY}
    />
    <rect x={x + l * 0.45} y={cy - 1.8} width={l * 0.2} height="3.6" rx=".5" fill={GLASS} />
  </g>
)
const Boxes = ({ list }) => list.map(([x, y, w, h], i) => <rect key={i} x={x} y={y} width={w} height={h} fill={BODY} />)

function Contents({ type, depth, cy }) {
  switch (type) {
    case 'van':
      return (
        <>
          <Vehicle x={2} l={19} cy={cy} />
          <Boxes list={[[24, cy - 6.3, 13, 2.2], [24, cy + 4.1, 13, 2.2], [34, cy - 2.4, 4.4, 4.8]]} />
        </>
      )
    case 'pallets':
      return <Boxes list={[4, 9, 14, 19, 24].flatMap((x) => [[x, cy - 6, 4, 4], [x, cy + 2, 4, 4]])} />
    case 'trailer':
      return (
        <>
          <Vehicle x={2} l={19} cy={cy} />
          <Trailer x={22} l={21} cy={cy} />
        </>
      )
    case 'fleet':
      return (
        <>
          <Vehicle x={2} l={19} cy={cy} />
          <Vehicle x={24} l={19} cy={cy} />
          <Boxes list={[48, 53, 58, 63, 68, 73].flatMap((x) => [[x, cy - 6, 4, 4], [x, cy + 2, 4, 4]])} />
        </>
      )
    case 'boat':
      return <Boat x={3} l={Math.min(depth - 6, 30)} cy={cy} />
    case 'rv':
      return <Vehicle x={2} l={Math.min(depth - 4, 40)} w={8} cy={cy} />
    case 'household':
      return <Boxes list={[[9, cy - 3.6, 7, 3], [9, cy + 0.6, 5, 3], [16.6, cy - 3.6, 2.8, 7.2], [15, cy + 1.6, 1.2, 2]]} />
    default:
      return null
  }
}

export default function UnitPlan({ unit, depth, itemLength, className = '' }) {
  const shown = depth ?? unit.depths.at(-1)
  const w = unit.width
  const y = (14 - w) / 2
  const cy = 7
  const doorInset = w > 8 ? 1 : 0.6
  const contentDepth = depth ?? unit.depths[0]

  return (
    <svg viewBox="-1 -1 82 20" className={`block w-full ${className}`} aria-hidden="true">
      {unit.open ? (
        <path d={`M0 ${y}H${shown}M0 ${y + w}H${shown}`} stroke="#16191b" strokeWidth=".5" strokeDasharray="2 1.4" fill="none" />
      ) : (
        <>
          <rect x="0" y={y} width={shown} height={w} fill="#fff" stroke="#16191b" strokeWidth=".6" className="transition-all duration-300" />
          {!depth &&
            unit.depths
              .slice(0, -1)
              .map((d) => <path key={d} d={`M${d} ${y}V${y + w}`} stroke="#16191b" strokeWidth=".35" strokeDasharray="1.2 1" />)}
          <path d={`M0 ${y + doorInset}V${y + w - doorInset}`} stroke="#1f4a3d" strokeWidth="1.6" />
        </>
      )}
      {itemLength ? (
        <rect x="1.4" y={cy - 3} width={itemLength} height="6" rx=".6" fill="#cb2229" />
      ) : (
        <Contents type={unit.contents} depth={contentDepth} cy={cy} />
      )}
      {Array.from({ length: 9 }, (_, i) => (
        <path key={i} d={`M${i * 10} 16.4v1.8`} stroke="#8f8f88" strokeWidth=".3" />
      ))}
      <path d="M0 17.3H80" stroke="#8f8f88" strokeWidth=".2" />
    </svg>
  )
}
