// src/app/(auth)/register/page.tsx
import type { Metadata } from 'next'
import Link from 'next/link'
import { AlertCircle, LogOut } from 'lucide-react'
import RegisterForm from '@/components/auth/RegisterForm'
import { previewInvitation } from '@/lib/invitations/queries'
import { acceptInvitationByToken } from '@/lib/invitations/actions'
import { signOut } from '@/lib/auth/actions'
import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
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

async function getCurrentSessionUser() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return null
  const { data } = await supabase
    .from('users')
    .select('email, role')
    .eq('id', user.id)
    .single()
  return {
    id: user.id,
    email: (data?.email as string | undefined) ?? user.email ?? '',
    role: (data?.role as Role | undefined) ?? null,
  }
}

export default async function RegisterPage({ searchParams }: Props) {
  const params = await searchParams
  const rawRole = params.role?.toLowerCase()
  const inviteToken =
    typeof params.invite === 'string' && params.invite.length > 0
      ? params.invite
      : undefined

  const preview = inviteToken ? await previewInvitation(inviteToken) : null
  const inviteExpired = inviteToken && !preview
  const inviteUsed = preview?.used === true

  // When the proxy lets an already-authenticated user through (happens only
  // on /register?invite=…), resolve their current identity so we can offer
  // the right action — accept-with-this-account vs logout-and-register.
  const session = inviteToken ? await getCurrentSessionUser() : null
  const emailMatches =
    session && preview && !preview.used
      ? session.email.toLowerCase() === preview.email.toLowerCase()
      : false

  // If the logged-in user IS the invited client, accept immediately and
  // forward to /client/calendar — no need to show a form.
  if (session && preview && !preview.used && emailMatches && session.role === 'client') {
    try {
      await acceptInvitationByToken(inviteToken as string)
    } catch {
      /* non-blocking — show the guidance panel below if this fails */
    }
    redirect('/client/calendar')
  }

  // If a session exists but the user is NOT the invite's target, or has
  // the wrong role, we render a guidance panel instead of the form so we
  // don't silently lose the token or trick the user into double signup.
  if (session && preview && !preview.used) {
    return (
      <>
        <h1 className="mb-6 text-lg font-semibold text-[var(--text-primary)]">
          Invito a {preview.workspace_name}
        </h1>
        <div
          role="alert"
          className="mb-4 flex items-start gap-2 rounded-[8px] border border-amber-500/30 bg-amber-950/30 px-3 py-2 text-sm text-amber-300"
        >
          <AlertCircle aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0" />
          <span>
            Sei già connesso come <strong>{session.email}</strong>. Questo invito
            è per <strong>{preview.email}</strong>. Per accettarlo devi
            disconnetterti e registrarti (o accedere) con l&apos;email indicata.
          </span>
        </div>
        <form action={signOut}>
          <input
            type="hidden"
            name="redirectTo"
            value={`/register?invite=${inviteToken}`}
          />
          <button
            type="submit"
            className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-[9999px] py-2.5 text-sm font-semibold text-white transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--background)]"
            style={{
              background: 'linear-gradient(135deg, #8B47D6, #6D28D9)',
              boxShadow: '0 0 16px rgba(139,71,214,0.35)',
            }}
          >
            <LogOut aria-hidden="true" className="h-4 w-4" />
            Esci e accetta l&apos;invito
          </button>
        </form>
        <p className="mt-4 text-center text-xs text-[var(--text-muted)]">
          Oppure{' '}
          <Link
            href={session.role === 'client' ? '/client/calendar' : '/dashboard'}
            className="font-medium text-[var(--accent)] hover:text-[var(--accent-hover)]"
          >
            torna al tuo workspace
          </Link>{' '}
          e ignora l&apos;invito.
        </p>
      </>
    )
  }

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
