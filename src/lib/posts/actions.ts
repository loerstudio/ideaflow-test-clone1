// src/lib/posts/actions.ts
'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import type { Platform, PostStatus } from '@/lib/types'

interface VersionInput {
  platform: Platform
  caption: string
  hashtags: string[]
}

/**
 * Per ogni post_version, inserisce in post_version_media la lista mediaIds
 * (stesso ordinamento). Idempotente solo se le righe sono nuove (UNIQUE PK).
 */
async function attachMediaToVersions(
  supabase: Awaited<ReturnType<typeof createClient>>,
  versionRows: { id: string; platform: string }[],
  mediaIds: string[],
): Promise<void> {
  if (mediaIds.length === 0 || versionRows.length === 0) return

  const rows = versionRows.flatMap((v) =>
    mediaIds.map((mediaId, idx) => ({
      post_version_id: v.id,
      media_id: mediaId,
      sort_order: idx,
    })),
  )

  const { error } = await supabase.from('post_version_media').insert(rows)
  if (error) throw error
}

export async function createPost(input: {
  title: string
  status: PostStatus
  scheduled_at: string | null
  workspace_id: string
  versions: VersionInput[]
  /** Media a livello post: stesso ordine viene applicato a tutte le post_versions. */
  media_ids?: string[]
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
    const { data: insertedVersions, error: versionsError } = await supabase
      .from('post_versions')
      .insert(
        input.versions.map((v) => ({
          post_id: post.id,
          platform: v.platform,
          caption: v.caption,
          hashtags: v.hashtags,
        })),
      )
      .select('id, platform')
    if (versionsError) throw versionsError

    await attachMediaToVersions(supabase, insertedVersions ?? [], input.media_ids ?? [])
  }

  revalidatePath('/calendar')
  revalidatePath('/dashboard')
  revalidatePath('/posts')
}

export async function updatePost(input: {
  postId: string
  title: string
  status: PostStatus
  scheduled_at: string | null
  versions: VersionInput[]
  media_ids?: string[]
}): Promise<void> {
  const supabase = await createClient()

  const { error: postError } = await supabase
    .from('posts')
    .update({
      title: input.title,
      status: input.status,
      scheduled_at: input.scheduled_at || null,
      updated_at: new Date().toISOString(),
    })
    .eq('id', input.postId)

  if (postError) throw postError

  // Drop versions: cascade pulisce post_version_media. Poi re-inserisce.
  const { error: deleteError } = await supabase
    .from('post_versions')
    .delete()
    .eq('post_id', input.postId)

  if (deleteError) throw deleteError

  if (input.versions.length > 0) {
    const { data: insertedVersions, error: versionsError } = await supabase
      .from('post_versions')
      .insert(
        input.versions.map((v) => ({
          post_id: input.postId,
          platform: v.platform,
          caption: v.caption,
          hashtags: v.hashtags,
        })),
      )
      .select('id, platform')
    if (versionsError) throw versionsError

    await attachMediaToVersions(supabase, insertedVersions ?? [], input.media_ids ?? [])
  }

  revalidatePath('/calendar')
  revalidatePath('/dashboard')
  revalidatePath('/posts')
}

export async function updatePostStatus(
  postId: string,
  status: PostStatus,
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
