/**
 * The phoneme content library for the Learn lessons: for each letter, its
 * usual sound, how the mouth makes it, and three example words.
 *
 * The data is in phonics.json, because the sound generator
 * (tools/sound-gen) reads the same file to make the audio and mouth
 * animation for every sound, letter name and word, in every voice.
 *
 * - `kind` decides how the sound is spoken. A continuant (m, s, f…) or a
 *   short vowel is held long: the generator asks Azure for the sound three
 *   times in a row, which comes out as one long sound. A stop (b d g p t k)
 *   cannot be held, so it is a short pop, and the mouth picture and the
 *   "how to" line carry the lesson. Other short sounds (h j q w x y) are the
 *   same.
 * - `words`: each word starts with the letter's usual sound, except for x:
 *   no common word starts with /ks/, so its words end with it. `ipa` has one
 *   value per letter (`_` for a silent letter), so each letter can light up
 *   while it is spoken.
 * - `mouth`: the line the parent reads out. Short sentences, one action
 *   each.
 */
import data from './phonics.json'

export type SoundKind = 'continuant' | 'vowel' | 'stop' | 'short'

export type ExampleWord = { word: string; ipa: string; emoji?: string }

export type LetterSound = {
  letter: string
  ipa: string
  kind: SoundKind
  mouth: string
  words: ExampleWord[]
}

export type VoiceInfo = {
  id: string
  azure: string
  label: string
  description: string
}

export const LETTER_SOUNDS = data.letters as LetterSound[]
export const VOICES = data.voices as VoiceInfo[]
export const DEFAULT_VOICE: string = data.defaultVoice
export const VOICE_IDS: readonly string[] = VOICES.map(v => v.id)

const BY_LETTER = new Map(LETTER_SOUNDS.map(l => [l.letter, l]))

export function letterSound(letter: string): LetterSound | undefined {
  return BY_LETTER.get(letter)
}

/** The sound as written for the parent, such as /m/. */
export function soundLabel(sound: LetterSound): string {
  const spelled: Record<string, string> = { q: 'kw', x: 'ks', c: 'k' }
  return `/${spelled[sound.letter] ?? sound.letter}/`
}

/** The letter of the word that has the sound: the first, or the x at the end. */
export function targetIndex(word: string, letter: string): number {
  return Math.max(0, word.indexOf(letter))
}

/** The bundle keys of a letter's sound, name and words. */
export function soundKey(letter: string): string {
  return `phonemes/${letter}`
}

export function nameKey(letter: string): string {
  return `letters/${letter}`
}

export function wordKey(word: string): string {
  return `words/${word}`
}

export function letterKeys(sound: LetterSound): string[] {
  return [
    soundKey(sound.letter),
    nameKey(sound.letter),
    ...sound.words.map(w => wordKey(w.word)),
  ]
}

/** Whether a word teaches the sound at its start (all but x). */
export function soundStartsWord(sound: LetterSound): boolean {
  return sound.words.every(w => w.word.startsWith(sound.letter))
}
