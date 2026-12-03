import fs from 'node:fs'
import path from 'node:path'

import { decodeAudio, speechOnsetMs } from './audio.ts'
import { audioFile, entryDir, readEntry, type RawEvents } from './cache.ts'
import type { Catalog, Job } from './catalog.ts'
import {
  letterTimeline,
  svgTimeOffsetSec,
  type LetterSpan,
} from './timeline.ts'

/**
 * validate and package: both run offline from the cache, so repackaging
 * never costs an Azure call.
 */

export type Problem = { job: string; message: string; warning?: boolean }

export function jobTag(job: Job): string {
  return `${job.key} (${job.voice.id})`
}

export function entryProblems(
  job: Job,
  events: RawEvents | null,
  cache: string,
): Problem[] {
  const tag = jobTag(job)
  if (!events) return [{ job: tag, message: 'not generated' }]
  const problems: Problem[] = []
  const add = (message: string, warning = false) =>
    problems.push({ job: tag, message, ...(warning ? { warning } : {}) })
  const audio = audioFile(entryDir(cache, job.hash))
  if (!audio || fs.statSync(audio).size < 200) add('audio missing or empty')
  if (events.visemes.length === 0) add('no visemes')
  events.visemes.forEach((v, i) => {
    const before = events.visemes[i - 1]
    if (before && v.offsetMs < before.offsetMs)
      add(`viseme ${i} goes back in time`)
  })
  const last = events.visemes.at(-1)
  if (last && last.offsetMs > events.audioDurationMs + 50)
    add(
      `last viseme at ${last.offsetMs} ms is after the audio ends (${events.audioDurationMs} ms)`,
    )
  if (!events.svg) add('no SVG mouth animation')
  else if (svgTimeOffsetSec(events.svg, events.visemes) === null)
    add('SVG animation has no timing to line up with the audio')
  if (
    letterTimeline(job.letters, events.visemes, events.audioDurationMs)
      .approximate
  )
    add(
      'letters could not be matched to visemes one by one: their timing is shared evenly',
      true,
    )
  return problems
}

export type Report = {
  problems: Problem[]
  /** Voices whose every entry is present and has no errors. */
  readyVoices: string[]
}

export function validate(catalog: Catalog, jobs: Job[], cache: string): Report {
  const problems: Problem[] = []
  const broken = new Set<string>()
  for (const job of jobs) {
    const found = entryProblems(job, readEntry(cache, job), cache)
    problems.push(...found)
    if (found.some(p => !p.warning)) broken.add(job.voice.id)
  }
  const voices = new Set(jobs.map(j => j.voice.id))
  return {
    problems,
    readyVoices: catalog.voices
      .map(v => v.id)
      .filter(id => voices.has(id) && !broken.has(id)),
  }
}

/**
 * How far the mouth must be held back so it moves when the speech is heard.
 *
 * Each entry's gap is the measured speech onset minus its first spoken
 * viseme. A mouth that leads the sound a little looks natural (the lips
 * close before a hum starts), so only the part of the gap over
 * NATURAL_LEAD_MS is removed.
 *
 * The onset is found by loudness, which misses a quiet first sound such as
 * the /f/ of "fan" and then reads late. So each entry's correction is kept
 * within MAX_SPREAD_MS of its voice's median, and an entry with no
 * measurable onset uses the median. The median is what moves a whole voice:
 * Ava's audio starts about 85 ms after her visemes, so her mouth is held
 * back about 45 ms.
 */
export const NATURAL_LEAD_MS = 40
export const MAX_SPREAD_MS = 25

export function rawSyncMs(
  onsetMs: number | null,
  firstVisemeMs: number | null,
): number | null {
  if (onsetMs === null || firstVisemeMs === null) return null
  return Math.max(0, onsetMs - firstVisemeMs - NATURAL_LEAD_MS)
}

export function median(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b)
  if (sorted.length === 0) return 0
  const mid = Math.floor(sorted.length / 2)
  return sorted.length % 2
    ? (sorted[mid] ?? 0)
    : ((sorted[mid - 1] ?? 0) + (sorted[mid] ?? 0)) / 2
}

/** The correction for each entry of one voice, in the order given. */
export function syncOffsets(raw: (number | null)[]): number[] {
  const voiceMedian = median(raw.filter((r): r is number => r !== null))
  return raw.map(r =>
    Math.round(
      r === null
        ? voiceMedian
        : Math.min(
            voiceMedian + MAX_SPREAD_MS,
            Math.max(voiceMedian - MAX_SPREAD_MS, r),
          ),
    ),
  )
}

