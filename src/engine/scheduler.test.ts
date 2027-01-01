import { expect, test } from 'vitest'
import { LOOKAHEAD_SECONDS, Scheduler } from './scheduler'
import { barsFor, secondsBefore, type Hand, type Note, type Setup, type TimelineEvent } from './timeline'

const setup: Setup = {
  beatTicks: 24,
  beats: ['accent', 'normal', 'normal', 'normal'],
  noteTicks: 6,
  pattern: [{ hand: 'R', level: 'normal' }, { hand: 'L', level: 'normal' }],
  countInBars: 0,
  bpm: 120,
  trainer: null,
  gap: null,
  bars: null,
  firstBar: 0,
  block: 0,
}

/** Runs a scheduler on a fake clock. `sounded` holds what was booked and not cancelled. */
function run(options: {
  setup?: Setup
  /** Instead of `setup`. */
  queue?: Setup[]
  bpm: number
  seconds: number
  gap?: () => number
  at?: [number, (scheduler: Scheduler, now: number) => void][]
}) {
  let sounded: { event: TimelineEvent; time: number; bookedAt: number; block: number }[] = []
  let now = 0
  const scheduler = new Scheduler(options.queue ?? [{ ...(options.setup ?? setup), bpm: options.bpm }], 0.1, (event, time, from) => {
    const note = { event, time, bookedAt: now, block: from.block }
    sounded.push(note)
    return () => {
      expect(time).toBeGreaterThan(now)
      sounded = sounded.filter((other) => other !== note)
    }
  })
  const changes = [...(options.at ?? [])]
  while (now < options.seconds) {
    scheduler.pump(now)
    while (changes[0] && changes[0][0] <= now) changes.shift()![1](scheduler, now)
    now += options.gap?.() ?? 0.025
  }
  const of = (kind: string) => sounded.filter((n) => n.event.kind === kind).sort((a, b) => a.time - b.time)
  return { sounded, hands: of('hand'), clicks: of('click'), skipped: scheduler.skipped }
}
const gaps = (notes: { time: number }[]) => notes.slice(1).map((n, i) => +(n.time - notes[i]!.time).toFixed(6))

test.each([80, 120, 260])('an uneven timer does not move notes over 10 minutes at %i BPM', (bpm) => {
  let seed = 1
  const gap = () => 0.005 + ((seed = (seed * 16807) % 2147483647) / 2147483647) * 0.15
  const { hands, skipped } = run({ bpm, seconds: 600, gap })
  expect(skipped).toBe(0)
  expect(hands.length).toBeGreaterThanOrEqual(Math.floor((599.9 * bpm * 4) / 60))
  const worst = hands.reduce((max, { time }, i) => Math.max(max, Math.abs(time - (0.1 + (i * 60) / bpm / 4))), 0)
  expect(worst).toBeLessThan(0.000001)
  expect(hands.every((n) => n.time >= n.bookedAt && n.time < n.bookedAt + LOOKAHEAD_SECONDS)).toBe(true)
})

test.each([NaN, Infinity])('a clock reading of %s books nothing and does not hang', (reading) => {
  const times: number[] = []
  const scheduler = new Scheduler([setup], 0.1, (_, time) => {
    times.push(time)
    return () => {}
  })
  scheduler.pump(reading)
  expect(times).toEqual([])
  scheduler.pump(0)
  expect(times[0]).toBe(0.1)
})

test('a blocked page skips missed notes instead of bursting, then stays on the grid', () => {
  const pauses = [1, 1, 3]
  const { sounded, skipped } = run({ bpm: 120, seconds: 6, gap: () => pauses.shift() ?? 0.025 })
  expect(skipped).toBeGreaterThan(0)
  expect(sounded.every((n) => n.time >= n.bookedAt)).toBe(true)
  for (const { time } of sounded) {
    const position = (time - 0.1) / 0.125
    expect(Math.abs(position - Math.round(position))).toBeLessThan(0.000001)
  }
})

test('the pattern starts right after the count-in', () => {
  const { hands, clicks } = run({ setup: { ...setup, countInBars: 2 }, bpm: 120, seconds: 6 })
  expect(clicks[0]!.time).toBeCloseTo(0.1)
  expect(hands[0]!.time).toBeCloseTo(4.1)
  expect(hands[0]!.event).toMatchObject({ index: 0 })
})

test.each([[60, 240], [240, 60], [30, 31]])('a change from %i to %i BPM keeps the next note and changes every gap after it', (from, to) => {
  let changedAt = 0
  const change = (s: Scheduler, now: number) => {
    changedAt = now
    s.setTempo(to, now)
  }
  const { hands, skipped } = run({ bpm: from, seconds: 8, at: [[3, change]] })
  // Notes within 20 ms of the change are too close to move.
  const next = hands.findIndex((n) => n.time > changedAt + 0.02)
  const before = gaps(hands.slice(0, next + 1))
  const after = gaps(hands.slice(next))
  expect(new Set(before)).toEqual(new Set([+(15 / from).toFixed(6)]))
  expect(after.every((g) => Math.abs(g - 15 / to) < 0.00001)).toBe(true)
  expect(hands.every((n, i) => n.event.kind === 'hand' && n.event.index === i % 2)).toBe(true)
  expect(skipped).toBe(0)
})

