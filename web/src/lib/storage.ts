import {
  CATEGORIES,
  type Category,
  isCategory,
  isVariantOf,
  type Variant,
} from '@/content/categories'
import { type CardFont, isCardFont } from '@/content/fonts'
import { isTriangleForm, type TriangleForm } from '@/content/shapes'

import { defaultEnabledVariants, type EnabledVariants } from './items'

/**
 * Everything the app keeps lives under one localStorage key as versioned
 * JSON. When the shape changes, bump SCHEMA_VERSION and add a migration from
 * the old version to MIGRATIONS, so saved progress survives the update.
 */
export const STORAGE_KEY = 'kinder-ready'
export const BACKUP_KEY_PREFIX = 'kinder-ready:backup:'
export const SCHEMA_VERSION = 1

export type Result = 'correct' | 'incorrect' | 'skipped'
export const RESULTS: readonly Result[] = ['correct', 'incorrect', 'skipped']

export type Attempt = {
  id: string
  itemId: string
  category: Category
  variant: Variant
  result: Result
  /** Epoch milliseconds. */
  at: number
  sessionId: string
  /** The font a letter, numeral or word card was shown in. */
  font?: CardFont
  /** The kind of triangle a triangle card showed. */
  shapeForm?: TriangleForm
}

export type FlowKind = 'categories' | 'everything' | 'focus'
export const FLOW_KINDS: readonly FlowKind[] = [
  'categories',
  'everything',
  'focus',
]

export type SessionRecord = {
  id: string
  startedAt: number
  endedAt?: number
  flow: FlowKind
  categories: Category[]
  length: number
}

export const SESSION_LENGTHS = [10, 20, 30] as const

/** 'mix' rotates among the card fonts; a font id pins every text card to it. */
export type FontChoice = 'mix' | CardFont

export function isFontChoice(value: unknown): value is FontChoice {
  return value === 'mix' || isCardFont(value)
}

export type Settings = {
  sessionLength: number
  flow: FlowKind
  categories: Category[]
  variants: EnabledVariants
  /** Font for letter, numeral and sight word cards. */
  font: FontChoice
}

export type AppData = {
  version: typeof SCHEMA_VERSION
  attempts: Attempt[]
  sessions: SessionRecord[]
  settings: Settings
}

export function defaultSettings(): Settings {
  return {
    sessionLength: 10,
    flow: 'categories',
    categories: ['letters'],
    variants: defaultEnabledVariants(),
    font: 'mix',
  }
}

export function emptyData(): AppData {
  return {
    version: SCHEMA_VERSION,
    attempts: [],
    sessions: [],
    settings: defaultSettings(),
  }
}

/** Upgrades data saved by version `from` to version `from + 1`. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type Migration = (data: any) => unknown

/**
 * Keyed by the version a migration upgrades from. Version 1 is the first
 * schema, so there are none yet. A future change adds, for example,
 * `1: data => ({ ...data, version: 2, profiles: [] })`.
 */
export const MIGRATIONS: Record<number, Migration> = {}

export class DataError extends Error {}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

/**
 * Runs each migration from the data's version up to `target`, then checks
 * and cleans the result. Throws DataError when the data is not this app's,
 * comes from a newer version, or a migration is missing.
 */
export function migrate(
  raw: unknown,
  migrations: Record<number, Migration> = MIGRATIONS,
  target: number = SCHEMA_VERSION,
): AppData {
  if (!isRecord(raw)) throw new DataError('The data is not a JSON object.')
  let data: unknown = raw
  let version = raw.version
  if (typeof version !== 'number' || !Number.isInteger(version) || version < 1)
    throw new DataError('The data has no valid schema version.')
  if (version > target)
    throw new DataError(
      `The data was saved by a newer version of the app (schema ${version}).`,
    )
  while (version < target) {
    const step = migrations[version]
    if (!step) throw new DataError(`No migration from schema ${version}.`)
    data = step(data)
    version += 1
    if (!isRecord(data) || data.version !== version)
      throw new DataError(`The migration to schema ${version} failed.`)
  }
  return normalize(data)
}

function normalizeAttempt(value: unknown): Attempt | null {
  if (!isRecord(value)) return null
  const {
    id,
    itemId,
    category,
    variant,
    result,
    at,
    sessionId,
    font,
    shapeForm,
  } = value
  if (
    typeof id !== 'string' ||
    typeof itemId !== 'string' ||
    !isCategory(category) ||
    typeof variant !== 'string' ||
    !isVariantOf(category, variant) ||
    !RESULTS.includes(result as Result) ||
    typeof at !== 'number' ||
    !Number.isFinite(at) ||
    typeof sessionId !== 'string'
  )
    return null
  return {
    id,
    itemId,
    category,
    variant: variant as Variant,
    result: result as Result,
    at,
    sessionId,
    ...(isCardFont(font) ? { font } : {}),
    ...(isTriangleForm(shapeForm) ? { shapeForm } : {}),
  }
}

function normalizeSession(value: unknown): SessionRecord | null {
  if (!isRecord(value)) return null
  const { id, startedAt, endedAt, flow, categories, length } = value
  if (
    typeof id !== 'string' ||
    typeof startedAt !== 'number' ||
    !FLOW_KINDS.includes(flow as FlowKind) ||
    !Array.isArray(categories) ||
    typeof length !== 'number'
  )
    return null
  return {
    id,
    startedAt,
    ...(typeof endedAt === 'number' ? { endedAt } : {}),
    flow: flow as FlowKind,
    categories: categories.filter(isCategory),
    length,
  }
}

