/**
 * Postiz publish orchestrator.
 *
 * Given an IdeaFlow post_version_id + a publish mode (now / schedule /
 * draft), it:
 *   1) Loads the post_version + its ordered media assets (RLS-gated).
 *   2) Resolves the matching social_account for the workspace (the caller
 *      may pass a specific socialAccountId, otherwise we pick the first
 *      enabled channel matching the version platform).
 *   3) Generates short-lived signed URLs for each media asset.
 *   4) Calls Postiz `/upload-from-url` per asset.
 *   5) Calls Postiz `/posts` with the assembled payload.
 *   6) Persists postiz_post_id / postiz_status / postiz_release_id on the
 *      post_version, and bumps posts.status accordingly.
 *
 * Each Postiz call counts against the 30 req/h rate limit — we batch
 * everything into ONE create call (single posts[] entry), and only do
 * N upload calls when the post has N media.
 */

import 'server-only';
import type { SupabaseClient } from '@supabase/supabase-js';
import {
  createPosts,
  uploadFromUrl,
} from './client';
import {
  PostizApiError,
  type PostizCreatePostBody,
  type PostizCreatePostResult,
  type PostizInstagramStandaloneSettings,
  type PostizPlatform,
  type PostizPostInput,
  type PostizPostMedia,
  type PostizPostSettings,
} from './types';

/** Signed-URL lifetime for the round-trip through Postiz infrastructure. */
const SIGNED_URL_TTL_SEC = 900; // 15 min

/** Maps IdeaFlow short platform code → Postiz identifier. */
const PLATFORM_TO_POSTIZ: Record<string, PostizPlatform> = {
  instagram: 'instagram-standalone',
  tiktok: 'tiktok',
  linkedin: 'linkedin',
  facebook: 'facebook',
  x: 'x',
};

export type PublishMode = 'now' | 'schedule' | 'draft';

export interface PublishInput {
  postVersionId: string;
  mode: PublishMode;
  /** ISO 8601 UTC. Required for mode === 'schedule'. */
  scheduledAt?: string;
  /** Optional explicit social_account.id. Otherwise we pick by platform. */
  socialAccountId?: string;
}

export interface PublishOutput {
  postizPostId: string | null;
  postizGroupId: string | null;
  postizStatus: 'scheduled' | 'queued' | 'failed';
  newPostStatus: 'scheduled' | 'published' | 'failed';
}

interface MediaAssetRow {
  id: string;
  storage_path: string;
  kind: 'image' | 'video';
}

interface PostVersionRow {
  id: string;
  post_id: string;
  platform: string;
  caption: string;
  hashtags: string[];
  posts: { id: string; workspace_id: string };
  post_version_media: Array<{
    sort_order: number;
    media_assets: MediaAssetRow;
  }>;
}

interface SocialAccountRow {
  id: string;
  postiz_integration_id: string;
  platform: string;
  disabled: boolean;
  workspace_id: string;
}

/** Build the platform-specific `settings` object for Postiz `/posts`. */
function buildSettings(platform: PostizPlatform): PostizPostSettings {
  if (platform === 'instagram-standalone') {
    const s: PostizInstagramStandaloneSettings = {
      __type: 'instagram-standalone',
      post_type: 'post',
      is_trial_reel: false,
      collaborators: [],
    };
    return s;
  }
  // Conservative default for other platforms — extend as we wire each one.
  return { __type: platform };
}

