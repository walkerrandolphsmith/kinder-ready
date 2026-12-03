import type { Result } from './storage'

/** How many of the latest attempts the mastery rule looks at. */
export const MASTERY_WINDOW = 4
/** Correct answers within the window needed for "mastered". */
export const MASTERY_CORRECT = 3

export type MasteryStatus = 'new' | 'needs-work' | 'learning' | 'mastered'

export const MASTERY_RULE_TEXT = {
  mastered: `Mastered: at least ${MASTERY_CORRECT} of the last ${MASTERY_WINDOW} answers correct.`,
  learning: 'Learning: tried, and at least half of the last answers correct.',
  'needs-work': 'Needs work: fewer than half of the last answers correct.',
  new: 'Not tried yet.',
} as const satisfies Record<MasteryStatus, string>

/**
 * The status of one item from its answers, oldest first. Skips do not count
 * as answers, so they never change the status.
 */
export function masteryStatus(results: readonly Result[]): MasteryStatus {
  const recent = results.filter(r => r !== 'skipped').slice(-MASTERY_WINDOW)
  if (recent.length === 0) return 'new'
  const correct = recent.filter(r => r === 'correct').length
  if (correct >= MASTERY_CORRECT) return 'mastered'
  if (correct * 2 < recent.length) return 'needs-work'
  return 'learning'
}
