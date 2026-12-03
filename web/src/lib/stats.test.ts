import { describe, expect, it } from 'vitest'

import {
  categorySummary,
  itemFontTallies,
  itemStats,
  itemVariantTallies,
  sessionTrend,
} from './stats'
import { attempt } from './testHelpers'

describe('stats', () => {
  const attempts = [
    attempt('letters:A', 'correct', { variant: 'upper', font: 'andika' }),
    attempt('letters:A', 'incorrect', { variant: 'lower', font: 'literata' }),
    attempt('letters:A', 'correct', { variant: 'lower', font: 'literata' }),
    attempt('letters:B', 'skipped', { variant: 'pair' }),
    attempt('shapes:star', 'correct', { sessionId: 's2' }),
  ]

  it('summarizes a category by status and card style', () => {
    const summary = categorySummary('letters', attempts, itemStats(attempts))
    expect(summary).toMatchObject({ answered: 3, correct: 2 })
    expect(summary.counts).toEqual({
      new: 25,
      'needs-work': 0,
      learning: 1,
      mastered: 0,
    })
    const lower = summary.variants.find(v => v.variant === 'lower')
    expect(lower?.tally).toEqual({ answered: 2, correct: 1 })
  })

  it('breaks one item down by card style and by font', () => {
    expect(itemVariantTallies('letters:A', attempts)).toEqual([
      { variant: 'upper', tally: { answered: 1, correct: 1 } },
      { variant: 'lower', tally: { answered: 2, correct: 1 } },
    ])
    expect(itemFontTallies('letters:A', attempts)).toEqual([
      { font: 'andika', tally: { answered: 1, correct: 1 } },
      { font: 'literata', tally: { answered: 2, correct: 1 } },
    ])
  })

  it('charts sessions with answers, oldest first', () => {
    const trend = sessionTrend(
      [
        {
          id: 's2',
          startedAt: 20,
          flow: 'everything',
          categories: [],
          length: 10,
        },
        {
          id: 's1',
          startedAt: 10,
          flow: 'categories',
          categories: [],
          length: 10,
        },
        {
          id: 'empty',
          startedAt: 30,
          flow: 'focus',
          categories: [],
          length: 10,
        },
      ],
      attempts,
    )
    expect(trend.map(p => [p.sessionId, p.answered, p.correct])).toEqual([
      ['s1', 3, 2],
      ['s2', 1, 1],
    ])
  })
})
