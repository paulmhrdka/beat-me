import { expect, test } from 'vitest'
import { countInTicks, eventsAt } from '../engine/timeline'
import { DEFAULT_SETTINGS, SIGNATURES, TapTempo, subdivisionsFor, toSetup, withPattern, withSignature } from './metronome'
import { BUILT_IN_PATTERNS, groupNotes, resizeNotes } from './patterns'

const findPattern = (id: string) => BUILT_IN_PATTERNS.find((p) => p.id === id)!

const combinations = SIGNATURES.flatMap((s) => subdivisionsFor(s).map((d) => [s, d] as const))

test.each(combinations)('%s with %s gives a full bar', (signature, subdivision) => {
  const [beats, unit] = signature.split('/').map(Number) as [number, number]
  const perQuarter = { '1/4': 1, '1/8': 2, '1/16': 4, '1/32': 8, Triplet: 3, Sextuplet: 6 }[subdivision]
  const setup = toSetup({ ...withSignature(DEFAULT_SETTINGS, signature), subdivision }, findPattern('single-paradiddle'))
  const bar = countInTicks(setup)
  expect(bar).toBe((beats * 4 * 24) / unit)
  const events = Array.from({ length: bar }, (_, tick) => eventsAt(tick, setup)).flat()
  expect(events.filter((e) => e.kind === 'click').map((e) => e.level)).toEqual(['accent', ...Array(beats - 1).fill('normal')])
  expect(events.filter((e) => e.kind === 'hand')).toHaveLength(((beats * 4) / unit) * perQuarter)
})

test('x/8 offers no triplets or sextuplets, and moves other choices to 1/16', () => {
  expect(subdivisionsFor('7/8')).toEqual(['1/8', '1/16', '1/32'])
  const triplets = { ...DEFAULT_SETTINGS, subdivision: 'Triplet' as const }
  expect(withSignature(triplets, '6/8').subdivision).toBe('1/16')
  expect(withPattern(withSignature(triplets, '6/8'), findPattern('double-paradiddle')).subdivision).toBe('1/16')
})

test('choosing a pattern suggests its subdivision, and no pattern keeps the current one', () => {
  const triple = withPattern(DEFAULT_SETTINGS, findPattern('triple-stroke'))
  expect(triple.subdivision).toBe('Triplet')
  expect(withPattern(triple, null)).toMatchObject({ patternId: null, subdivision: 'Triplet' })
})

test('built-in patterns match the PRD', () => {
  const text = BUILT_IN_PATTERNS.map((p) => [
    p.name,
    p.groups.map((g) => g.map((n) => (n.level === 'accent' ? n.hand : n.hand.toLowerCase())).join('')).join(' '),
    p.subdivision,
  ])
  expect(text).toEqual([
    ['Single stroke', 'Rlrl', '1/16'],
    ['Double stroke', 'Rrll', '1/16'],
    ['Triple stroke', 'Rrrlll', 'Triplet'],
    ['Single paradiddle', 'Rlrr Lrll', '1/16'],
    ['Inverted paradiddle', 'Rllr Lrrl', '1/16'],
    ['Double paradiddle', 'Rlrlrr Lrlrll', 'Sextuplet'],
    ['Paradiddle-diddle', 'Rlrrll', 'Sextuplet'],
    ['Five stroke roll', 'rrllR llrrL', '1/16'],
  ])
})

test('tap tempo averages the last 5 taps and resets after 3 seconds', () => {
  const taps = new TapTempo()
  expect(taps.tap(0)).toBeNull()
  expect(taps.tap(500)).toBe(120)
  for (const t of [1000, 1500, 2000]) taps.tap(t)
  expect(taps.tap(2400)).toBe(126) // 4 gaps over 1900 ms
  expect(taps.tap(5401)).toBeNull()
  expect(taps.tap(6001)).toBe(100)
})

test('the five stroke roll crosses the bar line without restarting', () => {
  const setup = toSetup(DEFAULT_SETTINGS, findPattern('five-stroke-roll'))
  const hands = Array.from({ length: 5 * 96 }, (_, tick) => eventsAt(tick, setup)).flat().filter((e) => e.kind === 'hand')
  // 5 bars of 16 notes hold the 10-note roll exactly 8 times.
  expect(hands.map((e) => e.hand).join('')).toBe('RRLLRLLRRL'.repeat(8))
  expect(hands[16]).toMatchObject({ tick: 96, index: 6 })
})

test('patterns grow with alternating hands and shrink from the end', () => {
  const two = resizeNotes([], 2)
  expect(two.map((n) => n.hand).join('')).toBe('RL')
  const accented = [two[0]!, { hand: 'L', level: 'accent' }] as typeof two
  expect(resizeNotes(accented, 5).map((n) => n.hand).join('')).toBe('RLRLR')
  expect(resizeNotes(resizeNotes(accented, 16), 2)).toEqual(accented)
})

test('notes are grouped in fours, or in sixes for triplets', () => {
  const sizes = (length: number, subdivision: '1/16' | 'Sextuplet') =>
    groupNotes(resizeNotes([], length), subdivision).map((g) => g.length)
  expect(sizes(7, '1/16')).toEqual([4, 3])
  expect(sizes(16, '1/16')).toEqual([4, 4, 4, 4])
  expect(sizes(12, 'Sextuplet')).toEqual([6, 6])
  expect(sizes(16, 'Sextuplet')).toEqual([4, 4, 4, 4])
})
