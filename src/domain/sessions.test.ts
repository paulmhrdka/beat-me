import { expect, test } from 'vitest'
import { secondsBefore } from '../engine/timeline'
import { DEFAULT_SETTINGS, trainerStatus } from './metronome'
import { BUILT_IN_PATTERNS } from './patterns'
import { blockSetup, formatTime, newBlock, withBlockPattern, withBlockSignature } from './sessions'

const block = newBlock(BUILT_IN_PATTERNS[5]!, DEFAULT_SETTINGS)

test('a block lasts its minutes plus the rest of the bar, and always has a count-in', () => {
  const setup = blockSetup({ ...block, minutes: 1, bpm: 70 }, 2, 0, 0)
  expect(setup).toMatchObject({ block: 2, countInBars: 1, bars: 18 })
  expect(secondsBefore(setup.bars!, setup)).toBeCloseTo(61.71, 2)
})

test('changing the pattern or the signature keeps the subdivision valid', () => {
  expect(block.subdivision).toBe('Sextuplet')
  const inEight = withBlockSignature(block, '6/8')
  expect(inEight.subdivision).toBe('1/16')
  expect(withBlockPattern(inEight, BUILT_IN_PATTERNS[2]!).subdivision).toBe('1/16')
})

test('trainer status counts down to the next step, then holds', () => {
  const { trainer } = DEFAULT_SETTINGS
  expect(trainerStatus(trainer, 0)).toEqual({ next: 85, barsLeft: 8 })
  expect(trainerStatus(trainer, 7)).toEqual({ next: 85, barsLeft: 1 })
  expect(trainerStatus(trainer, 63)).toEqual({ next: 120, barsLeft: 1 })
  expect(trainerStatus(trainer, 64)).toBeNull()
})

test('time is shown in minutes and seconds', () => {
  expect([300, 61, 59.2, 0].map(formatTime)).toEqual(['5:00', '1:01', '1:00', '0:00'])
})
