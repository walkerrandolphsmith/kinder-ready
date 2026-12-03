import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { describe, expect, it } from 'vitest'

import {
  LETTER_SOUNDS,
  letterSound,
  soundLabel,
  soundStartsWord,
  targetIndex,
  VOICE_IDS,
} from '@/content/phonics'

import { ITEMS_BY_CATEGORY, PRACTICE_ITEMS } from './items'
import {
  activeLetters,
  chooseVoice,
  letterReady,
  mouthTimeMs,
  namespaceSvg,
  parseManifest,
  poseTimeMs,
  svgTimeSec,
  voicesForLetter,
} from './sounds'
import { defaultSettings, migrate, SCHEMA_VERSION } from './storage'

// The committed sound bundle (made by tools/sound-gen, served at /sounds).
const BUNDLE = fileURLToPath(new URL('../../public/sounds', import.meta.url))
const bundleManifest = JSON.parse(
  fs.readFileSync(path.join(BUNDLE, 'manifest.json'), 'utf8'),
)

describe('phoneme content library', () => {
  it('has every letter, each with three words that have the letter', () => {
    expect(LETTER_SOUNDS.map(s => s.letter).join('')).toBe(
      'abcdefghijklmnopqrstuvwxyz',
    )
    for (const sound of LETTER_SOUNDS) {
      expect(sound.words).toHaveLength(3)
      expect(sound.mouth.length).toBeGreaterThan(10)
      for (const w of sound.words) {
        expect(w.word).toContain(sound.letter)
        expect(w.ipa.split(' ')).toHaveLength(w.word.length)
      }
    }
  })

  it('teaches the stops as a short pop, not a held sound', () => {
    for (const l of ['b', 'd', 'g', 'p', 't', 'k'])
      expect(letterSound(l)?.kind).toBe('stop')
    expect(letterSound('m')?.kind).toBe('continuant')
  })

  it('starts each word with the sound, except x, which ends its words', () => {
    expect(
      LETTER_SOUNDS.filter(s => !soundStartsWord(s)).map(s => s.letter),
    ).toEqual(['x'])
    expect(targetIndex('box', 'x')).toBe(2)
    expect(targetIndex('mom', 'm')).toBe(0)
    expect(soundLabel(letterSound('x')!)).toBe('/ks/')
  })

  it('makes letter sounds their own tracked area, outside flash-card practice', () => {
    expect(ITEMS_BY_CATEGORY.sounds).toHaveLength(26)
    expect(PRACTICE_ITEMS.some(i => i.category === 'sounds')).toBe(false)
  })
})

describe('committed sound bundle', () => {
  const manifest = parseManifest(bundleManifest)!

  it('has every voice of the content library, with Ana as the default', () => {
    expect(manifest.voices.map(v => v.id)).toEqual([...VOICE_IDS])
    expect(manifest.defaultVoice).toBe('ana')
  })

  // Fails after a letter or word is added to phonics.json until the sounds
  // are made again (README, "Letter sounds").
  it('has the sound, name and words of every letter in every voice', () => {
    for (const sound of LETTER_SOUNDS) {
      expect(letterReady(manifest, sound)).toBe(true)
      expect(voicesForLetter(manifest, sound)).toEqual([...VOICE_IDS])
    }
  })

  it('has every file the manifest lists, timed letter by letter', () => {
    for (const [key, voices] of Object.entries(manifest.entries))
      for (const voice of voices) {
        const dir = path.join(BUNDLE, key, voice)
        const meta = JSON.parse(
          fs.readFileSync(path.join(dir, 'metadata.json'), 'utf8'),
        )
        expect(fs.existsSync(path.join(dir, meta.audio))).toBe(true)
        expect(fs.existsSync(path.join(dir, meta.mouth))).toBe(true)
        expect(meta.letters.map((l: { char: string }) => l.char).join('')).toBe(
          meta.text,
        )
        expect(meta.syncOffsetMs).toBeGreaterThanOrEqual(0)
      }
  })

  it('holds back the mouth of a voice whose audio starts late', () => {
    const offset = (voice: string) =>
      JSON.parse(
        fs.readFileSync(
          path.join(BUNDLE, 'words/sun', voice, 'metadata.json'),
          'utf8',
        ),
      ).syncOffsetMs
    expect(offset('ava')).toBeGreaterThan(offset('ana') + 25)
  })

  it('rejects data that is not a manifest', () => {
    expect(parseManifest(null)).toBeNull()
    expect(parseManifest({ version: 2, voices: [], entries: {} })).toBeNull()
    expect(parseManifest({ version: 1, voices: [], entries: {} })).toBeNull()
  })
})

