// src/lib/media/queries.ts
//
// Read-only access a media_assets. Filtraggio è applicato da RLS.

import { createClient } from '@/lib/supabase/server'
import type { MediaAsset } from '@/lib/types'

export async function getMediaAsset(mediaId: string): Promise<MediaAsset | null> {
  const supabase = await createClient()
  const { data } = await supabase
    .from('media_assets')
    .select('*')
    .eq('id', mediaId)
    .is('deleted_at', null)
    .single()
  return (data ?? null) as MediaAsset | null
}

export async function listWorkspaceMedia(
  workspaceId: string,
  opts: { limit?: number; offset?: number; kind?: 'image' | 'video' } = {},
): Promise<MediaAsset[]> {
  const { limit = 50, offset = 0, kind } = opts
  const supabase = await createClient()

  let query = supabase
    .from('media_assets')
    .select('*')
    .eq('workspace_id', workspaceId)
    .is('deleted_at', null)
    .order('created_at', { ascending: false })
    .range(offset, offset + limit - 1)

  if (kind) query = query.eq('kind', kind)

  const { data } = await query
  return (data ?? []) as MediaAsset[]
}

/** Restituisce signed URL temporanea (default 1h) per accedere al file. */
export async function getMediaSignedUrl(
  storagePath: string,
  expiresInSec = 3600,
): Promise<string | null> {
  const supabase = await createClient()
  const { data } = await supabase.storage
    .from('media')
    .createSignedUrl(storagePath, expiresInSec)
  return data?.signedUrl ?? null
}
