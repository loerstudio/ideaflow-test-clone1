import type { Metadata } from 'next'
import { Plus_Jakarta_Sans, Space_Grotesk, Geist_Mono } from 'next/font/google'
import BackgroundDecor from '@/components/layout/BackgroundDecor'
import { ToastProvider } from '@/components/ui/Toast'
import './globals.css'

// Body sans (default Tailwind font-family). Versatile, ottimo a 14px.
const sans = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-sans',
  display: 'swap',
})

// Display font: Space Grotesk per H1/H2 — più carattere di Inter, leggibile,
// si sposa col vibe premium/editorial mantenendo la palette viola/nero.
const display = Space_Grotesk({
  subsets: ['latin'],
  weight: ['500', '600', '700'],
  variable: '--font-display',
  display: 'swap',
})

const mono = Geist_Mono({
  subsets: ['latin'],
  weight: ['400', '500'],
  variable: '--font-geist-mono',
  display: 'swap',
})

export const metadata: Metadata = {
  title: 'IdeaFlow — Social Media Management',
  description: 'Pianifica, approva e pubblica contenuti social con i tuoi clienti.',
}

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="it"
      className={`${sans.variable} ${display.variable} ${mono.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <body className="min-h-full flex flex-col">
        <a href="#main" className="skip-link">
          Salta al contenuto principale
        </a>
        <BackgroundDecor />
        <ToastProvider>{children}</ToastProvider>
      </body>
    </html>
  )
}
