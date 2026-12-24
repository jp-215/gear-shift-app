import { useRace } from '../../hooks/useRace'
import { litLights, powerOf } from '../../sim/race'
import { Track } from '../track/Track'
import './Cockpit.css'

/** @import { ReactNode } from 'react' */
/** @import { ForwardGear, Gear } from '../../../shared/gears' */

const LIGHTS = 10
const PEDALS = /** @type {const} */ ([
  ['push', 'Push'],
  ['brake', 'Brake'],
])

/**
 * How fast the road rolls. A full repeat of the stripes takes longer the slower the car goes.
 *
 * @param {number} speed in m/s
 * @param {number} repeat the length of one repeat, in pixels
 */
const roll = (speed, repeat) => ({
  animationDuration: `${Math.max(0.12, repeat / (speed * 0.8 + 1))}s`,
  animationPlayState: speed > 0.5 ? 'running' : 'paused',
})

/**
 * The driver's view behind the controls: the road, the steering wheel and the circuit map.
 * The race runs here, a frame at a time, and the pedals drive the player's car.
 *
 * @param {{ gear?: Gear, model?: ForwardGear, onHide?: () => void, children: ReactNode }} props
 */
export function Cockpit({ gear, model, onHide, children }) {
  const { race, held, press } = useRace(model)
  const speed = race.cars.find(car => car.isPlayer)?.speed ?? 0
  const kmh = Math.round(speed * 3.6)
  const lit = litLights(speed)
  return (
    <main className="cockpit solid">
      <svg className="scene" viewBox="0 0 760 536" aria-hidden="true">
        <defs>
          <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#0b1220" />
            <stop offset="1" stopColor="#2a3a52" />
          </linearGradient>
          <linearGradient id="tarmac" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#2c3036" />
            <stop offset="1" stopColor="#1a1c20" />
          </linearGradient>
        </defs>
        <rect width="760" height="160" fill="url(#sky)" />
        <rect y="160" width="760" height="130" fill="#1d3a26" />
        <g className="trees">
          <circle cx="24" cy="148" r="22" />
          <circle cx="62" cy="152" r="17" />
          <circle cx="726" cy="148" r="24" />
        </g>
        <path className="stand" d="M84 112H194V160H84ZM508 112H700V160H508Z" />
        <path className="stand-roof" d="M84 112H194V119H84Z" />
        <path className="stand-roof far" d="M508 112H700V119H508Z" />
        <path className="verge" d="M203 160H257L520 290H-60Z" />
        <path d="M216 160H244L470 290H-10Z" fill="url(#tarmac)" />
        <path className="kerb" d="M216 160L-10 290M244 160L470 290" />
        <path className="stripes stripes-left" style={roll(speed, 40)} d="M216 160L-10 290" />
        <path className="stripes stripes-right" style={roll(speed, 40)} d="M244 160L470 290" />
        <path className="centre-line" style={roll(speed, 44)} d="M230 160V290" />

        <rect y="284" width="760" height="252" fill="#0c0d0f" />
        <rect y="282" width="760" height="3" fill="#2b2f34" />
        <g className="lights">
          {Array.from({ length: LIGHTS }, (_, i) => (
            <circle key={i} className={i < lit ? 'lit' : undefined} cx={131 + i * 22} cy="296" r="6" />
          ))}
        </g>
        <g className="wheel" transform="translate(230 392) scale(.84)">
          <path className="spokes" d="M-80 0H80M0 0V80" />
          <circle className="rim" r="90" />
          <circle className="rim-edge" r="102" />
          <circle className="rim-edge" r="78" />
          <circle className="hub" r="36" />
          <text className="gear" y="13">
            {gear ?? 'N'}
          </text>
          <text className="speed" y="62">
            {kmh} km/h
          </text>
        </g>
      </svg>

      <Track race={race} />

      <div className="pedals solid">
        {PEDALS.map(([name, label]) => (
          <button
            key={name}
            type="button"
            aria-label={label}
            aria-pressed={held[name]}
            onPointerDown={() => press(name, true)}
            onPointerUp={() => press(name, false)}
            onPointerLeave={() => press(name, false)}
            onPointerCancel={() => press(name, false)}
          >
            {label}
          </button>
        ))}
      </div>
      {onHide && (
        <button type="button" className="expand solid" onClick={onHide}>
          Hide simulation
        </button>
      )}
      {children}
    </main>
  )
}
