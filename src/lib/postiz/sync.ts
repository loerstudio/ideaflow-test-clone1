/**
 * Postiz ↔ social_account sync.
 *
 * Pulls the current list of connected channels from Postiz (GET /integrations)
 * and reconciles them into the public.social_account table for a given
 * workspace. Existing rows are updated; disconnected channels (no longer
 * returned by Postiz) are marked disabled rather than deleted, so we can
 * keep post_versions.social_account_id intact for historical posts.
 */

import 'server-only';
import type { SupabaseClient } from '@supabase/supabase-js';
import { listIntegrations } from './client';
import { PostizApiError } from './types';

export interface SyncResult {
  inserted: number;
  updated: number;
  disabled: number;
}

interface SocialAccountRow {
  id: string;
  postiz_integration_id: string;
}

export async function syncIntegrations(
  supabase: SupabaseClient,
  workspaceId: string,
): Promise<SyncResult> {
  // 1) Pull live integration list from Postiz.
  const remote = await listIntegrations();

  // 2) Pull local mirror for the workspace.
  const { data: localRows, error: selectErr } = await supabase
    .from('social_account')
    .select('id, postiz_integration_id')
    .eq('workspace_id', workspaceId)
    .returns<SocialAccountRow[]>();
  if (selectErr) throw selectErr;

  const localByPostizId = new Map<string, SocialAccountRow>(
    (localRows ?? []).map((r) => [r.postiz_integration_id, r]),
  );
  const remoteIds = new Set(remote.map((r) => r.id));

  // 3) Upsert each remote row.
  const upsertPayload = remote.map((r) => ({
    workspace_id: workspaceId,
    postiz_integration_id: r.id,
    platform: r.identifier,
    label: r.name,
    profile: r.profile,
    picture_url: r.picture,
    disabled: r.disabled,
  }));

  let inserted = 0;
  let updated = 0;
  if (upsertPayload.length > 0) {
    const { error: upsertErr } = await supabase
      .from('social_account')
      .upsert(upsertPayload, {
        onConflict: 'workspace_id,postiz_integration_id',
        ignoreDuplicates: false,
      });
    if (upsertErr) throw upsertErr;
    for (const r of remote) {
      if (localByPostizId.has(r.id)) updated += 1;
      else inserted += 1;
    }
  }

  // 4) Local rows missing from remote → mark disabled.
  const orphanIds = (localRows ?? [])
    .filter((r) => !remoteIds.has(r.postiz_integration_id))
    .map((r) => r.id);
  let disabled = 0;
  if (orphanIds.length > 0) {
    const { error: disableErr } = await supabase
      .from('social_account')
      .update({ disabled: true })
      .in('id', orphanIds);
    if (disableErr) throw disableErr;
    disabled = orphanIds.length;
  }

  return { inserted, updated, disabled };
}

// Re-export so callers don't need a separate import.
export { PostizApiError };
