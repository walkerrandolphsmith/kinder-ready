/**
 * The skill areas the app tracks, and the card styles ("variants") each one
 * can be shown in. Mastery is tracked per item (the letter B, the number 7).
 * Each variant is a different way of asking about that item, and accuracy is
 * also broken down by variant.
 *
 * Five areas are flash-card practice. Letter sounds come from the Learn
 * lessons instead: the child says a sound after the voice and the parent
 * marks it. It is tracked as its own area, because knowing a letter's name
 * and saying its sound are different skills.
 */

import { SHAPES } from './shapes'

export const CATEGORIES = [
  'letters',
  'numbers',
  'counting',
  'shapes',
  'sight',
  'sounds',
] as const

export type Category = (typeof CATEGORIES)[number]

/** The areas with flash cards, in the order the setup screen shows them. */
export const PRACTICE_CATEGORIES = [
  'letters',
  'numbers',
  'counting',
  'shapes',
  'sight',
] as const satisfies readonly Category[]

export type PracticeCategory = (typeof PRACTICE_CATEGORIES)[number]

export const VARIANTS = {
  letters: ['pair', 'upper', 'lower', 'picture'],
  numbers: ['numeral', 'fingers', 'objects'],
  counting: ['scattered', 'rows'],
  shapes: ['shape'],
  sight: ['word', 'picture'],
  sounds: ['repeat'],
} as const satisfies Record<Category, readonly string[]>

export type VariantOf<C extends Category> = (typeof VARIANTS)[C][number]
export type Variant = VariantOf<Category>

export type CategoryInfo = {
  label: string
  /** Shown on the setup screen under the category name. */
  description: string
  emoji: string
}

export const CATEGORY_INFO: Record<Category, CategoryInfo> = {
  letters: {
    label: 'Letters',
    description: 'Uppercase and lowercase A–Z',
    emoji: '🔤',
  },
  numbers: { label: 'Numbers', description: 'Name 0–20', emoji: '🔢' },
  counting: {
    label: 'Counting',
    description: 'Count 1–20 objects',
    emoji: '🍎',
  },
  shapes: {
    label: 'Shapes',
    description: `${SHAPES.length} common shapes`,
    emoji: '🔺',
  },
  sight: {
    label: 'Sight words',
    description: 'Dolch pre-primer and primer words',
    emoji: '📖',
  },
  sounds: {
    label: 'Letter sounds',
    description: 'Say the sound of each letter',
    emoji: '🗣️',
  },
}

export type VariantInfo = {
  label: string
  /** The small cue for the parent, shown on the card. */
  cue: string
}

export const VARIANT_INFO: {
  [C in Category]: Record<VariantOf<C>, VariantInfo>
} = {
  letters: {
    pair: { label: 'Upper + lower (Aa)', cue: 'Say: “What letter is this?”' },
    upper: { label: 'Uppercase only (A)', cue: 'Say: “What letter is this?”' },
    lower: { label: 'Lowercase only (a)', cue: 'Say: “What letter is this?”' },
    picture: {
      label: 'Letter with a picture',
      cue: 'Say: “What letter is this?”',
    },
  },
  numbers: {
    numeral: { label: 'Numeral (7)', cue: 'Say: “What number is this?”' },
    fingers: {
      label: 'Fingers (0–10)',
      cue: 'Say: “How many fingers?”',
    },
    objects: {
      label: 'Like items (1–10)',
      cue: 'Say: “How many are there?”',
    },
  },
  counting: {
    scattered: {
      label: 'Scattered',
      cue: 'Say: “Count them. How many?”',
    },
    rows: { label: 'In rows', cue: 'Say: “Count them. How many?”' },
  },
  shapes: {
    shape: {
      label: 'Shape (size, color and turn vary)',
      cue: 'Say: “What shape is this?”',
    },
  },
  sight: {
    word: { label: 'Word alone', cue: 'Say: “Can you read this word?”' },
    picture: {
      label: 'Word with a picture',
      cue: 'Say: “Can you read this word?”',
    },
  },
  sounds: {
    repeat: {
      label: 'Say it back (Learn)',
      cue: 'Say: “Now you say it.”',
    },
  },
}

export function variantInfo(category: Category, variant: Variant): VariantInfo {
  const table = VARIANT_INFO[category] as Record<string, VariantInfo>
  return table[variant] ?? { label: variant, cue: '' }
}

export function isVariantOf(category: Category, variant: string): boolean {
  return (VARIANTS[category] as readonly string[]).includes(variant)
}

export function isPracticeCategory(value: unknown): value is PracticeCategory {
  return (
    typeof value === 'string' &&
    (PRACTICE_CATEGORIES as readonly string[]).includes(value)
  )
}

export function isCategory(value: unknown): value is Category {
  return (
    typeof value === 'string' &&
    (CATEGORIES as readonly string[]).includes(value)
  )
}
