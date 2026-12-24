import { useRef } from 'react'
import { MODELS, modelName } from '../../../shared/gears'
import { GEARS, SLOTS } from './slots'
import './Shift.css'

/** @import { PointerEvent } from 'react' */
/** @import { Gear } from '../../../shared/gears' */
/** @import { Point } from './slots' */

// The slots seen in perspective: wider apart towards the front of the plate.
const SLOT_PATH =
  'M101 300L119 300L98 440L75 440ZM181 300L199 300L201 440L179 440ZM261 300L279 300L305 440L282 440ZM99 362L281 362L283 378L97 378Z'
/** @type {[number, number, number][]} */
const SCREWS = [
  [94, 254, 5],
  [286, 254, 5],
  [30, 483, 7],
  [350, 483, 7],
]
/** @type {Record<Gear, { x: number, y: number }>} */
const LEGENDS = {
  '1': { x: 111, y: 272 },
  '2': { x: 83, y: 470 },
  // Beside its slot, where the lever in 4th does not cover it.
  '3': { x: 216, y: 272 },
  '4': { x: 190, y: 470 },
  M: { x: 269, y: 272 },
  R: { x: 297, y: 470 },
}
const KNOB = 52
// What a full throw of the stick is, in pixels of pointer travel.
const THROW = { x: 110, y: 62 }
// How large it is drawn; `.shift` in Shift.css has the same number.
const SCALE = 0.68

/** @param {Gear} gear */
const nameOf = gear => (gear === 'M' ? 'Remix' : gear === 'R' ? 'Reverse' : MODELS[gear].name)
/** @param {Gear} gear */
const labelOf = gear =>
  gear === 'M' || gear === 'R' ? nameOf(gear) : `Gear ${gear}, ${modelName(gear)}`

/**
 * The gate and its lever.
 *
 * @param {{
 *   at: Point
 *   engaged?: Gear
 *   isDisabled: boolean
 *   isHeld: boolean
 *   onGrab: () => boolean
 *   onDrag: (to: Point) => void
 *   onRelease: () => void
 *   onPick: (gear: Gear) => void
 * }} props
 */
