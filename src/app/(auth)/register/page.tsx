// src/app/(auth)/register/page.tsx
import type { Metadata } from 'next'
import Link from 'next/link'
import { AlertCircle } from 'lucide-react'
import RegisterForm from '@/components/auth/RegisterForm'
import { previewInvitation } from '@/lib/invitations/queries'
import type { Role } from '@/lib/types'

export const metadata: Metadata = {
  title: 'Crea account — IdeaFlow',
  description: 'Crea un account IdeaFlow come Social Media Manager o cliente.',
}

interface Props {
  searchParams: Promise<{
    role?: string
    email?: string
    lock?: string
    invite?: string
  }>
}

export default async function RegisterPage({ searchParams }: Props) {
  const params = await searchParams
  const rawRole = params.role?.toLowerCase()
  const inviteToken =
    typeof params.invite === 'string' && params.invite.length > 0
      ? params.invite
      : undefined

  // When an invitation token is present, its server-side preview takes over:
  // role is forced to 'client', email is prefilled and locked, UX shows the
  // inviting workspace's name.
  const preview = inviteToken ? await previewInvitation(inviteToken) : null
  const inviteExpired = inviteToken && !preview
  const inviteUsed = preview?.used === true

  let initialRole: Role = rawRole === 'client' ? 'client' : 'freelancer'
  let initialEmail = ''
  let lockRole = params.lock === '1' || params.lock === 'true'
  let lockEmail = false

  if (preview && !preview.used) {
    initialRole = 'client'
    initialEmail = preview.email
    lockRole = true
    lockEmail = true
  } else {
    // Nei query string il carattere '+' è interpretato come spazio.
    const rawEmail = typeof params.email === 'string' ? params.email : ''
    initialEmail = rawEmail.replace(/ /g, '+')
  }

  return (
    <>
      <h1 className="mb-6 text-lg font-semibold text-[var(--text-primary)]">
        Crea account
      </h1>

      {inviteExpired && (
        <div
          role="alert"
          className="mb-4 flex items-start gap-2 rounded-[8px] border border-red-400/30 bg-red-950/30 px-3 py-2 text-sm text-red-300"
        >
          <AlertCircle aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0" />
          <span>
            Il link di invito non è valido o è scaduto. Chiedi al tuo Social Media
            Manager di generarne uno nuovo.
          </span>
        </div>
      )}

      {inviteUsed && (
        <div
          role="alert"
          className="mb-4 flex items-start gap-2 rounded-[8px] border border-[var(--border)] bg-[var(--surface-2)] px-3 py-2 text-sm text-[var(--text-muted)]"
        >
          <AlertCircle aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0" />
          <span>
            Questo invito è già stato utilizzato. Accedi con l&apos;email
            associata.
          </span>
        </div>
      )}

      <RegisterForm
        initialRole={initialRole}
        initialEmail={initialEmail}
        lockRole={lockRole}
        lockEmail={lockEmail}
        inviteToken={preview && !preview.used ? inviteToken : undefined}
        inviteWorkspaceName={preview && !preview.used ? preview.workspace_name : undefined}
      />

      <p className="mt-4 text-center text-sm text-[var(--text-muted)]">
        Hai già un account?{' '}
        <Link
          href={inviteToken ? `/login?invite=${inviteToken}` : '/login'}
          className="font-medium text-[var(--accent)] hover:text-[var(--accent-hover)]"
        >
          Accedi
        </Link>
      </p>
    </>
  )
}
