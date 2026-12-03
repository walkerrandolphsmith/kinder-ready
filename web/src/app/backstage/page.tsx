import type { Metadata } from 'next'

import { AppShell } from '@/components/AppShell'
import { BackstageView } from '@/components/BackstageView'

export const metadata: Metadata = { title: 'Backstage · Kinder Ready' }

export default function BackstagePage() {
  return (
    <AppShell>
      <BackstageView />
    </AppShell>
  )
}
