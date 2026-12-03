import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { describe, it } from 'node:test'
import { fileURLToPath } from 'node:url'

import { decodeAudio, speechOnsetMs } from '../src/audio.ts'
import {
  type EntryMetadata,
  type Manifest,
  packageBundle,
  rawSyncMs,
  syncOffsets,
  validate,
} from '../src/bundle.ts'
import { hasEntry } from '../src/cache.ts'
import {
  catalogProblems,
  concepts,
  jobs,
  readCatalog,
  soundSsml,
} from '../src/catalog.ts'
import { parseEnvFile, readCredentials, redact } from '../src/credentials.ts'
import { letterTimeline, svgTimeOffsetSec } from '../src/timeline.ts'
import { smallCatalog, toneWav, writeSyntheticCache } from './synthetic.ts'

const root = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '../../..',
)
const catalog = readCatalog(path.join(root, 'web/src/content/phonics.json'))
const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'sound-gen-test-'))

describe('catalog', () => {
  it('is valid, with 26 letters of three words each', () => {
    assert.deepEqual(catalogProblems(catalog), [])
    assert.equal(catalog.letters.length, 26)
    for (const letter of catalog.letters)
      assert.equal(letter.words.length, 3, letter.letter)
    assert.equal(catalog.defaultVoice, 'ana')
  })

  it('holds continuants with the IPA repeat and keeps stops short', () => {
    const of = (l: string) => catalog.letters.find(x => x.letter === l)!
    assert.match(soundSsml(of('m')), /ph="mmm"/)
    assert.match(soundSsml(of('s')), /ph="sss"/)
    for (const stop of ['b', 'd', 'g', 'p', 't', 'k']) {
      assert.equal(of(stop).kind, 'stop', stop)
      assert.match(soundSsml(of(stop)), new RegExp(`ph="${of(stop).ipa}"`))
    }
  })

  it('makes one concept per sound, name and word, sharing a word two letters use', () => {
    const keys = concepts(catalog).map(c => c.key)
    assert.equal(new Set(keys).size, keys.length)
    assert.ok(
      keys.includes('phonemes/m') &&
        keys.includes('letters/m') &&
        keys.includes('words/mom'),
    )
    assert.equal(keys.filter(k => k === 'words/fox').length, 1)
  })

  it('names each job by a hash that changes only with what is sent to Azure', () => {
    const a = jobs(catalog, ['ana'])
    const b = jobs(catalog, ['ana'])
    assert.deepEqual(
      a.map(j => j.hash),
      b.map(j => j.hash),
    )
    const slower = jobs({ ...catalog, rate: '-30%' }, ['ana'])
    assert.notEqual(slower[0]!.hash, a[0]!.hash)
    const jenny = jobs(catalog, ['jenny'])
    assert.notEqual(jenny[0]!.hash, a[0]!.hash)
  })

  it('reports a word whose IPA does not match its letters', () => {
    const broken = structuredClone(catalog)
    broken.letters[0]!.words[0]!.ipa = 'æ n'
    assert.match(catalogProblems(broken).join(), /2 IPA values for 3 letters/)
  })
})

describe('credentials', () => {
  it('prefers the environment and never needs a file then', () => {
    const found = readCredentials(
      { AZURE_SPEECH_KEY: 'k1', AZURE_SPEECH_REGION: 'eastus' },
      '/nope',
    )
    assert.deepEqual(found, {
      key: 'k1',
      region: 'eastus',
      source: 'environment',
    })
  })

  it('reads the local key file when the environment has no key', () => {
    const home = tmp()
    const file = path.join(home, '.config/kinder-ready/azure-speech.env')
    fs.mkdirSync(path.dirname(file), { recursive: true })
    fs.writeFileSync(
      file,
      'export AZURE_SPEECH_KEY="abc123"\nAZURE_SPEECH_REGION=eastus\n',
    )
    assert.deepEqual(readCredentials({}, home), {
      key: 'abc123',
      region: 'eastus',
      source: file,
    })
  })

  it('returns null when nothing is set', () => {
    assert.equal(readCredentials({}, tmp()), null)
  })

  it('parses env files and redacts the key from messages', () => {
    assert.deepEqual(parseEnvFile("A_B='x y'\n# note\nC=1"), {
      A_B: 'x y',
      C: '1',
    })
    assert.equal(
      redact('bad key secret99 here', {
        key: 'secret99',
        region: 'r',
        source: 's',
      }),
      'bad key [key] here',
    )
  })
})

describe('timeline', () => {
  const visemes = [
    { id: 0, offsetMs: 50 },
    { id: 15, offsetMs: 109 },
    { id: 1, offsetMs: 329 },
    { id: 19, offsetMs: 521 },
    { id: 0, offsetMs: 741 },
  ]
  const sun = [
    { char: 's', ipa: 's' },
    { char: 'u', ipa: 'ʌ' },
    { char: 'n', ipa: 'n' },
  ]

  it('gives each letter the span of its viseme', () => {
    const t = letterTimeline(sun, visemes, 1600)
    assert.equal(t.approximate, false)
    assert.deepEqual(t.letters, [
      { char: 's', startMs: 109, endMs: 329 },
      { char: 'u', startMs: 329, endMs: 521 },
      { char: 'n', startMs: 521, endMs: 741 },
    ])
  })

  it('lets a silent letter share the span before it', () => {
    const duck = [
      { char: 'd', ipa: 'd' },
      { char: 'u', ipa: 'ʌ' },
      { char: 'c', ipa: 'k' },
      { char: 'k', ipa: '' },
    ]
    const t = letterTimeline(
      duck,
      [
        { id: 0, offsetMs: 50 },
        { id: 19, offsetMs: 100 },
        { id: 1, offsetMs: 200 },
        { id: 20, offsetMs: 300 },
        { id: 0, offsetMs: 450 },
      ],
      900,
    )
    assert.deepEqual(t.letters.slice(2), [
      { char: 'c', startMs: 300, endMs: 450 },
      { char: 'k', startMs: 300, endMs: 450 },
    ])
  })

  it('shares the speech evenly when the visemes do not match', () => {
    const t = letterTimeline(
      [
        { char: 'a', ipa: 'ɔ' },
        { char: 'b', ipa: 'b' },
      ],
      visemes,
      1600,
    )
    assert.equal(t.approximate, true)
    assert.equal(t.letters[0]!.startMs, 109)
    assert.equal(t.letters[1]!.endMs, 741)
  })

  it('maps audio time to SVG time from the first animation step', () => {
    const svg =
      '<animate id="x" attributeName="d" begin="0.5s" dur="0.0125s" to="M0"/>'
    assert.equal(
      svgTimeOffsetSec(svg, visemes),
      Number((0.5125 - 0.109).toFixed(4)),
    )
    assert.equal(svgTimeOffsetSec(null, visemes), null)
  })
})

