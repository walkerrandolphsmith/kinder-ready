import { type Category, type Variant, VARIANTS } from '@/content/categories'
import type { CardFont } from '@/content/fonts'
import type { TriangleForm } from '@/content/shapes'

import { ITEMS_BY_CATEGORY } from './items'
import { type MasteryStatus, masteryStatus } from './mastery'
import type { Attempt, Result, SessionRecord } from './storage'

export type ItemStat = {
  /** Answers marked correct or incorrect. Skips are not answers. */
  answered: number
  correct: number
  skipped: number
  /** Every result, oldest first. */
  results: Result[]
  lastAt?: number
  status: MasteryStatus
}

function emptyStat(): ItemStat {
  return { answered: 0, correct: 0, skipped: 0, results: [], status: 'new' }
}

/** Per-item stats, keyed by item id. Attempts may be in any order. */
export function itemStats(attempts: readonly Attempt[]): Map<string, ItemStat> {
  const sorted = [...attempts].sort((a, b) => a.at - b.at)
  const stats = new Map<string, ItemStat>()
  for (const attempt of sorted) {
    const stat = stats.get(attempt.itemId) ?? emptyStat()
    stat.results.push(attempt.result)
    if (attempt.result === 'skipped') stat.skipped += 1
    else {
      stat.answered += 1
      if (attempt.result === 'correct') stat.correct += 1
    }
    stat.lastAt = attempt.at
    stats.set(attempt.itemId, stat)
  }
  for (const stat of stats.values()) stat.status = masteryStatus(stat.results)
  return stats
}

export function statusOf(
  stats: Map<string, ItemStat>,
  itemId: string,
): MasteryStatus {
  return stats.get(itemId)?.status ?? 'new'
}

export type Tally = { answered: number; correct: number }

export function accuracy(tally: Tally): number | null {
  return tally.answered === 0 ? null : tally.correct / tally.answered
}

function tally(attempts: readonly Attempt[]): Tally {
  let answered = 0
  let correct = 0
  for (const a of attempts) {
    if (a.result === 'skipped') continue
    answered += 1
    if (a.result === 'correct') correct += 1
  }
  return { answered, correct }
}

export type CategorySummary = Tally & {
  category: Category
  counts: Record<MasteryStatus, number>
  variants: { variant: Variant; tally: Tally }[]
}

export function categorySummary(
  category: Category,
  attempts: readonly Attempt[],
  stats: Map<string, ItemStat>,
): CategorySummary {
  const own = attempts.filter(a => a.category === category)
  const counts: Record<MasteryStatus, number> = {
    new: 0,
    'needs-work': 0,
    learning: 0,
    mastered: 0,
  }
  for (const item of ITEMS_BY_CATEGORY[category])
    counts[statusOf(stats, item.id)] += 1
  return {
    category,
    ...tally(own),
    counts,
    variants: (VARIANTS[category] as readonly Variant[]).map(variant => ({
      variant,
      tally: tally(own.filter(a => a.variant === variant)),
    })),
  }
}

/** Accuracy of one item in each card style it has been shown in. */
export function itemVariantTallies(
  itemId: string,
  attempts: readonly Attempt[],
): { variant: Variant; tally: Tally }[] {
  const byVariant = new Map<Variant, Attempt[]>()
  for (const a of attempts) {
    if (a.itemId !== itemId) continue
    byVariant.set(a.variant, [...(byVariant.get(a.variant) ?? []), a])
  }
  return [...byVariant].map(([variant, list]) => ({
    variant,
    tally: tally(list),
  }))
}

/** Accuracy of one item in each font it has been shown in. */
export function itemFontTallies(
  itemId: string,
  attempts: readonly Attempt[],
): { font: CardFont; tally: Tally }[] {
  const byFont = new Map<CardFont, Attempt[]>()
  for (const a of attempts) {
    if (a.itemId !== itemId || !a.font) continue
    byFont.set(a.font, [...(byFont.get(a.font) ?? []), a])
  }
  return [...byFont].map(([font, list]) => ({ font, tally: tally(list) }))
}

/** Accuracy of a triangle item in each triangle form it was drawn as. */
export function itemShapeFormTallies(
  itemId: string,
  attempts: readonly Attempt[],
): { form: TriangleForm; tally: Tally }[] {
  const byForm = new Map<TriangleForm, Attempt[]>()
  for (const a of attempts) {
    if (a.itemId !== itemId || !a.shapeForm) continue
    byForm.set(a.shapeForm, [...(byForm.get(a.shapeForm) ?? []), a])
  }
  return [...byForm].map(([form, list]) => ({ form, tally: tally(list) }))
}

export type SessionPoint = Tally & {
  sessionId: string
  startedAt: number
}

/** Accuracy of each session that has at least one answer, oldest first. */
export function sessionTrend(
  sessions: readonly SessionRecord[],
  attempts: readonly Attempt[],
): SessionPoint[] {
  const bySession = new Map<string, Attempt[]>()
  for (const a of attempts)
    bySession.set(a.sessionId, [...(bySession.get(a.sessionId) ?? []), a])
  return sessions
    .map(s => ({
      sessionId: s.id,
      startedAt: s.startedAt,
      ...tally(bySession.get(s.id) ?? []),
    }))
    .filter(p => p.answered > 0)
    .sort((a, b) => a.startedAt - b.startedAt)
}
