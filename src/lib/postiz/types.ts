/**
 * Postiz Public API v1 — type definitions
 * Docs: https://docs.postiz.com/public-api/introduction
 */

export type PostizPlatform =
  | 'instagram-standalone'
  | 'instagram'
  | 'tiktok'
  | 'linkedin'
  | 'x'
  | 'facebook'
  | 'youtube'
  | 'threads'
  | 'pinterest'
  | 'reddit'
  | 'mastodon'
  | 'bluesky'
  | 'telegram'
  | 'discord'
  | 'slack'
  | (string & {}); // allow forward-compat with new platforms

/** GET /public/v1/integrations response item */
export interface PostizIntegration {
  id: string;
  name: string;
  identifier: PostizPlatform;
  picture: string | null;
  disabled: boolean;
  profile: string | null;
}

/**
 * POST /upload (multipart) or POST /upload-from-url (JSON) response.
 * `path` is the absolute file URL hosted on Postiz storage.
 */
export interface PostizUploadResult {
  id: string;
  name: string;
  path: string;
  organizationId?: string;
  createdAt?: string;
  updatedAt?: string;
}

export type PostizPostType = 'now' | 'schedule' | 'draft';

/** Per-platform settings — extend per provider doc. __type matches the integration identifier. */
export interface PostizPostSettings {
  __type: PostizPlatform;
  [key: string]: unknown;
}

/** Instagram standalone settings (post_type defaults to 'post' for feed posts) */
export interface PostizInstagramStandaloneSettings extends PostizPostSettings {
  __type: 'instagram-standalone';
  post_type: 'post' | 'story' | 'reel';
  is_trial_reel?: boolean;
  graduation_strategy?: string;
  collaborators?: string[];
}

/**
 * Media reference inside a post's `image` array.
 * Postiz requires BOTH `id` (from upload response) and `path` (returned URL).
 */
export interface PostizPostMedia {
  id: string;
  path: string;
}

export interface PostizPostValue {
  content: string;
  /** Optional — only set when updating an existing post value */
  id?: string;
  image?: PostizPostMedia[];
}

export interface PostizPostInput {
  integration: { id: string };
  value: PostizPostValue[];
  /** Optional grouping identifier across multi-platform posts */
  group?: string;
  settings: PostizPostSettings;
}

/**
 * POST /posts body — `shortLink` and `tags` are required by the Postiz schema.
 * `date` is required when type !== 'draft'.
 */
export interface PostizCreatePostBody {
  type: PostizPostType;
  /** ISO 8601 UTC, e.g. "2026-12-14T10:00:00.000Z". Required unless type === 'draft'. */
  date: string;
  shortLink: boolean;
  tags: string[];
  posts: PostizPostInput[];
}

/**
 * Postiz returns a MediaFile-like object on upload + create.
 * Field set varies; keep open-ended.
 */
export interface PostizCreatePostResult {
  id?: string;
  postId?: string;
  group?: string;
  releaseId?: string;
  [key: string]: unknown;
}

export class PostizApiError extends Error {
  constructor(
    public status: number,
    public body: string,
    message?: string,
  ) {
    super(message ?? `Postiz API ${status}: ${body.slice(0, 200)}`);
    this.name = 'PostizApiError';
  }

  /** True when Postiz refused the call due to the 30 req/h limit. */
  get isRateLimited(): boolean {
    return this.status === 429;
  }
}
