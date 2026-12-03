'use client'

import Link from 'next/link'

import { CATEGORY_INFO, variantInfo } from '@/content/categories'
import { useStore } from '@/lib/store'

import type { Marked } from './PracticeSession'

function cheer(correct: number, answered: number): string {
  if (answered === 0) return 'Thanks for practicing!'
  const share = correct / answered
  if (share >= 0.9) return 'Amazing work!'
  if (share >= 0.7) return 'Great job!'
  if (share >= 0.4) return 'Nice practicing!'
  return 'Good effort! Every try helps.'
}

export function SessionSummary({
  marked,
  onAgain,
  onDone,
}: {
  marked: Marked[]
  onAgain: () => void
  onDone: () => void
}) {
  const { data } = useStore()
  const name = data.settings.childName.trim()
  const correct = marked.filter(m => m.result === 'correct').length
  const incorrect = marked.filter(m => m.result === 'incorrect')
  const skipped = marked.filter(m => m.result === 'skipped').length
  const answered = correct + incorrect.length

  return (
    <div
      className="flex flex-col items-center gap-6 text-center"
      data-test="summary"
    >
      <p aria-hidden="true" className="emoji text-7xl">
        🌟
      </p>
      <h1 className="text-4xl font-bold">
        {cheer(correct, answered)}
        {name ? ` ${name}!` : ''}
      </h1>
      <p className="text-2xl" data-test="summary-score">
        <strong>{correct}</strong> correct out of {answered}
        {skipped > 0 ? ` (${skipped} skipped)` : ''}
      </p>

      {incorrect.length > 0 ? (
        <section className="w-full max-w-xl rounded-3xl bg-white p-5 text-left shadow-sm">
          <h2 className="text-xl font-bold">Worth another look</h2>
          <ul className="mt-2 flex flex-col gap-1 text-lg">
            {incorrect.map(m => (
              <li key={m.attemptId}>
                <strong>{m.card.answer}</strong>{' '}
                <span className="text-muted">
                  · {CATEGORY_INFO[m.card.category].label},{' '}
                  {variantInfo(
                    m.card.category,
                    m.card.variant,
                  ).label.toLowerCase()}
                </span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <div className="flex flex-wrap justify-center gap-3">
        <button
          type="button"
          onClick={onAgain}
          className="min-h-16 rounded-full bg-brand-600 px-8 text-2xl font-bold text-white shadow hover:bg-brand-700"
          data-test="practice-again"
        >
          Practice again
        </button>
        <Link
          href="/progress/"
          className="flex min-h-16 items-center rounded-full border-4 border-brand-600 px-8 text-2xl font-bold text-brand-700 hover:bg-brand-50"
          data-test="see-progress"
        >
          See progress
        </Link>
        <button
          type="button"
          onClick={onDone}
          className="min-h-16 rounded-full px-8 text-2xl font-bold text-brand-700 hover:bg-brand-50"
          data-test="summary-done"
        >
          Done
        </button>
      </div>
    </div>
  )
}
