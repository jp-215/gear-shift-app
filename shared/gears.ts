export type ForwardGear = '1' | '2' | '3' | '4'
/** M is Remix, which adds the sub team and leaves the model alone. */
export type Gear = ForwardGear | 'M' | 'R'

export const MODELS: Record<ForwardGear, { name: string; version: string }> = {
  '1': { name: 'Haiku', version: '5.5' },
  '2': { name: 'Sonnet', version: '5.6' },
  '3': { name: 'Opus', version: '5.6' },
  '4': { name: 'Fable', version: '5.2' },
}

export const FORWARD = Object.keys(MODELS) as ForwardGear[]

export const modelName = (gear: ForwardGear) => `${MODELS[gear].name} ${MODELS[gear].version}`

/** The gear for a model id such as `claude-opus-5-6`; none for another version. */
export const gearOf = (model: string | undefined) =>
  FORWARD.find(gear => {
    const { name, version } = MODELS[gear]
    return model?.includes(`${name.toLowerCase()}-${version.replace('.', '-')}`)
  })
