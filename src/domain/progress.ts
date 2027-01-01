import type { Subdivision } from './metronome'

export interface LogEntry {
  id: string
  /** When playing stopped, in milliseconds. */
  date: number
  patternId: string
  /** A copy, so entries outlive their pattern. */
  patternName: string
  subdivision: Subdivision
  bpm: number
  clean: boolean
  seconds: number
}

export interface PatternRecord {
  key: string
  patternName: string
  subdivision: Subdivision
  best: number
}

/** The same tempo is far harder in 1/16 than in 1/8, so each subdivision has its own record. */
export function recordKey(entry: Pick<LogEntry, 'patternId' | 'subdivision'>): string {
  return `${entry.patternId} ${entry.subdivision}`
}

/** Most recently practised first. `logs` are newest first. */
export function records(logs: LogEntry[]): PatternRecord[] {
  const found = new Map<string, PatternRecord>()
  for (const entry of logs) {
    if (!entry.clean) continue
    const key = recordKey(entry)
    const record = found.get(key)
    if (record) record.best = Math.max(record.best, entry.bpm)
    else found.set(key, { key, patternName: entry.patternName, subdivision: entry.subdivision, best: entry.bpm })
  }
  return [...found.values()]
}

/** Midnight on the Monday of that week. */
export function weekStart(date: number): number {
  const day = new Date(date)
  day.setHours(0, 0, 0, 0)
  day.setDate(day.getDate() - ((day.getDay() + 6) % 7))
  return day.getTime()
}

/** The best clean tempo of each week that has one, oldest first. */
export function weeklyBest(logs: LogEntry[], key: string): { week: number; bpm: number }[] {
  const weeks = new Map<number, number>()
  for (const entry of logs) {
    if (!entry.clean || recordKey(entry) !== key) continue
    const week = weekStart(entry.date)
    weeks.set(week, Math.max(weeks.get(week) ?? 0, entry.bpm))
  }
  return [...weeks].map(([week, bpm]) => ({ week, bpm })).sort((a, b) => a.week - b.week)
}

export function formatDay(date: number): string {
  return new Date(date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
}

export function formatDate(date: number): string {
  return new Date(date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
}
