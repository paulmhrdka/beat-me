import type { Data } from './domain/backup'
import { toSetup, withPattern, type Settings, type Subdivision } from './domain/metronome'
import { BUILT_IN_PATTERNS, type Pattern } from './domain/patterns'
import { recordKey, type LogEntry } from './domain/progress'
import { blockSetup, type Session } from './domain/sessions'
import { Player, type Mix, type StopReason } from './engine/player'
import { barAt, bpmAt, fullStepBpm, isSilent, secondsBefore, secondsPerTick, type Gap, type Setup } from './engine/timeline'
import * as db from './storage/db'

const SAVE_DELAY_MS = 200
/** Shorter practice is not worth logging. */
const ASK_AFTER_SECONDS = 60

/** One pattern in one subdivision, as played. */
interface Practised {
  pattern: Pattern
  subdivision: Subdivision
  seconds: number
  lastBpm: number
  /** The speed trainer played `lastBpm` for a full step. */
  fullStep: boolean
}

/** A "Was it clean?" question waiting for an answer. */
export interface Question extends Practised {
  title: string
  detail: string
}

function toMix(settings: Settings): Mix {
  return {
    clickSound: settings.clickSound,
    clickVolume: settings.clickOn ? settings.clickVolume / 100 : 0,
    handVolume: settings.handsOn ? settings.handVolume / 100 : 0,
  }
}

/** Adds an item, or replaces the one with the same id. */
function put<T extends { id: string }>(items: T[], item: T): T[] {
  return items.some((i) => i.id === item.id) ? items.map((i) => (i.id === item.id ? item : i)) : [...items, item]
}

/** The metronome as the screens see it. It outlives them, so playback continues in Settings. */
export class Metronome {
  settings = $state.raw() as Settings
  customPatterns = $state.raw<Pattern[]>([])
  sessions = $state.raw<Session[]>([])
  /** Newest first. */
  logs = $state.raw<LogEntry[]>([])
  questions = $state.raw<Question[]>([])
  /** The unsaved pattern being heard in the editor. */
  preview = $state.raw<Pattern | null>(null)
  playing = $state(false)
  stopReason = $state<StopReason | null>(null)
  /** The last practice ended before it was long enough to log. */
  tooShort = $state(false)
  /** Null before the first beat. */
  beat = $state<number | null>(null)
  countingIn = $state(false)
  noteIndex = $state<number | null>(null)
  /** What is being heard. Null before the first beat. */
  heard = $state.raw<Setup | null>(null)
  /** The last beat. Below zero during a count-in. */
  tick = $state(0)
  /** How much of that beat has passed, 0 to 1. */
  beatPart = $state(0)
  bar = $state(0)
  bpm = $state(0)
  /** The gap being heard. */
  gap = $state.raw<Gap | null>(null)
  /** A silent bar is hiding the sticking. */
  cueHidden = $state(false)

  /** The session being played or paused. */
  session = $state.raw<Session | null>(null)
  blockIndex = $state(0)
  secondsLeft = $state(0)
  sessionDone = $state(false)

  private player: Player
  private frame = 0
  private saveTimer: ReturnType<typeof setTimeout> | undefined
  private practised = new Map<string, Practised>()

  constructor(data: Data) {
    this.settings = data.settings
    this.customPatterns = data.patterns
    this.sessions = data.sessions
    this.logs = data.logs
    // iOS may end the app without warning once it is hidden.
    document.addEventListener('visibilitychange', () => document.hidden && this.saveNow())
    this.player = new Player(toMix(data.settings), (reason) => this.stopped(reason))
  }

  get pattern(): Pattern | null {
    return [...BUILT_IN_PATTERNS, ...this.customPatterns].find((p) => p.id === this.settings.patternId) ?? null
  }

  /** What Start would play. */
  get ready(): Setup {
    return this.setups()[0]!
  }

  update(change: Partial<Settings>): void {
    const before = this.settings
    const next = { ...before, ...change }
    this.settings = next
    clearTimeout(this.saveTimer)
    this.saveTimer = setTimeout(() => this.saveNow(), SAVE_DELAY_MS)

    this.player.setMix(toMix(next))
    if (next.bpm !== before.bpm && !next.trainerOn) this.player.setTempo(next.bpm)
    if (
      next.signature !== before.signature ||
      next.subdivision !== before.subdivision ||
      next.patternId !== before.patternId ||
      next.trainerOn !== before.trainerOn ||
      (next.trainerOn && next.trainer !== before.trainer) ||
      next.gapOn !== before.gapOn ||
      (next.gapOn && next.gap !== before.gap)
    ) {
      this.player.restart(this.setups())
    } else if (next.beats !== before.beats) {
      this.player.setLevels(this.setups()[0]!)
    }
  }

