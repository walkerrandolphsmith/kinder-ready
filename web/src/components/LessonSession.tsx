'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'

import {
  type LetterSound,
  nameKey,
  soundKey,
  soundLabel,
  soundStartsWord,
  wordKey,
} from '@/content/phonics'
import { newId, type Rng, shuffle } from '@/lib/random'
import { loadEntry, useEntries } from '@/lib/soundLoader'
import { chooseVoice, type SoundManifest, voicesForLetter } from '@/lib/sounds'
import type { LearnMode, Result, VoiceChoice } from '@/lib/storage'
import { recordAttempt, removeAttempt } from '@/lib/store'

import { bigButton, SoundStep, WordsStep } from './LessonSteps'
import { SessionMenu } from './SessionMenu'
import { useSpeaker } from './Speaker'

export type LessonStep = { sound: LetterSound; voice: string }
export type LessonMark = { letter: string; attemptId: string; result: Result }

/** The letters of a lesson, each with its voice. Say it back is shuffled. */
export function lessonSteps(
  mode: LearnMode,
  sounds: LetterSound[],
  choice: VoiceChoice,
  manifest: SoundManifest,
  rng: Rng,
): LessonStep[] {
  const ordered = mode === 'say' ? shuffle(rng, sounds) : sounds
  return ordered.flatMap(sound => {
    const voice = chooseVoice(
      choice,
      voicesForLetter(manifest, sound),
      manifest.defaultVoice,
      rng,
    )
    return voice ? [{ sound, voice }] : []
  })
}

function stepKeys(mode: LearnMode, sound: LetterSound): string[] {
  if (mode === 'words') return sound.words.map(w => wordKey(w.word))
  if (mode === 'say') return [soundKey(sound.letter)]
  return [soundKey(sound.letter), nameKey(sound.letter)]
}

function cue(mode: LearnMode, sound: LetterSound, retry: boolean): string {
  const label = soundLabel(sound)
  if (mode === 'words')
    return soundStartsWord(sound)
      ? `Say: “What other word starts with ${label}?”`
      : `Say: “What other word ends with ${label}?”`
  if (mode === 'say')
    return retry
      ? 'Say: “Listen again. Watch the mouth.”'
      : 'Say: “Now you say it.”'
  return 'Say: “Now you try!”'
}

/**
 * A Learn lesson, full screen like a practice session. Each step is one
 * letter: hear its sound (A), hear it in words (B), or say it back (C).
 * In Say it back the parent marks each try, and the marks are saved like
 * practice answers, under Letter sounds.
 */
