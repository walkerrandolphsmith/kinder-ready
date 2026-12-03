import { describe, expect, it } from 'vitest'

import {
  type AppData,
  BACKUP_KEY_PREFIX,
  DataError,
  emptyData,
  exportFileName,
  loadData,
  migrate,
  parseImport,
  saveData,
  SCHEMA_VERSION,
  serializeExport,
  STORAGE_KEY,
  type StorageLike,
} from './storage'
import { attempt } from './testHelpers'

class MemoryStorage implements StorageLike {
  map = new Map<string, string>()
  getItem(key: string) {
    return this.map.get(key) ?? null
  }
  setItem(key: string, value: string) {
    this.map.set(key, value)
  }
  removeItem(key: string) {
    this.map.delete(key)
  }
}

class FullStorage extends MemoryStorage {
  override setItem(): void {
    throw new DOMException('full', 'QuotaExceededError')
  }
}

class BrokenStorage extends MemoryStorage {
  override getItem(): string | null {
    throw new Error('blocked')
  }
}

function sampleData(): AppData {
  const data = emptyData()
  data.attempts = [
    attempt('letters:A', 'correct'),
    attempt('letters:B', 'incorrect', { variant: 'lower' }),
    attempt('shapes:star', 'skipped'),
    attempt('sight:the', 'correct', { font: 'literata' }),
  ]
  data.sessions = [
    {
      id: 's1',
      startedAt: 1,
      endedAt: 2,
      flow: 'categories',
      categories: ['letters', 'shapes'],
      length: 10,
    },
  ]
  data.settings.variants.letters = ['upper', 'lower']
  data.settings.font = 'literata'
  return data
}

describe('loadData and saveData', () => {
  it('starts empty when nothing is saved', () => {
    const result = loadData(new MemoryStorage())
    expect(result.status).toBe('empty')
    expect(result.data).toEqual(emptyData())
  })

  it('round-trips saved data', () => {
    const storage = new MemoryStorage()
    const data = sampleData()
    expect(saveData(storage, data)).toEqual({ ok: true })
    const loaded = loadData(storage)
    expect(loaded.status).toBe('ok')
    expect(loaded.data).toEqual(data)
  })

  it('works in memory when localStorage is unavailable', () => {
    expect(loadData(null).status).toBe('unavailable')
    expect(loadData(new BrokenStorage()).status).toBe('unavailable')
    expect(saveData(null, emptyData())).toEqual({
      ok: false,
      reason: 'unavailable',
    })
  })

  it('reports a full storage without throwing', () => {
    expect(saveData(new FullStorage(), sampleData())).toEqual({
      ok: false,
      reason: 'quota',
    })
  })

  it('backs up unreadable data and starts fresh', () => {
    const storage = new MemoryStorage()
    storage.setItem(STORAGE_KEY, '{not json')
    const result = loadData(storage, 1234)
    expect(result.status).toBe('recovered')
    expect(result.data).toEqual(emptyData())
    expect(storage.getItem(`${BACKUP_KEY_PREFIX}1234`)).toBe('{not json')
    expect(result.message).toContain(`${BACKUP_KEY_PREFIX}1234`)
  })

  it('backs up data from a newer version instead of overwriting it', () => {
    const storage = new MemoryStorage()
    const future = JSON.stringify({ ...sampleData(), version: 99 })
    storage.setItem(STORAGE_KEY, future)
    const result = loadData(storage, 5)
    expect(result.status).toBe('recovered')
    expect(result.message).toMatch(/newer version/)
    expect(storage.getItem(`${BACKUP_KEY_PREFIX}5`)).toBe(future)
  })
})

