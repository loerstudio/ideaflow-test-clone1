// src/lib/chat/actions.ts
'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'

export async function sendMessage(workspaceId: string, content: string): Promise<void> {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) throw new Error('Non autenticato')

  const { error } = await supabase
    .from('messages')
    .insert({ workspace_id: workspaceId, sender_id: user.id, content: content.trim() })

  if (error) throw error

  revalidatePath(`/chat/${workspaceId}`)
  revalidatePath('/client/chat')
  revalidatePath('/chat')
}

export async function markAsRead(workspaceId: string): Promise<void> {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return

  await supabase
    .from('messages')
    .update({ read_at: new Date().toISOString() })
    .eq('workspace_id', workspaceId)
    .neq('sender_id', user.id)
    .is('read_at', null)

  revalidatePath(`/chat/${workspaceId}`)
  revalidatePath('/client/chat')
  revalidatePath('/chat')
}