export function LessonSession({
  mode,
  steps,
  sessionId,
  onFinish,
}: {
  mode: LearnMode
  steps: LessonStep[]
  /** Set in Say it back, where marks are saved. */
  sessionId: string | null
  onFinish: (marks: LessonMark[]) => void
}) {
  const [index, setIndex] = useState(0)
  const [marks, setMarks] = useState<LessonMark[]>([])
  const [retry, setRetry] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const speaker = useSpeaker()
  const step = steps[index] as LessonStep
  const keys = useMemo(() => stepKeys(mode, step.sound), [mode, step.sound])
  const loaded = useEntries(keys, step.voice)
  const entries = loaded.status === 'ready' ? loaded.entries : null

  // Fetch the next letter's files while this one is on screen.
  useEffect(() => {
    const next = steps[index + 1]
    if (next)
      for (const key of stepKeys(mode, next.sound))
        loadEntry(key, next.voice).catch(() => {})
  }, [index, mode, steps])

  const advance = useCallback(
    (nextMarks: LessonMark[]) => {
      speaker.stop()
      setRetry(false)
      if (index + 1 >= steps.length) onFinish(nextMarks)
      else setIndex(index + 1)
    },
    [index, steps.length, onFinish, speaker],
  )

  const mark = (result: Result) => {
    if (!sessionId) return
    const attemptId = newId()
    recordAttempt({
      id: attemptId,
      itemId: `sounds:${step.sound.letter}`,
      category: 'sounds',
      variant: 'repeat',
      result,
      at: Date.now(),
      sessionId,
    })
    const next = [...marks, { letter: step.sound.letter, attemptId, result }]
    setMarks(next)
    if (result === 'incorrect') {
      // Show it again: the parent plays the sound once more, then goes on.
      setRetry(true)
      const entry = entries?.[soundKey(step.sound.letter)]
      if (entry) void speaker.play(entry)
      return
    }
    advance(next)
  }

  const undo = () => {
    const last = marks.at(-1)
    if (!last) return
    removeAttempt(last.attemptId)
    setMarks(marks.slice(0, -1))
    speaker.stop()
    setRetry(false)
    const back = steps.findIndex(
      (s, i) => i <= index && s.sound.letter === last.letter,
    )
    if (back >= 0) setIndex(back)
  }

  const skip = () => {
    if (mode !== 'say' || retry) return advance(marks)
    if (!sessionId) return advance(marks)
    const attemptId = newId()
    recordAttempt({
      id: attemptId,
      itemId: `sounds:${step.sound.letter}`,
      category: 'sounds',
      variant: 'repeat',
      result: 'skipped',
      at: Date.now(),
      sessionId,
    })
    const next = [
      ...marks,
      { letter: step.sound.letter, attemptId, result: 'skipped' as const },
    ]
    setMarks(next)
    advance(next)
  }

  return (
    <div
      className="fixed inset-0 flex flex-col bg-white"
      style={{
        paddingTop: 'env(safe-area-inset-top)',
        paddingBottom: 'env(safe-area-inset-bottom)',
        paddingLeft: 'env(safe-area-inset-left)',
        paddingRight: 'env(safe-area-inset-right)',
      }}
      data-test="lesson"
      data-mode={mode}
      data-letter={step.sound.letter}
      data-voice={step.voice}
    >
      <header className="relative z-10 flex items-center gap-3 px-4 py-2 text-base text-muted">
        <span className="min-w-16 tabular-nums" data-test="progress">
          {index + 1} / {steps.length}
        </span>
        <p className="flex-1 truncate text-center" data-test="cue">
          {cue(mode, step.sound, retry)}
        </p>
        <button
          type="button"
          onClick={() => setMenuOpen(true)}
          aria-haspopup="dialog"
          aria-expanded={menuOpen}
          className="flex min-h-14 items-center gap-2 rounded-full border-2 border-gray-300 bg-white px-5 text-lg font-bold text-ink hover:bg-gray-50"
          data-test="session-menu-open"
        >
          <span aria-hidden="true" className="text-2xl leading-none">
            ⋯
          </span>
          More
        </button>
      </header>

      <main
        className="relative min-h-0 flex-1 overflow-y-auto px-4 pb-2"
        data-test="stage"
        data-ready={entries ? 'true' : 'false'}
        data-playing={speaker.playing ? 'true' : 'false'}
      >
        {loaded.status === 'error' ? (
          <p className="p-6 text-center text-xl text-incorrect" role="alert">
            This sound could not be loaded. Skip this letter from the More menu.
          </p>
        ) : mode === 'words' ? (
          <WordsStep
            key={`${index}`}
            sound={step.sound}
            entries={entries}
            speaker={speaker}
          />
        ) : (
          <SoundStep
            key={`${index}`}
            mode={mode}
            sound={step.sound}
            entries={entries}
            speaker={speaker}
            showTip={mode === 'sound' || retry}
            autoPlay={mode === 'say'}
          />
        )}
      </main>

      <footer className="relative z-10 p-3">
        {mode === 'say' && !retry ? (
          <div className="grid grid-cols-[1fr_auto_1fr] items-stretch">
            <button
              type="button"
              onClick={() => mark('incorrect')}
              className="flex min-h-24 items-center justify-center gap-3 rounded-3xl bg-incorrect px-4 text-2xl font-bold text-white shadow-md active:bg-incorrect-dark"
              data-test="mark-incorrect"
            >
              <span aria-hidden="true" className="text-4xl">
                ✗
              </span>
              Incorrect
            </button>
            {/* An empty gap between the two marks makes a mis-tap unlikely. */}
            <div aria-hidden="true" className="w-[14vw] min-w-16" />
            <button
              type="button"
              onClick={() => mark('correct')}
              className="flex min-h-24 items-center justify-center gap-3 rounded-3xl bg-correct px-4 text-2xl font-bold text-white shadow-md active:bg-correct-dark"
              data-test="mark-correct"
            >
              <span aria-hidden="true" className="text-4xl">
                ✓
              </span>
              Correct
            </button>
          </div>
        ) : (
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => advance(marks)}
              className={`${bigButton} min-w-64 bg-brand-600 text-white hover:bg-brand-700`}
              data-test="lesson-next"
            >
              {index + 1 >= steps.length ? 'Finish' : 'Next letter'}{' '}
              <span aria-hidden="true">▶</span>
            </button>
          </div>
        )}
      </footer>

      <SessionMenu
        open={menuOpen}
        onClose={() => setMenuOpen(false)}
        canUndo={marks.length > 0}
        markedCount={marks.length}
        onSkip={skip}
        {...(mode === 'say' ? { onUndo: undo } : {})}
        onEnd={() => {
          speaker.stop()
          onFinish(marks)
        }}
        item="letter"
        session="lesson"
      />
    </div>
  )
}
