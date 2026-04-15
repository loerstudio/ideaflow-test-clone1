// src/lib/chat/queries.ts
import { createClient } from '@/lib/supabase/server'
import type { Message, Workspace } from '@/lib/types'

export async function getMessages(workspaceId: string): Promise<Message[]> {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('messages')
    .select('*')
    .eq('workspace_id', workspaceId)
    .order('created_at', { ascending: true })
  if (error) throw error
  return (data ?? []) as Message[]
}

export async function getUnreadCount(workspaceId: string): Promise<number> {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return 0

  const { count, error } = await supabase
    .from('messages')
    .select('id', { count: 'exact', head: true })
    .eq('workspace_id', workspaceId)
    .neq('sender_id', user.id)
    .is('read_at', null)

  if (error) throw error
  return count ?? 0
}

export async function getTotalUnreadCount(): Promise<number> {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return 0

  const { count, error } = await supabase
    .from('messages')
    .select('id', { count: 'exact', head: true })
    .neq('sender_id', user.id)
    .is('read_at', null)

  if (error) throw error
  return count ?? 0
}

interface WorkspacePreview extends Workspace {
  lastMessage: Message | null
  unreadCount: number
}

export async function getWorkspacesWithLastMessage(
  workspaceIds: string[]
): Promise<WorkspacePreview[]> {
  if (workspaceIds.length === 0) return []

  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return []

  const { data: workspaces, error: wsError } = await supabase
    .from('workspaces')
    .select('*')
    .in('id', workspaceIds)
    .order('created_at', { ascending: true })

  if (wsError) throw wsError
  if (!workspaces) return []

  const previews = await Promise.all(
    workspaces.map(async (ws) => {
      const { data: msgs } = await supabase
        .from('messages')
        .select('*')
        .eq('workspace_id', ws.id)
        .order('created_at', { ascending: false })
        .limit(1)

      const { count } = await supabase
        .from('messages')
        .select('id', { count: 'exact', head: true })
        .eq('workspace_id', ws.id)
        .neq('sender_id', user.id)
        .is('read_at', null)

      return {
        ...(ws as Workspace),
        lastMessage: (msgs?.[0] ?? null) as Message | null,
        unreadCount: count ?? 0,
      }
    })
  )

  return previews
}
