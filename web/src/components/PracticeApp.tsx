'use client'

import { useState } from 'react'

import { newId } from '@/lib/random'
import { buildPool, type Pool } from '@/lib/selection'
import { itemStats } from '@/lib/stats'
import { endSession, getState, startSession } from '@/lib/store'

import { AppShell } from './AppShell'
import { type Marked, PracticeSession } from './PracticeSession'
import { SessionSummary } from './SessionSummary'
import { flowFromSettings, SetupScreen } from './SetupScreen'

type Phase =
  | { name: 'setup' }
  | { name: 'session'; id: string; pool: Pool; length: number }
  | { name: 'summary'; marked: Marked[] }

/** Setup, then the full-screen session, then a short summary. */
export function PracticeApp() {
  const [phase, setPhase] = useState<Phase>({ name: 'setup' })

  const start = (pool: Pool) => {
    const { settings } = getState().data
    const id = newId()
    startSession({
      id,
      startedAt: Date.now(),
      flow: pool.flow,
      categories: pool.categories,
      length: settings.sessionLength,
    })
    setPhase({ name: 'session', id, pool, length: settings.sessionLength })
  }

  if (phase.name === 'session') {
    const { settings } = getState().data
    return (
      <PracticeSession
        key={phase.id}
        sessionId={phase.id}
        pool={phase.pool.items}
        enabled={settings.variants}
        length={phase.length}
        onFinish={marked => {
          endSession(phase.id, Date.now())
          setPhase({ name: 'summary', marked })
        }}
      />
    )
  }

  return (
    <AppShell>
      {phase.name === 'summary' ? (
        <SessionSummary
          marked={phase.marked}
          onAgain={() => {
            const { data } = getState()
            start(
              buildPool(
                flowFromSettings(data.settings),
                itemStats(data.attempts),
                data.settings.variants,
              ),
            )
          }}
          onDone={() => setPhase({ name: 'setup' })}
        />
      ) : (
        <SetupScreen onStart={start} />
      )}
    </AppShell>
  )
}
