import { describe, expect, it } from 'vitest'

import { VARIANTS } from '@/content/categories'

import {
  defaultEnabledVariants,
  getItem,
  type Item,
  ITEMS_BY_CATEGORY,
  PRACTICE_ITEMS,
} from './items'
import { seededRng } from './random'
import {
  buildPool,
  FOCUS_MIN_ITEMS,
  itemWeight,
  pickNextItem,
  pickVariant,
} from './selection'
import { itemStats } from './stats'
import { attempt } from './testHelpers'

const enabled = defaultEnabledVariants()
const noStats = itemStats([])

function item(id: string): Item {
  const found = getItem(id)
  if (!found) throw new Error(id)
  return found
}

describe('buildPool', () => {
  it('uses one chosen category', () => {
    const pool = buildPool(
      { kind: 'categories', categories: ['shapes'] },
      noStats,
      enabled,
    )
    expect(pool.items).toEqual(ITEMS_BY_CATEGORY.shapes)
    expect(pool.categories).toEqual(['shapes'])
    expect(pool.notice).toBeUndefined()
  })

  it('combines several chosen categories', () => {
    const pool = buildPool(
      { kind: 'categories', categories: ['letters', 'numbers'] },
      noStats,
      enabled,
    )
    expect(pool.items).toHaveLength(26 + 21)
    expect(pool.categories).toEqual(['letters', 'numbers'])
  })

  it('uses every item for "everything"', () => {
    const pool = buildPool({ kind: 'everything' }, noStats, enabled)
    expect(pool.items).toHaveLength(PRACTICE_ITEMS.length)
    expect(pool.flow).toBe('everything')
  })

  it('focuses on learning and needs-work items across categories', () => {
    const stats = itemStats([
      attempt('letters:B', 'incorrect'),
      attempt('numbers:7', 'correct'),
      attempt('numbers:7', 'incorrect'),
      attempt('shapes:oval', 'incorrect'),
      attempt('sight:the', 'correct'),
      attempt('sight:the', 'correct'),
      attempt('sight:the', 'correct'),
    ])
    const pool = buildPool({ kind: 'focus' }, stats, enabled)
    expect(pool.flow).toBe('focus')
    expect(pool.items.map(i => i.id).sort()).toEqual([
      'letters:B',
      'numbers:7',
      'shapes:oval',
    ])
    expect(pool.categories).toEqual(['letters', 'numbers', 'shapes'])
    expect(pool.notice).toBeUndefined()
  })

  it('falls back to everything with a message when there is no history', () => {
    const pool = buildPool({ kind: 'focus' }, noStats, enabled)
    expect(pool.flow).toBe('everything')
    expect(pool.items).toHaveLength(PRACTICE_ITEMS.length)
    expect(pool.notice).toMatch(/no items are marked/)
  })

  it('falls back when there are too few weak items', () => {
    const stats = itemStats([
      attempt('letters:B', 'incorrect'),
      attempt('letters:C', 'correct'),
      attempt('letters:C', 'correct'),
      attempt('letters:C', 'correct'),
    ])
    expect(FOCUS_MIN_ITEMS).toBeGreaterThan(1)
    const pool = buildPool({ kind: 'focus' }, stats, enabled)
    expect(pool.flow).toBe('everything')
    expect(pool.notice).toMatch(/there is 1\b/)
  })

  it('leaves out items no enabled card style can show', () => {
    const onlyFingers = { ...enabled, numbers: ['fingers' as const] }
    const pool = buildPool(
      { kind: 'categories', categories: ['numbers'] },
      noStats,
      onlyFingers,
    )
    expect(pool.items.map(i => i.key)).toEqual(
      Array.from({ length: 11 }, (_, n) => String(n)),
    )
  })
})

