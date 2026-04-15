// src/lib/ideas/queries.ts
import { createClient } from '@/lib/supabase/server'
import type { VideoIdea } from '@/lib/types'

export async function getIdeas(): Promise<VideoIdea[]> {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('video_ideas')
    .select('*')
    .order('created_at', { ascending: false })
  if (error) throw error
  return (data ?? []) as VideoIdea[]
}

export async function getClientIdeas(workspaceId: string): Promise<VideoIdea[]> {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return []

  const { data, error } = await supabase
    .from('video_ideas')
    .select('*')
    .eq('workspace_id', workspaceId)
    .eq('client_id', user.id)
    .order('created_at', { ascending: false })
  if (error) throw error
  return (data ?? []) as VideoIdea[]
}

export async function getPendingCount(): Promise<number> {
  const supabase = await createClient()
  const { count, error } = await supabase
    .from('video_ideas')
    .select('id', { count: 'exact', head: true })
    .eq('status', 'pending')
  if (error) throw error
  return count ?? 0
}
