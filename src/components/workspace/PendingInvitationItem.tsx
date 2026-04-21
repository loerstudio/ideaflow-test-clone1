'use client'

import { useState } from 'react'
import { Check, Copy, X } from 'lucide-react'
import { revokeInvitation } from '@/lib/invitations/actions'
import type { PendingInvitation } from '@/lib/types'

interface Props {
  invitation: PendingInvitation
}

function formatExpires(iso: string): string {
  const d = new Date(iso)
  return new Intl.DateTimeFormat('it-IT', {
    day: 'numeric',
    month: 'short',
  }).format(d)
}

export default function PendingInvitationItem({ invitation }: Props) {
  const [copied, setCopied] = useState(false)
  const [revoking, setRevoking] = useState(false)

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(invitation.url)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2000)
    } catch {
      /* clipboard unavailable — silent, not critical */
    }
  }

  async function handleRevoke() {
    if (revoking) return
    setRevoking(true)
    try {
      await revokeInvitation(invitation.id)
    } finally {
      setRevoking(false)
    }
  }

  return (
    <div className="flex items-center justify-between gap-2 rounded-[8px] bg-[var(--surface-2)] px-3 py-2">
      <div className="flex min-w-0 flex-1 flex-col">
        <span className="truncate text-xs text-[var(--text-primary)]">
          {invitation.email}
        </span>
        <span className="text-[10px] text-[var(--text-muted)]">
          Scade il {formatExpires(invitation.expires_at)}
        </span>
      </div>
      <div className="flex items-center gap-1">
        <button
          type="button"
          onClick={handleCopy}
          aria-label={`Copia link invito per ${invitation.email}`}
          className="inline-flex items-center gap-1 rounded-[6px] px-2 py-1 text-[10px] font-medium text-[var(--text-muted)] transition-colors hover:bg-[var(--background)] hover:text-[var(--text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
        >
          {copied ? (
            <>
              <Check aria-hidden="true" className="h-3 w-3 text-green-400" />
              Copiato
            </>
          ) : (
            <>
              <Copy aria-hidden="true" className="h-3 w-3" />
              Copia
            </>
          )}
        </button>
        <button
          type="button"
          onClick={handleRevoke}
          disabled={revoking}
          aria-label={`Revoca invito per ${invitation.email}`}
          className="inline-flex items-center gap-1 rounded-[6px] px-2 py-1 text-[10px] font-medium text-[var(--text-muted)] transition-colors hover:bg-red-950/30 hover:text-red-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-400 disabled:opacity-50"
        >
          <X aria-hidden="true" className="h-3 w-3" />
          {revoking ? 'Revoco…' : 'Revoca'}
        </button>
      </div>
    </div>
  )
}