describe('itemWeight', () => {
  it('favors new and weak items over mastered ones', () => {
    const stats = itemStats([
      ...Array.from({ length: 4 }, () => attempt('letters:A', 'correct')),
      ...Array.from({ length: 4 }, () => attempt('letters:B', 'incorrect')),
    ])
    const mastered = itemWeight(stats.get('letters:A'))
    const weak = itemWeight(stats.get('letters:B'))
    const fresh = itemWeight(undefined)
    expect(mastered).toBe(1)
    expect(weak).toBeGreaterThan(fresh)
    expect(fresh).toBeGreaterThan(mastered)
  })
})

describe('pickNextItem', () => {
  it('never repeats the item just shown', () => {
    const rng = seededRng(1)
    const pool = ITEMS_BY_CATEGORY.shapes
    let last: string | undefined
    for (let i = 0; i < 500; i++) {
      const next = pickNextItem(pool, noStats, last, rng)
      expect(next.id).not.toBe(last)
      last = next.id
    }
  })

  it('still works with a pool of one item', () => {
    const pool = [item('shapes:star')]
    expect(pickNextItem(pool, noStats, 'shapes:star', seededRng(2)).id).toBe(
      'shapes:star',
    )
  })

  it('shows weak items more often than mastered ones', () => {
    const pool = [item('letters:A'), item('letters:B'), item('letters:C')]
    const stats = itemStats([
      ...Array.from({ length: 4 }, () => attempt('letters:A', 'correct')),
      ...Array.from({ length: 4 }, () => attempt('letters:B', 'incorrect')),
    ])
    const counts: Record<string, number> = {}
    const rng = seededRng(3)
    for (let i = 0; i < 3000; i++) {
      const id = pickNextItem(pool, stats, undefined, rng).id
      counts[id] = (counts[id] ?? 0) + 1
    }
    expect(counts['letters:B']!).toBeGreaterThan(counts['letters:C']!)
    expect(counts['letters:C']!).toBeGreaterThan(counts['letters:A']!)
    expect(counts['letters:A']!).toBeGreaterThan(0)
  })

  it('balances categories rather than favoring the biggest one', () => {
    const pool = buildPool(
      { kind: 'categories', categories: ['letters', 'shapes'] },
      noStats,
      enabled,
    ).items
    const rng = seededRng(4)
    let shapes = 0
    const draws = 4000
    for (let i = 0; i < draws; i++)
      if (pickNextItem(pool, noStats, undefined, rng).category === 'shapes')
        shapes += 1
    // 8 of 34 items are shapes, but shapes are a category of their own.
    expect(shapes / draws).toBeGreaterThan(0.4)
    expect(shapes / draws).toBeLessThan(0.6)
  })
})

describe('pickVariant', () => {
  it('mixes every enabled style within a category', () => {
    const rng = seededRng(5)
    const seen = new Set<string>()
    for (let i = 0; i < 200; i++)
      seen.add(pickVariant(item('letters:B'), enabled, rng))
    expect([...seen].sort()).toEqual([...VARIANTS.letters].sort())
  })

  it('never picks a disabled style', () => {
    const rng = seededRng(6)
    const lettersNoPair = {
      ...enabled,
      letters: ['upper' as const, 'lower' as const],
    }
    for (let i = 0; i < 200; i++)
      expect(['upper', 'lower']).toContain(
        pickVariant(item('letters:B'), lettersNoPair, rng),
      )
  })

  it('only picks styles that can show the item', () => {
    const rng = seededRng(7)
    for (let i = 0; i < 100; i++) {
      expect(pickVariant(item('numbers:15'), enabled, rng)).toBe('numeral')
      expect(pickVariant(item('letters:X'), enabled, rng)).not.toBe('picture')
      expect(pickVariant(item('sight:the'), enabled, rng)).toBe('word')
      expect(pickVariant(item('numbers:0'), enabled, rng)).not.toBe('objects')
    }
  })

  it('throws when no enabled style fits', () => {
    const onlyFingers = { ...enabled, numbers: ['fingers' as const] }
    expect(() =>
      pickVariant(item('numbers:15'), onlyFingers, seededRng(8)),
    ).toThrow()
  })
})
