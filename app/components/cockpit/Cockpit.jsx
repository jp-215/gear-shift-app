import './Cockpit.css'

/** @import { ReactNode } from 'react' */
/** @import { Gear } from '../../../shared/gears' */

const LIGHTS = 10

/** Two shift lights a gear, and all of them in Remix. @param {Gear | undefined} gear */
const litBy = gear => (gear === 'M' ? LIGHTS : Number(gear ?? 0) * 2)

/**
 * The driver's view behind the controls: the track, the circuit map and the steering wheel.
 *
 * @param {{ gear?: Gear, children: ReactNode }} props
 */
export function Cockpit({ gear, children }) {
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
        <path className="kerb stripes" d="M216 160L-10 290M244 160L470 290" />
        <path className="centre-line" d="M230 160V290" />

        {/* The Remix chat takes the map's place. */}
        {gear !== 'M' && (
          <g className="map" transform="translate(554 16)">
            <rect width="190" height="106" rx="12" />
            <text x="14" y="21">
              Monza (approx.)
            </text>
            <g transform="translate(11 32) scale(.65)">
              <path d="M14 70L62 68Q80 66 88 50L106 34L126 36L144 20L176 16L212 10Q236 8 244 30L250 62Q252 84 222 86L150 84L92 84Q40 84 14 70Z" />
              <circle cx="14" cy="70" r="8" />
            </g>
          </g>
        )}

        <rect y="284" width="760" height="252" fill="#0c0d0f" />
        <rect y="282" width="760" height="3" fill="#2b2f34" />
        <g className="lights">
          {Array.from({ length: LIGHTS }, (_, i) => (
            <circle key={i} className={i < litBy(gear) ? 'lit' : undefined} cx={131 + i * 22} cy="296" r="6" />
          ))}
        </g>
        <g className="wheel" transform="translate(230 392) scale(.84)">
          <path className="spokes" d="M-80 0H80M0 0V80" />
          <circle className="rim" r="90" />
          <circle className="rim-edge" r="102" />
          <circle className="rim-edge" r="78" />
          <circle className="hub" r="36" />
          <text y="13">{gear ?? 'N'}</text>
        </g>
      </svg>
      {children}
    </main>
  )
}
