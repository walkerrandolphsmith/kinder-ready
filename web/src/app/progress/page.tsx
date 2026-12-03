import type { Metadata } from 'next'

import { AppShell } from '@/components/AppShell'
import { ProgressView } from '@/components/ProgressView'

export const metadata: Metadata = { title: 'Progress · Kinder Ready' }

export default function ProgressPage() {
  return (
    <AppShell>
      <ProgressView />
    </AppShell>
  )
}
