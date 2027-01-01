import { barsFor, type Gap, type Setup, type Trainer } from '../engine/timeline'
import { DEFAULT_SETTINGS, allowed, defaultBeats, toSetup, type Settings, type Signature, type Subdivision } from './metronome'
import type { Pattern } from './patterns'

export interface Block {
  id: string
  /** A copy, so deleting or editing the original does not change the session. */
  pattern: Pattern
  signature: Signature
  subdivision: Subdivision
  minutes: number
  bpm: number
  trainerOn: boolean
  trainer: Trainer
  gapOn: boolean
  gap: Gap
}

export interface Session {
  id: string
  name: string
  blocks: Block[]
}

export const MAX_MINUTES = 60

export function newBlock(pattern: Pattern, settings: Settings): Block {
  return {
    id: crypto.randomUUID(),
    pattern,
    signature: '4/4',
    subdivision: pattern.subdivision,
    minutes: 5,
    bpm: settings.bpm,
    trainerOn: false,
    trainer: settings.trainer,
    gapOn: false,
    gap: settings.gap,
  }
}

export function withBlockPattern(block: Block, pattern: Pattern): Block {
  return { ...block, pattern, subdivision: allowed(pattern.subdivision, block.signature) }
}

export function withBlockSignature(block: Block, signature: Signature): Block {
  return { ...block, signature, subdivision: allowed(block.subdivision, signature) }
}

/** The block's length does not include its count-in. A session always counts in, so there is time to change. */
export function blockSetup(block: Block, index: number, countInBars: number, firstBar: number): Setup {
  const { signature, subdivision, bpm, trainerOn, trainer, gapOn, gap } = block
  const settings = { ...DEFAULT_SETTINGS, signature, subdivision, bpm, trainerOn, trainer, gapOn, gap, beats: defaultBeats(signature) }
  const setup = { ...toSetup(settings, block.pattern), countInBars: Math.max(1, countInBars), block: index, firstBar }
  return { ...setup, bars: barsFor(block.minutes * 60, setup) }
}

export function tempoText(block: Block): string {
  return block.trainerOn ? `${block.trainer.start} to ${block.trainer.target} BPM` : `${block.bpm} BPM`
}

export function totalMinutes(session: Session): number {
  return session.blocks.reduce((sum, block) => sum + block.minutes, 0)
}

export function formatTime(seconds: number): string {
  const whole = Math.ceil(seconds)
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, '0')}`
}
