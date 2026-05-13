// src/app/api/posts/[id]/publish/route.ts
//
// POST /api/posts/{postId}/publish
//
//   body: {
//     versionId: string;                 // post_versions.id to publish
//     mode: 'now' | 'schedule' | 'draft';
//     scheduledAt?: string;              // ISO 8601 UTC; required for 'schedule'
//     socialAccountId?: string;          // optional override; default = first
//                                        // enabled channel for the platform
//   }
//
// Publishes a single post_version via Postiz. The {id} path param must
// match the parent post of the version (sanity check).
//
// Auth: Supabase session + freelancer-owns-workspace check via RLS.
//       Posts must already be in `approved` (or `draft` for "now" by owner)
//       state. We do not enforce that gating here — UI gates it — but RLS
//       prevents non-owners from publishing.

import { NextResponse, type NextRequest } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { publishPostVersion, type PublishMode } from '@/lib/postiz/publish';
import { PostizApiError } from '@/lib/postiz/types';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 60;

interface RequestBody {
  versionId?: string;
  mode?: PublishMode;
  scheduledAt?: string;
  socialAccountId?: string;
}

function isValidMode(mode: unknown): mode is PublishMode {
  return mode === 'now' || mode === 'schedule' || mode === 'draft';
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id: postId } = await params;

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  let body: RequestBody;
  try {
    body = (await request.json()) as RequestBody;
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
  }

  if (!body.versionId || typeof body.versionId !== 'string') {
    return NextResponse.json({ error: 'versionId required' }, { status: 400 });
  }
  if (!isValidMode(body.mode)) {
    return NextResponse.json(
      { error: "mode must be 'now', 'schedule', or 'draft'" },
      { status: 400 },
    );
  }
  if (body.mode === 'schedule') {
    if (!body.scheduledAt) {
      return NextResponse.json(
        { error: "scheduledAt required when mode === 'schedule'" },
        { status: 400 },
      );
    }
    const t = Date.parse(body.scheduledAt);
    if (!Number.isFinite(t)) {
      return NextResponse.json(
        { error: 'scheduledAt must be an ISO 8601 timestamp' },
        { status: 400 },
      );
    }
    if (t <= Date.now()) {
      return NextResponse.json(
        { error: 'scheduledAt must be in the future' },
        { status: 400 },
      );
    }
  }

  // Sanity check: version belongs to the post in the URL, and the caller
  // owns the parent workspace. RLS on post_versions already enforces this,
  // but failing fast avoids a Postiz API call (30/h budget).
  const { data: version, error: vErr } = await supabase
    .from('post_versions')
    .select('id, post_id, posts!inner(id, workspace_id)')
    .eq('id', body.versionId)
    .single<{ id: string; post_id: string; posts: { id: string; workspace_id: string } }>();
  if (vErr || !version) {
    return NextResponse.json({ error: 'post_version not found' }, { status: 404 });
  }
  if (version.post_id !== postId) {
    return NextResponse.json(
      { error: 'versionId does not belong to this post' },
      { status: 400 },
    );
  }

  try {
    const result = await publishPostVersion(supabase, {
      postVersionId: body.versionId,
      mode: body.mode,
      scheduledAt: body.scheduledAt,
      socialAccountId: body.socialAccountId,
    });
    console.info('[postiz] publish', {
      postId,
      versionId: body.versionId,
      mode: body.mode,
      userId: user.id,
      result,
    });
    return NextResponse.json({ ok: true, ...result });
  } catch (err) {
    if (err instanceof PostizApiError) {
      console.error('[postiz] publish api error', {
        postId,
        versionId: body.versionId,
        status: err.status,
      });
      return NextResponse.json(
        { ok: false, error: err.message, status: err.status },
        { status: err.isRateLimited ? 429 : 502 },
      );
    }
    const message = err instanceof Error ? err.message : 'Unknown error';
    console.error('[postiz] publish failed', {
      postId,
      versionId: body.versionId,
      message,
    });
    return NextResponse.json({ ok: false, error: message }, { status: 500 });
  }
}
