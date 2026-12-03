'use client'

import { useState } from 'react'

import { type LetterSound, letterSound, soundLabel } from '@/content/phonics'
import { newId } from '@/lib/random'
import { useSoundManifest } from '@/lib/soundLoader'
import { letterReady } from '@/lib/sounds'
import type { LearnMode } from '@/lib/storage'
import { endSession, getState, startSession } from '@/lib/store'

import { AppShell } from './AppShell'
import { LearnSetup, MODE_OPTIONS } from './LearnSetup'
import {
  type LessonMark,
  LessonSession,
  type LessonStep,
  lessonSteps,
} from './LessonSession'

type Phase =
  | { name: 'setup' }
  | {
      name: 'lesson'
      id: string
      mode: LearnMode
      steps: LessonStep[]
      sessionId: string | null
    }
  | { name: 'done'; mode: LearnMode; steps: LessonStep[]; marks: LessonMark[] }

/** Learn: pick a lesson, then the full-screen lesson, then a short summary. */
export function LearnApp() {
  const sounds = useSoundManifest()
  const [phase, setPhase] = useState<Phase>({ name: 'setup' })

  const start = () => {
    if (sounds.status !== 'ready') return
    const { settings } = getState().data
    const chosen = settings.learn.letters
      .map(letterSound)
      .filter(
        (s): s is LetterSound =>
          s !== undefined && letterReady(sounds.manifest, s),
      )
    const steps = lessonSteps(
      settings.learn.mode,
      chosen,
      settings.voice,
      sounds.manifest,
      Math.random,
    )
    if (steps.length === 0) return
    let sessionId: string | null = null
    // Only Say it back has marks, so only it is saved as a session.
    if (settings.learn.mode === 'say') {
      sessionId = newId()
      startSession({
        id: sessionId,
        startedAt: Date.now(),
        flow: 'learn',
        categories: ['sounds'],
        length: steps.length,
      })
    }
    setPhase({
      name: 'lesson',
      id: newId(),
      mode: settings.learn.mode,
      steps,
      sessionId,
    })
  }

  if (phase.name === 'lesson')
    return (
      <LessonSession
        key={phase.id}
        mode={phase.mode}
        steps={phase.steps}
        sessionId={phase.sessionId}
        onFinish={marks => {
          if (phase.sessionId) endSession(phase.sessionId, Date.now())
          setPhase({
            name: 'done',
            mode: phase.mode,
            steps: phase.steps,
            marks,
          })
        }}
      />
    )

  return (
    <AppShell>
      {phase.name === 'done' ? (
        <LessonSummary
          mode={phase.mode}
          steps={phase.steps}
          marks={phase.marks}
          onAgain={start}
          onDone={() => setPhase({ name: 'setup' })}
        />
      ) : (
        <LearnSetup sounds={sounds} onStart={start} />
      )}
    </AppShell>
  )
}

function LessonSummary({
  mode,
  steps,
  marks,
  onAgain,
  onDone,
}: {
  mode: LearnMode
  steps: LessonStep[]
  marks: LessonMark[]
  onAgain: () => void
  onDone: () => void
}) {
  const correct = marks.filter(m => m.result === 'correct').length
  const answered = marks.filter(m => m.result !== 'skipped').length
  const title = MODE_OPTIONS.find(o => o.mode === mode)?.title ?? 'Lesson'
  return (
    <div
      className="flex flex-col items-center gap-6 text-center"
      data-test="lesson-summary"
    >
      <p aria-hidden="true" className="emoji text-7xl">
        🌟
      </p>
      <h1 className="text-4xl font-bold">Great listening!</h1>
      <p className="text-xl">
        {title}:{' '}
        {steps
          .map(
            s =>
              `${s.sound.letter.toUpperCase()}${s.sound.letter} ${soundLabel(s.sound)}`,
          )
          .join(', ')}
      </p>
      {mode === 'say' ? (
        <p className="text-2xl" data-test="lesson-score">
          <span className="font-bold">{correct}</span> of {answered} said
          correctly
        </p>
      ) : null}
      <div className="flex flex-wrap justify-center gap-4">
        <button
          type="button"
          onClick={onAgain}
          className="min-h-16 rounded-full bg-brand-600 px-8 text-2xl font-bold text-white shadow-md hover:bg-brand-700"
          data-test="lesson-again"
        >
          Do it again
        </button>
        <button
          type="button"
          onClick={onDone}
          className="min-h-16 rounded-full border-2 border-brand-600 bg-white px-8 text-2xl font-bold text-brand-700 hover:bg-brand-50"
          data-test="lesson-done"
        >
          Done
        </button>
      </div>
    </div>
  )
}
