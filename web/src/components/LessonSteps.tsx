'use client'

import { useEffect, useRef, useState } from 'react'

import {
  type LetterSound,
  nameKey,
  soundKey,
  soundLabel,
  targetIndex,
  wordKey,
} from '@/content/phonics'
import { type LoadedEntry, poseTimeMs } from '@/lib/sounds'
import type { LearnMode } from '@/lib/storage'

import { Mouth, type Speaker, SpokenText } from './Speaker'

/** The three lesson screens' content: the letter, the mouth, the words. */

export const bigButton =
  'flex min-h-20 items-center justify-center gap-3 rounded-full px-8 text-2xl font-bold shadow-md disabled:opacity-40'

function PlayButton({
  entry,
  speaker,
  label,
  primary = true,
  test,
}: {
  entry: LoadedEntry | null | undefined
  speaker: Speaker
  label: string
  primary?: boolean
  test: string
}) {
  const playing = Boolean(entry && speaker.playing === entry)
  return (
    <button
      type="button"
      disabled={!entry}
      onClick={() => entry && void speaker.play(entry)}
      className={`${bigButton} ${
        primary
          ? 'bg-brand-600 text-white hover:bg-brand-700'
          : 'border-2 border-brand-600 bg-white text-brand-700 hover:bg-brand-50'
      }`}
      aria-pressed={playing}
      data-test={test}
    >
      <span aria-hidden="true">{playing ? '🔊' : '▶'}</span>
      {label}
    </button>
  )
}

/** A: the letter, the mouth and the sound. C uses it too, with marks below. */
export function SoundStep({
  mode,
  sound,
  entries,
  speaker,
  showTip,
  autoPlay,
}: {
  mode: LearnMode
  sound: LetterSound
  entries: Record<string, LoadedEntry> | null
  speaker: Speaker
  showTip: boolean
  autoPlay: boolean
}) {
  const entry = entries?.[soundKey(sound.letter)] ?? null
  const name = entries?.[nameKey(sound.letter)]
  const played = useRef(false)

  // Say it back starts with the sound. A blocked play leaves the button.
  useEffect(() => {
    if (!autoPlay || !entry || played.current) return
    played.current = true
    void speaker.play(entry)
  }, [autoPlay, entry, speaker])

  return (
    <div className="grid h-full items-center gap-4 landscape:grid-cols-2">
      <div className="flex flex-col items-center gap-4">
        <SpokenText
          entry={entry}
          text={`${sound.letter.toUpperCase()}${sound.letter}`}
          target={-1}
          speaker={speaker}
          className="text-[min(22vh,22vw)]"
          sameLetter
        />
        <p
          className="text-3xl font-bold text-brand-700"
          data-test="sound-label"
        >
          {soundLabel(sound)}
        </p>
        <div className="flex flex-wrap justify-center gap-3">
          <PlayButton
            entry={entry}
            speaker={speaker}
            label={mode === 'say' ? 'Hear it again' : 'Hear the sound'}
            test="play-sound"
          />
          {mode === 'sound' ? (
            <PlayButton
              entry={name}
              speaker={speaker}
              label="Hear the name"
              primary={false}
              test="play-name"
            />
          ) : null}
        </div>
      </div>
      <div className="flex flex-col items-center gap-3">
        <Mouth
          entry={entry}
          restMs={entry ? poseTimeMs(entry, 0) : 0}
          speaker={speaker}
          className="aspect-square w-[min(80vw,46vh)] landscape:w-[min(42vw,58vh)]"
        />
        {showTip ? (
          <p
            className={`max-w-xl rounded-2xl p-3 text-center text-xl ${
              mode === 'say' ? 'bg-amber-50' : 'bg-brand-50'
            }`}
            data-test="mouth-tip"
          >
            {sound.mouth}
          </p>
        ) : null}
      </div>
    </div>
  )
}

/** B: each word lights up letter by letter; the lesson's letter is colored. */
export function WordsStep({
  sound,
  entries,
  speaker,
}: {
  sound: LetterSound
  entries: Record<string, LoadedEntry> | null
  speaker: Speaker
}) {
  const [wordIndex, setWordIndex] = useState(0)
  const word = sound.words[wordIndex] ?? sound.words[0]
  if (!word) return null
  const entry = entries?.[wordKey(word.word)] ?? null
  const target = targetIndex(word.word, sound.letter)

  return (
    <div className="grid h-full items-center gap-4 landscape:grid-cols-2">
      <div className="flex flex-col items-center gap-4">
        <span
          className="flex items-center gap-4"
          data-test="lesson-word"
          data-word={word.word}
        >
          <SpokenText
            entry={entry}
            text={word.word}
            target={target}
            speaker={speaker}
            style={{
              fontSize: `min(18vh, ${Math.round(70 / Math.max(word.word.length, 3))}vw)`,
            }}
          />
          {word.emoji ? (
            <span aria-hidden="true" className="emoji text-[min(12vh,14vw)]">
              {word.emoji}
            </span>
          ) : null}
        </span>
        <PlayButton
          entry={entry}
          speaker={speaker}
          label="Hear the word"
          test="play-word"
        />
        <div
          className="flex flex-wrap justify-center gap-2"
          role="radiogroup"
          aria-label="Words"
        >
          {sound.words.map((w, i) => (
            <button
              key={w.word}
              type="button"
              role="radio"
              aria-checked={i === wordIndex}
              onClick={() => {
                speaker.stop()
                setWordIndex(i)
              }}
              className={`min-h-14 min-w-24 rounded-full border-4 px-5 text-2xl font-bold ${
                i === wordIndex
                  ? 'border-brand-600 bg-brand-50 text-ink'
                  : 'border-gray-200 bg-white text-muted hover:border-brand-100'
              }`}
              data-test={`word-${w.word}`}
            >
              {w.word}
            </button>
          ))}
        </div>
      </div>
      <Mouth
        entry={entry}
        restMs={entry ? poseTimeMs(entry, target) : 0}
        speaker={speaker}
        className="aspect-square w-[min(80vw,40vh)] justify-self-center landscape:w-[min(42vw,58vh)]"
      />
    </div>
  )
}
