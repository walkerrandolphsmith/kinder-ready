import type { LetterIpa } from './catalog.ts'
import type { Viseme } from './cache.ts'

/** en-US phoneme to Azure viseme id (Azure's "viseme id" table for en-US). */
export const VISEME_OF: Record<string, number> = {
  æ: 1,
  ə: 1,
  ʌ: 1,
  ɑ: 2,
  ɔ: 3,
  ɛ: 4,
  ʊ: 4,
  eɪ: 4,
  ɝ: 5,
  ɚ: 5,
  j: 6,
  i: 6,
  ɪ: 6,
  w: 7,
  u: 7,
  o: 8,
  oʊ: 8,
  aʊ: 9,
  ɔɪ: 10,
  aɪ: 11,
  h: 12,
  ɹ: 13,
  l: 14,
  s: 15,
  z: 15,
  ʃ: 16,
  tʃ: 16,
  dʒ: 16,
  ʒ: 16,
  ð: 17,
  f: 18,
  v: 18,
  d: 19,
  t: 19,
  n: 19,
  θ: 19,
  k: 20,
  g: 20,
  ŋ: 20,
  p: 21,
  b: 21,
  m: 21,
}

/** The viseme of the first phoneme in an IPA value (`ks` starts with k). */
export function firstViseme(ipa: string): number | undefined {
  for (const len of [2, 1]) {
    const id = VISEME_OF[ipa.slice(0, len)]
    if (id !== undefined) return id
  }
  return undefined
}

export type LetterSpan = { char: string; startMs: number; endMs: number }

export type Timeline = {
  letters: LetterSpan[]
  /** True when the letters could not be matched to visemes one by one. */
  approximate: boolean
}

const round = (ms: number) => Math.round(ms * 10) / 10

/**
 * When each letter is spoken, in audio milliseconds, from the visemes. Each
 * sounded letter is matched in order to the next viseme of its phoneme. If
 * that fails (Azure said the word another way), the letters share the speech
 * evenly and the timeline is marked approximate. A silent letter shares the
 * span of the letter before it.
 */
export function letterTimeline(
  letters: LetterIpa[],
  visemes: Viseme[],
  audioDurationMs: number,
): Timeline {
  const spoken = visemes.filter(v => v.id !== 0)
  const firstSpoken = spoken[0]?.offsetMs ?? 0
  const voiced = letters
    .map((letter, index) => ({ ...letter, index }))
    .filter(l => l.ipa !== '')

  let starts: number[] | null = []
  let cursor = 0
  for (const letter of voiced) {
    const want = firstViseme(letter.ipa)
    let i = cursor
    while (i < spoken.length && spoken[i]?.id !== want) i++
    const match = spoken[i]
    if (!match) {
      starts = null
      break
    }
    starts.push(match.offsetMs)
    cursor = i + 1
  }
  const lastStart = starts?.at(-1) ?? firstSpoken
  const speechEnd =
    visemes.find(v => v.id === 0 && v.offsetMs > lastStart)?.offsetMs ??
    audioDurationMs

  let approximate = false
  if (starts === null || voiced.length === 0) {
    approximate = voiced.length > 0
    const count = Math.max(voiced.length, 1)
    const end =
      visemes.findLast(v => v.id === 0 && v.offsetMs > firstSpoken)?.offsetMs ??
      audioDurationMs
    const step = (end - firstSpoken) / count
    starts = Array.from({ length: count }, (_, k) => firstSpoken + k * step)
    return {
      approximate,
      letters: spread(letters, voiced, starts, end),
    }
  }
  return { approximate, letters: spread(letters, voiced, starts, speechEnd) }
}

function spread(
  letters: LetterIpa[],
  voiced: { index: number }[],
  starts: number[],
  end: number,
): LetterSpan[] {
  const spans = starts.map((startMs, k) => ({
    startMs: round(startMs),
    endMs: round(starts[k + 1] ?? end),
  }))
  // No sounded letter (a letter name): every letter gets the whole span.
  if (voiced.length === 0)
    return letters.map(l => ({
      char: l.char,
      ...(spans[0] ?? { startMs: 0, endMs: end }),
    }))
  let current = 0
  return letters.map((letter, index) => {
    const k = voiced.findIndex(v => v.index === index)
    if (k >= 0) current = k
    const span = spans[current] ?? { startMs: 0, endMs: end }
    return { char: letter.char, ...span }
  })
}

/**
 * Azure's SVG holds one SMIL <animate> chain per mouth part. The chain waits
 * a fixed lead-in, then each step lasts until the next viseme. The first
 * step ends on the first spoken viseme's pose, so SVG time = audio time +
 * this offset: the player calls svg.setCurrentTime(audioSec + offset).
 */
export function svgTimeOffsetSec(
  svg: string | null,
  visemes: Viseme[],
): number | null {
  const first = visemes.find(v => v.id !== 0)
  const match = svg?.match(/begin="([\d.]+)s"\s+dur="([\d.]+)s"/)
  if (!match || !first) return null
  return Number(
    (Number(match[1]) + Number(match[2]) - first.offsetMs / 1000).toFixed(4),
  )
}
