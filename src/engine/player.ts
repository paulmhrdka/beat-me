import { Scheduler } from './scheduler'
import { bookSound, createSounds, type ClickSound } from './sounds'
import type { Note, Setup, TimelineEvent } from './timeline'

const PUMP_MS = 25
const START_DELAY_SECONDS = 0.1

export type StopReason = 'button' | 'left the app' | 'audio interrupted' | 'could not start' | 'finished'

export interface Mix {
  clickSound: ClickSound
  /** 0 to 1. */
  clickVolume: number
  handVolume: number
}

type Click = Extract<TimelineEvent, { kind: 'click' }>
type HandNote = Extract<TimelineEvent, { kind: 'hand' }>

/** What the player is hearing. */
export interface Position {
  setup: Setup
  /** The last beat. Its tick is below zero during a count-in. */
  tick: number
  beat: number
  /** Null until the pattern starts. */
  note: (Note & { index: number; age: number }) | null
  ended: boolean
  /** Every beat heard since the last call, so a slow frame loses none. */
  beats: { tick: number; setup: Setup }[]
}

interface AudioSessionNavigator extends Navigator {
  audioSession?: { type: string }
}

interface Run {
  context: AudioContext
  clicks: GainNode
  hands: GainNode
  scheduler: Scheduler
  timer: ReturnType<typeof setInterval>
}

/** Owns everything that exists only while playing. A new context per run avoids reviving one iOS has interrupted. */
export class Player {
  private context: AudioContext | null = null
  private run: Run | null = null
  private wakeLock: WakeLockSentinel | null = null
  private cues: { event: TimelineEvent; time: number; setup: Setup }[] = []
  private heardClick: { event: Click; setup: Setup } | null = null
  private heardHand: { event: HandNote; time: number } | null = null
  private ended = false

  constructor(
    private mix: Mix,
    private readonly onStop: (reason: StopReason) => void,
  ) {}

  /** Call directly from a tap: iOS only unlocks audio inside one. */
  async start(getSetups: () => Setup[]): Promise<void> {
    if (this.context) return
    // "playback" asks iOS to ignore the silent switch.
    const { audioSession } = navigator as AudioSessionNavigator
    if (audioSession) audioSession.type = 'playback'

    const context = new AudioContext({ latencyHint: 'interactive' })
    this.context = context
    document.addEventListener('visibilitychange', this.onVisibility)
    void this.keepAwake(context)

    try {
      await context.resume()
    } catch {
      if (this.context === context) this.stop('could not start')
      return
    }
    if (this.context !== context) return
    context.onstatechange = () => {
      if (context.state !== 'running') this.stop('audio interrupted')
    }

    const sounds = createSounds(context)
    const clicks = context.createGain()
    const hands = context.createGain()
    clicks.connect(context.destination)
    hands.connect(context.destination)

    // Read the settings now: they may have changed while the audio was waking up.
    const startTime = context.currentTime + START_DELAY_SECONDS
    const scheduler = new Scheduler(getSetups(), startTime, (event, time, setup) => {
      const cue = { event, time, setup }
      this.cues.push(cue)
      let cancelSound: (() => void) | null = null
      if (event.kind !== 'end' && event.level !== 'muted' && !event.silent) {
        const output = event.kind === 'click' ? clicks : hands
        try {
          cancelSound = bookSound(context, output, sounds, this.mix.clickSound, event, time)
        } catch (error) {
          // Seen once in testing with no known cause, so keep the details.
          throw new Error(`${error} [${JSON.stringify(event)} time=${time} now=${context.currentTime} ${context.state}]`)
        }
      }
      return () => {
        this.cues = this.cues.filter((other) => other !== cue)
        cancelSound?.()
      }
      // Time went on while the page was blocked, so the screen and the practice time still follow these notes.
    }, (event, time, setup) => this.cues.push({ event, time, setup }))
    const pump = () => scheduler.pump(context.currentTime)
    this.run = { context, clicks, hands, scheduler, timer: setInterval(pump, PUMP_MS) }
    this.setMix(this.mix)
    pump()
  }

  stop(reason: StopReason = 'button'): void {
    const { context } = this
    if (!context) return
    this.context = null
    if (this.run) clearInterval(this.run.timer)
    this.run = null
    document.removeEventListener('visibilitychange', this.onVisibility)
    context.onstatechange = null
    // Closing also drops every booked note.
    void context.close()
    void this.wakeLock?.release()
    this.wakeLock = null
    this.cues = []
    this.heardClick = null
    this.heardHand = null
    this.ended = false
    this.onStop(reason)
  }

  setTempo(bpm: number): void {
    this.run?.scheduler.setTempo(bpm, this.run.context.currentTime)
  }

  setLevels(setup: Setup): void {
    this.run?.scheduler.setLevels(setup, this.run.context.currentTime)
  }

  restart(setups: Setup[], countIn = false): void {
    this.run?.scheduler.restart(setups, this.run.context.currentTime, countIn)
  }

  setMix(mix: Mix): void {
    this.mix = mix
    if (!this.run) return
    this.run.clicks.gain.value = mix.clickVolume
    this.run.hands.gain.value = mix.handVolume
  }

  /** Null before the first beat. Call once per frame. */
  position(): Position | null {
    if (!this.run) return null
    const { context } = this.run
    const now = context.currentTime - (context.outputLatency || 0)
    const beats: Position['beats'] = []
    while (this.cues[0] && this.cues[0].time <= now) {
      const { event, time, setup } = this.cues.shift()!
      if (event.kind === 'end') this.ended = true
      else if (event.kind === 'hand') this.heardHand = { event, time }
      else {
        this.heardClick = { event, setup }
        beats.push({ tick: event.tick, setup })
        if (event.tick < 0) this.heardHand = null
      }
    }
    if (!this.heardClick) return null
    const { event, setup } = this.heardClick
    const hand = this.heardHand
    return {
      setup,
      tick: event.tick,
      beat: event.beat,
      note: hand && { index: hand.event.index, hand: hand.event.hand, level: hand.event.level, age: now - hand.time },
      ended: this.ended,
      beats,
    }
  }

  private onVisibility = () => {
    if (document.hidden) this.stop('left the app')
  }

  private async keepAwake(context: AudioContext): Promise<void> {
    try {
      const lock = await navigator.wakeLock.request('screen')
      if (this.context === context) this.wakeLock = lock
      else void lock.release()
    } catch {
      // Unsupported or refused: playback still works.
    }
  }
}
