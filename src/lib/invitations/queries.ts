// src/lib/invitations/queries.ts
import { headers } from 'next/headers'
import { createClient } from '@/lib/supabase/server'
import type { InvitationPreview, PendingInvitation } from '@/lib/types'

async function getAppOrigin(): Promise<string> {
  const envOrigin =
    process.env.NEXT_PUBLIC_APP_URL ??
    (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : null)
  if (envOrigin) return envOrigin.replace(/\/+$/, '')
  const h = await headers()
  const host = h.get('host') ?? 'localhost:3000'
  const proto = h.get('x-forwarded-proto') ?? (host.startsWith('localhost') ? 'http' : 'https')
  return `${proto}://${host}`
}

/** Pending invitations for a workspace — not used and not expired. */
export async function listPendingInvitations(
  workspaceId: string,
): Promise<PendingInvitation[]> {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('workspace_invitations')
    .select('id, email, token, expires_at, created_at, used_at')
    .eq('workspace_id', workspaceId)
    .is('used_at', null)
    .gt('expires_at', new Date().toISOString())
    .order('created_at', { ascending: false })

  if (error) throw error

  const origin = await getAppOrigin()
  return (data ?? []).map((row) => ({
    id: row.id as string,
    email: row.email as string,
    expires_at: row.expires_at as string,
    created_at: row.created_at as string,
    url: `${origin}/register?invite=${row.token as string}`,
  }))
}

/**
 * Public preview for /register?invite=<token>. Returns null for unknown or
 * expired tokens. Callable before sign-in thanks to the SECURITY DEFINER
 * RPC that restricts the payload.
 */
export async function previewInvitation(
  token: string,
): Promise<InvitationPreview | null> {
  const supabase = await createClient()
  const { data, error } = await supabase.rpc('preview_invitation', { p_token: token })
  if (error) return null
  const row = Array.isArray(data) ? data[0] : null
  if (!row) return null
  return {
    workspace_id: row.workspace_id as string,
    workspace_name: row.workspace_name as string,
    email: row.email as string,
    expires_at: row.expires_at as string,
    used: row.used as boolean,
  }
}
