// src/lib/posts/approval-actions.ts
'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'

/**
 * Cliente approva un post.
 * - Inserisce/aggiorna post_approvals con status='approved'
 * - Cambia post.status → 'approved' + approved_at
 */
export async function approvePost(postId: string, comment?: string): Promise<void> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Non autenticato')

  const { error: approvalErr } = await supabase
    .from('post_approvals')
    .upsert(
      {
        post_id: postId,
        client_id: user.id,
        status: 'approved',
        comment: comment ?? null,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'post_id,client_id' },
    )
  if (approvalErr) throw approvalErr

  const { error: postErr } = await supabase
    .from('posts')
    .update({
      status: 'approved',
      approved_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    })
    .eq('id', postId)
  if (postErr) throw postErr

  revalidatePath('/client/calendar')
  revalidatePath('/calendar')
  revalidatePath('/dashboard')
}

/** Cliente chiede modifiche → post torna a draft (freelancer rimette mano). */
export async function requestChanges(postId: string, comment: string): Promise<void> {
  if (!comment.trim()) throw new Error('Il commento è obbligatorio per richiedere modifiche.')

  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Non autenticato')

  const { error: approvalErr } = await supabase
    .from('post_approvals')
    .upsert(
      {
        post_id: postId,
        client_id: user.id,
        status: 'rejected',
        comment: comment.trim(),
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'post_id,client_id' },
    )
  if (approvalErr) throw approvalErr

  const { error: postErr } = await supabase
    .from('posts')
    .update({
      status: 'changes_requested',
      updated_at: new Date().toISOString(),
    })
    .eq('id', postId)
  if (postErr) throw postErr

  revalidatePath('/client/calendar')
  revalidatePath('/calendar')
  revalidatePath('/dashboard')
}

/** Cliente rifiuta definitivamente. Post status='rejected', terminale. */
export async function rejectPost(postId: string, comment?: string): Promise<void> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Non autenticato')

  const { error: approvalErr } = await supabase
    .from('post_approvals')
    .upsert(
      {
        post_id: postId,
        client_id: user.id,
        status: 'rejected',
        comment: comment ?? null,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'post_id,client_id' },
    )
  if (approvalErr) throw approvalErr

  const { error: postErr } = await supabase
    .from('posts')
    .update({
      status: 'rejected',
      updated_at: new Date().toISOString(),
    })
    .eq('id', postId)
  if (postErr) throw postErr

  revalidatePath('/client/calendar')
  revalidatePath('/calendar')
  revalidatePath('/dashboard')
}
