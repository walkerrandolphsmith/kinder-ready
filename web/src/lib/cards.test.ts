import { describe, expect, it } from 'vitest'

import { CARD_FONTS } from '@/content/fonts'
import { LETTER_PICTURES } from '@/content/letterPictures'
import { SHAPE_MAX_ROTATION, SHAPES, TRIANGLE_FORMS } from '@/content/shapes'

import { makeCard, scatterGrid, scatterSpots } from './cards'
import { getItem, type Item } from './items'
import { seededRng } from './random'

function item(id: string): Item {
  const found = getItem(id)
  if (!found) throw new Error(id)
  return found
}

describe('makeCard', () => {
  it('shows the letter in the chosen style', () => {
    const rng = seededRng(1)
    expect(makeCard(item('letters:G'), 'lower', rng).content).toEqual({
      kind: 'letter',
      upper: 'G',
      lower: 'g',
      show: 'lower',
    })
    const picture = makeCard(item('letters:A'), 'picture', rng)
    expect(picture.content).toMatchObject({
      kind: 'letter-picture',
      word: 'apple',
    })
    expect(picture.answer).toBe('A a (apple)')
  })

  it('keeps shapes within their safe turn', () => {
    const rng = seededRng(2)
    for (const shape of SHAPES)
      for (let i = 0; i < 50; i++) {
        const card = makeCard(item(`shapes:${shape}`), 'shape', rng)
        if (card.content.kind !== 'shape') throw new Error('not a shape')
        expect(Math.abs(card.content.turn)).toBeLessThanOrEqual(
          SHAPE_MAX_ROTATION[shape],
        )
      }
  })

  it('gives the parent a cue and the answer', () => {
    const card = makeCard(item('counting:12'), 'scattered', seededRng(3))
    expect(card.answer).toBe('12')
    expect(card.cue).toMatch(/How many/)
  })
})

describe('scatterSpots', () => {
  it('places every object in its own grid cell', () => {
    for (let n = 1; n <= 20; n++) {
      const { columns, rows } = scatterGrid(n)
      const spots = scatterSpots(n, seededRng(n))
      expect(spots).toHaveLength(n)
      const cells = new Set(
        spots.map(
          s =>
            `${Math.floor((s.x / 100) * columns)},${Math.floor((s.y / 100) * rows)}`,
        ),
      )
      expect(cells.size).toBe(n)
    }
  })
})

describe('letter pictures', () => {
  it('has a reviewed entry for every letter', () => {
    expect(Object.keys(LETTER_PICTURES).sort().join('')).toBe(
      'ABCDEFGHIJKLMNOPQRSTUVWXYZ',
    )
    for (const [letter, picture] of Object.entries(LETTER_PICTURES))
      if (picture) expect(picture.word[0]?.toUpperCase()).toBe(letter)
  })
})

describe('card fonts', () => {
  it('rotates letters, numerals and words among every card font', () => {
    const rng = seededRng(9)
    for (const [id, variant] of [
      ['letters:R', 'upper'],
      ['letters:A', 'picture'],
      ['numbers:12', 'numeral'],
      ['sight:the', 'word'],
    ] as const) {
      const fonts = new Set(
        Array.from({ length: 60 }, () => makeCard(item(id), variant, rng).font),
      )
      expect([...fonts].sort()).toEqual([...CARD_FONTS].sort())
    }
  })

  it('gives picture-only cards no font', () => {
    const rng = seededRng(10)
    expect(makeCard(item('shapes:star'), 'shape', rng).font).toBeUndefined()
    expect(makeCard(item('numbers:4'), 'fingers', rng).font).toBeUndefined()
    expect(makeCard(item('counting:9'), 'rows', rng).font).toBeUndefined()
  })
})

describe('pinned card font', () => {
  it('uses the pinned font on every letter, numeral and word card', () => {
    const rng = seededRng(11)
    for (const font of CARD_FONTS)
      for (const [id, variant] of [
        ['letters:G', 'lower'],
        ['letters:B', 'picture'],
        ['numbers:17', 'numeral'],
        ['sight:yellow', 'picture'],
      ] as const)
        for (let i = 0; i < 30; i++)
          expect(makeCard(item(id), variant, rng, { font }).font).toBe(font)
  })

  it('still mixes every font with "mix"', () => {
    const rng = seededRng(12)
    const fonts = new Set(
      Array.from(
        { length: 60 },
        () => makeCard(item('letters:R'), 'upper', rng, { font: 'mix' }).font,
      ),
    )
    expect([...fonts].sort()).toEqual([...CARD_FONTS].sort())
  })

  it('gives picture-only cards no font even when pinned', () => {
    const rng = seededRng(13)
    const opts = { font: 'literata' } as const
    expect(
      makeCard(item('shapes:oval'), 'shape', rng, opts).font,
    ).toBeUndefined()
    expect(
      makeCard(item('numbers:6'), 'fingers', rng, opts).font,
    ).toBeUndefined()
    expect(
      makeCard(item('counting:14'), 'scattered', rng, opts).font,
    ).toBeUndefined()
  })
})

describe('triangle forms', () => {
  it('draws every triangle form at random, all as one triangle item', () => {
    const rng = seededRng(14)
    const forms = new Set<string | undefined>()
    for (let i = 0; i < 60; i++) {
      const card = makeCard(item('shapes:triangle'), 'shape', rng)
      expect(card.itemId).toBe('shapes:triangle')
      expect(card.answer).toBe('triangle')
      expect(card.shapeForm).toBeDefined()
      if (card.content.kind === 'shape')
        expect(card.content.form).toBe(card.shapeForm)
      forms.add(card.shapeForm)
    }
    expect([...forms].sort()).toEqual([...TRIANGLE_FORMS].sort())
  })

  it('gives other shapes no triangle form', () => {
    const rng = seededRng(15)
    for (const shape of SHAPES.filter(s => s !== 'triangle'))
      expect(
        makeCard(item(`shapes:${shape}`), 'shape', rng).shapeForm,
      ).toBeUndefined()
  })
})

describe('shape items', () => {
  it('tracks the four added shapes as their own items', () => {
    for (const shape of ['pentagon', 'trapezoid', 'hexagon', 'octagon'])
      expect(getItem(`shapes:${shape}`)?.label).toBe(shape)
    expect(SHAPES).toHaveLength(12)
  })
})
