/**
 * Postiz API client — server-only.
 *
 * Auth: raw `Authorization: <api-key>` header (NO `Bearer` prefix).
 * Rate limit: 30 req/h across all endpoints — batch posts in single call.
 * Docs: https://docs.postiz.com/public-api/introduction
 */

import 'server-only';
import {
  PostizApiError,
  type PostizCreatePostBody,
  type PostizCreatePostResult,
  type PostizIntegration,
  type PostizUploadResult,
} from './types';

/** Default per-request timeout. Postiz can stall on slow uploads or 3rd-party
 * social provider hand-offs — never let a Vercel function block on it. */
const POSTIZ_REQUEST_TIMEOUT_MS = 15_000;

/**
 * Module-level memoized config — resolved once per server runtime instead
 * of re-reading process.env on every call.
 */
let cachedConfig: { apiKey: string; baseUrl: string } | null = null;

function getConfig() {
  if (cachedConfig) return cachedConfig;
  const apiKey = process.env.POSTIZ_API_KEY;
  const baseUrl =
    process.env.POSTIZ_BASE_URL ?? 'https://api.postiz.com/public/v1';
  if (!apiKey) {
    throw new Error(
      'POSTIZ_API_KEY missing from env. Add to .env.local and restart dev server.',
    );
  }
  cachedConfig = { apiKey, baseUrl };
  return cachedConfig;
}

/** Parse Retry-After header (seconds or HTTP-date) into milliseconds.
 * Falls back to a conservative 60s if the header is absent/malformed. */
function parseRetryAfterMs(header: string | null): number {
  if (!header) return 60_000;
  const asInt = Number(header);
  if (Number.isFinite(asInt) && asInt >= 0) return asInt * 1000;
  const asDate = Date.parse(header);
  if (Number.isFinite(asDate)) return Math.max(0, asDate - Date.now());
  return 60_000;
}

async function postizFetch(path: string, init: RequestInit = {}) {
  const { apiKey, baseUrl } = getConfig();
  const headers = new Headers(init.headers);
  headers.set('Authorization', apiKey);
  if (!headers.has('Accept')) headers.set('Accept', 'application/json');

  // Compose the caller's signal (if any) with our timeout via AbortSignal.any
  const signal = init.signal
    ? AbortSignal.any([init.signal, AbortSignal.timeout(POSTIZ_REQUEST_TIMEOUT_MS)])
    : AbortSignal.timeout(POSTIZ_REQUEST_TIMEOUT_MS);

  let res: Response;
  try {
    res = await fetch(`${baseUrl}${path}`, {
      ...init,
      headers,
      signal,
      // Postiz is a third-party API — opt out of Next caching to avoid stale lists
      cache: 'no-store',
    });
  } catch (err) {
    // AbortError (timeout) or network failure — surface as PostizApiError 0
    const message = err instanceof Error ? err.message : String(err);
    throw new PostizApiError(0, message, `Postiz network error: ${message}`);
  }

  if (!res.ok) {
    const body = await res.text().catch(() => '');
    if (res.status === 429) {
      const retryAfterMs = parseRetryAfterMs(res.headers.get('Retry-After'));
      throw new PostizApiError(
        429,
        body,
        `Postiz rate limit hit (30 req/h). Retry after ~${Math.round(retryAfterMs / 1000)}s.`,
      );
    }
    throw new PostizApiError(res.status, body);
  }
  return res;
}

/** GET /public/v1/integrations — list connected social accounts */
export async function listIntegrations(): Promise<PostizIntegration[]> {
  const res = await postizFetch('/integrations');
  return (await res.json()) as PostizIntegration[];
}

/**
 * POST /upload — upload media file via multipart form data.
 * Use when you have the file bytes in memory.
 */
export async function uploadMedia(file: Blob, filename: string): Promise<PostizUploadResult> {
  const form = new FormData();
  form.append('file', file, filename);
  const res = await postizFetch('/upload', {
    method: 'POST',
    body: form,
  });
  return (await res.json()) as PostizUploadResult;
}

/**
 * POST /upload-from-url — Postiz fetches the file from a public URL.
 * Preferred for Supabase Storage assets: avoids re-uploading bytes through
 * our server. Returns the same MediaFile shape as /upload.
 *
 * NOTE: the URL must be publicly reachable from Postiz infrastructure.
 * For private buckets, generate a signed URL with a reasonable TTL first.
 */
export async function uploadFromUrl(url: string): Promise<PostizUploadResult> {
  const res = await postizFetch('/upload-from-url', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ url }),
  });
  return (await res.json()) as PostizUploadResult;
}

/**
 * POST /public/v1/posts — create or schedule one or more posts.
 * Batch multiple posts in a single call to conserve rate limit.
 */
export async function createPosts(
  body: PostizCreatePostBody,
): Promise<PostizCreatePostResult> {
  const res = await postizFetch('/posts', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  return (await res.json()) as PostizCreatePostResult;
}
