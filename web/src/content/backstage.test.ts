import { describe, expect, it } from 'vitest'

import {
  BACKSTAGE_SECTIONS,
  DIFFICULTY_RULES,
  type InApp,
  KINDERGARTEN_IN_APP,
  SPEECH_AGES,
  TEACHING_ORDER,
  TERMS,
} from './backstage'
import { SIGHT_WORDS } from './sightWords'

describe('backstage content', () => {
  it('has the four sections in order', () => {
    expect(BACKSTAGE_SECTIONS.map(s => s.id)).toEqual([
      'terms',
      'teaching-order',
      'difficulty',
      'speech',
    ])
  })

  it('gives every term a definition and at least one example', () => {
    const ids = TERMS.map(t => t.id)
    expect(new Set(ids).size).toBe(ids.length)
    for (const term of TERMS) {
      expect(term.definition.length).toBeGreaterThan(0)
      expect(term.examples.length).toBeGreaterThan(0)
    }
  })

  it('covers the terms teachers use for the progression', () => {
    const names = TERMS.map(t => t.term)
    for (const name of [
      'Phoneme',
      'Grapheme',
      'Phonics',
      'Phonemic awareness',
      'Continuous sound',
      'Voiced and unvoiced pair',
      'Stop sound',
      'Consonant digraph',
      'Consonant blend',
      'Trigraph',
      'CVC word',
      'Silent e',
      'Vowel team',
      'R-controlled vowel',
      'Diphthong',
      'Scope and sequence',
    ])
      expect(names).toContain(name)
  })

  it('names sh as both a digraph and a continuous sound', () => {
    const byId = Object.fromEntries(TERMS.map(t => [t.id, t]))
    expect(byId['consonant-digraph']!.examples).toContain('sh')
    expect(byId['continuous-sound']!.examples).toContain('sh')
    expect(byId['stop-sound']!.examples).toContain('ch')
  })

  it('lists six teaching steps, starting with SATPIN', () => {
    expect(TEACHING_ORDER).toHaveLength(6)
    expect(TEACHING_ORDER[0]!.examples).toContain('“SATPIN”')
  })

  it('states speech ages as approximate', () => {
    expect(SPEECH_AGES.map(a => a.age)).toEqual([
      'About 3',
      'About 4',
      'About 5–6',
      'Often 6–7',
    ])
  })

  it('only cites sight words the app shows', () => {
    const appWords = new Set(SIGHT_WORDS.map(w => w.word))
    const notes: InApp[] = [
      KINDERGARTEN_IN_APP,
      ...TERMS.flatMap(t => (t.inApp ? [t.inApp] : [])),
      ...DIFFICULTY_RULES.flatMap(r => (r.inApp ? [r.inApp] : [])),
    ]
    for (const word of notes.flatMap(n => n.words ?? []))
      expect(appWords, word).toContain(word)
  })
})
