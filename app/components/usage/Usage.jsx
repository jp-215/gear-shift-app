import { gearOf, modelName } from '../../../shared/gears'
import './Usage.css'

/** @import { ModelTokens } from '../../../shared/link' */

/** @param {string} model */
function label(model) {
  const gear = gearOf(model)
  return gear ? modelName(gear) : model
}

/** @param {number} count */
const format = count => count.toLocaleString('en-US')

/**
 * The tokens the session has used so far, for each model in order of first use.
 *
 * @param {{ usage?: ModelTokens[] }} props
 */
export function Usage({ usage }) {
  return (
    <section className="usage solid" aria-label="Token usage">
      <h2>Token usage</h2>
      {usage?.length ? (
        <table>
          <thead>
            <tr>
              <th scope="col">Model</th>
              <th scope="col">Input</th>
              <th scope="col">Output</th>
              <th scope="col">Total</th>
            </tr>
          </thead>
          <tbody>
            {usage.map(({ model, input, output, total }) => (
              <tr key={model}>
                <th scope="row" title={model}>
                  {label(model)}
                </th>
                <td>{format(input)}</td>
                <td>{format(output)}</td>
                <td>{format(total)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <p>No tokens used yet</p>
      )}
    </section>
  )
}
