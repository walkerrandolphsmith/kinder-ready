import { createHash } from 'node:crypto'
import fs from 'node:fs'

/**
 * The catalog is the app's phoneme content library
 * (web/src/content/phonics.json): the voices, and for each letter its sound,
 * how the sound is made and three example words. This file turns it into
 * the list of things to synthesize ("jobs"), one per concept and voice.
 */

export type SoundKind = 'continuant' | 'vowel' | 'stop' | 'short'

export type CatalogWord = {
  word: string
  /** One IPA value per letter, separated by spaces; `_` marks a silent letter. */
  ipa: string
  emoji?: string
}

export type CatalogLetter = {
  letter: string
  ipa: string
  kind: SoundKind
  mouth: string
  words: CatalogWord[]
}

export type CatalogVoice = {
  id: string
  azure: string
  label: string
  description: string
}

export type Catalog = {
  rate: string
  voices: CatalogVoice[]
  defaultVoice: string
  letters: CatalogLetter[]
}

/** The three concept folders of the runtime bundle. */
export type ConceptKind = 'phonemes' | 'letters' | 'words'

export type LetterIpa = { char: string; ipa: string }

/** One concept: a letter sound, a letter name or a word. */
export type Concept = {
  /** Path in the bundle, such as `phonemes/m` or `words/mom`. */
  key: string
  kind: ConceptKind
  /** What the app shows: the letter or the word. */
  text: string
  letters: LetterIpa[]
  /** What goes inside <prosody>: plain text or a <phoneme> element. */
  ssmlInner: string
}

export type Job = Concept & {
  voice: CatalogVoice
  ssml: string
  /** Names the cache entry: changes when anything sent to Azure changes. */
  hash: string
}

/** Bump to make every cache entry stale (for example, a new event format). */
export const CACHE_VERSION = 1
export const OUTPUT_FORMAT = 'Audio24Khz48KBitRateMonoMp3'

export function readCatalog(file: string): Catalog {
  const catalog = JSON.parse(fs.readFileSync(file, 'utf8')) as Catalog
  const problems = catalogProblems(catalog)
  if (problems.length > 0)
    throw new Error(`catalog ${file} is not valid:\n  ${problems.join('\n  ')}`)
  return catalog
}

export function catalogProblems(catalog: Catalog): string[] {
  const problems: string[] = []
  if (!Array.isArray(catalog.voices) || catalog.voices.length === 0)
    problems.push('no voices')
  if (!catalog.voices?.some(v => v.id === catalog.defaultVoice))
    problems.push(`defaultVoice "${catalog.defaultVoice}" is not in voices`)
  for (const letter of catalog.letters ?? []) {
    if (!/^[a-z]$/.test(letter.letter))
      problems.push(`letter "${letter.letter}" is not one lowercase letter`)
    for (const word of letter.words) {
      const parts = word.ipa.split(' ')
      if (parts.length !== word.word.length)
        problems.push(
          `${letter.letter}: "${word.word}" has ${parts.length} IPA values for ${word.word.length} letters`,
        )
      if (!word.word.includes(letter.letter))
        problems.push(
          `${letter.letter}: "${word.word}" does not have the letter`,
        )
    }
  }
  return problems
}

/**
 * The sound alone. A continuant or vowel repeats its IPA three times, which
 * Azure reads as one long sound (the IPA length mark is ignored). A stop
 * (b d g p t k) and the other short sounds use the bare IPA: Azure cannot
 * make them longer, so the app teaches them as a short pop.
 */
export function soundSsml(letter: CatalogLetter): string {
  const long = letter.kind === 'continuant' || letter.kind === 'vowel'
  const ph = long ? letter.ipa.repeat(3) : letter.ipa
  return `<phoneme alphabet="ipa" ph="${ph}">${letter.letter}</phoneme>`
}

export function concepts(catalog: Catalog): Concept[] {
  const list: Concept[] = []
  const seen = new Set<string>()
  const add = (concept: Concept) => {
    // A word can be an example for two letters (fox: f and x).
    if (seen.has(concept.key)) return
    seen.add(concept.key)
    list.push(concept)
  }
  for (const letter of catalog.letters) {
    const own = [{ char: letter.letter, ipa: letter.ipa }]
    add({
      key: `phonemes/${letter.letter}`,
      kind: 'phonemes',
      text: letter.letter,
      letters: own,
      ssmlInner: soundSsml(letter),
    })
    add({
      key: `letters/${letter.letter}`,
      kind: 'letters',
      text: letter.letter,
      letters: [{ char: letter.letter, ipa: '' }],
      ssmlInner: `<say-as interpret-as="characters">${letter.letter.toUpperCase()}</say-as>`,
    })
    for (const word of letter.words) {
      const ipa = word.ipa.split(' ')
      add({
        key: `words/${word.word}`,
        kind: 'words',
        text: word.word,
        letters: [...word.word].map((char, i) => ({
          char,
          ipa: ipa[i] === '_' ? '' : (ipa[i] ?? ''),
        })),
        ssmlInner: word.word,
      })
    }
  }
  return list
}

export function buildSsml(voice: string, rate: string, inner: string): string {
  return (
    '<speak version="1.0" xmlns="http://www.w3.org/2001/10/synthesis" xmlns:mstts="http://www.w3.org/2001/mstts" xml:lang="en-US">' +
    `<voice name="${voice}"><mstts:viseme type="redlips_front"/><prosody rate="${rate}">${inner}</prosody></voice></speak>`
  )
}

export function jobHash(azureVoice: string, ssml: string): string {
  return createHash('sha256')
    .update(
      JSON.stringify({
        v: CACHE_VERSION,
        azureVoice,
        ssml,
        format: OUTPUT_FORMAT,
      }),
    )
    .digest('hex')
    .slice(0, 24)
}

/** Every concept in every voice, or only the voices named. */
export function jobs(catalog: Catalog, voiceIds?: string[]): Job[] {
  const voices = voiceIds
    ? catalog.voices.filter(v => voiceIds.includes(v.id))
    : catalog.voices
  return concepts(catalog).flatMap(concept =>
    voices.map(voice => {
      const ssml = buildSsml(voice.azure, catalog.rate, concept.ssmlInner)
      return { ...concept, voice, ssml, hash: jobHash(voice.azure, ssml) }
    }),
  )
}

/** Characters Azure bills: the spoken text plus phoneme values. Approximate. */
export function billedChars(inner: string): number {
  const ph = [...inner.matchAll(/ph="([^"]*)"/g)].map(m => m[1]).join('')
  return inner.replace(/<[^>]*>/g, '').length + ph.length
}
