// A synthetic stand-in for Azure output, for the generator's unit tests: tone WAV files, made-up
// visemes and a small SMIL mouth SVG shaped like Azure's (a lead-in step,
// then one <animate> per viseme, each beginning on the last one's end).
// Nothing here is Azure output.

import fs from 'node:fs'
import path from 'node:path'

import { type Catalog, type Job, jobs } from '../src/catalog.ts'
import { entryDir, type RawEvents, type Viseme } from '../src/cache.ts'
import { firstViseme } from '../src/timeline.ts'

const RATE = 8000

/** 8-bit mono WAV: silence, then a tone from onsetMs to endMs. */
export function toneWav(
  onsetMs: number,
  endMs: number,
  totalMs: number,
): Uint8Array {
  const frames = Math.round((RATE * totalMs) / 1000)
  const bytes = new Uint8Array(44 + frames)
  const view = new DataView(bytes.buffer)
  const text = (at: number, s: string) =>
    [...s].forEach((c, i) => (bytes[at + i] = c.charCodeAt(0)))
  text(0, 'RIFF')
  view.setUint32(4, 36 + frames, true)
  text(8, 'WAVE')
  text(12, 'fmt ')
  view.setUint32(16, 16, true)
  view.setUint16(20, 1, true)
  view.setUint16(22, 1, true)
  view.setUint32(24, RATE, true)
  view.setUint32(28, RATE, true)
  view.setUint16(32, 1, true)
  view.setUint16(34, 8, true)
  text(36, 'data')
  view.setUint32(40, frames, true)
  for (let i = 0; i < frames; i++) {
    const ms = (i / RATE) * 1000
    const on = ms >= onsetMs && ms < endMs
    bytes[44 + i] =
      128 + (on ? Math.round(60 * Math.sin((2 * Math.PI * 220 * i) / RATE)) : 0)
  }
  return bytes
}

/** One spoken viseme per sounded letter, 150 ms apart from 100 ms. */
export function syntheticVisemes(job: Job): Viseme[] {
  const voiced = job.letters.filter(l => l.ipa !== '')
  const ids = voiced.length > 0 ? voiced.map(l => firstViseme(l.ipa) ?? 1) : [4]
  return [
    { id: 0, offsetMs: 50 },
    ...ids.map((id, i) => ({ id, offsetMs: 100 + i * 150 })),
    { id: 0, offsetMs: 100 + ids.length * 150 },
  ]
}

/** A face with lips whose opening follows the visemes. */
export function syntheticSvg(visemes: Viseme[]): string {
  const lips = (open: number) =>
    `M30,50 Q50,${50 - open} 70,50 Q50,${50 + open} 30,50 Z`
  const steps: string[] = []
  let previous = ''
  visemes.slice(1).forEach((v, i) => {
    const id = `step_${i + 1}`
    const prior = visemes[i] as Viseme
    const dur = i === 0 ? 0.0125 : (v.offsetMs - prior.offsetMs) / 1000
    const begin = i === 0 ? '0.5s' : `${previous}.end`
    steps.push(
      `<animate id="${id}" attributeName="d" begin="${begin}" dur="${dur}s" to="${lips(v.id === 0 ? 1 : 3 + (v.id % 8) * 2)}" fill="freeze"/>`,
    )
    previous = id
  })
  return (
    '<svg width="1200px" height="1200px" viewBox="0 0 100 100" version="1.1" xmlns="http://www.w3.org/2000/svg">' +
    '<desc>Synthetic test mouth, not Azure output</desc><g id="front_start">' +
    '<path id="front_face" d="M10,0 H90 V60 Q50,110 10,60 Z" fill="#ECECEE"/>' +
    `<path id="front_lips" d="${lips(1)}" fill="#D9827F">${steps.join('')}</path>` +
    '</g></svg>'
  )
}

/** Writes a cache entry for every job, with each voice's audio delayed by its own amount. */
export function writeSyntheticCache(
  catalog: Catalog,
  cache: string,
  delayMs: Record<string, number>,
  voices?: string[],
): Job[] {
  const list = jobs(catalog, voices)
  for (const job of list) {
    const visemes = syntheticVisemes(job)
    const first = visemes[1]?.offsetMs ?? 100
    const end = visemes.at(-1)?.offsetMs ?? 400
    const delay = delayMs[job.voice.id] ?? 0
    const dir = entryDir(cache, job.hash)
    fs.mkdirSync(dir, { recursive: true })
    fs.writeFileSync(
      path.join(dir, 'audio.wav'),
      toneWav(first + delay, end + delay, end + delay + 100),
    )
    const events: RawEvents = {
      hash: job.hash,
      key: job.key,
      voice: job.voice.id,
      azureVoice: job.voice.azure,
      ssml: job.ssml,
      billedChars: 0,
      audioDurationMs: end + delay + 100,
      visemes,
      svg: syntheticSvg(visemes),
      generatedAt: '2026-01-01T00:00:00.000Z',
    }
    fs.writeFileSync(
      path.join(dir, 'events.json'),
      JSON.stringify(events, null, 2),
    )
  }
  return list
}

/** The real catalog cut down to a few letters and voices. */
export function smallCatalog(
  catalog: Catalog,
  letters: string[],
  voices: string[],
): Catalog {
  return {
    ...catalog,
    voices: catalog.voices.filter(v => voices.includes(v.id)),
    defaultVoice: voices[0] ?? catalog.defaultVoice,
    letters: catalog.letters.filter(l => letters.includes(l.letter)),
  }
}
