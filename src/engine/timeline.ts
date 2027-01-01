/** Every subdivision and every eighth note lands on a whole tick. */
export const TICKS_PER_QUARTER = 24

export type Hand = 'R' | 'L'
export type Level = 'accent' | 'normal' | 'ghost'
export type BeatLevel = 'accent' | 'normal' | 'muted'

export interface Note {
  hand: Hand
  level: Level
}

/** Raises the tempo by `step` every `bars` bars, up to `target`. */
export interface Trainer {
  start: number
  target: number
  step: number
  bars: number
}

export interface Gap {
  sounding: number
  silent: number
}

export interface Setup {
  /** Ticks between clicks: 24 in x/4, 12 in x/8. */
  beatTicks: number
  /** One entry per beat in the bar. */
  beats: BeatLevel[]
  /** Ticks between pattern notes. */
  noteTicks: number
  /** Empty for a plain metronome. */
  pattern: Note[]
  countInBars: number
  /** Not used while a trainer sets the tempo. */
  bpm: number
  trainer: Trainer | null
  gap: Gap | null
  /** Ends after this many bars. Null plays until stopped. */
  bars: number | null
  /** The bar that tick 0 starts, above 0 when a paused session resumes. */
  firstBar: number
  /** Position in a session. */
  block: number
}

/** Muted beats and silent bars are still events, so the screen can follow them. They make no sound. */
export type TimelineEvent = (
  | { kind: 'click'; tick: number; beat: number; level: BeatLevel }
  | { kind: 'hand'; tick: number; index: number; hand: Hand; level: Level }
  | { kind: 'end'; tick: number }
) & { silent?: true }

export function barTicks(setup: Setup): number {
  return setup.beats.length * setup.beatTicks
}

export function countInTicks(setup: Setup): number {
  return setup.countInBars * barTicks(setup)
}

export function barAt(tick: number, setup: Setup): number {
  return setup.firstBar + Math.floor(tick / barTicks(setup))
}

export function bpmAt(bar: number, { bpm, trainer }: Setup): number {
  if (!trainer) return bpm
  return Math.min(trainer.target, trainer.start + Math.floor(bar / trainer.bars) * trainer.step)
}

/** The tempo of the last step played in full, or null before the first one ends. */
export function fullStepBpm(barsPlayed: number, setup: Setup): number | null {
  const bars = setup.trainer?.bars
  if (!bars || barsPlayed < bars) return null
  return bpmAt(Math.floor(barsPlayed / bars) * bars - 1, setup)
}

export function isSilent(bar: number, gap: Gap | null): boolean {
  return gap !== null && bar % (gap.sounding + gap.silent) >= gap.sounding
}

/** Ticks below zero are the count-in: clicks only, and never muted. */
export function eventsAt(tick: number, setup: Setup): TimelineEvent[] {
  const events: TimelineEvent[] = []
  const silent = tick >= 0 && isSilent(barAt(tick, setup), setup.gap) ? { silent: true as const } : {}
  if (tick % setup.beatTicks === 0) {
    const count = setup.beats.length
    const beat = (((tick / setup.beatTicks) % count) + count) % count
    const level = setup.beats[beat]!
    events.push({ kind: 'click', tick, beat, level: tick < 0 && level === 'muted' ? 'normal' : level, ...silent })
  }
  if (tick >= 0 && setup.pattern.length > 0 && tick % setup.noteTicks === 0) {
    const played = (tick + setup.firstBar * barTicks(setup)) / setup.noteTicks
    const index = played % setup.pattern.length
    events.push({ kind: 'hand', tick, index, ...setup.pattern[index]!, ...silent })
  }
  return events
}

/** The notes shown together: one beat, or a few beats when a beat has only one or two notes. */
export interface Phrase {
  start: number
  ticks: number
  notes: Note[]
  /** Notes in a full phrase. The last one in a bar can be shorter. */
  columns: number
}

/** The phrase being played at a tick from 0. Phrases start again on every bar line. */
export function phraseAt(tick: number, setup: Setup): Phrase {
  const bar = barTicks(setup)
  const perBeat = setup.beatTicks / setup.noteTicks
  const beats = perBeat >= 3 ? 1 : setup.beatTicks < TICKS_PER_QUARTER ? 3 : 4 / perBeat
  const full = Math.min(beats * setup.beatTicks, bar)
  const inBar = tick % bar
  const start = tick - (inBar % full)
  const ticks = Math.min(full, bar - (start % bar))
  const first = (start + setup.firstBar * bar) / setup.noteTicks
  const count = setup.pattern.length && ticks / setup.noteTicks
  const notes = Array.from({ length: count }, (_, i) => setup.pattern[(first + i) % setup.pattern.length]!)
  return { start, ticks, notes, columns: full / setup.noteTicks }
}

export function secondsPerTick(bpm: number): number {
  return 60 / (bpm * TICKS_PER_QUARTER)
}

/** How long the bars before this one take, without the count-in. */
export function secondsBefore(bar: number, setup: Setup): number {
  let seconds = 0
  for (let i = 0; i < bar; i++) seconds += barTicks(setup) * secondsPerTick(bpmAt(i, setup))
  return seconds
}

/** Whole bars needed to fill the time: the bar that is playing when time runs out is finished. */
export function barsFor(seconds: number, setup: Setup): number {
  let bars = 0
  for (let left = seconds; left > 1e-6; bars++) left -= barTicks(setup) * secondsPerTick(bpmAt(bars, setup))
  return bars
}
