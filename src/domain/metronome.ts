import type { ClickSound } from '../engine/sounds'
import { TICKS_PER_QUARTER, type BeatLevel, type Gap, type Setup, type Trainer } from '../engine/timeline'
import type { Pattern } from './patterns'

export const SIGNATURES = ['2/4', '3/4', '4/4', '5/4', '6/8', '7/8', '9/8', '12/8'] as const
export type Signature = (typeof SIGNATURES)[number]

const NOTES_PER_QUARTER = { '1/4': 1, '1/8': 2, '1/16': 4, '1/32': 8, Triplet: 3, Sextuplet: 6 } as const
export type Subdivision = keyof typeof NOTES_PER_QUARTER

export const MIN_BPM = 30
export const MAX_BPM = 260

export interface Settings {
  bpm: number
  signature: Signature
  subdivision: Subdivision
  beats: BeatLevel[]
  /** Null for a plain metronome. */
  patternId: string | null
  countInBars: number
  clickSound: ClickSound
  clickOn: boolean
  handsOn: boolean
  /** 0 to 100. */
  clickVolume: number
  handVolume: number
  trainerOn: boolean
  trainer: Trainer
  gapOn: boolean
  gap: Gap
  /** Keep the moving L/R lights in silent bars. */
  cueInSilentBars: boolean
  /** When the last backup was exported, in milliseconds. */
  lastBackup: number | null
}

export const DEFAULT_SETTINGS: Settings = {
  bpm: 80,
  signature: '4/4',
  subdivision: '1/16',
  beats: defaultBeats('4/4'),
  patternId: 'single-paradiddle',
  countInBars: 1,
  clickSound: 'Woodblock',
  clickOn: true,
  handsOn: true,
  clickVolume: 100,
  handVolume: 100,
  trainerOn: false,
  trainer: { start: 80, target: 120, step: 5, bars: 8 },
  gapOn: false,
  gap: { sounding: 3, silent: 1 },
  cueInSilentBars: false,
  lastBackup: null,
}

export function clampBpm(bpm: number): number {
  return Math.min(MAX_BPM, Math.max(MIN_BPM, Math.round(bpm)))
}

export function defaultBeats(signature: Signature): BeatLevel[] {
  return Array.from({ length: parseInt(signature) }, (_, i) => (i === 0 ? 'accent' : 'normal'))
}

export function nextBeatLevel(level: BeatLevel): BeatLevel {
  return level === 'accent' ? 'normal' : level === 'normal' ? 'muted' : 'accent'
}

export function subdivisionsFor(signature: Signature): Subdivision[] {
  return signature.endsWith('/8') ? ['1/8', '1/16', '1/32'] : ['1/4', '1/8', '1/16', '1/32', 'Triplet', 'Sextuplet']
}

export function allowed(subdivision: Subdivision, signature: Signature): Subdivision {
  return subdivisionsFor(signature).includes(subdivision) ? subdivision : '1/16'
}

export function withSignature(settings: Settings, signature: Signature): Settings {
  return {
    ...settings,
    signature,
    beats: defaultBeats(signature),
    subdivision: allowed(settings.subdivision, signature),
  }
}

export function withPattern(settings: Settings, pattern: Pattern | null): Settings {
  return {
    ...settings,
    patternId: pattern?.id ?? null,
    subdivision: pattern ? allowed(pattern.subdivision, settings.signature) : settings.subdivision,
  }
}

export function toSetup(settings: Settings, pattern: Pattern | null): Setup {
  return {
    beatTicks: settings.signature.endsWith('/8') ? TICKS_PER_QUARTER / 2 : TICKS_PER_QUARTER,
    beats: [...settings.beats],
    noteTicks: TICKS_PER_QUARTER / NOTES_PER_QUARTER[settings.subdivision],
    pattern: pattern?.groups.flat() ?? [],
    countInBars: settings.countInBars,
    bpm: settings.bpm,
    trainer: settings.trainerOn ? settings.trainer : null,
    gap: settings.gapOn ? settings.gap : null,
    bars: null,
    firstBar: 0,
    block: 0,
  }
}

/** The next step and the bars left before it, or null once the target is reached. */
export function trainerStatus(trainer: Trainer, bar: number): { next: number; barsLeft: number } | null {
  const current = trainer.start + Math.floor(bar / trainer.bars) * trainer.step
  if (current >= trainer.target) return null
  return { next: Math.min(trainer.target, current + trainer.step), barsLeft: trainer.bars - (bar % trainer.bars) }
}

/** Averages the last 5 taps. A pause of more than 3 seconds starts again. */
export class TapTempo {
  private taps: number[] = []

  tap(now: number): number | null {
    if (now - (this.taps.at(-1) ?? now) > 3000) this.taps = []
    this.taps = [...this.taps, now].slice(-5)
    if (this.taps.length < 2) return null
    return clampBpm((60_000 * (this.taps.length - 1)) / (now - this.taps[0]!))
  }
}
