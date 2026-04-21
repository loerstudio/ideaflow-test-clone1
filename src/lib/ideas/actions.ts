// src/lib/ideas/actions.ts
'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import type { IdeaStatus } from '@/lib/types'

export async function submitIdea(input: {
  workspaceId: string
  title: string
  description: string
  platform: string | null
  /** Optional ISO yyyy-mm-dd. Null = backlog only (not on calendar). */
  deadline: string | null
}): Promise<void> {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) throw new Error('Non autenticato')

  const { error } = await supabase.from('video_ideas').insert({
    workspace_id: input.workspaceId,
    client_id: user.id,
    title: input.title.trim(),
    description: input.description.trim(),
    platform: input.platform || null,
    deadline: input.deadline,
  })

  if (error) throw error

  revalidatePath('/client/ideas')
  revalidatePath('/ideas')
  revalidatePath('/calendar')
}

/**
 * Cancella un'idea.
 * Autorizzazione (doppio strato):
 *   1. Cliente proprietario (idea.client_id = auth.uid())
 *   2. Freelancer del workspace a cui appartiene l'idea
 * RLS video_ideas attuali permettono solo UPDATE/SELECT; DELETE richiede policy.
 * Per semplicità applichiamo la logica qui: pre-check owner + delete.
 */
export async function deleteIdea(ideaId: string): Promise<void> {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) throw new Error('Non autenticato')

  // Fetch idea + workspace per verificare ownership
  const { data: idea, error: fetchErr } = await supabase
    .from('video_ideas')
    .select('id, client_id, workspace_id')
    .eq('id', ideaId)
    .single()

  if (fetchErr || !idea) throw new Error('Idea non trovata')

  const isOwnerClient = idea.client_id === user.id
  let isWorkspaceFreelancer = false
  if (!isOwnerClient) {
    const { data: ws } = await supabase
      .from('workspaces')
      .select('id')
      .eq('id', idea.workspace_id)
      .eq('freelancer_id', user.id)
      .maybeSingle()
    isWorkspaceFreelancer = !!ws
  }

  if (!isOwnerClient && !isWorkspaceFreelancer) {
    throw new Error('Non autorizzato a cancellare questa idea')
  }

  const { error: delErr } = await supabase.from('video_ideas').delete().eq('id', ideaId)
  if (delErr) throw delErr

  revalidatePath('/client/ideas')
  revalidatePath('/ideas')
}

export async function reviewIdea(input: {
  ideaId: string
  status: Extract<IdeaStatus, 'approved' | 'rejected'>
  freelancerNote: string | null
}): Promise<void> {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) throw new Error('Non autenticato')

  const { error } = await supabase
    .from('video_ideas')
    .update({
      status: input.status,
      freelancer_note: input.freelancerNote?.trim() || null,
    })
    .eq('id', input.ideaId)

  if (error) throw error

  revalidatePath('/ideas')
}