describe('audio onset and sync', () => {
  it('finds where the tone starts', async () => {
    const dir = tmp()
    const file = path.join(dir, 'a.wav')
    fs.writeFileSync(file, toneWav(230, 600, 800))
    assert.equal(speechOnsetMs(await decodeAudio(file)), 230)
  })

  it('removes only the gap past a natural lead, kept near the voice median', () => {
    assert.equal(rawSyncMs(150, 109), 1)
    assert.equal(rawSyncMs(120, 109), 0)
    assert.equal(rawSyncMs(null, 109), null)
    // A late outlier (a quiet first sound) is pulled back toward the median;
    // an unmeasured entry takes the median.
    assert.deepEqual(syncOffsets([40, 50, 45, 140, null]), [40, 50, 45, 73, 48])
  })
})

describe('validate and package', () => {
  const small = smallCatalog(catalog, ['m', 's'], ['ana', 'jenny'])

  it('reports entries that were never generated', () => {
    const report = validate(small, jobs(small), tmp())
    assert.deepEqual(report.readyVoices, [])
    assert.ok(report.problems.every(p => p.message === 'not generated'))
  })

  it('packages a bundle with a sync correction for a voice whose audio starts late', async () => {
    const cache = tmp()
    const output = path.join(tmp(), 'sounds')
    const list = writeSyntheticCache(small, cache, { ana: 0, jenny: 100 })
    assert.ok(list.every(j => hasEntry(cache, j)))
    const report = validate(small, list, cache)
    assert.deepEqual(
      report.problems.filter(p => !p.warning),
      [],
    )
    assert.deepEqual(report.readyVoices, ['ana', 'jenny'])

    const manifest: Manifest = await packageBundle(small, cache, output)
    assert.deepEqual(
      manifest.voices.map(v => v.id),
      ['ana', 'jenny'],
    )
    assert.deepEqual(manifest.entries['words/mom'], ['ana', 'jenny'])
    assert.equal(Object.keys(manifest.entries).length, 10)

    const read = (voice: string) =>
      JSON.parse(
        fs.readFileSync(
          path.join(output, 'words/mom', voice, 'metadata.json'),
          'utf8',
        ),
      ) as EntryMetadata
    const ana = read('ana')
    const jenny = read('jenny')
    assert.equal(ana.syncOffsetMs, 0)
    assert.equal(jenny.syncOffsetMs, 60)
    assert.deepEqual(
      ana.letters.map(l => l.char),
      ['m', 'o', 'm'],
    )
    assert.ok(fs.existsSync(path.join(output, 'words/mom/ana/mouth.svg')))
    assert.ok(fs.existsSync(path.join(output, 'words/mom/ana/audio.wav')))
  })

  it('will not delete an output folder it did not write', async () => {
    const cache = tmp()
    const output = tmp()
    fs.writeFileSync(path.join(output, 'keep.txt'), 'mine')
    writeSyntheticCache(small, cache, {})
    await assert.rejects(
      packageBundle(small, cache, output),
      /did not write/,
    )
    assert.ok(fs.existsSync(path.join(output, 'keep.txt')))
  })

  it('packages every catalog voice even when the command names fewer', () => {
    const dir = tmp()
    const catalogFile = path.join(dir, 'phonics.json')
    fs.writeFileSync(catalogFile, JSON.stringify(small))
    const output = path.join(dir, 'sounds')
    const cli = path.join(root, 'tools/sound-gen/src/cli.ts')
    const pack = (cache: string) =>
      spawnSync(
        process.execPath,
        [
          cli,
          'package',
          '--voices',
          'ana',
          '--catalog',
          catalogFile,
          '--cache',
          cache,
          '--output',
          output,
        ],
        { encoding: 'utf8' },
      )
    const manifestVoices = () =>
      (
        JSON.parse(
          fs.readFileSync(path.join(output, 'manifest.json'), 'utf8'),
        ) as Manifest
      ).voices.map(v => v.id)

    const full = tmp()
    writeSyntheticCache(small, full, {})
    assert.equal(pack(full).status, 0)
    assert.deepEqual(manifestVoices(), ['ana', 'jenny'])
    assert.ok(fs.existsSync(path.join(output, 'words/mom/jenny')))

    const anaOnly = tmp()
    writeSyntheticCache(small, anaOnly, {}, ['ana'])
    assert.notEqual(pack(anaOnly).status, 0)
    assert.deepEqual(manifestVoices(), ['ana', 'jenny'])
    assert.ok(fs.existsSync(path.join(output, 'words/mom/jenny')))
  })
})
