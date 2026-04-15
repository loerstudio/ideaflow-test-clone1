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
  })

  if (error) throw error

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
