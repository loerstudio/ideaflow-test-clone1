// src/lib/posts/actions.ts
'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import type { Platform, PostStatus } from '@/lib/types'

export async function createPost(input: {
  title: string
  status: PostStatus
  scheduled_at: string | null
  workspace_id: string
  versions: { platform: Platform; caption: string; hashtags: string[] }[]
}): Promise<void> {
  const supabase = await createClient()

  const { data: post, error: postError } = await supabase
    .from('posts')
    .insert({
      title: input.title,
      status: input.status,
      scheduled_at: input.scheduled_at || null,
      workspace_id: input.workspace_id,
    })
    .select()
    .single()

  if (postError) throw postError

  if (input.versions.length > 0) {
    const { error: versionsError } = await supabase
      .from('post_versions')
      .insert(
        input.versions.map((v) => ({
          post_id: post.id,
          platform: v.platform,
          caption: v.caption,
          hashtags: v.hashtags,
        }))
      )
    if (versionsError) throw versionsError
  }

  revalidatePath('/calendar')
  revalidatePath('/dashboard')
}

export async function updatePostStatus(
  postId: string,
  status: PostStatus
): Promise<void> {
  const supabase = await createClient()
  const { error } = await supabase
    .from('posts')
    .update({ status, updated_at: new Date().toISOString() })
    .eq('id', postId)
  if (error) throw error
  revalidatePath('/calendar')
  revalidatePath('/dashboard')
}
