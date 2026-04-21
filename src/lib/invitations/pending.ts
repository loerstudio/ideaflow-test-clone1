// src/lib/invitations/pending.ts
'use server'

import { cookies } from 'next/headers'

/**
 * Short-lived cookie that survives the sign-up → email confirm → first
 * sign-in round trip. When Supabase email confirmation is ON, signUp
 * returns no session, so we cannot accept the invitation immediately. We
 * stash the token here and the LoginForm consumes it after a successful
 * sign-in.
 *
 * Scope: httpOnly, lax, 7-day TTL (matches invitation expiry).
 */

const KEY = 'pending_invite'
const OPTIONS = {
  path: '/',
  httpOnly: true,
  sameSite: 'lax' as const,
  maxAge: 60 * 60 * 24 * 7,
}

export async function setPendingInvite(token: string): Promise<void> {
  const store = await cookies()
  store.set(KEY, token, OPTIONS)
}

/**
 * Read and clear the pending invitation token. Returns null if none is set.
 */
export async function consumePendingInvite(): Promise<string | null> {
  const store = await cookies()
  const value = store.get(KEY)?.value ?? null
  if (value) store.delete(KEY)
  return value
}