function normalizeSettings(value: unknown): Settings {
  const defaults = defaultSettings()
  if (!isRecord(value)) return defaults
  const variants = { ...defaults.variants }
  if (isRecord(value.variants)) {
    for (const category of CATEGORIES) {
      const list = value.variants[category]
      if (!Array.isArray(list)) continue
      const valid = list.filter(
        (v): v is Variant => typeof v === 'string' && isVariantOf(category, v),
      )
      if (valid.length > 0) variants[category] = valid
    }
  }
  const categories = Array.isArray(value.categories)
    ? value.categories.filter(isCategory)
    : defaults.categories
  return {
    sessionLength:
      typeof value.sessionLength === 'number' &&
      (SESSION_LENGTHS as readonly number[]).includes(value.sessionLength)
        ? value.sessionLength
        : defaults.sessionLength,
    flow: FLOW_KINDS.includes(value.flow as FlowKind)
      ? (value.flow as FlowKind)
      : defaults.flow,
    categories,
    variants,
    font: isFontChoice(value.font) ? value.font : defaults.font,
  }
}

/** Keeps the valid records of current-schema data and fills in defaults. */
export function normalize(data: unknown): AppData {
  if (!isRecord(data)) throw new DataError('The data is not a JSON object.')
  if (!Array.isArray(data.attempts) || !Array.isArray(data.sessions))
    throw new DataError('The data has no attempts or sessions list.')
  return {
    version: SCHEMA_VERSION,
    attempts: data.attempts
      .map(normalizeAttempt)
      .filter((a): a is Attempt => a !== null),
    sessions: data.sessions
      .map(normalizeSession)
      .filter((s): s is SessionRecord => s !== null),
    settings: normalizeSettings(data.settings),
  }
}

/** The subset of the Web Storage API the app uses. */
export type StorageLike = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>

/**
 * localStorage, or null when the browser blocks it (some private modes,
 * disabled site data) or it cannot be written.
 */
export function getBrowserStorage(): StorageLike | null {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return null
    const probe = `${STORAGE_KEY}:probe`
    window.localStorage.setItem(probe, '1')
    window.localStorage.removeItem(probe)
    return window.localStorage
  } catch {
    return null
  }
}

export type LoadStatus = 'ok' | 'empty' | 'unavailable' | 'recovered'

export type LoadResult = {
  data: AppData
  status: LoadStatus
  message?: string
}

/**
 * Reads saved data. Never throws: when the saved data cannot be read, it is
 * copied to a backup key so nothing is lost, and the app starts fresh.
 */
export function loadData(
  storage: StorageLike | null,
  now: number = Date.now(),
): LoadResult {
  if (!storage) return { data: emptyData(), status: 'unavailable' }
  let raw: string | null
  try {
    raw = storage.getItem(STORAGE_KEY)
  } catch {
    return { data: emptyData(), status: 'unavailable' }
  }
  if (raw === null) return { data: emptyData(), status: 'empty' }
  try {
    return { data: migrate(JSON.parse(raw)), status: 'ok' }
  } catch (error) {
    const backupKey = `${BACKUP_KEY_PREFIX}${now}`
    try {
      storage.setItem(backupKey, raw)
    } catch {
      // The backup is best effort. The original stays in place until the
      // next save.
    }
    const reason =
      error instanceof DataError ? error.message : 'The data is not valid JSON.'
    return {
      data: emptyData(),
      status: 'recovered',
      message: `Saved progress could not be read. ${reason} A copy was kept under "${backupKey}".`,
    }
  }
}

export type SaveResult =
  { ok: true } | { ok: false; reason: 'unavailable' | 'quota' | 'unknown' }

function isQuotaError(error: unknown): boolean {
  return (
    error instanceof DOMException &&
    (error.name === 'QuotaExceededError' ||
      error.name === 'NS_ERROR_DOM_QUOTA_REACHED' ||
      error.code === 22)
  )
}

export function saveData(
  storage: StorageLike | null,
  data: AppData,
): SaveResult {
  if (!storage) return { ok: false, reason: 'unavailable' }
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(data))
    return { ok: true }
  } catch (error) {
    return { ok: false, reason: isQuotaError(error) ? 'quota' : 'unknown' }
  }
}

export const EXPORT_APP_ID = 'kinder-ready'

export type ExportFile = {
  app: typeof EXPORT_APP_ID
  exportedAt: string
  data: AppData
}

export function serializeExport(data: AppData, now: Date = new Date()): string {
  const file: ExportFile = {
    app: EXPORT_APP_ID,
    exportedAt: now.toISOString(),
    data,
  }
  return JSON.stringify(file, null, 2)
}

export function exportFileName(now: Date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0')
  return `kinder-ready-${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}.json`
}

export type ImportResult =
  { ok: true; data: AppData } | { ok: false; error: string }

/** Reads an export file (or bare saved data) and migrates it if needed. */
export function parseImport(text: string): ImportResult {
  let parsed: unknown
  try {
    parsed = JSON.parse(text)
  } catch {
    return { ok: false, error: 'The file is not valid JSON.' }
  }
  const payload =
    isRecord(parsed) && parsed.app === EXPORT_APP_ID ? parsed.data : parsed
  try {
    return { ok: true, data: migrate(payload) }
  } catch (error) {
    return {
      ok: false,
      error:
        error instanceof DataError
          ? error.message
          : 'The file could not be read.',
    }
  }
}
