import { CLICK_SOUNDS } from '../engine/sounds'
import { DEFAULT_SETTINGS, MAX_BPM, MIN_BPM, SIGNATURES, subdivisionsFor, type Settings } from './metronome'
import { MAX_NOTES, MIN_NOTES, type Pattern } from './patterns'
import type { LogEntry } from './progress'
import { MAX_MINUTES, type Block, type Session } from './sessions'

/** Everything the player owns. */
export interface Data {
  settings: Settings
  patterns: Pattern[]
  sessions: Session[]
  /** Newest first. */
  logs: LogEntry[]
}

export interface Backup extends Data {
  app: 'Paradido'
  version: 1
  exportedAt: number
}

export function createBackup(data: Data, now: number): Backup {
  return { app: 'Paradido', version: 1, exportedAt: now, ...data }
}

type Check = (value: unknown) => boolean

const text: Check = (value) => typeof value === 'string' && value.length > 0
const bool: Check = (value) => typeof value === 'boolean'
const oneOf = (options: readonly unknown[]): Check => (value) => options.includes(value)
const whole = (min: number, max: number): Check => (value) => Number.isInteger(value) && (value as number) >= min && (value as number) <= max
const positive: Check = (value) => Number.isFinite(value) && (value as number) >= 0
const orNull = (check: Check): Check => (value) => value === null || check(value)
const listOf = (check: Check, min = 0, max = Infinity): Check => (value) =>
  Array.isArray(value) && value.length >= min && value.length <= max && value.every(check)
const shape = <T>(checks: { [K in keyof Required<T>]: Check }): Check => (value) =>
  typeof value === 'object' && value !== null &&
  Object.entries<Check>(checks).every(([key, check]) => check((value as Record<string, unknown>)[key]))

const bpm = whole(MIN_BPM, MAX_BPM)
const subdivision = oneOf(subdivisionsFor('4/4'))
/** x/8 offers fewer subdivisions, and the engine relies on it. */
const validPair: Check = (value) => {
  const pair = value as Pick<Block, 'signature' | 'subdivision'>
  return subdivisionsFor(pair.signature).includes(pair.subdivision)
}
const note = shape<Pattern['groups'][0][0]>({ hand: oneOf(['R', 'L']), level: oneOf(['accent', 'normal', 'ghost']) })
const pattern: Check = (value) =>
  shape<Pattern>({ id: text, name: text, groups: listOf(listOf(note, 1), 1), subdivision })(value) &&
  whole(MIN_NOTES, MAX_NOTES)((value as Pattern).groups.flat().length)
const trainer: Check = (value) =>
  shape<Settings['trainer']>({ start: bpm, target: bpm, step: whole(1, 50), bars: whole(1, 32) })(value) &&
  (value as Settings['trainer']).target >= (value as Settings['trainer']).start
const gap = shape<Settings['gap']>({ sounding: whole(1, 8), silent: whole(1, 8) })
const block: Check = (value) =>
  shape<Block>({
    id: text, pattern, signature: oneOf(SIGNATURES), subdivision, minutes: whole(1, MAX_MINUTES), bpm,
    trainerOn: bool, trainer, gapOn: bool, gap,
  })(value) && validPair(value)
const session = shape<Session>({ id: text, name: text, blocks: listOf(block, 1) })
const log = shape<LogEntry>({
  id: text, date: positive, patternId: text, patternName: text, subdivision, bpm, clean: bool, seconds: positive,
})
const settings: Check = (value) =>
  shape<Settings>({
    bpm, signature: oneOf(SIGNATURES), subdivision, beats: listOf(oneOf(['accent', 'normal', 'muted'])),
    patternId: orNull(text), countInBars: whole(0, 2), clickSound: oneOf(CLICK_SOUNDS), clickOn: bool, handsOn: bool,
    clickVolume: whole(0, 100), handVolume: whole(0, 100), trainerOn: bool, trainer, gapOn: bool, gap,
    cueInSilentBars: bool, lastBackup: orNull(positive),
  })(value) && validPair(value) && (value as Settings).beats.length === parseInt((value as Settings).signature)

const uniqueIds = (items: { id: string }[]) => new Set(items.map((item) => item.id)).size === items.length

/** Checks the whole file. Returns null if anything is wrong, so a restore is all or nothing. */
export function parseBackup(json: string): Backup | null {
  let file: Backup
  try {
    file = JSON.parse(json)
  } catch {
    return null
  }
  const valid = shape<Backup>({
    // The app was called BeatMe before.
    app: oneOf(['Paradido', 'BeatMe']), version: oneOf([1]), exportedAt: positive,
    // Settings added after the backup was made get their defaults.
    settings: (value) => typeof value === 'object' && value !== null && settings({ ...DEFAULT_SETTINGS, ...value }),
    patterns: listOf(pattern), sessions: listOf(session), logs: listOf(log),
  })(file)
  if (!valid || ![file.patterns, file.sessions, file.logs].every(uniqueIds)) return null
  return { ...file, app: 'Paradido', settings: { ...DEFAULT_SETTINGS, ...file.settings } }
}