  /** Starts or stops. In a session, resumes or pauses. Call directly from a tap. */
  toggle(): void {
    if (this.playing) return this.player.stop()
    this.playing = true
    this.stopReason = null
    this.tooShort = false
    void this.player.start(() => this.setups())
    this.follow()
  }

  /** Plays an unsaved pattern without a count-in, or updates the one that is playing. */
  playPreview(pattern: Pattern): void {
    const before = this.preview
    this.preview = pattern
    if (!this.playing) this.toggle()
    else if (before?.groups.flat().length === pattern.groups.flat().length && before.subdivision === pattern.subdivision) {
      this.player.setLevels(this.setups()[0]!)
    } else this.player.restart(this.setups())
  }

  async savePattern(pattern: Pattern): Promise<void> {
    await db.saveItem('patterns', pattern)
    this.customPatterns = put(this.customPatterns, pattern)
  }

  async deletePattern(id: string): Promise<void> {
    await db.deleteItem('patterns', id)
    if (this.settings.patternId === id) this.update({ patternId: null })
    this.customPatterns = this.customPatterns.filter((p) => p.id !== id)
  }

  async saveSession(session: Session): Promise<void> {
    await db.saveItem('sessions', session)
    this.sessions = put(this.sessions, session)
  }

  async deleteSession(id: string): Promise<void> {
    await db.deleteItem('sessions', id)
    this.sessions = this.sessions.filter((s) => s.id !== id)
  }

  async saveLog(entry: LogEntry): Promise<void> {
    await db.saveItem('logs', entry)
    this.logs = put(this.logs, entry).sort((a, b) => b.date - a.date)
  }

  async deleteLog(id: string): Promise<void> {
    await db.deleteItem('logs', id)
    this.logs = this.logs.filter((entry) => entry.id !== id)
  }

  /** Answers the first question. Null skips it. */
  async answer(result: { clean: boolean; bpm: number } | null): Promise<void> {
    const { pattern, subdivision, seconds } = this.questions[0]!
    if (result) {
      const entry = { patternId: pattern.id, patternName: pattern.name, subdivision, seconds: Math.round(seconds) }
      await this.saveLog({ id: crypto.randomUUID(), date: Date.now(), ...entry, ...result })
    }
    this.questions = this.questions.slice(1)
  }

  get data(): Data {
    return { settings: this.settings, patterns: this.customPatterns, sessions: this.sessions, logs: this.logs }
  }

  /** Replaces everything with a checked backup. */
  async restore({ settings, patterns, sessions, logs }: Data): Promise<void> {
    this.player.stop()
    clearTimeout(this.saveTimer)
    this.saveTimer = undefined
    await db.replaceData({ settings, patterns, sessions, logs })
    this.settings = settings
    this.customPatterns = patterns
    this.sessions = sessions
    this.logs = logs.toSorted((a, b) => b.date - a.date)
    this.questions = []
    this.player.setMix(toMix(settings))
  }

  /** Call directly from a tap. */
  startSession(session: Session): void {
    if (this.playing) this.player.stop()
    this.session = session
    this.sessionDone = false
    this.practised.clear()
    this.goToBlock(0)
    this.toggle()
  }

  skipBlock(): void {
    if (this.blockIndex + 1 === this.session!.blocks.length) {
      this.player.stop()
      this.finishSession(true)
      return
    }
    this.goToBlock(this.blockIndex + 1)
    this.player.restart(this.setups(), true)
  }

  endSession(): void {
    this.player.stop()
    this.finishSession(false)
  }

  closeSession(): void {
    this.session = null
    this.stopReason = null
    this.bar = 0
  }

  /** Goes to the questions. Without any, a completed session says so and an ended one just closes. */
  private finishSession(complete: boolean): void {
    if (this.ask(this.session!.name, complete) || !complete) this.closeSession()
    else this.sessionDone = true
  }

