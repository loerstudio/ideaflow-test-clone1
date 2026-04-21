// src/lib/posts/approval-actions.ts
'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'

/**
 * Record a client-side review decision via the `client_review_post` RPC.
 *
 * Why a single RPC: the previous two-step action (upsert post_approvals +
 * update posts.status) silently dropped the posts update because RLS had
 * no UPDATE policy for clients on posts. The RPC is SECURITY DEFINER, runs
 * both writes atomically, and performs the authorization check itself.
 */
async function callClientReview(
  postId: string,
  decision: 'approve' | 'changes' | 'reject',
  comment: string | null,
): Promise<void> {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) throw new Error('Non autenticato')

  const { error } = await supabase.rpc('client_review_post', {
    p_post_id: postId,
    p_decision: decision,
    p_comment: comment,
  })
  if (error) {
    // Map structured SQLSTATE messages to friendlier Italian errors.
    const msg = error.message ?? ''
    if (msg.includes('AUTH_REQUIRED')) throw new Error('Non autenticato')
    if (msg.includes('NOT_A_CLIENT')) throw new Error('Solo i clienti possono approvare')
    if (msg.includes('POST_NOT_FOUND')) throw new Error('Post non trovato')
    if (msg.includes('POST_NOT_REVIEWABLE'))
      throw new Error('Il post non è più in revisione')
    if (msg.includes('NOT_WORKSPACE_MEMBER'))
      throw new Error('Non sei membro di questo workspace')
    if (msg.includes('COMMENT_REQUIRED'))
      throw new Error('Il commento è obbligatorio per richiedere modifiche')
    if (msg.includes('INVALID_DECISION')) throw new Error('Decisione non valida')
    throw new Error(msg || 'Errore durante il salvataggio')
  }

  revalidatePath('/client/calendar')
  revalidatePath('/calendar')
  revalidatePath('/dashboard')
}

export async function approvePost(postId: string, comment?: string): Promise<void> {
  await callClientReview(postId, 'approve', comment ?? null)
}

export async function requestChanges(postId: string, comment: string): Promise<void> {
  if (!comment.trim()) {
    throw new Error('Il commento è obbligatorio per richiedere modifiche.')
  }
  await callClientReview(postId, 'changes', comment.trim())
}

export async function rejectPost(postId: string, comment?: string): Promise<void> {
  await callClientReview(
    postId,
    'reject',
    comment && comment.trim().length > 0 ? comment.trim() : null,
  )
}
