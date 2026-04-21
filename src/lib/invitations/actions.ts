// src/lib/invitations/actions.ts
'use server'

import { revalidatePath } from 'next/cache'
import { headers } from 'next/headers'
import { createClient } from '@/lib/supabase/server'

/**
 * Generate an opaque URL-safe invitation token. 32 bytes of entropy →
 * ~256 bits, impossible to enumerate. base64url so it fits in query strings.
 */
function generateToken(): string {
  const bytes = new Uint8Array(32)
  crypto.getRandomValues(bytes)
  // btoa handles base64; swap to URL-safe alphabet and strip padding.
  const b64 = btoa(String.fromCharCode(...bytes))
  return b64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '')
}

async function getAppOrigin(): Promise<string> {
  const envOrigin =
    process.env.NEXT_PUBLIC_APP_URL ??
    (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : null)
  if (envOrigin) return envOrigin.replace(/\/+$/, '')
  // Fallback: reconstruct from request headers (dev server, preview, etc.).
  const h = await headers()
  const host = h.get('host') ?? 'localhost:3000'
  const proto = h.get('x-forwarded-proto') ?? (host.startsWith('localhost') ? 'http' : 'https')
  return `${proto}://${host}`
}

export async function createInvitation(
  workspaceId: string,
  email: string,
): Promise<{ token: string; url: string }> {
  const trimmed = email.trim().toLowerCase()
  if (!trimmed) throw new Error('Email richiesta')
  // Minimal format check; real validation lives in the DB + Auth signup.
  if (!/^\S+@\S+\.\S+$/.test(trimmed)) throw new Error('Email non valida')

  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) throw new Error('Non autenticato')

  const token = generateToken()

  const { error } = await supabase.from('workspace_invitations').insert({
    token,
    email: trimmed,
    workspace_id: workspaceId,
    invited_by_id: user.id,
  })

  if (error) {
    if (error.code === '23505') {
      // token collision — vanishingly rare; retry once.
      const retry = generateToken()
      const { error: retryErr } = await supabase.from('workspace_invitations').insert({
        token: retry,
        email: trimmed,
        workspace_id: workspaceId,
        invited_by_id: user.id,
      })
      if (retryErr) throw retryErr
      const origin = await getAppOrigin()
      revalidatePath('/clients')
      return { token: retry, url: `${origin}/register?invite=${retry}` }
    }
    throw error
  }

  const origin = await getAppOrigin()
  revalidatePath('/clients')
  return { token, url: `${origin}/register?invite=${token}` }
}

export async function revokeInvitation(invitationId: string): Promise<void> {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) throw new Error('Non autenticato')

  // RLS `invitations_owner_delete` gates this to the workspace owner.
  const { error } = await supabase
    .from('workspace_invitations')
    .delete()
    .eq('id', invitationId)

  if (error) throw error
  revalidatePath('/clients')
}

/**
 * Called post-signup or post-login with a `?invite=<token>` param. Returns
 * the joined workspace_id on success. Safe to call multiple times: the DB
 * function is idempotent on the membership insert and the token flip is
 * one-shot (expires after first use).
 */
export async function acceptInvitationByToken(token: string): Promise<string> {
  const supabase = await createClient()
  const { data, error } = await supabase.rpc('accept_invitation', { p_token: token })
  if (error) {
    // Surface the SQLSTATE-ish message so the UI can distinguish cases.
    const msg = error.message ?? 'Invito non valido'
    throw new Error(msg)
  }
  if (typeof data !== 'string') throw new Error('Risposta inattesa dal server')
  revalidatePath('/client/calendar')
  revalidatePath('/clients')
  return data
}
