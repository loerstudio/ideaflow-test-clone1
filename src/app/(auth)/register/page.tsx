// src/app/(auth)/register/page.tsx
import type { Metadata } from 'next'
import Link from 'next/link'
import RegisterForm from '@/components/auth/RegisterForm'
import type { Role } from '@/lib/types'

export const metadata: Metadata = {
  title: 'Crea account — IdeaFlow',
  description: 'Crea un account IdeaFlow come Social Media Manager o cliente.',
}

interface Props {
  searchParams: Promise<{ role?: string; email?: string; lock?: string }>
}

export default async function RegisterPage({ searchParams }: Props) {
  const params = await searchParams
  const rawRole = params.role?.toLowerCase()
  const initialRole: Role = rawRole === 'client' ? 'client' : 'freelancer'
  // Nei query string il carattere '+' è interpretato come spazio.
  // Per email tipo "user+alias@gmail.com" l'URL diventa "user alias@gmail.com".
  // Riconverto gli spazi a '+' (le email reali non possono contenere spazi).
  const rawEmail = typeof params.email === 'string' ? params.email : ''
  const initialEmail = rawEmail.replace(/ /g, '+')
  const lockRole = params.lock === '1' || params.lock === 'true'

  return (
    <>
      <h1 className="mb-6 text-lg font-semibold text-[var(--text-primary)]">Crea account</h1>
      <RegisterForm
        initialRole={initialRole}
        initialEmail={initialEmail}
        lockRole={lockRole}
      />
      <p className="mt-4 text-center text-sm text-[var(--text-muted)]">
        Hai già un account?{' '}
        <Link
          href="/login"
          className="font-medium text-[var(--accent)] hover:text-[var(--accent-hover)]"
        >
          Accedi
        </Link>
      </p>
    </>
  )
}
