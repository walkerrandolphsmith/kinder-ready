import { describe, expect, it } from 'vitest'

import { LETTER_SOUNDS } from '@/content/phonics'

import { allPicked, toggleAll, toggleLetter } from './letterPicks'

const ALL = LETTER_SOUNDS.map(s => s.letter)

describe('toggleLetter', () => {
  it('adds a letter in alphabetical order', () => {
    expect(toggleLetter(['a', 't'], 'm')).toEqual(['a', 'm', 't'])
  })

  it('takes a letter out', () => {
    expect(toggleLetter(['a', 'm', 't'], 'm')).toEqual(['a', 't'])
  })

  it('keeps the last letter', () => {
    expect(toggleLetter(['m'], 'm')).toEqual(['m'])
  })
})

describe('select all', () => {
  it('covers all 26 letters', () => {
    expect(ALL).toHaveLength(26)
  })

  it('picks every letter when some are not picked', () => {
    const picked = toggleAll(['a', 'm', 's', 't'], ALL)
    expect(picked).toEqual([...ALL].sort())
    expect(allPicked(picked, ALL)).toBe(true)
  })

  it('clears to the first letter when all are picked', () => {
    const picked = toggleAll([...ALL], ALL)
    expect(picked).toEqual(['a'])
    expect(allPicked(picked, ALL)).toBe(false)
  })

  it('is not all picked while one letter is missing', () => {
    expect(
      allPicked(
        ALL.filter(l => l !== 'q'),
        ALL,
      ),
    ).toBe(false)
  })
})
