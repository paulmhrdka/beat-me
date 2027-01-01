import { expect, test } from 'vitest'
import { countInTicks, eventsAt, fullStepBpm, phraseAt, type Setup } from './timeline'

const setup: Setup = {
  beatTicks: 24,
  beats: ['accent', 'normal', 'muted', 'normal'],
  noteTicks: 6,
  pattern: [
    { hand: 'R', level: 'accent' },
    { hand: 'L', level: 'normal' },
    { hand: 'L', level: 'ghost' },
  ],
  countInBars: 1,
  bpm: 120,
  trainer: null,
  gap: null,
  bars: null,
  firstBar: 0,
  block: 0,
}
const range = (from: number, to: number, s = setup) =>
  Array.from({ length: to - from }, (_, i) => eventsAt(from + i, s)).flat()

test('clicks follow the bar', () => {
  const clicks = range(0, 120).filter((e) => e.kind === 'click')
  expect(clicks.map((e) => [e.tick, e.beat, e.level])).toEqual([
    [0, 0, 'accent'], [24, 1, 'normal'], [48, 2, 'muted'], [72, 3, 'normal'], [96, 0, 'accent'],
  ])
})

test('the pattern repeats across the bar line without restarting', () => {
  const hands = range(0, 192).filter((e) => e.kind === 'hand')
  expect(hands.map((e) => e.hand).join('')).toBe('RLL'.repeat(11).slice(0, 32))
})

test('an empty pattern leaves a plain metronome', () => {
  expect(range(0, 96, { ...setup, pattern: [] }).every((e) => e.kind === 'click')).toBe(true)
})

test('the count-in is one bar of clicks, with muted beats audible and no hands', () => {
  expect(countInTicks(setup)).toBe(96)
  expect(range(-96, 0)).toEqual([
    { kind: 'click', tick: -96, beat: 0, level: 'accent' },
    { kind: 'click', tick: -72, beat: 1, level: 'normal' },
    { kind: 'click', tick: -48, beat: 2, level: 'normal' },
    { kind: 'click', tick: -24, beat: 3, level: 'normal' },
  ])
})

test('a trainer tempo counts only after its whole step', () => {
  const trained = { ...setup, trainer: { start: 80, target: 92, step: 5, bars: 8 } }
  expect([0, 7, 8, 15, 16, 23, 24, 31, 32, 99].map((bars) => fullStepBpm(bars, trained))).toEqual([null, null, 80, 80, 85, 85, 90, 90, 92, 92])
  expect(fullStepBpm(99, setup)).toBeNull()
})

const hands = (tick: number, s: Setup) => phraseAt(tick, s).notes.map((note) => note.hand).join('')

test('a phrase is the beat being played, and carries the pattern on from the last one', () => {
  expect([0, 24, 48, 72, 96].map((tick) => hands(tick, setup))).toEqual(['RLLR', 'LLRL', 'LRLL', 'RLLR', 'LLRL'])
  expect(phraseAt(24, setup)).toMatchObject({ start: 24, ticks: 24, columns: 4 })
  expect(hands(0, { ...setup, firstBar: 1 })).toBe(hands(96, setup))
})

test('a beat with few notes is shown with the next ones, up to the bar line', () => {
  const quarters = { ...setup, noteTicks: 24 }
  expect(phraseAt(72, quarters)).toMatchObject({ start: 0, ticks: 96, columns: 4 })
  const seven = { ...setup, beatTicks: 12, beats: Array(7).fill('normal') }
  expect([0, 36, 72, 84].map((tick) => phraseAt(tick, seven).notes.length)).toEqual([6, 6, 2, 6])
  expect(phraseAt(60, seven)).toMatchObject({ start: 36, columns: 6 })
})

test('no pattern has no notes', () => {
  expect(phraseAt(0, { ...setup, pattern: [] }).notes).toEqual([])
})
