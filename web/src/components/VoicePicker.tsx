'use client'

import type { ManifestVoice } from '@/lib/sounds'
import type { VoiceChoice } from '@/lib/storage'

import { CheckBadge, tileClass } from './Tile'

/**
 * The voice of the Learn lessons, in the same large tiles as the card
 * styles and fonts: a random mix, or one pinned voice. Only voices that
 * were generated are offered.
 */
export function VoicePicker({
  value,
  voices,
  onPick,
}: {
  value: VoiceChoice
  voices: ManifestVoice[]
  onPick: (choice: VoiceChoice) => void
}) {
  const options: { choice: VoiceChoice; label: string; text: string }[] = [
    {
      choice: 'mix',
      label: 'Mix voices',
      text: voices.map(v => v.label).join(' · '),
    },
    ...voices.map(v => ({ choice: v.id, label: v.label, text: v.description })),
  ]
  return (
    <fieldset className="mt-2" data-test="voice-picker">
      <legend className="text-lg font-bold">
        Voice{' '}
        <span className="text-base font-normal text-muted">
          (tap a voice to hear it)
        </span>
      </legend>
      <div
        className="mt-2 grid grid-cols-2 gap-3 lg:grid-cols-5"
        role="radiogroup"
        aria-label="Lesson voice"
      >
        {options.map(({ choice, label, text }) => {
          const selected = value === choice
          return (
            <button
              key={choice}
              type="button"
              role="radio"
              aria-checked={selected}
              onClick={() => onPick(choice)}
              className={`${tileClass(selected)} flex min-h-24 flex-col items-start justify-center pr-11`}
              data-test={`voice-${choice}`}
            >
              <CheckBadge selected={selected} />
              <span className="flex items-center gap-2 text-2xl font-bold">
                <span aria-hidden="true" className="emoji text-2xl">
                  {choice === 'mix' ? '🔀' : '🔊'}
                </span>
                {label}
              </span>
              <span className="text-base text-muted">{text}</span>
            </button>
          )
        })}
      </div>
    </fieldset>
  )
}
