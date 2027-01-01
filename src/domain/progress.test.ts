import { expect, test } from 'vitest'
import { createBackup, parseBackup, type Backup, type Data } from './backup'
import { DEFAULT_SETTINGS } from './metronome'
import { BUILT_IN_PATTERNS, groupNotes, resizeNotes } from './patterns'
import { records, weekStart, weeklyBest, type LogEntry } from './progress'
import { newBlock } from './sessions'

const at = (month: number, day: number, hour = 12) => new Date(2026, month - 1, day, hour).getTime()
const entry = (date: number, bpm: number, clean = true, part: Partial<LogEntry> = {}): LogEntry => ({
  id: `${date}-${bpm}`, date, patternId: 'p', patternName: 'P', subdivision: '1/16', bpm, clean, seconds: 90, ...part,
})

test('records keep the best clean tempo of each pattern and subdivision', () => {
  const logs = [
    entry(at(12, 25), 100),
    entry(at(12, 24), 200, false),
    entry(at(12, 23), 160, true, { subdivision: '1/8' }),
    entry(at(12, 22), 120),
  ]
  expect(records(logs)).toEqual([
    { key: 'p 1/16', patternName: 'P', subdivision: '1/16', best: 120 },
    { key: 'p 1/8', patternName: 'P', subdivision: '1/8', best: 160 },
  ])
  expect(records([logs[1]!])).toEqual([])
})

test('weeks start on Monday', () => {
  expect(weekStart(at(12, 21, 0))).toBe(at(12, 21, 0)) // Monday
  expect(weekStart(at(12, 27, 23))).toBe(at(12, 21, 0)) // Sunday
  expect(weekStart(at(12, 28, 0))).toBe(at(12, 28, 0))
})

test('the chart has the best clean tempo of each week', () => {
  const logs = [entry(at(12, 28), 90), entry(at(12, 27), 110), entry(at(12, 26), 130, false), entry(at(12, 21), 100), entry(at(12, 1), 80)]
  expect(weeklyBest(logs, 'p 1/16')).toEqual([
    { week: at(11, 30, 0), bpm: 80 },
    { week: at(12, 21, 0), bpm: 110 },
    { week: at(12, 28, 0), bpm: 90 },
  ])
})

const custom = { id: 'custom-1', name: 'Warmup', subdivision: 'Triplet' as const, groups: groupNotes(resizeNotes([], 16), 'Triplet') }
const data: Data = {
  settings: { ...DEFAULT_SETTINGS, patternId: 'custom-1', lastBackup: 5 },
  patterns: [custom],
  sessions: [{ id: 's', name: 'Daily', blocks: [newBlock(custom, DEFAULT_SETTINGS), newBlock(BUILT_IN_PATTERNS[7]!, DEFAULT_SETTINGS)] }],
  logs: [entry(at(12, 25), 100)],
}
const change = (edit: (file: Backup) => void): string => {
  const file = structuredClone(createBackup(data, 1))
  edit(file)
  return JSON.stringify(file)
}

test('a backup comes back identical', () => {
  expect(parseBackup(JSON.stringify(createBackup(data, 1)))).toEqual({ app: 'Paradido', version: 1, exportedAt: 1, ...data })
})

test('a backup made when the app was called BeatMe still restores', () => {
  const old = JSON.stringify({ ...createBackup(data, 1), app: 'BeatMe' })
  expect(parseBackup(old)).toEqual(createBackup(data, 1))
})

test('a backup from before a setting existed gets its default', () => {
  const old = change((file) => delete (file.settings as Partial<Backup['settings']>).cueInSilentBars)
  expect(parseBackup(old)?.settings.cueInSilentBars).toBe(false)
})

test.each<[string, string]>([
  ['not JSON', 'hello'],
  ['empty', ''],
  ['null', 'null'],
  ['another app', '{"app":"Other"}'],
  ['a cut-off file', change(() => {}).slice(0, -20)],
  ['a newer version', change((f) => ((f as { version: number }).version = 2))],
  ['missing logs', change((f) => delete (f as Partial<Backup>).logs)],
  ['a tempo out of range', change((f) => (f.logs[0]!.bpm = 900))],
  ['a tempo as text', change((f) => ((f.logs[0] as { bpm: unknown }).bpm = '100'))],
  ['too many notes', change((f) => f.patterns[0]!.groups.push(resizeNotes([], 4)))],
  ['an unknown hand', change((f) => ((f.patterns[0]!.groups[0]![0] as { hand: string }).hand = 'X'))],
  ['a session with no blocks', change((f) => (f.sessions[0]!.blocks = []))],
  ['triplets in 6/8', change((f) => Object.assign(f.sessions[0]!.blocks[0]!, { signature: '6/8', subdivision: 'Triplet' }))],
  ['a target below the start', change((f) => (f.settings.trainer = { ...f.settings.trainer, target: 40 }))],
  ['beats that do not fit the signature', change((f) => (f.settings.beats = ['accent']))],
  ['repeated ids', change((f) => f.logs.push(f.logs[0]!))],
])('a backup with %s is refused', (_, json) => {
  expect(parseBackup(json)).toBeNull()
})
