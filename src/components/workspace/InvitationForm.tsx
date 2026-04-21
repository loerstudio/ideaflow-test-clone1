'use client'

import { useId, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { AlertCircle, Check, Copy, Mail } from 'lucide-react'
import { createInvitation } from '@/lib/invitations/actions'

interface Props {
  workspaceId: string
}

type Status = 'idle' | 'submitting' | 'error' | 'success'

/**
 * Generate a private invitation link for a specific email address. Replaces
 * the previous client picker which exposed the global list of registered
 * clients to every freelancer.
 */
export default function InvitationForm({ workspaceId }: Props) {
  const [email, setEmail] = useState('')
  const [status, setStatus] = useState<Status>('idle')
  const [error, setError] = useState<string | null>(null)
  const [inviteUrl, setInviteUrl] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)

  const errorRef = useRef<HTMLParagraphElement | null>(null)
  const linkRef = useRef<HTMLInputElement | null>(null)
  const errorId = useId()

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    setCopied(false)
    setStatus('submitting')

    try {
      const { url } = await createInvitation(workspaceId, email)
      flushSync(() => {
        setInviteUrl(url)
        setStatus('success')
        setEmail('')
      })
      // Select the URL so the user can copy it immediately with ⌘C / Ctrl+C.
      requestAnimationFrame(() => linkRef.current?.select())
    } catch (err) {
      flushSync(() => {
        setError(err instanceof Error ? err.message : 'Errore creazione invito')
        setStatus('error')
      })
      errorRef.current?.focus()
    }
  }

  async function handleCopy() {
    if (!inviteUrl) return
    try {
      await navigator.clipboard.writeText(inviteUrl)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2000)
    } catch {
      // Clipboard API may be blocked in insecure contexts — fall back to
      // prompting the user to copy manually from the selected input.
      linkRef.current?.select()
    }
  }

  const inputClass =
    'rounded-[8px] border border-[var(--border)] bg-[var(--surface-2)] px-3 py-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)] transition-colors aria-invalid:border-red-400/60'

  const hasError = status === 'error'
  const loading = status === 'submitting'
  const emailId = `invite-email-${workspaceId}`

  return (
    <div className="flex flex-col gap-3">
      <form onSubmit={handleSubmit} className="flex flex-col gap-2" aria-busy={loading}>
        <label
          htmlFor={emailId}
          className="text-[10px] font-medium uppercase tracking-wide text-[var(--text-muted)]"
        >
          Email del cliente da invitare
        </label>
        <div className="flex gap-2">
          <input
            id={emailId}
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="cliente@esempio.com"
            aria-invalid={hasError}
            aria-describedby={hasError ? errorId : undefined}
            className={`${inputClass} flex-1`}
          />
          <button
            type="submit"
            disabled={loading}
            className="cursor-pointer rounded-full px-4 py-2 text-xs font-semibold text-white transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] disabled:opacity-50"
            style={{
              background: 'linear-gradient(135deg, #8B47D6, #6D28D9)',
              boxShadow: loading ? 'none' : '0 0 12px rgba(139,71,214,0.3)',
            }}
          >
            {loading ? 'Creo…' : 'Genera invito'}
          </button>
        </div>

        {hasError && (
          <p
            id={errorId}
            ref={errorRef}
            role="alert"
            tabIndex={-1}
            className="flex items-start gap-2 rounded-[8px] border border-red-400/30 bg-red-950/30 px-3 py-2 text-xs text-red-300 focus:outline-none focus:ring-2 focus:ring-red-400/60"
          >
            <AlertCircle aria-hidden="true" className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            <span>{error}</span>
          </p>
        )}
      </form>

      {status === 'success' && inviteUrl && (
        <section
          aria-label="Link invito generato"
          className="flex flex-col gap-2 rounded-[8px] border border-[var(--border)] bg-[var(--surface-2)] p-3"
        >
          <div className="flex items-center gap-2 text-xs text-[var(--accent)]">
            <Mail aria-hidden="true" className="h-3.5 w-3.5" />
            <span className="font-medium">Invito creato. Condividi questo link:</span>
          </div>
          <div className="flex gap-2">
            <input
              ref={linkRef}
              type="text"
              readOnly
              value={inviteUrl}
              aria-label="Link di invito"
              onFocus={(e) => e.currentTarget.select()}
              className="flex-1 rounded-[8px] border border-[var(--border)] bg-[var(--background)] px-3 py-2 font-mono text-[11px] text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
            />
            <button
              type="button"
              onClick={handleCopy}
              aria-label="Copia link"
              className="inline-flex items-center gap-1 rounded-[8px] border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-xs font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--border-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
            >
              {copied ? (
                <>
                  <Check aria-hidden="true" className="h-3.5 w-3.5 text-green-400" />
                  Copiato
                </>
              ) : (
                <>
                  <Copy aria-hidden="true" className="h-3.5 w-3.5" />
                  Copia
                </>
              )}
            </button>
          </div>
          <p className="text-[10px] text-[var(--text-muted)]">
            Il link scade tra 7 giorni. Solo chi riceve questo link e si registra
            con l&apos;email indicata entra nel workspace.
          </p>
          <span aria-live="polite" className="sr-only">
            {copied ? 'Link copiato negli appunti' : ''}
          </span>
        </section>
      )}
    </div>
  )
}
