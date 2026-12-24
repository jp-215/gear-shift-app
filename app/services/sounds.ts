let context: AudioContext | undefined

function audio() {
  context ??= new AudioContext()
  void context.resume()
  return context
}

function envelope(peak: number, seconds: number) {
  const ctx = audio()
  const gain = ctx.createGain()
  gain.gain.setValueAtTime(peak, ctx.currentTime)
  gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + seconds)
  gain.connect(ctx.destination)
  return gain
}

function noise(seconds: number, frequency: number, peak: number) {
  const ctx = audio()
  const buffer = ctx.createBuffer(1, ctx.sampleRate * seconds, ctx.sampleRate)
  const data = buffer.getChannelData(0)
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
  const source = ctx.createBufferSource()
  source.buffer = buffer
  const filter = ctx.createBiquadFilter()
  filter.type = 'bandpass'
  filter.frequency.value = frequency
  source.connect(filter).connect(envelope(peak, seconds))
  source.start()
}

function tone(type: OscillatorType, from: number, to: number, seconds: number, peak: number) {
  const ctx = audio()
  const osc = ctx.createOscillator()
  osc.type = type
  osc.frequency.setValueAtTime(from, ctx.currentTime)
  osc.frequency.exponentialRampToValueAtTime(to, ctx.currentTime + seconds)
  const filter = ctx.createBiquadFilter()
  filter.type = 'lowpass'
  filter.frequency.value = 700
  osc.connect(filter).connect(envelope(peak, seconds))
  osc.start()
  osc.stop(ctx.currentTime + seconds)
}

export const sounds = {
  clunk() {
    tone('sine', 150, 50, 0.12, 0.5)
    noise(0.05, 2400, 0.35)
  },
  rev(level: number) {
    tone('sawtooth', 60 + level * 14, 38, 0.7, 0.16)
    tone('square', 90 + level * 21, 57, 0.6, 0.06)
  },
  grind() {
    for (let i = 0; i < 7; i++) {
      setTimeout(() => noise(0.05, 1300 + (i % 2) * 700, 0.4), i * 45)
    }
  },
}
