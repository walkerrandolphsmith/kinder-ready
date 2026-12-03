'use client'

import { useEffect, useState } from 'react'

import {
  entryBase,
  type EntryMetadata,
  type LoadedEntry,
  parseManifest,
  type SoundManifest,
  SOUNDS_BASE,
} from './sounds'

/**
 * Fetches the sound bundle from /sounds. Each file is fetched once per page
 * load and shared. The files are static and committed with the app, so this
 * needs no server and no key.
 */

export type ManifestState =
  | { status: 'loading' }
  | { status: 'error' }
  | { status: 'ready'; manifest: SoundManifest }

let manifestPromise: Promise<SoundManifest | null> | null = null

export function loadManifest(): Promise<SoundManifest | null> {
  manifestPromise ??= fetch(`${SOUNDS_BASE}/manifest.json`, {
    cache: 'no-cache',
  })
    .then(response => (response.ok ? response.json() : null))
    .then(parseManifest)
    .catch(() => null)
  return manifestPromise
}

export function useSoundManifest(): ManifestState {
  const [state, setState] = useState<ManifestState>({ status: 'loading' })
  useEffect(() => {
    let live = true
    loadManifest().then(manifest => {
      if (live)
        setState(manifest ? { status: 'ready', manifest } : { status: 'error' })
    })
    return () => {
      live = false
    }
  }, [])
  return state
}

const entries = new Map<string, Promise<LoadedEntry>>()

export function loadEntry(key: string, voice: string): Promise<LoadedEntry> {
  const id = `${key}/${voice}`
  let promise = entries.get(id)
  if (!promise) {
    const base = entryBase(key, voice)
    promise = fetch(`${base}metadata.json`)
      .then(response => {
        if (!response.ok) throw new Error(`No sound for ${id}`)
        return response.json() as Promise<EntryMetadata>
      })
      .then(async metadata => {
        const svg = metadata.mouth
          ? await fetch(`${base}${metadata.mouth}`).then(r =>
              r.ok ? r.text() : null,
            )
          : null
        return { ...metadata, audioUrl: `${base}${metadata.audio}`, svg }
      })
    // A failed fetch can be tried again later.
    promise.catch(() => entries.delete(id))
    entries.set(id, promise)
  }
  return promise
}

export type EntriesState =
  | { status: 'loading' }
  | { status: 'error' }
  | { status: 'ready'; entries: Record<string, LoadedEntry> }

/** Loads every key in one voice. */
export function useEntries(keys: string[], voice: string | null): EntriesState {
  const [state, setState] = useState<{ id: string; value: EntriesState }>({
    id: '',
    value: { status: 'loading' },
  })
  const id = `${voice}:${keys.join(',')}`
  useEffect(() => {
    if (!voice) return
    let live = true
    Promise.all(keys.map(k => loadEntry(k, voice)))
      .then(list => {
        if (!live) return
        const map: Record<string, LoadedEntry> = {}
        list.forEach(entry => (map[entry.key] = entry))
        setState({ id, value: { status: 'ready', entries: map } })
      })
      .catch(() => {
        if (live) setState({ id, value: { status: 'error' } })
      })
    return () => {
      live = false
    }
    // `id` names keys and voice together.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id])
  if (!voice) return { status: 'error' }
  return state.id === id ? state.value : { status: 'loading' }
}
