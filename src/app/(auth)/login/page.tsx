// src/app/(auth)/login/page.tsx
import type { Metadata } from 'next'
import Link from 'next/link'
import LoginForm from '@/components/auth/LoginForm'

export const metadata: Metadata = {
  title: 'Accedi — IdeaFlow',
  description: 'Accedi al tuo workspace IdeaFlow.',
}

export default function LoginPage() {
  return (
    <>
      <h1 className="mb-6 text-lg font-semibold text-[var(--text-primary)]">Accedi</h1>
      <LoginForm />
      <p className="mt-4 text-center text-sm text-[var(--text-muted)]">
        Non hai un account?{' '}
        <Link
          href="/register"
          className="font-medium text-[var(--accent)] hover:text-[var(--accent-hover)]"
        >
          Registrati
        </Link>
      </p>
    </>
  )
}
