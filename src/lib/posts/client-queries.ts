// src/lib/posts/client-queries.ts
//
// Query lato CLIENTE. RLS filtra automaticamente per workspace_member.
// Esposte solo qui per separare semantica admin vs client.

import { createClient } from '@/lib/supabase/server'
import type { MediaAsset, PostVersion, PostWithMedia } from '@/lib/types'

/** Post visibili al cliente loggato (RLS: solo del proprio workspace, status review-ready). */
export async function getClientPosts(): Promise<PostWithMedia[]> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return []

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
    .in('status', ['submitted', 'changes_requested', 'approved', 'scheduled', 'published'])
    .order('scheduled_at', { ascending: true, nullsFirst: false })

  if (!data) return []

  type RawVersion = PostVersion & {
    post_version_media: Array<{ sort_order: number; media_assets: MediaAsset }>
  }
  return data.map((p) => ({
    ...p,
    post_versions: ((p.post_versions ?? []) as RawVersion[]).map((v) => ({
      ...v,
      media: [...(v.post_version_media ?? [])]
        .sort((a, b) => a.sort_order - b.sort_order)
        .map((pvm) => pvm.media_assets),
    })),
  })) as PostWithMedia[]
}

/** Singolo post per dettaglio approvazione. */
export async function getClientPost(postId: string): Promise<PostWithMedia | null> {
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

  type RawVersion = PostVersion & {
    post_version_media: Array<{ sort_order: number; media_assets: MediaAsset }>
  }
  return {
    ...data,
    post_versions: ((data.post_versions ?? []) as RawVersion[]).map((v) => ({
      ...v,
      media: [...(v.post_version_media ?? [])]
        .sort((a, b) => a.sort_order - b.sort_order)
        .map((pvm) => pvm.media_assets),
    })),
  } as PostWithMedia
}
