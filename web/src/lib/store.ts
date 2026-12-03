'use client'

import { useEffect, useSyncExternalStore } from 'react'

import {
  type AppData,
  type Attempt,
  emptyData,
  getBrowserStorage,
  loadData,
  type LoadStatus,
  saveData,
  type SaveResult,
  type SessionRecord,
  type Settings,
  type StorageLike,
  STORAGE_KEY,
} from './storage'

/**
 * The app's single source of truth: the saved data plus whether it could be
 * read and written. Every change is saved to localStorage right away. When
 * saving fails, the app keeps working in memory and shows a warning.
 */
export type StoreState = {
  data: AppData
  /** False until the browser has read localStorage, after hydration. */
  loaded: boolean
  loadStatus: LoadStatus | null
  loadMessage?: string
  saveError: Exclude<SaveResult, { ok: true }>['reason'] | null
}

const serverState: StoreState = {
  data: emptyData(),
  loaded: false,
  loadStatus: null,
  saveError: null,
}

let state: StoreState = serverState
let storage: StorageLike | null = null
let initialized = false
const listeners = new Set<() => void>()

function emit() {
  for (const listener of listeners) listener()
}

function load() {
  const result = loadData(storage)
  state = {
    data: result.data,
    loaded: true,
    loadStatus: result.status,
    ...(result.message ? { loadMessage: result.message } : {}),
    saveError: result.status === 'unavailable' ? 'unavailable' : null,
  }
  emit()
}

function init() {
  if (initialized) return
  initialized = true
  storage = getBrowserStorage()
  load()
  window.addEventListener('storage', event => {
    if (event.key === STORAGE_KEY || event.key === null) load()
  })
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function useStore(): StoreState {
  useEffect(init, [])
  return useSyncExternalStore(
    subscribe,
    () => state,
    () => serverState,
  )
}

export function getState(): StoreState {
  return state
}

function update(change: (data: AppData) => AppData) {
  const data = change(state.data)
  const saved = saveData(storage, data)
  state = { ...state, data, saveError: saved.ok ? null : saved.reason }
  emit()
}

export function recordAttempt(attempt: Attempt) {
  update(d => ({ ...d, attempts: [...d.attempts, attempt] }))
}

export function removeAttempt(id: string) {
  update(d => ({ ...d, attempts: d.attempts.filter(a => a.id !== id) }))
}

export function startSession(session: SessionRecord) {
  update(d => ({ ...d, sessions: [...d.sessions, session] }))
}

export function endSession(id: string, endedAt: number) {
  update(d => ({
    ...d,
    sessions: d.sessions.map(s => (s.id === id ? { ...s, endedAt } : s)),
  }))
}

export function updateSettings(change: Partial<Settings>) {
  update(d => ({ ...d, settings: { ...d.settings, ...change } }))
}

export function replaceData(data: AppData) {
  update(() => data)
}

/** Erases all progress and settings on this device. */
export function resetAll() {
  update(() => emptyData())
}
