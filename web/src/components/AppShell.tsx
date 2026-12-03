'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'

import { useStore } from '@/lib/store'

const LINKS = [
  { href: '/', label: 'Practice' },
  { href: '/learn/', label: 'Learn' },
  { href: '/progress/', label: 'Progress' },
  { href: '/settings/', label: 'Settings' },
  { href: '/backstage/', label: 'Backstage' },
]

/** The parent-facing pages: practice setup, Learn, progress, settings and backstage. */
export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  return (
    <div
      className="mx-auto flex min-h-dvh max-w-5xl flex-col px-4 pb-10 sm:px-6"
      style={{
        paddingTop: 'max(env(safe-area-inset-top), 0.75rem)',
        paddingLeft: 'max(env(safe-area-inset-left), 1rem)',
        paddingRight: 'max(env(safe-area-inset-right), 1rem)',
      }}
    >
      <header className="flex flex-wrap items-center justify-between gap-3 py-2">
        <Link href="/" className="flex items-center gap-2 text-2xl font-bold">
          <span aria-hidden="true" className="emoji">
            🎒
          </span>
          Kinder Ready
        </Link>
        <nav aria-label="Main">
          <ul className="flex flex-wrap gap-1">
            {LINKS.map(link => {
              const active =
                link.href === '/'
                  ? pathname === '/'
                  : pathname?.startsWith(link.href.replace(/\/$/, ''))
              return (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    aria-current={active ? 'page' : undefined}
                    className={`flex min-h-11 items-center rounded-full px-4 text-lg font-bold ${
                      active
                        ? 'bg-brand-600 text-white'
                        : 'text-brand-700 hover:bg-brand-50'
                    }`}
                  >
                    {link.label}
                  </Link>
                </li>
              )
            })}
          </ul>
        </nav>
      </header>
      <StorageNotice />
      <main className="flex-1 pt-4">{children}</main>
    </div>
  )
}

/** Warns when progress cannot be read or saved. */
export function StorageNotice() {
  const { loadStatus, loadMessage, saveError } = useStore()
  const messages: string[] = []
  if (loadStatus === 'recovered' && loadMessage) messages.push(loadMessage)
  if (saveError === 'unavailable')
    messages.push(
      'This browser is not letting the app save (private browsing or blocked site data). Practice works, but progress is lost when the page closes.',
    )
  else if (saveError === 'quota')
    messages.push(
      'Storage is full, so the latest answers were not saved. Export your data from Settings, then reset to free space.',
    )
  else if (saveError === 'unknown')
    messages.push('The latest change could not be saved.')
  if (messages.length === 0) return null
  return (
    <div
      role="alert"
      className="mt-2 rounded-2xl border-2 border-amber-400 bg-amber-50 p-4 text-base"
      data-test="storage-notice"
    >
      {messages.map(m => (
        <p key={m}>{m}</p>
      ))}
    </div>
  )
}
