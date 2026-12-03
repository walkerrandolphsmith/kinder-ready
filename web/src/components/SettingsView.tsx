'use client'

import { useRef, useState } from 'react'

import {
  type AppData,
  exportFileName,
  parseImport,
  serializeExport,
} from '@/lib/storage'
import { replaceData, resetAll, updateSettings, useStore } from '@/lib/store'

type Message = { kind: 'ok' | 'error'; text: string } | null

const sectionClass = 'flex flex-col gap-3 rounded-3xl bg-white p-5 shadow-sm'
const buttonClass =
  'min-h-12 rounded-full px-6 text-lg font-bold disabled:opacity-40'

export function SettingsView() {
  const { data, loaded } = useStore()
  const [message, setMessage] = useState<Message>(null)
  const [pending, setPending] = useState<AppData | null>(null)
  const [confirmReset, setConfirmReset] = useState(false)
  const fileInput = useRef<HTMLInputElement>(null)

  const exportData = () => {
    const blob = new Blob([serializeExport(data)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = exportFileName()
    document.body.appendChild(link)
    link.click()
    link.remove()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
    setMessage({ kind: 'ok', text: `Downloaded ${link.download}.` })
  }

  const onFile = async (file: File | undefined) => {
    if (!file) return
    const result = parseImport(await file.text())
    if (fileInput.current) fileInput.current.value = ''
    if (!result.ok) {
      setPending(null)
      setMessage({ kind: 'error', text: `Could not import: ${result.error}` })
      return
    }
    setMessage(null)
    setPending(result.data)
  }

  return (
    <div
      className="flex flex-col gap-6"
      data-test="settings"
      data-loaded={loaded}
    >
      <h1 className="text-3xl font-bold">Settings</h1>

      {message ? (
        <p
          role="status"
          className={`rounded-2xl p-4 text-base ${
            message.kind === 'ok' ? 'bg-green-50' : 'bg-red-50 text-incorrect'
          }`}
          data-test="settings-message"
        >
          {message.text}
        </p>
      ) : null}

      <section className={sectionClass} aria-labelledby="name-heading">
        <h2 id="name-heading" className="text-xl font-bold">
          Child’s name (optional)
        </h2>
        <p className="text-base text-muted">
          Used only for friendly messages. It stays on this device.
        </p>
        <input
          type="text"
          value={data.settings.childName}
          maxLength={40}
          autoComplete="off"
          onChange={e => updateSettings({ childName: e.target.value })}
          className="min-h-12 max-w-sm rounded-2xl border-2 border-gray-300 px-4 text-lg"
          aria-labelledby="name-heading"
          data-test="child-name"
        />
      </section>

      <section className={sectionClass} aria-labelledby="data-heading">
        <h2 id="data-heading" className="text-xl font-bold">
          Your data
        </h2>
        <p className="text-base text-muted">
          Progress is saved only in this browser ({data.attempts.length}{' '}
          answers, {data.sessions.length} sessions). Export it to keep a copy or
          move it to another device, then import the file there.
        </p>
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={exportData}
            className={`${buttonClass} bg-brand-600 text-white hover:bg-brand-700`}
            data-test="export"
          >
            Export (download JSON)
          </button>
          <label
            className={`${buttonClass} flex cursor-pointer items-center border-4 border-brand-600 text-brand-700 hover:bg-brand-50`}
          >
            Import…
            <input
              ref={fileInput}
              type="file"
              accept="application/json,.json"
              className="sr-only"
              onChange={e => onFile(e.target.files?.[0])}
              data-test="import-file"
            />
          </label>
        </div>
        {pending ? (
          <div
            className="flex flex-col gap-3 rounded-2xl border-2 border-amber-400 bg-amber-50 p-4"
            data-test="import-confirm"
          >
            <p className="text-base">
              Replace the data on this device with the file’s{' '}
              {pending.attempts.length} answers and {pending.sessions.length}{' '}
              sessions? The current data will be lost unless you export it
              first.
            </p>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => {
                  replaceData(pending)
                  setPending(null)
                  setMessage({ kind: 'ok', text: 'Import complete.' })
                }}
                className={`${buttonClass} bg-brand-600 text-white`}
                data-test="import-confirm-yes"
              >
                Replace my data
              </button>
              <button
                type="button"
                onClick={() => setPending(null)}
                className={`${buttonClass} text-brand-700 hover:bg-brand-100`}
              >
                Cancel
              </button>
            </div>
          </div>
        ) : null}
      </section>

      <section className={sectionClass} aria-labelledby="reset-heading">
        <h2 id="reset-heading" className="text-xl font-bold">
          Start over
        </h2>
        <p className="text-base text-muted">
          Erase all progress and settings on this device.
        </p>
        {confirmReset ? (
          <div
            className="flex flex-wrap items-center gap-3"
            data-test="reset-confirm"
          >
            <p className="text-base font-bold">
              This cannot be undone. Erase everything?
            </p>
            <button
              type="button"
              onClick={() => {
                resetAll()
                setConfirmReset(false)
                setMessage({ kind: 'ok', text: 'All data erased.' })
              }}
              className={`${buttonClass} bg-incorrect text-white`}
              data-test="reset-confirm-yes"
            >
              Yes, erase
            </button>
            <button
              type="button"
              onClick={() => setConfirmReset(false)}
              className={`${buttonClass} text-brand-700 hover:bg-brand-100`}
            >
              Cancel
            </button>
          </div>
        ) : (
          <div>
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className={`${buttonClass} border-4 border-incorrect text-incorrect`}
              data-test="reset"
            >
              Reset…
            </button>
          </div>
        )}
      </section>
    </div>
  )
}
