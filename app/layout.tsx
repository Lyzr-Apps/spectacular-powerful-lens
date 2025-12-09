import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'Email Summarizer',
  description: 'Intelligent email management with AI-powered summaries',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body suppressHydrationWarning>{children}</body>
    </html>
  )
}
