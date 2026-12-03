#!/usr/bin/env node
// Kinder Ready sound generator. Runs with Node 26 type stripping.
//
//   node src/cli.ts generate [--catalog <file>] [--cache <dir>] [--voices ana,jenny] [--only <key>]
//   node src/cli.ts validate [--catalog <file>] [--cache <dir>] [--voices ...]
//   node src/cli.ts package  [--catalog <file>] [--cache <dir>] [--output <dir>] [--voices ...]
//   node src/cli.ts build    (the web build step: generate when a key is set, then package)
//
// Only generate talks to Azure, and only for entries whose SSML or voice
// changed since the last run. validate and package run offline.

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
  // Vercel keeps web/.next/cache between builds, so a cache here survives
  // redeploys and unchanged entries are not generated again.
  cache: path.join(ROOT, 'web/.next/cache/sound-gen'),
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

async function main(): Promise<void> {
  const [command, ...rest] = process.argv.slice(2)
  const options = parseArgs(rest)
  const catalog = readCatalog(options.catalog)
  const jobs = selectJobs(catalog, options)

  switch (command) {
    case 'generate': {
      const credentials = readCredentials()
      if (!credentials)
        throw new Error(
          'no Azure credentials: set AZURE_SPEECH_KEY and AZURE_SPEECH_REGION, or write them to ~/.config/kinder-ready/azure-speech.env',
        )
      await generate(catalog, options, credentials)
      return
    }
    case 'validate': {
      const report = validate(catalog, jobs, options.cache)
      printProblems(report.problems)
      const errors = report.problems.filter(p => !p.warning).length
      console.log(
        `validate: ${jobs.length} entries, ${errors} errors, ${report.problems.length - errors} warnings`,
      )
      if (errors > 0) process.exitCode = 1
      return
    }
    case 'package': {
      const report = validate(catalog, jobs, options.cache)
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
      return
    }
    case 'build': {
      await build(catalog, options, jobs)
      return
    }
    default:
      console.error(
        'usage: node src/cli.ts generate|validate|package|build [options]',
      )
      process.exitCode = 2
  }
}

/**
 * The web build step. With credentials (Vercel, or a local key file) it
 * generates what is missing, and every voice must then be complete. Without
 * them (GitHub CI, a fresh clone) it packages the voices already in the
 * cache, or none: the build still succeeds and the Learn page says the
 * sounds are not generated.
 */
async function build(
  catalog: Catalog,
  options: Options,
  jobs: Job[],
): Promise<void> {
  const credentials = readCredentials()
  if (credentials) await generate(catalog, options, credentials)
  const report = validate(catalog, jobs, options.cache)
  printProblems(report.problems.filter(p => p.warning || credentials))
  const wanted = [...new Set(jobs.map(j => j.voice.id))]
  const missing = wanted.filter(v => !report.readyVoices.includes(v))
  if (credentials && missing.length > 0)
    throw new Error(`voices not complete after generate: ${missing.join(', ')}`)
  if (report.readyVoices.length === 0) {
    const { clearOutput } = await import('./bundle.ts')
    clearOutput(options.output)
    console.log(
      'sounds: not generated. Set AZURE_SPEECH_KEY and AZURE_SPEECH_REGION to generate them (see README, "Letter sounds"). The Learn page will say the sounds are missing.',
    )
    return
  }
  const manifest = await packageBundle(
    catalog,
    jobs,
    options.cache,
    options.output,
    report.readyVoices,
    console.log,
  )
  console.log(
    `sounds: packaged ${Object.keys(manifest.entries).length} concepts in ${report.readyVoices.join(', ')}`,
  )
}

main().catch(error => {
  console.error(`sound-gen: ${(error as Error)?.message ?? error}`)
  process.exit(1)
})