export type EntryMetadata = {
  key: string
  kind: Job['kind']
  text: string
  voice: string
  audio: string
  mouth: string | null
  durationMs: number
  /** Where speech starts in the audio file. */
  onsetMs: number | null
  firstVisemeMs: number | null
  /** The mouth and letters use audio time minus this, so they line up with the speech. */
  syncOffsetMs: number
  /** svg.setCurrentTime(mouthSec + svgTimeOffsetSec). */
  svgTimeOffsetSec: number | null
  visemes: { id: number; offsetMs: number }[]
  letters: LetterSpan[]
  approximate: boolean
}

export type Manifest = {
  version: 1
  generatedAt: string
  defaultVoice: string
  voices: { id: string; label: string; description: string }[]
  /** Concept key (such as `phonemes/m`) to the voices it was packaged in. */
  entries: Record<string, string[]>
}

const MARKER = '.sound-gen'

/** Deletes an earlier package, but only a folder this tool made (or an empty one). */
export function clearOutput(output: string): void {
  if (!fs.existsSync(output)) return
  const names = fs.readdirSync(output)
  if (names.length > 0 && !names.includes(MARKER))
    throw new Error(
      `${output} has files this tool did not write; not deleting it`,
    )
  fs.rmSync(output, { recursive: true, force: true })
}

export async function packageBundle(
  catalog: Catalog,
  jobs: Job[],
  cache: string,
  output: string,
  voices: string[],
  log: (line: string) => void = () => {},
): Promise<Manifest> {
  clearOutput(output)
  fs.mkdirSync(output, { recursive: true })
  fs.writeFileSync(
    path.join(output, MARKER),
    'Written by tools/sound-gen. Safe to delete.\n',
  )
  const manifest: Manifest = {
    version: 1,
    generatedAt: '',
    defaultVoice: voices.includes(catalog.defaultVoice)
      ? catalog.defaultVoice
      : (voices[0] ?? catalog.defaultVoice),
    voices: catalog.voices
      .filter(v => voices.includes(v.id))
      .map(({ id, label, description }) => ({ id, label, description })),
    entries: {},
  }
  type Measured = {
    job: Job
    events: RawEvents
    source: string
    onsetMs: number | null
    firstVisemeMs: number | null
  }
  const measured: Measured[] = []
  for (const job of jobs) {
    if (!voices.includes(job.voice.id)) continue
    const events = readEntry(cache, job)
    const source = audioFile(entryDir(cache, job.hash))
    if (!events || !source) throw new Error(`${jobTag(job)} is not generated`)
    measured.push({
      job,
      events,
      source,
      onsetMs: speechOnsetMs(await decodeAudio(source)),
      firstVisemeMs: events.visemes.find(v => v.id !== 0)?.offsetMs ?? null,
    })
  }
  const offsets = new Map<Measured, number>()
  for (const voice of voices) {
    const own = measured.filter(m => m.job.voice.id === voice)
    const list = syncOffsets(
      own.map(m => rawSyncMs(m.onsetMs, m.firstVisemeMs)),
    )
    own.forEach((m, i) => offsets.set(m, list[i] ?? 0))
    if (own.length > 0)
      log(
        `${voice}: mouth held back a median ${median(list)} ms to match the audio (${own.length} entries)`,
      )
  }
  for (const m of measured) {
    const { job, events, source } = m
    const dest = path.join(output, job.key, job.voice.id)
    fs.mkdirSync(dest, { recursive: true })
    const audioName = path.basename(source)
    fs.copyFileSync(source, path.join(dest, audioName))
    if (events.svg) fs.writeFileSync(path.join(dest, 'mouth.svg'), events.svg)
    const timeline = letterTimeline(
      job.letters,
      events.visemes,
      events.audioDurationMs,
    )
    const metadata: EntryMetadata = {
      key: job.key,
      kind: job.kind,
      text: job.text,
      voice: job.voice.id,
      audio: audioName,
      mouth: events.svg ? 'mouth.svg' : null,
      durationMs: events.audioDurationMs,
      onsetMs: m.onsetMs,
      firstVisemeMs: m.firstVisemeMs,
      syncOffsetMs: offsets.get(m) ?? 0,
      svgTimeOffsetSec: svgTimeOffsetSec(events.svg, events.visemes),
      visemes: events.visemes,
      letters: timeline.letters,
      approximate: timeline.approximate,
    }
    fs.writeFileSync(path.join(dest, 'metadata.json'), JSON.stringify(metadata))
    ;(manifest.entries[job.key] ??= []).push(job.voice.id)
  }
  // The newest entry's date, not today's, so repackaging the same entries
  // leaves the committed manifest unchanged.
  manifest.generatedAt = measured.reduce(
    (latest, m) =>
      m.events.generatedAt > latest ? m.events.generatedAt : latest,
    '',
  )
  fs.writeFileSync(
    path.join(output, 'manifest.json'),
    JSON.stringify(manifest, null, 2),
  )
  return manifest
}
