// src/lib/media/actions.ts
'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'

/**
 * Soft-delete di un media. Setta deleted_at; cleanup storage avviene da job retention.
 * RLS: solo freelancer del workspace.
 */
export async function deleteMedia(mediaId: string): Promise<void> {
  const supabase = await createClient()
  const { error } = await supabase
    .from('media_assets')
    .update({ deleted_at: new Date().toISOString() })
    .eq('id', mediaId)
  if (error) throw error
  revalidatePath('/posts')
  revalidatePath('/dashboard')
}
