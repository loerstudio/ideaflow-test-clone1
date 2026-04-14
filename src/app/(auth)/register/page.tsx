// src/app/(auth)/register/page.tsx
import Link from 'next/link'
import RegisterForm from '@/components/auth/RegisterForm'

export default function RegisterPage() {
  return (
    <>
      <h2 className="mb-6 text-lg font-semibold text-[var(--text-primary)]">Crea account</h2>
      <RegisterForm />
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
