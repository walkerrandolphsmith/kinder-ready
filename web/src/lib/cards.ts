import { type Category, type Variant, variantInfo } from '@/content/categories'
import { CARD_FONTS, type CardFont } from '@/content/fonts'
import { LETTER_PICTURES } from '@/content/letterPictures'
import {
  COUNTING_OBJECTS,
  type Shape,
  SHAPE_COLORS,
  SHAPE_LABELS,
  SHAPE_MAX_ROTATION,
  TRIANGLE_FORMS,
  type TriangleForm,
} from '@/content/shapes'
import { SIGHT_WORDS } from '@/content/sightWords'

import type { Item } from './items'
import { newId, pick, type Rng, shuffle } from './random'

/** Where one object sits on a scattered counting card, in percent. */
export type ScatterSpot = { x: number; y: number; scale: number; turn: number }

export type CardContent =
  | {
      kind: 'letter'
      upper: string
      lower: string
      show: 'pair' | 'upper' | 'lower'
    }
  | {
      kind: 'letter-picture'
      upper: string
      lower: string
      emoji: string
      word: string
    }
  | { kind: 'numeral'; n: number }
  | { kind: 'fingers'; n: number }
  | { kind: 'objects'; n: number; emoji: string; layout: 'rows' }
  | {
      kind: 'scatter'
      n: number
      emoji: string
      spots: ScatterSpot[]
      columns: number
      rows: number
    }
  | {
      kind: 'shape'
      shape: Shape
      color: string
      turn: number
      scale: number
      /** Triangles only: which kind of triangle is drawn. */
      form?: TriangleForm
    }
  | { kind: 'word'; word: string; picture?: string }

/** One card as shown: an item, the style it is shown in, and the look. */
export type Card = {
  /** Unique per showing, so the same item shown twice gets two ids. */
  id: string
  itemId: string
  category: Category
  variant: Variant
  /** What the child should say. Hidden until the parent peeks from the menu. */
  answer: string
  /** The small prompt for the parent. */
  cue: string
  content: CardContent
  /** The font of a letter, numeral or word card, picked at random. */
  font?: CardFont
  /** Which kind of triangle a triangle card shows. */
  shapeForm?: TriangleForm
}

const TEXT_KINDS: ReadonlySet<CardContent['kind']> = new Set([
  'letter',
  'letter-picture',
  'numeral',
  'word',
])

/** A grid with spare cells, so scattered objects never overlap. */
export function scatterGrid(n: number): { columns: number; rows: number } {
  const columns = Math.max(2, Math.ceil(Math.sqrt(n * 1.5)))
  const rows = Math.max(2, Math.ceil(n / columns) + 1)
  return { columns, rows }
}

export function scatterSpots(n: number, rng: Rng): ScatterSpot[] {
  const { columns, rows } = scatterGrid(n)
  const cells = shuffle(
    rng,
    Array.from({ length: columns * rows }, (_, i) => i),
  ).slice(0, n)
  return cells.map(cell => {
    const col = cell % columns
    const row = Math.floor(cell / columns)
    // Jitter within the middle 40% of the cell keeps neighbors apart.
    const jitter = () => 0.3 + rng() * 0.4
    return {
      x: ((col + jitter()) / columns) * 100,
      y: ((row + jitter()) / rows) * 100,
      scale: 0.8 + rng() * 0.2,
      turn: Math.round((rng() - 0.5) * 40),
    }
  })
}

function content(item: Item, variant: Variant, rng: Rng): CardContent {
  switch (item.category) {
    case 'letters': {
      const upper = item.key
      const lower = item.key.toLowerCase()
      const picture = LETTER_PICTURES[upper]
      if (variant === 'picture' && picture)
        return { kind: 'letter-picture', upper, lower, ...picture }
      const show = variant === 'upper' || variant === 'lower' ? variant : 'pair'
      return { kind: 'letter', upper, lower, show }
    }
    case 'numbers': {
      const n = Number(item.key)
      if (variant === 'fingers') return { kind: 'fingers', n }
      if (variant === 'objects')
        return {
          kind: 'objects',
          n,
          emoji: pick(rng, COUNTING_OBJECTS),
          layout: 'rows',
        }
      return { kind: 'numeral', n }
    }
    case 'counting': {
      const n = Number(item.key)
      const emoji = pick(rng, COUNTING_OBJECTS)
      if (variant === 'scattered')
        return {
          kind: 'scatter',
          n,
          emoji,
          spots: scatterSpots(n, rng),
          ...scatterGrid(n),
        }
      return { kind: 'objects', n, emoji, layout: 'rows' }
    }
    case 'shapes': {
      const shape = item.key as Shape
      const max = SHAPE_MAX_ROTATION[shape]
      return {
        kind: 'shape',
        shape,
        color: pick(rng, SHAPE_COLORS),
        turn: Math.round((rng() * 2 - 1) * max),
        scale: 0.6 + rng() * 0.4,
        ...(shape === 'triangle' ? { form: pick(rng, TRIANGLE_FORMS) } : {}),
      }
    }
    case 'sight': {
      const picture =
        variant === 'picture'
          ? SIGHT_WORDS.find(w => w.word === item.key)?.picture
          : undefined
      return { kind: 'word', word: item.key, ...(picture ? { picture } : {}) }
    }
    default:
      throw new Error(`Unknown category for ${item.id}`)
  }
}

function answerFor(item: Item, c: CardContent): string {
  switch (c.kind) {
    case 'letter':
      return c.show === 'pair'
        ? `${c.upper} ${c.lower}`
        : c.show === 'upper'
          ? c.upper
          : c.lower
    case 'letter-picture':
      return `${c.upper} ${c.lower} (${c.word})`
    case 'shape':
      return SHAPE_LABELS[c.shape]
    default:
      return item.key
  }
}

export type CardOptions = {
  /** 'mix' (the default) picks a card font at random; a font id pins it. */
  font?: 'mix' | CardFont
}

export function makeCard(
  item: Item,
  variant: Variant,
  rng: Rng,
  options: CardOptions = {},
): Card {
  const c = content(item, variant, rng)
  const choice = options.font ?? 'mix'
  return {
    id: newId(),
    itemId: item.id,
    category: item.category,
    variant,
    answer: answerFor(item, c),
    cue: variantInfo(item.category, variant).cue,
    content: c,
    ...(TEXT_KINDS.has(c.kind)
      ? { font: choice === 'mix' ? pick(rng, CARD_FONTS) : choice }
      : {}),
    ...(c.kind === 'shape' && c.form ? { shapeForm: c.form } : {}),
  }
}
