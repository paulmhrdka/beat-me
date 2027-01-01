import { barAt, barTicks, bpmAt, countInTicks, eventsAt, secondsPerTick, type Setup, type TimelineEvent } from './timeline'

/** How far ahead notes are booked on the audio clock. */
export const LOOKAHEAD_SECONDS = 0.2
/** Notes closer than this are left alone by changes: it is too late to move them cleanly. */
const SAFE_SECONDS = 0.02
const EPSILON = 1e-6

/** Books one event and returns a function that cancels it. */
export type Book = (event: TimelineEvent, time: number, setup: Setup) => () => void

/**
 * Decides when each note sounds. It never plays from a timer: `pump` only tops up
 * the queue. Each time is computed from an anchor that moves only when the tempo or
 * the setup changes, so errors cannot add up.
 */
export class Scheduler {
  /** Notes dropped because the page was blocked past their time. */
  skipped = 0
  private setup!: Setup
  private bpm!: number
  private tick!: number
  private anchorTick!: number
  private anchorTime!: number
  private ended = false
  private booked: { time: number; cancel: () => void }[] = []

  constructor(
    /** Played in order. Each one but the last needs a number of bars. */
    private queue: Setup[],
    startTime: number,
    private readonly book: Book,
    /** Told about each note that came too late to sound. */
    private readonly onSkip: (event: TimelineEvent, time: number, setup: Setup) => void = () => {},
  ) {
    this.next(startTime, true)
  }

  pump(now: number): void {
    // An invalid clock reading would make the loop below endless. The next pump tries again.
    if (!Number.isFinite(now)) return
    this.booked = this.booked.filter(({ time }) => time > now)
    while (!this.ended && this.timeOf(this.tick) < now + LOOKAHEAD_SECONDS) this.bookTick(now)
  }

  /** The next note keeps its time. The new tempo sets every gap after it. */
  setTempo(bpm: number, now: number): void {
    const next = this.nextTick(now, (tick) => eventsAt(tick, this.setup).length > 0)
    const time = this.timeOf(next)
    this.cancelFrom(time + EPSILON)
    this.tick = Math.min(this.tick, next + 1)
    this.anchorTick = next
    this.anchorTime = time
    this.bpm = bpm
    this.setup = { ...this.setup, bpm }
    this.pump(now)
  }

  /** Same bar and pattern position, for changes such as muting a beat. */
  setLevels(setup: Setup, now: number): void {
    const next = this.nextTick(now, () => true)
    if (next < this.tick) {
      this.cancelFrom(this.timeOf(next) - EPSILON)
      this.tick = next
    }
    this.setup = setup
    this.pump(now)
  }

  /** Starts the new setups from the first beat, exactly on the next beat of the old one. */
  restart(setups: Setup[], now: number, countIn = false): void {
    const next = this.nextTick(now, (tick) => tick % this.setup.beatTicks === 0)
    const time = this.timeOf(next)
    while (this.tick < next) this.bookTick(now)
    this.cancelFrom(time - EPSILON)
    this.queue = setups
    this.next(time, countIn || next < 0)
    this.pump(now)
  }

  private next(time: number, countIn: boolean): void {
    this.setup = this.queue[0]!
    this.queue = this.queue.slice(1)
    this.ended = false
    this.tick = this.anchorTick = countIn ? -countInTicks(this.setup) : 0
    this.anchorTime = time
    this.bpm = bpmAt(this.setup.firstBar, this.setup)
  }

  private timeOf(tick: number): number {
    return this.anchorTime + (tick - this.anchorTick) * secondsPerTick(this.bpm)
  }

  private bookTick(now: number): void {
    const time = this.timeOf(this.tick)
    if (this.tick >= 0 && this.tick % barTicks(this.setup) === 0) {
      const bar = barAt(this.tick, this.setup)
      if (this.setup.bars !== null && bar >= this.setup.bars) {
        if (this.queue.length > 0) return this.next(time, true)
        this.ended = true
        this.booked.push({ time, cancel: this.book({ kind: 'end', tick: this.tick }, time, this.setup) })
        return
      }
      const bpm = bpmAt(bar, this.setup)
      if (bpm !== this.bpm) {
        this.anchorTick = this.tick
        this.anchorTime = time
        this.bpm = bpm
      }
    }
    for (const event of eventsAt(this.tick, this.setup)) {
      if (time < now) {
        this.skipped++
        this.onSkip(event, time, this.setup)
      } else this.booked.push({ time, cancel: this.book(event, time, this.setup) })
    }
    this.tick++
  }

  private nextTick(now: number, matches: (tick: number) => boolean): number {
    // Fail loudly: the search below would never end.
    if (!Number.isFinite(now)) throw new Error(`Audio clock reads ${now}`)
    const passed = (now + SAFE_SECONDS - this.anchorTime) / secondsPerTick(this.bpm)
    let tick = this.anchorTick + Math.max(0, Math.floor(passed) + 1)
    while (!matches(tick)) tick++
    return tick
  }

  private cancelFrom(time: number): void {
    for (const note of this.booked) if (note.time >= time) note.cancel()
    this.booked = this.booked.filter((note) => note.time < time)
  }
}
