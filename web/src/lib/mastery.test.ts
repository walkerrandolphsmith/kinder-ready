import { describe, expect, it } from 'vitest'

import { masteryStatus } from './mastery'

describe('masteryStatus', () => {
  it('is new with no answers, and skips are not answers', () => {
    expect(masteryStatus([])).toBe('new')
    expect(masteryStatus(['skipped', 'skipped'])).toBe('new')
  })

  it('is mastered with at least 3 of the last 4 correct', () => {
    expect(masteryStatus(['correct', 'correct', 'correct'])).toBe('mastered')
    expect(masteryStatus(['correct', 'incorrect', 'correct', 'correct'])).toBe(
      'mastered',
    )
    expect(
      masteryStatus([
        'incorrect',
        'incorrect',
        'correct',
        'correct',
        'correct',
      ]),
    ).toBe('mastered')
  })

  it('looks only at the last 4 answers', () => {
    expect(
      masteryStatus([
        'correct',
        'correct',
        'correct',
        'correct',
        'incorrect',
        'incorrect',
      ]),
    ).toBe('learning')
  })

  it('ignores skips inside the window', () => {
    expect(
      masteryStatus(['correct', 'skipped', 'correct', 'skipped', 'correct']),
    ).toBe('mastered')
  })

  it('is learning when at least half are correct but not mastered', () => {
    expect(masteryStatus(['correct'])).toBe('learning')
    expect(masteryStatus(['incorrect', 'correct'])).toBe('learning')
    expect(
      masteryStatus(['correct', 'incorrect', 'incorrect', 'correct']),
    ).toBe('learning')
  })

  it('needs work when fewer than half are correct', () => {
    expect(masteryStatus(['incorrect'])).toBe('needs-work')
    expect(
      masteryStatus(['correct', 'incorrect', 'incorrect', 'incorrect']),
    ).toBe('needs-work')
  })
})
