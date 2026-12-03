import type { Metadata } from 'next'

import { AppShell } from '@/components/AppShell'
import { SettingsView } from '@/components/SettingsView'

export const metadata: Metadata = { title: 'Settings · Kinder Ready' }

export default function SettingsPage() {
  return (
    <AppShell>
      <SettingsView />
    </AppShell>
  )
}
