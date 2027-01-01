import type { Hand, Note } from '../engine/timeline'
import type { Subdivision } from './metronome'

export interface Pattern {
  id: string
  name: string
  /** Notes in reading groups, such as RLRR LRLL. */
  groups: Note[][]
  subdivision: Subdivision
}

function pattern(name: string, sticking: string, subdivision: Subdivision, accent: 'first' | 'last' = 'first'): Pattern {
  const groups = sticking.split(' ').map((group) =>
    [...group].map((hand, i): Note => ({
      hand: hand as Hand,
      level: i === (accent === 'first' ? 0 : group.length - 1) ? 'accent' : 'normal',
    })),
  )
  return { id: name.toLowerCase().replaceAll(' ', '-'), name, groups, subdivision }
}

export const BUILT_IN_PATTERNS: Pattern[] = [
  pattern('Single stroke', 'RLRL', '1/16'),
  pattern('Double stroke', 'RRLL', '1/16'),
  pattern('Triple stroke', 'RRRLLL', 'Triplet'),
  pattern('Single paradiddle', 'RLRR LRLL', '1/16'),
  pattern('Inverted paradiddle', 'RLLR LRRL', '1/16'),
  pattern('Double paradiddle', 'RLRLRR LRLRLL', 'Sextuplet'),
  pattern('Paradiddle-diddle', 'RLRRLL', 'Sextuplet'),
  pattern('Five stroke roll', 'RRLLR LLRRL', '1/16', 'last'),
]

export const MIN_NOTES = 2
export const MAX_NOTES = 16

export function isCustom(pattern: Pattern): boolean {
  return !BUILT_IN_PATTERNS.includes(pattern)
}

/** Splits notes for reading: sixes for triplets and sextuplets, otherwise fours. */
export function groupNotes(notes: Note[], subdivision: Subdivision): Note[][] {
  const size = (subdivision === 'Triplet' || subdivision === 'Sextuplet') && notes.length <= 12 ? 6 : 4
  return Array.from({ length: Math.ceil(notes.length / size) }, (_, i) => notes.slice(i * size, (i + 1) * size))
}

/** Adds alternating notes at the end, or removes notes from the end. */
export function resizeNotes(notes: Note[], length: number): Note[] {
  const resized = notes.slice(0, length)
  while (resized.length < length) {
    resized.push({ hand: resized.at(-1)?.hand === 'R' ? 'L' : 'R', level: 'normal' })
  }
  return resized
}
