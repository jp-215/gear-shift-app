import { lapOf, standings } from '../../sim/race'
import { TRACK } from '../../sim/track'
import './Track.css'

/** @import { Race } from '../../sim/race' */

const SCALE = 0.75
// Fits the circuit's drawing into the box, with a little room round it.
const OFFSET = { x: 6 - 14 * SCALE, y: 2 - 8 * SCALE }
const OUTLINE = `M${TRACK.points.map(p => `${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join('L')}Z`
const RIVALS = ['#f2f2f2', '#9aa2a7', '#c4cad0', '#7c848a', '#dfe3e6']

/**
 * The circuit from above, with every car on it, and the player's place and lap.
 *
 * @param {{ race: Race }} props
 */
export function Track({ race }) {
  const player = race.cars.find(car => car.isPlayer)
  const place = player ? standings(race).indexOf(player) + 1 : 0
  const lap = player ? lapOf(player, race, TRACK.length) : 1
  const isDone = player?.finishedAt !== undefined
  return (
    <section className="map" aria-label="Circuit">
      <p className="title">Monza (approx.)</p>
      <svg viewBox="0 0 190 66" aria-hidden="true">
        <g transform={`translate(${OFFSET.x} ${OFFSET.y}) scale(${SCALE})`}>
          <path className="outline" d={OUTLINE} />
          {race.cars.map((car, i) => {
            const { x, y } = TRACK.at(car.metres)
            return car.isPlayer ? (
              <circle key={car.id} className="car you" cx={x} cy={y} r={7} />
            ) : (
              <circle
                key={car.id}
                className="car"
                style={{ fill: RIVALS[i % RIVALS.length] }}
                cx={x}
                cy={y}
                r={4.5}
              />
            )
          })}
        </g>
      </svg>
      <p className="hud">
        P{place} · Lap {lap}/{race.laps}
        {isDone ? ' · Finished' : ''}
      </p>
    </section>
  )
}