describe('voice choice', () => {
  const rng = () => 0.99
  it('uses the pinned voice, a random one for mix, or the default', () => {
    expect(chooseVoice('jenny', ['ana', 'jenny'], 'ana', rng)).toBe('jenny')
    expect(chooseVoice('mix', ['ana', 'jenny'], 'ana', rng)).toBe('jenny')
    expect(chooseVoice('guy', ['ana', 'jenny'], 'ana', rng)).toBe('ana')
    expect(chooseVoice('guy', ['jenny'], 'ana', rng)).toBe('jenny')
    expect(chooseVoice('ana', [], 'ana', rng)).toBeNull()
  })

  it('defaults to Ana and keeps a saved choice through a reload', () => {
    expect(defaultSettings().voice).toBe('ana')
    expect(VOICE_IDS).toContain('jenny')
    const saved = { version: SCHEMA_VERSION, attempts: [], sessions: [] }
    const keep = migrate({
      ...saved,
      settings: {
        voice: 'mix',
        learn: { mode: 'say', letters: ['s', 'm', 'm', '?'] },
      },
    })
    expect(keep.settings.voice).toBe('mix')
    expect(keep.settings.learn).toEqual({ mode: 'say', letters: ['m', 's'] })
    const reset = migrate({
      ...saved,
      settings: { voice: 'robot', learn: { mode: 'sing', letters: [] } },
    })
    expect(reset.settings.voice).toBe('ana')
    expect(reset.settings.learn).toEqual(defaultSettings().learn)
  })

  it('keeps a Learn session and its letter-sound answers', () => {
    const data = migrate({
      version: SCHEMA_VERSION,
      sessions: [
        {
          id: 's',
          startedAt: 1,
          flow: 'learn',
          categories: ['sounds'],
          length: 2,
        },
      ],
      attempts: [
        {
          id: 'a',
          itemId: 'sounds:m',
          category: 'sounds',
          variant: 'repeat',
          result: 'correct',
          at: 2,
          sessionId: 's',
        },
      ],
      settings: { categories: ['letters', 'sounds'] },
    })
    expect(data.sessions[0]?.flow).toBe('learn')
    expect(data.attempts).toHaveLength(1)
    // Letter sounds are not a flash-card category.
    expect(data.settings.categories).toEqual(['letters'])
  })
})

describe('audio clock', () => {
  const letters = [
    { char: 'd', startMs: 100, endMs: 200 },
    { char: 'u', startMs: 200, endMs: 300 },
    { char: 'c', startMs: 300, endMs: 450 },
    { char: 'k', startMs: 300, endMs: 450 },
  ]

  it('holds the mouth back by the sync offset', () => {
    expect(mouthTimeMs(0.5, 46)).toBeCloseTo(454)
    expect(svgTimeSec(454, 0.4)).toBeCloseTo(0.854)
    expect(svgTimeSec(-100, 0.05)).toBe(0)
  })

  it('lights the letters being spoken, a silent letter with the one before it', () => {
    expect(activeLetters(letters, 50)).toEqual([])
    expect(activeLetters(letters, 150)).toEqual([0])
    expect(activeLetters(letters, 320)).toEqual([2, 3])
    expect(activeLetters(letters, 450)).toEqual([])
  })

  it('holds the still mouth at the start of the lesson letter', () => {
    expect(poseTimeMs({ letters }, 1)).toBe(201)
    expect(poseTimeMs({ letters }, 9)).toBe(101)
  })
})

describe('namespaceSvg', () => {
  const svg =
    '<svg width="1200px" height="1200px" viewBox="0 0 10 10"><g id="a"><path id="p" fill="url(#g)"><animate id="s1" begin="0.5s" dur="1s"/><animate id="s2" begin="s1.end" dur="1s"/></path></g><use href="#p"/></svg>'

  it('prefixes ids and every reference to them', () => {
    const out = namespaceSvg(svg, 'x-')
    expect(out).toContain('id="x-s1"')
    expect(out).toContain('begin="x-s1.end"')
    expect(out).toContain('href="#x-p"')
    expect(out).toContain('begin="0.5s"')
    // An id that is not defined is left alone.
    expect(out).toContain('url(#g)')
  })

  it('lets the mouth fill its box', () => {
    const out = namespaceSvg(svg, 'x-')
    expect(out).not.toContain('1200px')
    expect(out).toContain('width="100%"')
  })

  it('gives two copies different ids', () => {
    expect(namespaceSvg(svg)).not.toEqual(namespaceSvg(svg))
  })
})