test('dragging the tempo loses and repeats no notes', () => {
  const at = Array.from({ length: 80 }, (_, i): [number, (s: Scheduler, now: number) => void] => [
    1 + i * 0.03,
    (s, now) => s.setTempo(60 + i * 2, now),
  ])
  const { hands, skipped } = run({ bpm: 60, seconds: 6, at })
  expect(hands.every((n, i) => n.event.kind === 'hand' && n.event.index === i % 2)).toBe(true)
  expect(Math.min(...gaps(hands))).toBeGreaterThan(0.06)
  expect(skipped).toBe(0)
})

test('muting a beat keeps the position', () => {
  const muted: Setup = { ...setup, beats: ['accent', 'muted', 'normal', 'normal'] }
  const { clicks, hands } = run({ bpm: 120, seconds: 5, at: [[1, (s, now) => s.setLevels(muted, now)]] })
  expect(new Set(gaps(clicks))).toEqual(new Set([0.5]))
  expect(new Set(gaps(hands))).toEqual(new Set([0.125]))
  expect(clicks.map((n) => n.event.kind === 'click' && n.event.level).slice(0, 8)).toEqual(
    ['accent', 'normal', 'normal', 'normal', 'accent', 'muted', 'normal', 'normal'])
})

test.each([30, 120])('a new signature starts on the next beat with no gap at %i BPM', (bpm) => {
  const seven: Setup = { ...setup, bpm, beatTicks: 12, beats: ['accent', ...Array(6).fill('normal')] }
  const { clicks, hands, skipped } = run({ bpm, seconds: 12, at: [[2.6, (s, now) => s.restart([seven], now)]] })
  const change = clicks.findIndex((n) => n.time > 2.62)
  expect(new Set(gaps(clicks.slice(0, change + 1)))).toEqual(new Set([60 / bpm]))
  expect(new Set(gaps(clicks.slice(change)))).toEqual(new Set([30 / bpm]))
  expect(clicks[change]!.event).toMatchObject({ beat: 0, level: 'accent' })
  expect(new Set(gaps(hands))).toEqual(new Set([15 / bpm]))
  expect(skipped).toBe(0)
})

test('skipped notes are reported, so sounded and skipped notes together have no gaps', () => {
  const times: number[] = []
  const add = (_: unknown, time: number) => (times.push(time), () => {})
  const scheduler = new Scheduler([{ ...setup, bpm: 120 }], 0, add, add)
  for (const now of [0, 0.1, 2.5, 2.6]) scheduler.pump(now)
  expect(scheduler.skipped).toBeGreaterThan(0)
  expect(new Set(gaps([...new Set(times)].map((time) => ({ time }))))).toEqual(new Set([0.125]))
})

test('a new signature during the count-in counts in again', () => {
  const three: Setup = { ...setup, countInBars: 1, beats: ['accent', 'normal', 'normal'] }
  const { clicks, hands } = run({
    setup: { ...setup, countInBars: 1 }, bpm: 120, seconds: 5, at: [[0.3, (s, now) => s.restart([three], now)]],
  })
  expect(clicks[1]!.event).toMatchObject({ beat: 0, tick: -72 })
  expect(hands[0]!.time).toBeCloseTo(0.6 + 1.5)
})

const trainer = { start: 80, target: 120, step: 5, bars: 8 }

test('the default trainer steps on bar lines, reaches 120 after 64 bars and about 2:40, and holds', () => {
  const { clicks, skipped } = run({ setup: { ...setup, countInBars: 1, trainer }, bpm: 200, seconds: 190 })
  const bars = clicks.filter((n) => n.event.kind === 'click' && n.event.beat === 0 && n.event.tick >= 0)
  const bpms = gaps(bars).map((gap) => Math.round(240 / gap))
  expect(bpms.slice(0, 64)).toEqual([80, 85, 90, 95, 100, 105, 110, 115].flatMap((bpm) => Array(8).fill(bpm)))
  expect(new Set(bpms.slice(64))).toEqual(new Set([120]))
  const expected = [80, 85, 90, 95, 100, 105, 110, 115].reduce((sum, bpm) => sum + (8 * 4 * 60) / bpm, 0)
  expect(expected).toBeCloseTo(159.8, 1)
  expect(bars[64]!.time - bars[0]!.time).toBeCloseTo(expected, 6)
  // Every beat, not only every bar, has its bar's tempo. The count-in uses the start tempo.
  expect(new Set(gaps(clicks).map((gap) => Math.round(60 / gap)))).toEqual(new Set([80, 85, 90, 95, 100, 105, 110, 115, 120]))
  expect(clicks[0]!.time).toBeCloseTo(0.1)
  expect(bars[0]!.time).toBeCloseTo(3.1)
  expect(skipped).toBe(0)
})

