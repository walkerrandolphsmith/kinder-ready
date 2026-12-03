import './globals.css'

import type { Metadata, Viewport } from 'next'
import localFont from 'next/font/local'

// Fonts are self-hosted (Google Fonts' Latin subsets, each with its OFL
// license in ./fonts), so the app makes no font requests. Andika is also the
// interface font. Cards rotate among all three: see src/content/fonts.ts.
const andika = localFont({
  src: [
    { path: './fonts/andika/andika-latin-400.woff2', weight: '400' },
    { path: './fonts/andika/andika-latin-700.woff2', weight: '700' },
  ],
  display: 'swap',
  variable: '--font-andika',
})

const atkinson = localFont({
  src: './fonts/atkinson-hyperlegible/atkinson-hyperlegible-latin-400.woff2',
  weight: '400',
  display: 'swap',
  variable: '--font-atkinson',
})

const literata = localFont({
  src: './fonts/literata/literata-latin-500.woff2',
  weight: '500',
  display: 'swap',
  variable: '--font-literata',
})

export const metadata: Metadata = {
  title: 'Kinder Ready',
  description:
    'Flash-card practice for the kindergarten entrance exam: letters, numbers, counting, shapes and sight words.',
  applicationName: 'Kinder Ready',
  appleWebApp: {
    capable: true,
    title: 'Kinder Ready',
    statusBarStyle: 'default',
  },
  icons: {
    icon: [{ url: '/icon.svg', type: 'image/svg+xml' }],
    apple: [{ url: '/apple-touch-icon.png', sizes: '180x180' }],
  },
  formatDetection: { telephone: false },
  robots: { index: false, follow: false },
}

export const viewport: Viewport = {
  themeColor: '#fffaf2',
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
}

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="en"
      className={`${andika.variable} ${atkinson.variable} ${literata.variable}`}
    >
      <body className="font-sans antialiased">{children}</body>
    </html>
  )
}
