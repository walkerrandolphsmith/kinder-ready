import fs from 'node:fs'
import path from 'node:path'

import type { Job } from './catalog.ts'

/**
 * Raw Azure output, one folder per job named by the job's content hash:
 * <cache>/<hash>/{audio.mp3, events.json}. A job whose SSML and voice have
 * not changed finds its folder and is not sent to Azure again, so a rebuild
 * costs nothing. The cache is not in git.
 */

export type Viseme = { id: number; offsetMs: number }

export type RawEvents = {
  hash: string
  key: string
  voice: string
  azureVoice: string
  ssml: string
  billedChars: number
  audioDurationMs: number
  visemes: Viseme[]
  /** Azure's redlips_front SMIL animation, joined from the viseme events. */
  svg: string | null
  generatedAt: string
}

/** The audio file of an entry: Azure output is MP3; test fixtures use WAV. */
export const AUDIO_FILES = ['audio.mp3', 'audio.wav'] as const

export function entryDir(cache: string, hash: string): string {
  return path.join(cache, hash)
}

export function audioFile(dir: string): string | null {
  for (const name of AUDIO_FILES) {
    const file = path.join(dir, name)
    if (fs.existsSync(file)) return file
  }
  return null
}

export function readEntry(cache: string, job: Job): RawEvents | null {
  const dir = entryDir(cache, job.hash)
  try {
    const events = JSON.parse(
      fs.readFileSync(path.join(dir, 'events.json'), 'utf8'),
    ) as RawEvents
    if (events.hash !== job.hash || !audioFile(dir)) return null
    return events
  } catch {
    return null
  }
}

export function hasEntry(cache: string, job: Job): boolean {
  return readEntry(cache, job) !== null
}

/** Writes into a temporary folder, then renames it, so a stopped run leaves no half entry. */
export function writeEntry(
  cache: string,
  events: RawEvents,
  audio: Uint8Array,
): void {
  const dir = entryDir(cache, events.hash)
  const tmp = `${dir}.tmp-${process.pid}`
  fs.rmSync(tmp, { recursive: true, force: true })
  fs.mkdirSync(tmp, { recursive: true })
  fs.writeFileSync(path.join(tmp, 'audio.mp3'), audio)
  fs.writeFileSync(
    path.join(tmp, 'events.json'),
    JSON.stringify(events, null, 2),
  )
  fs.rmSync(dir, { recursive: true, force: true })
  fs.renameSync(tmp, dir)
}