test('a trainer never passes a target that is not a whole number of steps away', () => {
  const { clicks } = run({ setup: { ...setup, trainer: { start: 100, target: 107, step: 5, bars: 1 } }, bpm: 100, seconds: 12 })
  expect([...new Set(gaps(clicks).map((gap) => Math.round(60 / gap)))]).toEqual([100, 105, 107])
})

test('the default gap click silences every fourth bar, and the next bar is on time', () => {
  const { sounded, clicks } = run({ setup: { ...setup, countInBars: 1, gap: { sounding: 3, silent: 1 } }, bpm: 120, seconds: 30 })
  const inBar = (bar: number) => sounded.filter((n) => n.time > 2.1 + bar * 2 - 0.001 && n.time < 2.1 + (bar + 1) * 2 - 0.001)
  for (let bar = 0; bar < 12; bar++) {
    expect(inBar(bar)).toHaveLength(20)
    expect(inBar(bar).every((n) => Boolean(n.event.silent) === (bar % 4 === 3))).toBe(true)
  }
  expect(new Set(gaps(clicks))).toEqual(new Set([0.5]))
})

test('silent bars count towards the trainer steps', () => {
  const both = { ...setup, trainer: { ...trainer, bars: 4 }, gap: { sounding: 3, silent: 1 } }
  const { clicks } = run({ setup: both, bpm: 80, seconds: 40 })
  const bars = clicks.filter((n) => n.event.kind === 'click' && n.event.beat === 0)
  expect(gaps(bars).map((gap) => Math.round(240 / gap)).slice(0, 9)).toEqual([80, 80, 80, 80, 85, 85, 85, 85, 90])
  expect(bars.slice(0, 9).map((n) => Boolean(n.event.silent))).toEqual([false, false, false, true, false, false, false, true, false])
})

const block = (block: number, change: Partial<Setup> = {}, seconds = 60): Setup => {
  const base = { ...setup, countInBars: 1, block, ...change }
  return { ...base, bars: barsFor(seconds, base) }
}

test('a three-block session finishes each bar, counts in the next block and ends by itself', () => {
  const queue = [
    block(0, { bpm: 100 }),
    block(1, { trainer, beats: ['accent', 'normal', 'normal'] }),
    block(2, { bpm: 90, beatTicks: 12, beats: ['accent', ...Array(6).fill('normal')] }),
  ]
  const { sounded, clicks, hands, skipped } = run({ queue, bpm: 0, seconds: 215 })
  expect(skipped).toBe(0)
  let start = 0.1
  for (const [i, part] of queue.entries()) {
    const own = clicks.filter((n) => n.block === i)
    const length = secondsBefore(part.bars!, part)
    const countIn = secondsBefore(1, part)
    expect(length).toBeGreaterThanOrEqual(60 - 1e-6)
    expect(length).toBeLessThan(60 + countIn)
    expect(own[0]!.time).toBeCloseTo(start, 5)
    expect(own.filter((n) => n.event.tick < 0)).toHaveLength(part.beats.length)
    expect(hands.find((n) => n.block === i)!.time).toBeCloseTo(start + countIn, 5)
    expect(hands.find((n) => n.block === i)!.event).toMatchObject({ index: 0 })
    start += countIn + length
  }
  const end = sounded.filter((n) => n.event.kind === 'end')
  expect(end).toHaveLength(1)
  expect(end[0]!.time).toBeCloseTo(start, 5)
  expect(Math.max(...sounded.map((n) => n.time))).toBe(end[0]!.time)
})

test('skipping counts in the next block from the next beat', () => {
  const next = block(1, { bpm: 60 })
  const { clicks, hands } = run({ queue: [block(0), next], bpm: 0, seconds: 12, at: [[5, (s, now) => s.restart([next], now, true)]] })
  const first = clicks.find((n) => n.block === 1)!
  expect(first.event).toMatchObject({ tick: -96, beat: 0 })
  expect(first.time - clicks.filter((n) => n.block === 0).at(-1)!.time).toBeCloseTo(0.5)
  expect(hands.find((n) => n.block === 1)!.time).toBeCloseTo(first.time + 4)
})

test('a resumed block continues from its bar', () => {
  const five = [...'RRLLR'].map((hand): Note => ({ hand: hand as Hand, level: 'normal' }))
  const whole = block(0, { trainer: { ...trainer, bars: 2 }, gap: { sounding: 2, silent: 1 }, pattern: five }, 30)
  const from = (queue: Setup[]) => run({ queue, bpm: 0, seconds: 40 }).sounded.filter((n) => n.event.tick >= 0)
  const strip = (notes: ReturnType<typeof from>) =>
    notes.map((n) => [(n.time - notes[0]!.time).toFixed(4), { ...n.event, tick: 0 }])
  const all = from([whole])
  const resumed = from([{ ...whole, firstBar: 5 }])
  expect(strip(resumed)).toEqual(strip(all.filter((n) => n.event.tick >= 5 * 96)))
})
