// Rebuilds the synthetic sound bundle the e2e tests serve in place of
// /sounds: `yarn workspace sound-gen fixture`. Letters m and s, voices Ana
// and Jenny (Jenny's audio starts 80 ms late, so the bundle has a sync
// correction to test). Tones and a made-up mouth, not Azure output.

import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { packageBundle } from '../src/bundle.ts'
import { readCatalog } from '../src/catalog.ts'
import { smallCatalog, writeSyntheticCache } from './synthetic.ts'

const root = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '../../..',
)
const catalog = smallCatalog(
  readCatalog(path.join(root, 'web/src/content/phonics.json')),
  ['m', 's'],
  ['ana', 'jenny'],
)
const cache = fs.mkdtempSync(path.join(os.tmpdir(), 'sound-gen-fixture-'))
const output = path.join(root, 'e2e/src/fixtures/sounds')
const jobs = writeSyntheticCache(catalog, cache, { ana: 0, jenny: 80 })
const manifest = await packageBundle(
  catalog,
  jobs,
  cache,
  output,
  ['ana', 'jenny'],
  console.log,
)
// A fixed date keeps the committed file stable between runs.
manifest.generatedAt = '2026-01-01T00:00:00.000Z'
fs.writeFileSync(
  path.join(output, 'manifest.json'),
  JSON.stringify(manifest, null, 2) + '\n',
)
fs.rmSync(cache, { recursive: true, force: true })
console.log(
  `fixture: ${Object.keys(manifest.entries).length} concepts in ${output}`,
)
