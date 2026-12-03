'use client'

import { useRef } from 'react'

import {
  LETTER_SOUNDS,
  letterSound,
  soundLabel,
  wordKey,
} from '@/content/phonics'
import { loadEntry, type ManifestState } from '@/lib/soundLoader'
import { letterReady, offeredVoices } from '@/lib/sounds'
import type { LearnMode, VoiceChoice } from '@/lib/storage'
import { updateSettings, useStore } from '@/lib/store'

import { CheckBadge, tileClass } from './Tile'
import { VoicePicker } from './VoicePicker'

export const MODE_OPTIONS: {
  mode: LearnMode
  title: string
  text: string
  emoji: string
}[] = [
  {
    mode: 'sound',
    title: 'Hear the sound',
    text: 'See the letter and the mouth. Hear the sound. Your child tries it.',
    emoji: '👂',
  },
  {
    mode: 'words',
    title: 'Sounds in words',
    text: 'Hear words with the sound. Each letter lights up when it is said.',
    emoji: '🔤',
  },
  {
    mode: 'say',
    title: 'Say it back',
    text: 'Your child says the sound after the voice. You mark it correct or incorrect.',
    emoji: '🗣️',
  },
]

export function LearnSetup({
  sounds,
  onStart,
}: {
  sounds: ManifestState
  onStart: () => void
}) {
  const { data, loaded } = useStore()
  const { learn, voice } = data.settings
  const manifest = sounds.status === 'ready' ? sounds.manifest : null
  const sample = useRef<HTMLAudioElement | null>(null)

  const ready = (letter: string) => {
    const sound = letterSound(letter)
    return Boolean(manifest && sound && letterReady(manifest, sound))
  }
  const startLetters = learn.letters.filter(ready)

  const toggleLetter = (letter: string) => {
    const has = learn.letters.includes(letter)
    // Keep at least one letter.
    if (has && learn.letters.length === 1) return
    updateSettings({
      learn: {
        ...learn,
        letters: has
          ? learn.letters.filter(l => l !== letter)
          : [...learn.letters, letter].sort(),
      },
    })
  }

  const pickVoice = (choice: VoiceChoice) => {
    updateSettings({ voice: choice })
    if (choice === 'mix' || !manifest) return
    // A short word, so the parent hears the voice before choosing.
    loadEntry(wordKey('sun'), choice)
      .then(entry => {
        sample.current ??= new Audio()
        sample.current.src = entry.audioUrl
        return sample.current.play()
      })
      .catch(() => {})
  }

  return (
    <div
      className="flex flex-col gap-8"
      data-test="learn-setup"
      data-loaded={loaded}
    >
      <h1 className="text-3xl font-bold sm:text-4xl">Learn letter sounds</h1>

      {sounds.status === 'missing' ? (
        <div
          role="status"
          className="rounded-2xl border-2 border-amber-400 bg-amber-50 p-4 text-lg"
          data-test="sounds-missing"
        >
          <p className="font-bold">The sounds are not generated.</p>
          <p className="mt-1 text-base">
            This copy of the app was built without the Azure Speech key, so it
            has no letter sounds. To add them, set the key and build again. The
            README tells you how (“Letter sounds”).
          </p>
        </div>
      ) : null}

      <section aria-labelledby="mode-heading" className="flex flex-col gap-3">
        <h2 id="mode-heading" className="text-xl font-bold">
          1. What to do
        </h2>
        <div
          className="grid gap-3 sm:grid-cols-3"
          role="radiogroup"
          aria-labelledby="mode-heading"
        >
          {MODE_OPTIONS.map(option => {
            const selected = learn.mode === option.mode
            return (
              <button
                key={option.mode}
                type="button"
                role="radio"
                aria-checked={selected}
                onClick={() =>
                  updateSettings({ learn: { ...learn, mode: option.mode } })
                }
                className={`${tileClass(selected)} flex min-h-16 flex-col justify-start pr-12`}
                data-test={`learn-mode-${option.mode}`}
              >
                <CheckBadge selected={selected} />
                <span className="flex items-center gap-2 text-xl font-bold">
                  <span aria-hidden="true" className="emoji text-2xl">
                    {option.emoji}
                  </span>
                  {option.title}
                </span>
                <span className="mt-1 block text-base text-muted">
                  {option.text}
                </span>
              </button>
            )
          })}
        </div>
      </section>

      <section
        aria-labelledby="letters-heading"
        className="flex flex-col gap-1"
      >
        <h2 id="letters-heading" className="text-xl font-bold">
          2. Which letters
        </h2>
        <p className="text-base text-muted">
          Tap a letter to add it or take it out. Each lesson keeps at least one.
        </p>
        <div className="mt-3 grid grid-cols-4 gap-3 sm:grid-cols-6 lg:grid-cols-7">
          {LETTER_SOUNDS.map(sound => {
            const checked = learn.letters.includes(sound.letter)
            const onlyOne = checked && learn.letters.length === 1
            const missing = manifest !== null && !ready(sound.letter)
            return (
              <button
                key={sound.letter}
                type="button"
                role="checkbox"
                aria-checked={checked}
                aria-disabled={onlyOne || undefined}
                aria-label={`${sound.letter.toUpperCase()}${sound.letter}, sound ${soundLabel(sound)}${missing ? ', no sound yet' : ''}`}
                title={
                  onlyOne ? 'Each lesson keeps at least one letter' : undefined
                }
                onClick={() => toggleLetter(sound.letter)}
                className={`${tileClass(checked)} flex min-h-24 flex-col items-start justify-between pr-9 ${missing ? 'opacity-50' : ''}`}
                data-test={`learn-letter-${sound.letter}`}
              >
                <CheckBadge selected={checked} />
                <span className="card-font-andika text-4xl leading-none">
                  {sound.letter.toUpperCase()}
                  {sound.letter}
                </span>
                <span className="text-base text-muted">
                  {soundLabel(sound)}
                </span>
              </button>
            )
          })}
        </div>
      </section>

      {manifest ? (
        <section
          aria-labelledby="lesson-styles-heading"
          className="flex flex-col gap-1"
          data-test="lesson-styles"
        >
          <h2 id="lesson-styles-heading" className="text-xl font-bold">
            3. Lesson styles{' '}
            <span className="text-base font-normal text-muted">
              (like card styles: mix them, or pin one)
            </span>
          </h2>
          <VoicePicker
            value={voice}
            voices={offeredVoices(manifest)}
            onPick={pickVoice}
          />
        </section>
      ) : null}

      <div
        className="sticky bottom-0 -mx-4 flex flex-wrap items-center gap-4 bg-paper/95 px-4 py-3 backdrop-blur"
        style={{ paddingBottom: 'max(env(safe-area-inset-bottom), 0.75rem)' }}
      >
        <button
          type="button"
          onClick={onStart}
          disabled={!loaded || !manifest || startLetters.length === 0}
          className="min-h-20 rounded-full bg-brand-600 px-12 text-3xl font-bold text-white shadow-lg hover:bg-brand-700 disabled:opacity-40"
          data-test="learn-start"
        >
          Start ▶
        </button>
        {sounds.status === 'loading' ? (
          <p className="text-base text-muted" role="status">
            Loading the sounds…
          </p>
        ) : null}
        {manifest && loaded && startLetters.length === 0 ? (
          <p className="text-base text-incorrect" role="status">
            The letters you picked have no sounds yet. Pick another letter.
          </p>
        ) : null}
      </div>
    </div>
  )
}
