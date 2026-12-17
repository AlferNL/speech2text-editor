import type { Metadata } from 'next'
import './globals.css'


export const metadata: Metadata = {
  title: 'Speech2Text Editor',
  description: 'Neem spraak op en bewerk je transcriptie.',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="nl">
      <body>{children}</body>
    </html>
  )
}
