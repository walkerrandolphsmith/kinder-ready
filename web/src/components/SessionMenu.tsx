'use client'

import { useEffect, useRef, useState } from 'react'

/**
 * The parent's less-used session controls, kept off the card so the only
 * buttons there are Incorrect and Correct. Card actions are grouped together;
 * ending the session sits apart, below a divider, and asks first once any
 * card has been marked.
 *
 * A native modal <dialog> makes the rest of the page inert (so focus stays
 * inside), closes on Escape and returns focus to the More button.
 *
 * Learn lessons use the same menu: they say "letter" and "lesson", and have
 * no peek. Undo shows only where marks are made.
 */
export function SessionMenu({
  open,
  onClose,
  canUndo,
  peeking = false,
  markedCount,
  onSkip,
  onPeek,
  onUndo,
  onEnd,
  item = 'card',
  session = 'session',
}: {
  open: boolean
  onClose: () => void
  canUndo: boolean
  peeking?: boolean
  markedCount: number
  onSkip: () => void
  onPeek?: () => void
  onUndo?: () => void
  onEnd: () => void
  /** What one step is called: "card" or "letter". */
  item?: string
  /** What the whole run is called: "session" or "lesson". */
  session?: string
}) {
  const ref = useRef<HTMLDialogElement>(null)
  const [confirming, setConfirming] = useState(false)

  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (open && !dialog.open) dialog.showModal()
    if (!open && dialog.open) dialog.close()
  }, [open])

  const close = () => {
    setConfirming(false)
    onClose()
  }
  const run = (action: () => void) => () => {
    action()
    close()
  }

  const action =
    'flex min-h-16 w-full items-center gap-4 rounded-2xl border-2 border-gray-200 bg-white px-5 text-left text-xl font-bold text-ink active:bg-gray-100 disabled:opacity-40'

  return (
    <dialog
      ref={ref}
      aria-labelledby="session-menu-title"
      className="m-auto w-[min(92vw,30rem)] rounded-3xl bg-paper p-0 shadow-2xl backdrop:bg-black/40"
      // Keeps React state in step if the browser closes the dialog itself.
      // The close event is queued, so it can arrive after the menu has
      // already been opened again: ignore it then.
      onClose={() => {
        if (!ref.current?.open) close()
      }}
      // A click on the dialog element itself is a click on the backdrop,
      // because the content below fills the dialog.
      onClick={e => {
        if (e.target === e.currentTarget) close()
      }}
      onKeyDown={e => {
        if (e.key !== 'Escape') return
        e.preventDefault()
        close()
      }}
      data-test="session-menu"
    >
      <div className="flex flex-col gap-5 p-5">
        <div className="flex items-center justify-between gap-3">
          <h2 id="session-menu-title" className="text-xl font-bold">
            {confirming ? `End this ${session}?` : 'More options'}
          </h2>
          <button
            type="button"
            onClick={close}
            className="flex min-h-12 min-w-12 items-center justify-center rounded-full text-2xl font-bold text-muted hover:bg-gray-100"
            aria-label="Close"
            data-test="menu-close"
          >
            ✕
          </button>
        </div>

        {confirming ? (
          <div className="flex flex-col gap-4">
            <p className="text-lg">
              {markedCount} {markedCount === 1 ? `${item} is` : `${item}s are`}{' '}
              marked and saved. You will see a summary of this {session}.
            </p>
            <button
              type="button"
              onClick={run(onEnd)}
              className="min-h-16 rounded-2xl bg-incorrect px-5 text-xl font-bold text-white active:bg-incorrect-dark"
              data-test="confirm-end"
            >
              End {session}
            </button>
            <button
              type="button"
              onClick={() => setConfirming(false)}
              className={`${action} justify-center`}
              data-test="cancel-end"
            >
              Keep going
            </button>
          </div>
        ) : (
          <>
            <div
              role="group"
              aria-label={`This ${item}`}
              className="flex flex-col gap-3"
            >
              <button
                type="button"
                onClick={run(onSkip)}
                className={action}
                data-test="mark-skip"
              >
                <span aria-hidden="true" className="w-8 text-center text-2xl">
                  ⏭
                </span>
                Skip this {item}
              </button>
              {onPeek ? (
                <button
                  type="button"
                  onClick={run(onPeek)}
                  aria-pressed={peeking}
                  className={action}
                  data-test="peek"
                >
                  <span aria-hidden="true" className="w-8 text-center text-2xl">
                    👀
                  </span>
                  {peeking ? 'Hide the answer' : 'Peek at the answer'}
                </button>
              ) : null}
              {onUndo ? (
                <button
                  type="button"
                  onClick={run(onUndo)}
                  disabled={!canUndo}
                  className={action}
                  data-test="undo"
                >
                  <span aria-hidden="true" className="w-8 text-center text-2xl">
                    ↩
                  </span>
                  Undo last mark
                </button>
              ) : null}
            </div>

            <hr className="border-t-2 border-gray-200" />

            <button
              type="button"
              onClick={markedCount > 0 ? () => setConfirming(true) : run(onEnd)}
              className="flex min-h-16 w-full items-center gap-4 rounded-2xl border-2 border-incorrect bg-white px-5 text-left text-xl font-bold text-incorrect active:bg-red-50"
              data-test="end-session"
            >
              <span aria-hidden="true" className="w-8 text-center text-2xl">
                ⏹
              </span>
              End {session}
            </button>
          </>
        )}
      </div>
    </dialog>
  )
}