export function Shift({ at, engaged, isDisabled, isHeld, onGrab, onDrag, onRelease, onPick }) {
  const grip = useRef(/** @type {(Point & { from: Point }) | undefined} */ (undefined))

  /** @param {PointerEvent} event */
  const grab = event => {
    if (event.button !== 0 || !onGrab()) return
    event.currentTarget.setPointerCapture(event.pointerId)
    grip.current = { x: event.clientX, y: event.clientY, from: at }
  }
  /** @param {PointerEvent} event */
  const drag = event => {
    if (!grip.current) return
    const { x, y, from } = grip.current
    onDrag({
      x: from.x + (event.clientX - x) / (THROW.x * SCALE),
      y: from.y + (event.clientY - y) / (THROW.y * SCALE),
    })
  }
  const release = () => {
    if (!grip.current) return
    grip.current = undefined
    onRelease()
  }

  const foot = { x: 190 + 92 * at.x * (1 + 0.13 * at.y), y: 370 + 70 * at.y }
  const knob = { x: 190 + 110 * at.x, y: 105 + 42 * at.y }
  const lever = `M${knob.x - 6} ${knob.y + 40}H${knob.x + 6}L${foot.x + 8} ${foot.y}Q${foot.x} ${foot.y + 7} ${foot.x - 8} ${foot.y}Z`

  return (
    <div className="shift">
      <svg viewBox="0 0 380 580" aria-hidden="true">
        <defs>
          <linearGradient id="plate" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#f4f5f6" />
            <stop offset=".32" stopColor="#c3c8cc" />
            <stop offset=".5" stopColor="#eceeef" />
            <stop offset=".72" stopColor="#b4babe" />
            <stop offset="1" stopColor="#dde0e2" />
          </linearGradient>
          <linearGradient id="lip" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#4a5055" />
            <stop offset=".18" stopColor="#24282b" />
            <stop offset="1" stopColor="#121415" />
          </linearGradient>
          <linearGradient id="chrome">
            <stop offset="0" stopColor="#4d5358" />
            <stop offset=".22" stopColor="#c9ced2" />
            <stop offset=".38" stopColor="#ffffff" />
            <stop offset=".56" stopColor="#8b9297" />
            <stop offset=".74" stopColor="#2f3437" />
            <stop offset="1" stopColor="#a5abb0" />
          </linearGradient>
          <radialGradient id="ball" cx=".36" cy=".26" r=".85">
            <stop offset="0" stopColor="#6a7176" />
            <stop offset=".22" stopColor="#2d3134" />
            <stop offset=".62" stopColor="#0d0f10" />
            <stop offset=".92" stopColor="#050606" />
            <stop offset="1" stopColor="#3a4044" />
          </radialGradient>
          <filter id="soft" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="7" />
          </filter>
          <filter id="tight" x="-60%" y="-60%" width="220%" height="220%">
            <feGaussianBlur stdDeviation="3.5" />
          </filter>
        </defs>
        <ellipse className="shadow" cx="190" cy="556" rx="174" ry="13" filter="url(#soft)" />
        <g className="solid">
          <path
            d="M10 482Q8 500 26 500H354Q372 500 370 482L372 536Q372 558 350 558H30Q8 558 8 536Z"
            fill="url(#lip)"
          />
          <path
            className="plate"
            d="M96 241H284Q300 241 304 256L369 480Q374 500 354 500H26Q6 500 11 480L76 256Q80 241 96 241Z"
            fill="url(#plate)"
          />
          {SCREWS.map(([x, y, r]) => (
            <ellipse key={`${x},${y}`} className="screw" cx={x} cy={y} rx={r} ry={r * 0.72} />
          ))}
          <path className="slot-edge" d={SLOT_PATH} />
          <path className="slot-wall" d={SLOT_PATH} />
          <path className="slot" d={SLOT_PATH} />
        </g>
        {GEARS.map(gear => {
          const { x, y } = LEGENDS[gear]
          return (
            <g key={gear} className={`legend legend-${gear}`}>
              {gear === 'M' ? (
                <image href="./artifacts/claude.svg" x={x - 10} y={y - 18} width="20" height="20" />
              ) : (
                <text className="number" x={x} y={y}>
                  {gear}
                </text>
              )}
              <text className="name" x={x} y={y + 16}>
                {nameOf(gear)}
              </text>
            </g>
          )
        })}
        <path
          className="lever-shadow"
          d={`M${foot.x + 4} ${foot.y + 4}l40 26`}
          filter="url(#tight)"
        />
        <path d={lever} fill="url(#chrome)" />
        <g transform={`translate(${knob.x} ${knob.y})`}>
          <path d="M-15 40H15L10 66H-10Z" fill="url(#chrome)" />
          <circle r={KNOB} fill="url(#ball)" />
          <ellipse className="shine" cx="-17" cy="-31" rx="17" ry="8" transform="rotate(-28 -17 -31)" />
          <ellipse className={engaged === 'M' ? 'cap remix' : 'cap'} cx="3" cy="-3" rx="29" ry="26" />
          {engaged === 'M' ? (
            <image href="./artifacts/claude.svg" x="-18" y="-24" width="42" height="42" />
          ) : (
            <path className="engraving" d="M-10-14V8M3-14V8M16-14V8M-10-3H16" />
          )}
        </g>
      </svg>
      <div className="picks" role="group" aria-label="Gears">
        {GEARS.map(gear => {
          const { x, y } = SLOTS[gear]
          return (
            <button
              key={gear}
              type="button"
              className="solid"
              aria-label={labelOf(gear)}
              aria-pressed={gear === engaged}
              disabled={isDisabled}
              style={{ left: 152 + x * (y < 0 ? 79 : 106), top: y < 0 ? 252 : 384 }}
              onClick={() => onPick(gear)}
            />
          )
        })}
      </div>
      <div
        className={isHeld ? 'knob solid held' : isDisabled ? 'knob solid loose' : 'knob solid'}
        style={{ left: knob.x - KNOB, top: knob.y - KNOB }}
        onPointerDown={grab}
        onPointerMove={drag}
        onPointerUp={release}
        onPointerCancel={release}
      />
    </div>
  )
}
