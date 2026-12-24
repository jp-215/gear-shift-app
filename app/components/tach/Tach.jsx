import { modelName } from '../../../shared/gears'
import './Tach.css'

/** @import { ForwardGear } from '../../../shared/gears' */

const CENTER = { x: 144, y: 118 }
/** @param {number} level */
const degrees = level => -80 + level * 32

/**
 * @param {number} level
 * @param {number} radius
 */
function onArc(level, radius) {
  const angle = ((degrees(level) - 90) * Math.PI) / 180
  return { x: CENTER.x + radius * Math.cos(angle), y: CENTER.y + radius * Math.sin(angle) }
}

/**
 * The dial: the needle rests at the model's gear and drops while shifting.
 *
 * @param {{ gear?: ForwardGear, model?: string, isShifting: boolean }} props
 */
export function Tach({ gear, model, isShifting }) {
  const name = gear ? modelName(gear) : (model ?? 'No engine')
  const level = isShifting ? 0.3 : model ? Number(gear ?? 0.6) : 0
  const from = onArc(4.4, 98)
  const to = onArc(5, 98)
  return (
    <section className="tach" aria-label={model ? `Current model: ${name}` : 'No engine'}>
      <svg viewBox="0 0 288 172" aria-hidden="true">
        <path className="redline" d={`M${from.x} ${from.y}A98 98 0 0 1 ${to.x} ${to.y}`} />
        {Array.from({ length: 26 }, (_, i) => {
          const isMajor = i % 5 === 0
          const a = onArc(i / 5, 102)
          const b = onArc(i / 5, isMajor ? 88 : 95)
          return (
            <line key={i} className={isMajor ? 'tick major' : 'tick'} x1={a.x} y1={a.y} x2={b.x} y2={b.y} />
          )
        })}
        {[0, 1, 2, 3, 4, 5].map(level => {
          const p = onArc(level, 75)
          return (
            <text key={level} className="number" x={p.x} y={p.y + 5}>
              {level}
            </text>
          )
        })}
        <g className="needle" style={{ transform: `rotate(${degrees(level)}deg)` }}>
          <path d="M141.5 124L143.3 58h1.4L146.5 124Z" />
        </g>
        <circle className="hub" cx={CENTER.x} cy={CENTER.y} r="9" />
        <text className={gear || !model ? 'model' : 'model other'} x="144" y="160">
          {name}
        </text>
      </svg>
    </section>
  )
}