  /** Turns what was played into questions. False when nothing was played for long enough. */
  private ask(session: string | null, complete: boolean): boolean {
    const played = [...this.practised.values()]
      // Beat lengths add up to 59.999… at some tempos.
      .map((practised) => ({ ...practised, seconds: Math.round(practised.seconds * 1000) / 1000 }))
      .filter(({ seconds }) => seconds >= ASK_AFTER_SECONDS)
    this.practised.clear()
    this.questions = [
      ...this.questions,
      ...played.map((practised, i) => {
        const minutes = Math.floor(practised.seconds / 60)
        const time = `${minutes} min ${Math.floor(practised.seconds % 60)} sec`
        const place = played.length > 1 ? `, pattern ${i + 1} of ${played.length}` : ''
        return {
          ...practised,
          title: !session ? 'Practice stopped' : complete ? 'Session complete' : 'Session ended',
          detail: session ? `${session}${place}` : `${time} on the metronome`,
        }
      }),
    ]
    return played.length > 0
  }

  /** Adds one heard beat to the pattern being played. */
  private count(setup: Setup, tick: number): void {
    const { pattern, subdivision } = this.session?.blocks[setup.block] ?? { pattern: this.pattern, subdivision: this.settings.subdivision }
    if (tick < 0 || !pattern || this.preview) return
    const key = recordKey({ patternId: pattern.id, subdivision })
    const bpm = bpmAt(barAt(tick, setup), setup)
    const seconds = (this.practised.get(key)?.seconds ?? 0) + setup.beatTicks * secondsPerTick(bpm)
    // A tempo the trainer only just reached is not one to record.
    const stepBpm = fullStepBpm(barAt(tick + setup.beatTicks, setup), setup)
    const lastBpm = setup.trainer ? (stepBpm ?? setup.trainer.start) : this.session ? bpm : this.settings.bpm
    this.practised.set(key, { pattern, subdivision, seconds, lastBpm, fullStep: stepBpm !== null })
  }

  private goToBlock(index: number): void {
    this.blockIndex = index
    this.heard = null
    this.tick = 0
    this.show(blockSetup(this.session!.blocks[index]!, index, 0, 0), 0)
  }

  private saveNow(): void {
    if (this.saveTimer === undefined) return
    clearTimeout(this.saveTimer)
    this.saveTimer = undefined
    void db.saveSettings(this.settings)
  }

  /** What to play, in order. A resumed session starts at the bar it was paused in. */
  private setups(): Setup[] {
    if (this.session) {
      return this.session.blocks
        .map((block, i) => blockSetup(block, i, this.settings.countInBars, i === this.blockIndex ? this.bar : 0))
        .slice(this.blockIndex)
    }
    if (!this.preview) return [toSetup(this.settings, this.pattern)]
    const settings = { ...withPattern(this.settings, this.preview), trainerOn: false, gapOn: false, countInBars: 0 }
    return [toSetup(settings, this.preview)]
  }

  private follow = () => {
    this.frame = requestAnimationFrame(this.follow)
    const position = this.player.position()
    if (!position) return
    for (const beat of position.beats) this.count(beat.setup, beat.tick)
    if (position.ended) return this.player.stop('finished')
    const { setup, tick } = position
    // After a skip, the old block can still be heard until the next beat.
    if (this.session && setup.block < this.blockIndex) return
    this.countingIn = tick < 0
    this.beat = position.beat
    this.heard = setup
    this.tick = tick
    this.show(setup, tick)
    this.beatPart = Math.min(1, position.age / (setup.beatTicks * secondsPerTick(this.bpm)))
    this.cueHidden = tick >= 0 && isSilent(this.bar, setup.gap) && !this.settings.cueInSilentBars
    this.noteIndex = this.cueHidden ? null : position.noteIndex
  }

  private show(setup: Setup, tick: number): void {
    const playedTicks = Math.max(0, tick)
    this.bar = barAt(playedTicks, setup)
    this.bpm = bpmAt(this.bar, setup)
    this.gap = setup.gap
    if (!this.session) return
    this.blockIndex = setup.block
    const inBar = (playedTicks % (setup.beats.length * setup.beatTicks)) * secondsPerTick(this.bpm)
    const length = this.session.blocks[setup.block]!.minutes * 60
    this.secondsLeft = Math.max(0, length - secondsBefore(this.bar, setup) - inBar)
  }

  private stopped(reason: StopReason): void {
    cancelAnimationFrame(this.frame)
    this.playing = false
    // The editor has nowhere to show why a preview stopped, and the Metronome screen would show it later.
    this.stopReason = this.preview ? null : reason
    this.preview = null
    this.beat = null
    this.countingIn = false
    this.noteIndex = null
    this.heard = null
    this.tick = 0
    this.cueHidden = false
    if (this.session) {
      if (reason === 'finished') this.finishSession(true)
    } else {
      this.bar = 0
      const practised = this.practised.size > 0
      this.tooShort = !this.ask(null, true) && practised
    }
  }
}
