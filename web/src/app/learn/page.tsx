import type { Metadata } from 'next'

import { LearnApp } from '@/components/LearnApp'

export const metadata: Metadata = { title: 'Learn · Kinder Ready' }

export default function LearnPage() {
  return <LearnApp />
}