export async function publishPostVersion(
  supabase: SupabaseClient,
  input: PublishInput,
): Promise<PublishOutput> {
  if (input.mode === 'schedule' && !input.scheduledAt) {
    throw new Error('scheduledAt is required when mode === "schedule"');
  }

  // 1) Load post_version with parent + media.
  const { data: versionData, error: versionErr } = await supabase
    .from('post_versions')
    .select(
      `id,
       post_id,
       platform,
       caption,
       hashtags,
       posts!inner(id, workspace_id),
       post_version_media(sort_order, media_assets(id, storage_path, kind))`,
    )
    .eq('id', input.postVersionId)
    .single<PostVersionRow>();
  if (versionErr || !versionData) {
    throw new Error(
      versionErr?.message ?? `post_version ${input.postVersionId} not found`,
    );
  }
  const version = versionData;

  const postizPlatform = PLATFORM_TO_POSTIZ[version.platform];
  if (!postizPlatform) {
    throw new Error(`Unsupported platform: ${version.platform}`);
  }

  // 2) Resolve target social_account.
  const accountQuery = supabase
    .from('social_account')
    .select('id, postiz_integration_id, platform, disabled, workspace_id')
    .eq('workspace_id', version.posts.workspace_id)
    .eq('platform', postizPlatform)
    .eq('disabled', false)
    .limit(1);

  const { data: accountData, error: accountErr } = input.socialAccountId
    ? await supabase
        .from('social_account')
        .select('id, postiz_integration_id, platform, disabled, workspace_id')
        .eq('id', input.socialAccountId)
        .eq('workspace_id', version.posts.workspace_id)
        .eq('disabled', false)
        .single<SocialAccountRow>()
    : await accountQuery.maybeSingle<SocialAccountRow>();

  if (accountErr || !accountData) {
    throw new Error(
      `No enabled social_account for platform ${postizPlatform} in this workspace. Run /api/postiz/sync first.`,
    );
  }
  const account = accountData;

  // 3) Sign each media URL.
  const mediaOrdered = [...version.post_version_media].sort(
    (a, b) => a.sort_order - b.sort_order,
  );

  const signedMedia: Array<{ asset: MediaAssetRow; url: string }> = [];
  for (const m of mediaOrdered) {
    const { data: signed, error: signErr } = await supabase.storage
      .from('media')
      .createSignedUrl(m.media_assets.storage_path, SIGNED_URL_TTL_SEC);
    if (signErr || !signed?.signedUrl) {
      throw new Error(
        `Failed to sign media ${m.media_assets.id}: ${signErr?.message ?? 'no url'}`,
      );
    }
    signedMedia.push({ asset: m.media_assets, url: signed.signedUrl });
  }

  // 4) Hand each signed URL to Postiz /upload-from-url.
  const postizMedia: PostizPostMedia[] = [];
  for (const { url } of signedMedia) {
    const uploaded = await uploadFromUrl(url);
    postizMedia.push({ id: uploaded.id, path: uploaded.path });
  }

  // 5) Assemble create-post payload.
  const content = [version.caption, ...(version.hashtags ?? [])]
    .filter(Boolean)
    .join('\n\n');

  const postInput: PostizPostInput = {
    integration: { id: account.postiz_integration_id },
    value: [{ content, image: postizMedia.length > 0 ? postizMedia : undefined }],
    settings: buildSettings(postizPlatform),
  };

  const body: PostizCreatePostBody = {
    type: input.mode,
    date:
      input.mode === 'schedule'
        ? input.scheduledAt!
        : new Date().toISOString(),
    shortLink: false,
    tags: [],
    posts: [postInput],
  };

  // 6) Call Postiz + persist outcome.
  let postizResult: PostizCreatePostResult;
  try {
    postizResult = await createPosts(body);
  } catch (err) {
    const errorMessage =
      err instanceof Error ? err.message : String(err);
    // Persist failure so the UI / sync job can see it.
    await supabase
      .from('post_versions')
      .update({
        social_account_id: account.id,
        postiz_status: 'failed',
        postiz_last_error: errorMessage.slice(0, 1000),
      })
      .eq('id', version.id);
    await supabase
      .from('posts')
      .update({
        status: 'failed',
        publish_error: errorMessage.slice(0, 1000),
      })
      .eq('id', version.post_id);
    if (err instanceof PostizApiError) throw err;
    throw new Error(errorMessage);
  }

  const postizPostId =
    typeof postizResult.id === 'string' ? postizResult.id : null;
  const postizGroupId =
    typeof postizResult.group === 'string' ? postizResult.group : null;
  const postizReleaseId =
    typeof postizResult.releaseId === 'string' ? postizResult.releaseId : null;

  const postizStatus: 'scheduled' | 'queued' =
    input.mode === 'schedule' ? 'scheduled' : 'queued';
  const newPostStatus: 'scheduled' | 'published' =
    input.mode === 'schedule' ? 'scheduled' : 'published';

  await supabase
    .from('post_versions')
    .update({
      social_account_id: account.id,
      postiz_post_id: postizPostId,
      postiz_group_id: postizGroupId,
      postiz_release_id: postizReleaseId,
      postiz_status: postizStatus,
      postiz_last_error: null,
      postiz_published_at:
        input.mode === 'now' ? new Date().toISOString() : null,
    })
    .eq('id', version.id);

  await supabase
    .from('posts')
    .update({
      status: newPostStatus,
      scheduled_at: input.mode === 'schedule' ? input.scheduledAt : null,
      published_at:
        input.mode === 'now' ? new Date().toISOString() : null,
      publish_error: null,
    })
    .eq('id', version.post_id);

  return {
    postizPostId,
    postizGroupId,
    postizStatus,
    newPostStatus,
  };
}
