'use client'

import { CARD_FONT_LABELS, CARD_FONTS } from '@/content/fonts'
import type { FontChoice } from '@/lib/storage'
import { updateSettings } from '@/lib/store'

import { CheckBadge, tileClass } from './Tile'

const OPTIONS: { choice: FontChoice; label: string; fontClass: string }[] = [
  { choice: 'mix', label: 'Mix fonts', fontClass: '' },
  ...CARD_FONTS.map(font => ({
    choice: font,
    label: CARD_FONT_LABELS[font],
    fontClass: `card-font-${font}`,
  })),
]

/**
 * The font for letter, numeral and sight word cards: a random mix (the
 * default) or one pinned font. Each option shows a sample in its own font.
 */
export function FontPicker({ value }: { value: FontChoice }) {
  return (
    <fieldset className="mt-5" data-test="font-picker">
      <legend className="text-lg font-bold">
        Font{' '}
        <span className="text-base font-normal text-muted">
          (letters, numbers and sight words)
        </span>
      </legend>
      <div
        className="mt-2 grid gap-2 sm:grid-cols-2 lg:grid-cols-4"
        role="radiogroup"
        aria-label="Card font"
      >
        {OPTIONS.map(({ choice, label, fontClass }) => {
          const selected = value === choice
          return (
            <button
              key={choice}
              type="button"
              role="radio"
              aria-checked={selected}
              onClick={() => updateSettings({ font: choice })}
              className={`${tileClass(selected)} flex min-h-24 flex-col items-start justify-center pr-11`}
              data-test={`font-${choice}`}
            >
              <CheckBadge selected={selected} />
              {choice === 'mix' ? (
                <span
                  className="flex gap-3 text-3xl leading-tight"
                  aria-hidden="true"
                >
                  {CARD_FONTS.map(font => (
                    <span key={font} className={`card-font-${font}`}>
                      a
                    </span>
                  ))}
                </span>
              ) : (
                <span
                  className={`${fontClass} text-3xl leading-tight`}
                  aria-hidden="true"
                >
                  Aa Gg 7
                </span>
              )}
              <span className={`${fontClass} text-base`}>{label}</span>
            </button>
          )
        })}
      </div>
    </fieldset>
  )
}
