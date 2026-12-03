import { letterKeys, type LetterSound, VOICES } from '@/content/phonics'

import { pick, type Rng } from './random'
import type { VoiceChoice } from './storage'

/**
 * The letter sounds are made ahead of time by tools/sound-gen, run locally
 * with the Azure key, and committed under web/public/sounds. They are served
 * as static files under /sounds:
 *
 *   /sounds/manifest.json                  the voices and the concepts in each
 *   /sounds/<concept>/<voice>/metadata.json  timing (see EntryMetadata)
 *   /sounds/<concept>/<voice>/audio.mp3
 *   /sounds/<concept>/<voice>/mouth.svg      Azure's animated mouth
 *
 * A concept is `phonemes/m` (the sound), `letters/m` (the name) or
 * `words/mom`. The build and the app need no Azure key.
 *
 * Audio and mouth share one clock: the audio element's currentTime. The
 * mouth and the letter highlights are pure functions of it (below), so they
 * cannot drift from what is heard.
 */

export const SOUNDS_BASE = '/sounds'

export type ManifestVoice = { id: string; label: string; description: string }

export type SoundManifest = {
  version: 1
  generatedAt: string
  defaultVoice: string
  voices: ManifestVoice[]
  /** Concept key to the ids of the voices it is packaged in. */
  entries: Record<string, string[]>
}

export type LetterSpan = { char: string; startMs: number; endMs: number }

export type EntryMetadata = {
  key: string
  text: string
  voice: string
  audio: string
  mouth: string | null
  durationMs: number
  /** Mouth time = audio time minus this, so the mouth matches the speech. */
  syncOffsetMs: number
  /** svg.setCurrentTime(mouthSec + svgTimeOffsetSec). */
  svgTimeOffsetSec: number | null
  letters: LetterSpan[]
}

export type LoadedEntry = EntryMetadata & {
  audioUrl: string
  /** The mouth SVG markup, or null when the entry has none. */
  svg: string | null
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

/** Null when the data is not a usable manifest. */
export function parseManifest(value: unknown): SoundManifest | null {
  if (!isRecord(value) || value.version !== 1) return null
  if (!Array.isArray(value.voices) || !isRecord(value.entries)) return null
  const voices = value.voices.filter(
    (v): v is ManifestVoice =>
      isRecord(v) && typeof v.id === 'string' && typeof v.label === 'string',
  )
  if (voices.length === 0) return null
  const entries: Record<string, string[]> = {}
  for (const [key, list] of Object.entries(value.entries))
    if (Array.isArray(list))
      entries[key] = list.filter((v): v is string => typeof v === 'string')
  return {
    version: 1,
    generatedAt: String(value.generatedAt ?? ''),
    defaultVoice:
      typeof value.defaultVoice === 'string'
        ? value.defaultVoice
        : (voices[0]?.id ?? ''),
    voices,
    entries,
  }
}

export function entryBase(key: string, voice: string): string {
  return `${SOUNDS_BASE}/${key}/${voice}/`
}

/** The voices that have every sound, name and word of this letter. */
export function voicesForLetter(
  manifest: SoundManifest,
  sound: LetterSound,
): string[] {
  const keys = letterKeys(sound)
  return manifest.voices
    .map(v => v.id)
    .filter(id => keys.every(k => manifest.entries[k]?.includes(id)))
}

export function letterReady(manifest: SoundManifest, sound: LetterSound) {
  return voicesForLetter(manifest, sound).length > 0
}

/**
 * The voice for one letter of a lesson: the pinned voice when it has the
 * letter, a random one for 'mix', and otherwise the manifest's default (or
 * any voice that has the letter).
 */
export function chooseVoice(
  choice: VoiceChoice,
  available: string[],
  fallback: string,
  rng: Rng,
): string | null {
  if (available.length === 0) return null
  if (choice === 'mix') return pick(rng, available)
  if (available.includes(choice)) return choice
  if (available.includes(fallback)) return fallback
  return available[0] ?? null
}

/** The voices to offer, in the content library's order, with their labels. */
export function offeredVoices(manifest: SoundManifest): ManifestVoice[] {
  const order = VOICES.map(v => v.id)
  return [...manifest.voices].sort(
    (a, b) => order.indexOf(a.id) - order.indexOf(b.id),
  )
}

/** Mouth time in milliseconds for an audio time in seconds. */
export function mouthTimeMs(audioSec: number, syncOffsetMs: number): number {
  return audioSec * 1000 - syncOffsetMs
}

/** The SVG document time that shows the mouth at a mouth time. */
export function svgTimeSec(mouthMs: number, svgTimeOffsetSec: number): number {
  return Math.max(0, mouthMs / 1000 + svgTimeOffsetSec)
}

/**
 * The letters being spoken at a mouth time. A silent letter shares the
 * span of the letter before it, so "ck" lights up together.
 */
export function activeLetters(
  letters: LetterSpan[],
  mouthMs: number,
): number[] {
  const found: number[] = []
  letters.forEach((l, i) => {
    if (mouthMs >= l.startMs && mouthMs < l.endMs) found.push(i)
  })
  return found
}

/**
 * The mouth time at which the mouth shows a letter's sound. Azure's SVG
 * reaches each viseme's pose at that viseme's offset, which is where the
 * letter's span starts. The still mouth in a lesson ("static articulation")
 * is the animation held at this time.
 */
export function poseTimeMs(
  entry: Pick<EntryMetadata, 'letters'>,
  index: number,
): number {
  const span = entry.letters[index] ?? entry.letters[0]
  return span ? span.startMs + 1 : 0
}

let counter = 0

/**
 * Gives every id in the SVG a unique prefix, so two mouths on one page do
 * not clash: Azure's animation steps start on `begin="<other step id>.end"`,
 * which would otherwise hit the other mouth's steps. Also lets the SVG fill
 * its box instead of its fixed 1200px size.
 */
export function namespaceSvg(svg: string, prefix = `m${++counter}-`): string {
  const ids = new Set([...svg.matchAll(/\sid="([^"]+)"/g)].map(m => m[1]))
  let out = svg.replace(/\sid="([^"]+)"/g, (_, id) => ` id="${prefix}${id}"`)
  out = out.replace(/(begin|end)="([^"]+)"/g, (_, attr, value: string) => {
    const fixed = value
      .split(';')
      .map(part => {
        const m = part.trim().match(/^([^.\s]+)(\..+)$/)
        return m?.[1] && ids.has(m[1]) ? `${prefix}${m[1]}${m[2]}` : part
      })
      .join(';')
    return `${attr}="${fixed}"`
  })
  out = out.replace(/url\(#([^)]+)\)/g, (match, id) =>
    ids.has(id) ? `url(#${prefix}${id})` : match,
  )
  out = out.replace(/(xlink:href|href)="#([^"]+)"/g, (match, attr, id) =>
    ids.has(id) ? `${attr}="#${prefix}${id}"` : match,
  )
  return out.replace(
    /<svg\b([^>]*)>/,
    (_, attrs: string) =>
      `<svg${attrs.replace(/\s(width|height)="[^"]*"/g, '')} width="100%" height="100%" preserveAspectRatio="xMidYMid meet" aria-hidden="true" focusable="false">`,
  )
}
