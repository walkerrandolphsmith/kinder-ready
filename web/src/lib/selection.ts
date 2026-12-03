import { CATEGORIES, type Category, type Variant } from '@/content/categories'

import {
  applicableVariants,
  type EnabledVariants,
  type Item,
  PRACTICE_ITEMS,
} from './items'
import { MASTERY_WINDOW } from './mastery'
import { pick, type Rng, weightedIndex } from './random'
import type { ItemStat } from './stats'
import type { FlowKind } from './storage'

/**
 * How practice picks the next card.
 *
 * 1. The flow decides the pool of items: chosen categories, everything, or
 *    Focus (only items that are "learning" or "need work").
 * 2. Each item gets a weight: new items and items with low recent accuracy
 *    weigh more, so they come up more often. Mastered items still come up
 *    now and then, so they stay fresh.
 * 3. A category is picked by the mean weight of its items (so 26 letters do
 *    not crowd out 12 shapes), then an item within it by weight. The item just
 *    shown is never picked twice in a row.
 * 4. A card style is picked at random from the enabled styles that can show
 *    that item.
 */

export type Flow =
  | { kind: 'categories'; categories: Category[] }
  | { kind: 'everything' }
  | { kind: 'focus' }

/** Focus needs at least this many weak items to make a useful session. */
export const FOCUS_MIN_ITEMS = 3

export type Pool = {
  items: Item[]
  /** The flow actually used, after any fallback. */
  flow: FlowKind
  categories: Category[]
  /** Set when the pool differs from what was asked for. */
  notice?: string
}

export function buildPool(
  flow: Flow,
  stats: Map<string, ItemStat>,
  enabled: EnabledVariants,
  items: readonly Item[] = PRACTICE_ITEMS,
): Pool {
  const showable = items.filter(i => applicableVariants(i, enabled).length > 0)
  const categoriesOf = (list: Item[]) =>
    CATEGORIES.filter(c => list.some(i => i.category === c))

  if (flow.kind === 'categories') {
    const chosen = showable.filter(i => flow.categories.includes(i.category))
    return {
      items: chosen,
      flow: 'categories',
      categories: categoriesOf(chosen),
    }
  }
  if (flow.kind === 'focus') {
    const weak = showable.filter(i => {
      const status = stats.get(i.id)?.status
      return status === 'learning' || status === 'needs-work'
    })
    if (weak.length >= FOCUS_MIN_ITEMS)
      return { items: weak, flow: 'focus', categories: categoriesOf(weak) }
    return {
      items: showable,
      flow: 'everything',
      categories: categoriesOf(showable),
      notice:
        weak.length === 0
          ? 'Focus needs some practice history first: no items are marked “learning” or “needs work” yet. This session mixes all categories instead.'
          : `Focus needs at least ${FOCUS_MIN_ITEMS} items marked “learning” or “needs work”, and there ${weak.length === 1 ? 'is 1' : `are ${weak.length}`}. This session mixes all categories instead.`,
    }
  }
  return {
    items: showable,
    flow: 'everything',
    categories: categoriesOf(showable),
  }
}

/** How strongly to favor an item: 1 (mastered) up to 6 (all wrong lately). */
export function itemWeight(stat: ItemStat | undefined): number {
  if (!stat || stat.answered === 0) return 3
  const recent = stat.results
    .filter(r => r !== 'skipped')
    .slice(-MASTERY_WINDOW)
  const recentAccuracy =
    recent.filter(r => r === 'correct').length / recent.length
  const fewAttempts = stat.answered < MASTERY_WINDOW ? 1 : 0
  return 1 + 4 * (1 - recentAccuracy) + fewAttempts
}

export function pickNextItem(
  pool: readonly Item[],
  stats: Map<string, ItemStat>,
  lastItemId: string | undefined,
  rng: Rng,
): Item {
  if (pool.length === 0) throw new Error('The practice pool is empty.')
  const candidates =
    pool.length > 1 ? pool.filter(i => i.id !== lastItemId) : [...pool]
  const groups = new Map<Category, { items: Item[]; weights: number[] }>()
  for (const item of candidates) {
    const group = groups.get(item.category) ?? { items: [], weights: [] }
    group.items.push(item)
    group.weights.push(itemWeight(stats.get(item.id)))
    groups.set(item.category, group)
  }
  const list = [...groups.values()]
  const categoryWeights = list.map(
    g => g.weights.reduce((s, w) => s + w, 0) / g.weights.length,
  )
  const group = list[weightedIndex(rng, categoryWeights)]
  if (!group) throw new Error('No category to pick from.')
  return group.items[weightedIndex(rng, group.weights)] as Item
}

export function pickVariant(
  item: Item,
  enabled: EnabledVariants,
  rng: Rng,
): Variant {
  const options = applicableVariants(item, enabled)
  if (options.length === 0)
    throw new Error(`No enabled card style can show ${item.id}.`)
  return pick(rng, options)
}
