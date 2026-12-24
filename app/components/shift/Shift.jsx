import { useRef } from 'react'
import { MODELS, modelName } from '../../../shared/gears'
import { BOTTOM, COLUMNS, GEARS, NEUTRAL, SLOTS, TOP } from './slots'
import './Shift.css'

/** @import { PointerEvent } from 'react' */
/** @import { ForwardGear, Gear } from '../../../shared/gears' */
/** @import { Point } from './slots' */

const [left, middle, right] = COLUMNS
const SLOT_PATH = `M${left} ${TOP}V${BOTTOM}M${middle} ${TOP}V${BOTTOM}M${left} ${NEUTRAL}H${right}V${BOTTOM}`
/** @type {[number, number][]} */
const SCREWS = [
  [20, 20],
  [268, 20],
  [20, 296],
  [268, 296],
]
// The knob stands above the plate, so it is drawn a little up from its slot.
const LIFT = 20

/**
 * The gate and its stick.
 *
 * @param {{
 *   at: Point
 *   engaged?: ForwardGear
 *   isDisabled: boolean
 *   isHeld: boolean
 *   onGrab: () => boolean
 *   onDrag: (to: Point) => void
 *   onRelease: () => void
 *   onPick: (gear: Gear) => void
 * }} props
 */
export function Shift({ at, engaged, isDisabled, isHeld, onGrab, onDrag, onRelease, onPick }) {
  const plate = useRef(/** @type {SVGSVGElement | null} */ (null))
  const grip = useRef(/** @type {Point | undefined} */ (undefined))

  /** @param {PointerEvent} event */
  const pointer = event => {
    const box = /** @type {SVGSVGElement} */ (plate.current).getBoundingClientRect()
    const scale = 288 / box.width
    return { x: (event.clientX - box.left) * scale, y: (event.clientY - box.top) * scale }
  }
  /** @param {PointerEvent<SVGGElement>} event */
  const grab = event => {
    if (event.button !== 0 || !onGrab()) return
    event.currentTarget.setPointerCapture(event.pointerId)
    const p = pointer(event)
    grip.current = { x: p.x - at.x, y: p.y - at.y }
  }
  /** @param {PointerEvent} event */
  const drag = event => {
    if (!grip.current) return
    const p = pointer(event)
    onDrag({ x: p.x - grip.current.x, y: p.y - grip.current.y })
  }
  const release = () => {
    if (!grip.current) return
    grip.current = undefined
    onRelease()
  }

  const knob = { x: at.x + (at.x - middle) * 0.05, y: at.y - LIFT }
  return (
    <div className="gate">
      <svg ref={plate} viewBox="0 0 288 316" aria-hidden="true">
        <defs>
          <linearGradient id="metal" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#dfe1de" />
            <stop offset=".45" stopColor="#b9bdb9" />
            <stop offset=".6" stopColor="#d3d6d2" />
            <stop offset="1" stopColor="#9da29e" />
          </linearGradient>
          <linearGradient id="shaft">
            <stop offset="0" stopColor="#5d6461" />
            <stop offset=".4" stopColor="#f3f5f2" />
            <stop offset="1" stopColor="#4b514e" />
          </linearGradient>
          <radialGradient id="walnut" cx=".36" cy=".28" r=".8">
            <stop offset="0" stopColor="#c58450" />
            <stop offset=".45" stopColor="#7d4320" />
            <stop offset="1" stopColor="#32170a" />
          </radialGradient>
        </defs>
        <rect className="plate" x="4" y="4" width="280" height="308" rx="16" fill="url(#metal)" />
        {SCREWS.map(([x, y]) => (
          <g key={`${x},${y}`} className="screw">
            <circle cx={x} cy={y} r="6" />
            <path d={`M${x - 3.5} ${y - 2}l7 4`} />
          </g>
        ))}
        <path className="slot-lip" d={SLOT_PATH} />
        <path className="slot" d={SLOT_PATH} />
        {GEARS.map(gear => {
          const { x, y } = SLOTS[gear]
          const top = y === TOP ? 28 : 268
          return (
            <g key={gear} className={gear === 'R' ? 'legend reverse' : 'legend'}>
              <text className="gear" x={x} y={top + 4}>
                {gear}
              </text>
              <text className="name" x={x} y={top + 21}>
                {gear === 'R' ? 'Reverse' : MODELS[gear].name}
              </text>
            </g>
          )
        })}
        <g
          className={isHeld ? 'stick held' : isDisabled ? 'stick loose' : 'stick'}
          onPointerDown={grab}
          onPointerMove={drag}
          onPointerUp={release}
          onPointerCancel={release}
        >
          <ellipse className="shade" cx={at.x + 7} cy={at.y + 8} rx="24" ry="16" />
          <path
            d={`M${at.x - 6} ${at.y}L${knob.x - 5} ${knob.y}H${knob.x + 5}L${at.x + 6} ${at.y}Z`}
            fill="url(#shaft)"
          />
          <circle cx={knob.x} cy={knob.y} r="25" fill="url(#walnut)" />
          <circle className="cap" cx={knob.x} cy={knob.y} r="11" />
          <path
            className="engraving"
            d={`M${knob.x - 5} ${knob.y - 5}v10m5-10v10m-5-5h10v5`}
          />
        </g>
      </svg>
      <div className="picks" role="group" aria-label="Gears">
        {GEARS.map(gear => (
          <button
            key={gear}
            type="button"
            aria-label={gear === 'R' ? 'Reverse' : `Gear ${gear}, ${modelName(gear)}`}
            aria-pressed={gear === engaged}
            disabled={isDisabled}
            style={{
              left: `${((SLOTS[gear].x - 36) / 288) * 100}%`,
              top: `${((SLOTS[gear].y === TOP ? 8 : 252) / 316) * 100}%`,
            }}
            onClick={() => onPick(gear)}
          />
        ))}
      </div>
    </div>
  )
}
