import type { BeatLevel, Level, TimelineEvent } from './timeline'

export const CLICK_SOUNDS = ['Woodblock', 'Beep', 'Tick'] as const
export type ClickSound = (typeof CLICK_SOUNDS)[number]
export type Sounds = Record<ClickSound | 'R' | 'L', AudioBuffer>

// An accented click and an accented hand together stay at or below full scale.
const CLICK_GAIN: Record<BeatLevel, number> = { accent: 0.45, normal: 0.25, muted: 0 }
const HAND_GAIN: Record<Level, number> = { accent: 0.55, normal: 0.32, ghost: 0.1 }

/** A short decaying tone that starts at full level, so its attack is exact. */
function tone(context: BaseAudioContext, frequencies: number[], seconds: number): AudioBuffer {
  const rate = context.sampleRate
  const buffer = context.createBuffer(1, Math.round(rate * seconds), rate)
  const data = buffer.getChannelData(0)
  for (let i = 0; i < data.length; i++) {
    const t = i / rate
    const wave = frequencies.reduce((sum, f) => sum + Math.cos(2 * Math.PI * f * t), 0) / frequencies.length
    data[i] = wave * Math.exp((-6 * t) / seconds) * (1 - i / data.length)
  }
  return buffer
}

export function createSounds(context: BaseAudioContext): Sounds {
  return {
    Woodblock: tone(context, [1150, 1870], 0.04),
    Beep: tone(context, [1000], 0.045),
    Tick: tone(context, [2600, 4100, 5900], 0.015),
    R: tone(context, [620], 0.045),
    L: tone(context, [390], 0.045),
  }
}

/** Books one sound and returns a function that cancels it. */
export function bookSound(
  context: BaseAudioContext,
  output: AudioNode,
  sounds: Sounds,
  clickSound: ClickSound,
  event: Exclude<TimelineEvent, { kind: 'end' }>,
  time: number,
): () => void {
  const source = context.createBufferSource()
  const gain = context.createGain()
  source.buffer = sounds[event.kind === 'click' ? clickSound : event.hand]
  gain.gain.value = event.kind === 'click' ? CLICK_GAIN[event.level] : HAND_GAIN[event.level]
  source.connect(gain).connect(output)
  source.onended = () => gain.disconnect()
  source.start(time)
  return () => {
    source.stop()
    gain.disconnect()
  }
}
