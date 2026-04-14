// src/lib/posts/queries.ts
import { createClient } from '@/lib/supabase/server'
import type { PostWithVersions } from '@/lib/types'

export async function getPosts(workspaceId: string): Promise<PostWithVersions[]> {
  const supabase = await createClient()
  const { data } = await supabase
    .from('posts')
    .select('*, post_versions(*), post_approvals(*)')
    .eq('workspace_id', workspaceId)
    .order('scheduled_at', { ascending: true, nullsFirst: false })
  return (data ?? []) as PostWithVersions[]
}

export async function getPost(postId: string): Promise<PostWithVersions | null> {
  const supabase = await createClient()
  const { data } = await supabase
    .from('posts')
    .select('*, post_versions(*), post_approvals(*)')
    .eq('id', postId)
    .single()
  return (data ?? null) as PostWithVersions | null
}
