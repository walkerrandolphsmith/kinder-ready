#!/usr/bin/env node
// Kinder Ready sound generator. Runs with Node 26 type stripping.
//
//   node src/cli.ts generate [--catalog <file>] [--cache <dir>] [--voices ana,jenny] [--only <key>]
//   node src/cli.ts validate [--catalog <file>] [--cache <dir>] [--voices ...]
//   node src/cli.ts package  [--catalog <file>] [--cache <dir>] [--output <dir>] [--voices ...]
//   node src/cli.ts regenerate (generate, then package: what to run after changing phonics.json)
//
// Run it on your own computer with the Azure key. Only generate talks to
// Azure, and only for entries whose SSML or voice changed since the last
// run. validate and package run offline. The packaged files in
// web/public/sounds are committed; builds (Vercel, CI) never call Azure.

import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { AzureError, synthesize } from './azure.ts'
import { packageBundle, type Problem, validate } from './bundle.ts'
import { hasEntry, writeEntry } from './cache.ts'
import {
  type Catalog,
  type Job,
  jobs as allJobs,
  readCatalog,
} from './catalog.ts'
import { type Credentials, readCredentials } from './credentials.ts'

const ROOT = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '../../..',
)

export const DEFAULTS = {
  catalog: path.join(ROOT, 'web/src/content/phonics.json'),
  // Raw Azure output, kept so unchanged entries are not generated again.
  // Not in git.
  cache: path.join(ROOT, 'tools/sound-gen/.cache'),
  output: path.join(ROOT, 'web/public/sounds'),
}

type Options = {
  catalog: string
  cache: string
  output: string
  voices?: string[]
  only?: string
  concurrency: number
}

function parseArgs(argv: string[]): Options {
  const value = (name: string) => {
    const i = argv.indexOf(`--${name}`)
    return i >= 0 ? argv[i + 1] : undefined
  }
  const voices = value('voices')
  const only = value('only')
  return {
    catalog: path.resolve(value('catalog') ?? DEFAULTS.catalog),
    cache: path.resolve(value('cache') ?? DEFAULTS.cache),
    output: path.resolve(value('output') ?? DEFAULTS.output),
    ...(voices ? { voices: voices.split(',') } : {}),
    ...(only ? { only } : {}),
    concurrency: Number(value('concurrency') ?? 3),
  }
}

function selectJobs(catalog: Catalog, options: Options): Job[] {
  const unknown = options.voices?.filter(
    v => !catalog.voices.some(c => c.id === v),
  )
  if (unknown?.length) throw new Error(`unknown voice: ${unknown.join(', ')}`)
  return allJobs(catalog, options.voices).filter(
    j => !options.only || j.key === options.only,
  )
}

const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms))

async function generate(
  catalog: Catalog,
  options: Options,
  credentials: Credentials,
): Promise<void> {
  const todo = selectJobs(catalog, options).filter(
    j => !hasEntry(options.cache, j),
  )
  console.log(
    `generate: ${todo.length} new entries to synthesize (credentials from ${credentials.source})`,
  )
  let failed = 0
  let done = 0
  const queue = [...todo]
  const worker = async () => {
    for (let job = queue.shift(); job; job = queue.shift()) {
      for (let attempt = 1; ; attempt++) {
        try {
          const { events, audio } = await synthesize(job, credentials)
          writeEntry(options.cache, events, audio)
          done += 1
          console.log(
            `  ok ${job.key} (${job.voice.id}) ${Math.round(events.audioDurationMs)} ms, ${events.visemes.length} visemes [${done}/${todo.length}]`,
          )
          break
        } catch (error) {
          const retryable = error instanceof AzureError && error.retryable
          if (retryable && attempt < 5) {
            await sleep(2000 * 2 ** attempt)
            continue
          }
          failed += 1
          console.error(
            `  FAIL ${job.key} (${job.voice.id}): ${(error as Error).message}`,
          )
          break
        }
      }
    }
  }
  await Promise.all(
    Array.from({ length: Math.max(1, options.concurrency) }, worker),
  )
  if (failed > 0) throw new Error(`${failed} entries failed to generate`)
}

function printProblems(problems: Problem[]): void {
  for (const p of problems)
    console.log(`  ${p.warning ? 'warning' : 'error'}: ${p.job}: ${p.message}`)
}

function requireCredentials(): Credentials {
  const credentials = readCredentials()
  if (!credentials)
    throw new Error(
      'no Azure credentials: write AZURE_SPEECH_KEY and AZURE_SPEECH_REGION to ~/.config/kinder-ready/azure-speech.env, or set them in the environment',
    )
  return credentials
}

/** Validates the cache, then writes the whole bundle (every concept, the chosen voices). */
async function packageAll(catalog: Catalog, options: Options): Promise<void> {
  const jobs = selectJobs(catalog, { ...options, only: undefined })
  const report = validate(catalog, jobs, options.cache)
  printProblems(report.problems.filter(p => p.warning))
  const errors = report.problems.filter(p => !p.warning)
  if (errors.length > 0) {
    printProblems(errors)
    throw new Error(
      'package needs every entry generated and valid: run generate, then validate',
    )
  }
  const voices = [...new Set(jobs.map(j => j.voice.id))]
  const manifest = await packageBundle(
    catalog,
    jobs,
    options.cache,
    options.output,
    voices,
    console.log,
  )
  console.log(
    `package: ${Object.keys(manifest.entries).length} concepts in ${voices.length} voices to ${options.output}`,
  )
}

async function main(): Promise<void> {
  const [command, ...rest] = process.argv.slice(2)
  const options = parseArgs(rest)
  const catalog = readCatalog(options.catalog)

  switch (command) {
    case 'generate':
      await generate(catalog, options, requireCredentials())
      return
    case 'validate': {
      const jobs = selectJobs(catalog, options)
      const report = validate(catalog, jobs, options.cache)
      printProblems(report.problems)
      const errors = report.problems.filter(p => !p.warning).length
      console.log(
        `validate: ${jobs.length} entries, ${errors} errors, ${report.problems.length - errors} warnings`,
      )
      if (errors > 0) process.exitCode = 1
      return
    }
    case 'package':
      await packageAll(catalog, options)
      return
    case 'regenerate':
      await generate(catalog, options, requireCredentials())
      await packageAll(catalog, options)
      return
    default:
      console.error(
        'usage: node src/cli.ts generate|validate|package|regenerate [options]',
      )
      process.exitCode = 2
  }
}

main().catch(error => {
  console.error(`sound-gen: ${(error as Error)?.message ?? error}`)
  process.exit(1)
})