describe('migrate', () => {
  it('accepts current data unchanged', () => {
    const data = sampleData()
    expect(migrate(JSON.parse(JSON.stringify(data)))).toEqual(data)
  })

  it('runs each migration in order up to the target version', () => {
    const calls: number[] = []
    const migrations = {
      1: (d: Record<string, unknown>) => {
        calls.push(1)
        return { ...d, version: 2 }
      },
      2: (d: Record<string, unknown>) => {
        calls.push(2)
        return { ...d, version: 3 }
      },
    }
    const result = migrate(sampleData(), migrations, 3)
    expect(calls).toEqual([1, 2])
    // normalize() always stamps the app's current version.
    expect(result.version).toBe(SCHEMA_VERSION)
  })

  it('rejects a missing migration or a bad step', () => {
    expect(() => migrate(sampleData(), {}, 2)).toThrow(DataError)
    expect(() =>
      migrate(sampleData(), { 1: d => ({ ...d, version: 7 }) }, 2),
    ).toThrow(/failed/)
  })

  it('rejects data that is not this app’s', () => {
    expect(() => migrate(null)).toThrow(DataError)
    expect(() => migrate({ attempts: [] })).toThrow(/schema version/)
    expect(() => migrate({ version: 1 })).toThrow(/attempts/)
  })

  it('keeps a valid font and drops an unknown one', () => {
    const raw = {
      version: 1,
      attempts: [
        attempt('letters:B', 'correct', { font: 'andika' }),
        { ...attempt('letters:C', 'correct'), font: 'comic-sans' },
      ],
      sessions: [],
    }
    const [kept, dropped] = migrate(raw).attempts
    expect(kept?.font).toBe('andika')
    expect(dropped).toBeDefined()
    expect(dropped && 'font' in dropped).toBe(false)
  })

  it('keeps a valid triangle form and drops an unknown one', () => {
    const raw = {
      version: 1,
      attempts: [
        attempt('shapes:triangle', 'correct', { shapeForm: 'scalene' }),
        { ...attempt('shapes:triangle', 'correct'), shapeForm: 'obtuse' },
      ],
      sessions: [],
    }
    const [kept, dropped] = migrate(raw).attempts
    expect(kept?.shapeForm).toBe('scalene')
    expect(dropped && 'shapeForm' in dropped).toBe(false)
  })

  it('keeps a pinned font and defaults a missing or unknown one to mix', () => {
    const base = { version: 1, attempts: [], sessions: [] }
    expect(
      migrate({ ...base, settings: { font: 'atkinson' } }).settings.font,
    ).toBe('atkinson')
    expect(migrate({ ...base, settings: {} }).settings.font).toBe('mix')
    expect(
      migrate({ ...base, settings: { font: 'papyrus' } }).settings.font,
    ).toBe('mix')
  })

  it('drops invalid records and fills missing settings', () => {
    const raw = {
      version: 1,
      attempts: [
        attempt('letters:B', 'correct'),
        {
          id: 'x',
          itemId: 'letters:C',
          category: 'letters',
          variant: 'fingers',
        },
        { nonsense: true },
      ],
      sessions: [{ id: 'bad' }],
    }
    const data = migrate(raw)
    expect(data.attempts).toHaveLength(1)
    expect(data.sessions).toHaveLength(0)
    expect(data.settings).toEqual(emptyData().settings)
  })
})

describe('export and import', () => {
  it('round-trips through an export file', () => {
    const data = sampleData()
    const text = serializeExport(data, new Date('2026-12-01T10:00:00Z'))
    expect(JSON.parse(text)).toMatchObject({
      app: 'kinder-ready',
      exportedAt: '2026-12-01T10:00:00.000Z',
    })
    expect(parseImport(text)).toEqual({ ok: true, data })
  })

  it('also accepts bare saved data', () => {
    const data = sampleData()
    expect(parseImport(JSON.stringify(data))).toEqual({ ok: true, data })
  })

  it('explains why a file is rejected', () => {
    expect(parseImport('nope')).toEqual({
      ok: false,
      error: 'The file is not valid JSON.',
    })
    const future = parseImport(
      JSON.stringify({ app: 'kinder-ready', data: { version: 2 } }),
    )
    expect(future.ok).toBe(false)
    if (!future.ok) expect(future.error).toMatch(/newer version/)
  })

  it('names the file by date', () => {
    expect(exportFileName(new Date(2026, 0, 5))).toBe(
      'kinder-ready-2026-01-05.json',
    )
  })
})
