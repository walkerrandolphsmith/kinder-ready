import {
  CATEGORIES,
  type Category,
  isPracticeCategory,
  isVariantOf,
  type Variant,
  VARIANTS,
} from '@/content/categories'
import { LETTER_PICTURES } from '@/content/letterPictures'
import { LETTER_SOUNDS, soundLabel } from '@/content/phonics'
import { SHAPE_LABELS, SHAPES } from '@/content/shapes'
import { SIGHT_WORDS } from '@/content/sightWords'

/** One thing the child should know, such as the letter B or the number 7. */
export type Item = {
  /** Stable id stored with each attempt, such as `letters:B`. */
  id: string
  category: Category
  /** The letter, number, shape name or word. */
  key: string
  /** How the item is named in the analytics grid. */
  label: string
}

const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('')

function item(category: Category, key: string, label = key): Item {
  return { id: `${category}:${key}`, category, key, label }
}

export const ITEMS_BY_CATEGORY: Record<Category, Item[]> = {
  letters: LETTERS.map(l => item('letters', l, `${l}${l.toLowerCase()}`)),
  numbers: Array.from({ length: 21 }, (_, n) => item('numbers', String(n))),
  counting: Array.from({ length: 20 }, (_, n) =>
    item('counting', String(n + 1)),
  ),
  shapes: SHAPES.map(s => item('shapes', s, SHAPE_LABELS[s])),
  sight: SIGHT_WORDS.map(w => item('sight', w.word)),
  sounds: LETTER_SOUNDS.map(s => item('sounds', s.letter, soundLabel(s))),
}

export const ALL_ITEMS: Item[] = CATEGORIES.flatMap(c => ITEMS_BY_CATEGORY[c])

/** The items flash-card practice draws from (not letter sounds). */
export const PRACTICE_ITEMS: Item[] = ALL_ITEMS.filter(i =>
  isPracticeCategory(i.category),
)

const ITEM_BY_ID = new Map(ALL_ITEMS.map(i => [i.id, i]))

export function getItem(id: string): Item | undefined {
  return ITEM_BY_ID.get(id)
}

/** Whether a card style can show this item at all. */
export function variantApplies(item: Item, variant: Variant): boolean {
  if (!isVariantOf(item.category, variant)) return false
  switch (item.category) {
    case 'letters':
      return (
        variant !== 'picture' ||
        (LETTER_PICTURES[item.key] !== null &&
          LETTER_PICTURES[item.key] !== undefined)
      )
    case 'numbers': {
      const n = Number(item.key)
      if (variant === 'fingers') return n <= 10
      if (variant === 'objects') return n >= 1 && n <= 10
      return true
    }
    case 'sight':
      return (
        variant !== 'picture' ||
        SIGHT_WORDS.some(w => w.word === item.key && w.picture)
      )
    default:
      return true
  }
}

export type EnabledVariants = Record<Category, Variant[]>

export function defaultEnabledVariants(): EnabledVariants {
  return {
    letters: [...VARIANTS.letters],
    numbers: [...VARIANTS.numbers],
    counting: [...VARIANTS.counting],
    shapes: [...VARIANTS.shapes],
    sight: [...VARIANTS.sight],
    sounds: [...VARIANTS.sounds],
  }
}

/** The enabled card styles that can show this item. */
export function applicableVariants(
  item: Item,
  enabled: EnabledVariants,
): Variant[] {
  return enabled[item.category].filter(v => variantApplies(item, v))
}
