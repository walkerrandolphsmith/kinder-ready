'use client'

import { useCallback, useState } from 'react'

import { type Card, makeCard } from '@/lib/cards'
import type { EnabledVariants, Item } from '@/lib/items'
import { newId } from '@/lib/random'
import { pickNextItem, pickVariant } from '@/lib/selection'
import { itemStats } from '@/lib/stats'
import type { Result } from '@/lib/storage'
import { getState, recordAttempt, removeAttempt } from '@/lib/store'

import { CardView } from './CardView'

export type Marked = { card: Card; attemptId: string; result: Result }

function drawCard(
  pool: readonly Item[],
  enabled: EnabledVariants,
  lastItemId: string | undefined,
): Card {
  const { attempts, settings } = getState().data
  const stats = itemStats(attempts)
  const item = pickNextItem(pool, stats, lastItemId, Math.random)
  return makeCard(item, pickVariant(item, enabled, Math.random), Math.random, {
    font: settings.font,
  })
}

/**
 * The full-screen practice view. The child sees only the card. The parent
 * sees a small cue at the top and marks each answer with the big buttons at
 * the bottom; the next card comes right away.
 */
export function PracticeSession({
  sessionId,
  pool,
  enabled,
  length,
  onFinish,
}: {
  sessionId: string
  pool: readonly Item[]
  enabled: EnabledVariants
  length: number
  onFinish: (marked: Marked[]) => void
}) {
  const [card, setCard] = useState<Card>(() =>
    drawCard(pool, enabled, undefined),
  )
  const [marked, setMarked] = useState<Marked[]>([])
  const [peek, setPeek] = useState(false)

  const mark = useCallback(
    (result: Result) => {
      const attemptId = newId()
      recordAttempt({
        id: attemptId,
        itemId: card.itemId,
        category: card.category,
        variant: card.variant,
        result,
        at: Date.now(),
        sessionId,
        ...(card.font ? { font: card.font } : {}),
      })
      const next = [...marked, { card, attemptId, result }]
      setMarked(next)
      setPeek(false)
      if (next.length >= length) onFinish(next)
      else setCard(drawCard(pool, enabled, card.itemId))
    },
    [card, marked, length, onFinish, pool, enabled, sessionId],
  )

  const undo = useCallback(() => {
    const last = marked.at(-1)
    if (!last) return
    removeAttempt(last.attemptId)
    setMarked(marked.slice(0, -1))
    setCard(last.card)
    setPeek(false)
  }, [marked])

  const showPeek = () => setPeek(true)
  const hidePeek = () => setPeek(false)

  return (
    <div
      className="fixed inset-0 flex flex-col bg-white"
      style={{
        paddingTop: 'env(safe-area-inset-top)',
        paddingBottom: 'env(safe-area-inset-bottom)',
        paddingLeft: 'env(safe-area-inset-left)',
        paddingRight: 'env(safe-area-inset-right)',
      }}
      data-test="session"
    >
      <header className="relative z-10 flex items-center gap-3 px-4 py-2 text-base text-muted">
        <span className="min-w-16 tabular-nums" data-test="progress">
          {marked.length + 1} / {length}
        </span>
        <p className="flex-1 truncate text-center" data-test="cue">
          {peek ? (
            <span className="rounded-full bg-amber-100 px-3 py-1 font-bold text-ink">
              Answer: {card.answer}
            </span>
          ) : (
            card.cue
          )}
        </p>
        <button
          type="button"
          onClick={() => onFinish(marked)}
          className="min-h-11 rounded-full px-4 font-bold text-brand-700 hover:bg-brand-50"
          data-test="end-session"
        >
          End
        </button>
      </header>

      <main className="stage relative min-h-0 flex-1 overflow-hidden">
        <CardView card={card} />
      </main>

      <footer className="relative z-10 grid grid-cols-[1fr_auto_1fr] items-stretch gap-3 p-3">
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
        <div className="flex flex-col gap-2">
          <button
            type="button"
            onClick={() => mark('skipped')}
            className="min-h-12 flex-1 rounded-2xl border-2 border-gray-300 px-5 text-lg font-bold text-ink active:bg-gray-100"
            data-test="mark-skip"
          >
            Skip
          </button>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={undo}
              disabled={marked.length === 0}
              className="min-h-11 flex-1 rounded-2xl border-2 border-gray-300 px-3 text-base font-bold text-ink active:bg-gray-100 disabled:opacity-40"
              data-test="undo"
            >
              Undo
            </button>
            <button
              type="button"
              aria-pressed={peek}
              onPointerDown={showPeek}
              onPointerUp={hidePeek}
              onPointerLeave={hidePeek}
              onPointerCancel={hidePeek}
              onKeyDown={e => {
                if (e.key === ' ' || e.key === 'Enter') showPeek()
              }}
              onKeyUp={hidePeek}
              onContextMenu={e => e.preventDefault()}
              className="min-h-11 flex-1 touch-none rounded-2xl border-2 border-gray-300 px-3 text-base font-bold text-ink select-none active:bg-amber-100"
              data-test="peek"
            >
              Peek
            </button>
          </div>
        </div>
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
      </footer>
    </div>
  )
}
