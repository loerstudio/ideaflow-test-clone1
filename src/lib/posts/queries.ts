// src/lib/posts/queries.ts
import { createClient } from '@/lib/supabase/server'
import type { PostWithVersions, PostWithMedia, MediaAsset, PostVersion } from '@/lib/types'

export async function getPosts(workspaceId: string): Promise<PostWithVersions[]> {
  const supabase = await createClient()
  const { data } = await supabase
    .from('posts')
    .select('*, post_versions(*), post_approvals(*)')
    .eq('workspace_id', workspaceId)
    .order('scheduled_at', { ascending: true, nullsFirst: false })
  return (data ?? []) as PostWithVersions[]
}

/**
 * Fetcha post + versioni con media joined via post_version_media.
 * Uso questa quando serve renderizzare anteprima/editor con thumbnail.
 */
export async function getPostWithMedia(postId: string): Promise<PostWithMedia | null> {
  const supabase = await createClient()
  const { data } = await supabase
    .from('posts')
    .select(
      `*,
       post_versions(
         *,
         post_version_media(sort_order, media_assets(*))
       ),
       post_approvals(*)`,
    )
    .eq('id', postId)
    .single()

  if (!data) return null

  // Normalizza struttura nested → PostVersionWithMedia[]
  type RawVersion = PostVersion & {
    post_version_media: Array<{ sort_order: number; media_assets: MediaAsset }>
  }
  const versions = ((data.post_versions ?? []) as RawVersion[]).map((v) => ({
    ...v,
    media: [...(v.post_version_media ?? [])]
      .sort((a, b) => a.sort_order - b.sort_order)
      .map((pvm) => pvm.media_assets),
  }))

  return {
    ...data,
    post_versions: versions,
  } as PostWithMedia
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
