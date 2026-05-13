// src/app/api/postiz/sync/route.ts
//
// POST /api/postiz/sync
//   body: { workspaceId?: string }   (defaults to active workspace)
//
// Pulls /integrations from Postiz and reconciles into social_account.
// Auth: Supabase session required + caller must be the freelancer of the
// target workspace (enforced by RLS on social_account).
//
// Hits the Postiz 30 req/h budget by exactly 1 call (just /integrations).

import { NextResponse, type NextRequest } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { getActiveWorkspaceId } from '@/lib/workspace/cookies';
import { syncIntegrations } from '@/lib/postiz/sync';
import { PostizApiError } from '@/lib/postiz/types';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 30;

interface RequestBody {
  workspaceId?: string;
}

export async function POST(request: NextRequest) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  let body: RequestBody = {};
  try {
    body = (await request.json()) as RequestBody;
  } catch {
    // Empty body is fine — fall back to active workspace.
  }

  const workspaceId = body.workspaceId ?? (await getActiveWorkspaceId());
  if (!workspaceId) {
    return NextResponse.json(
      { error: 'No workspace selected. Pass workspaceId or set the active workspace cookie.' },
      { status: 400 },
    );
  }

  // Defense-in-depth: confirm the caller owns this workspace before doing
  // an external API call. RLS would block the write anyway, but failing
  // fast saves a Postiz API call (we only have 30/h).
  const { data: ws, error: wsErr } = await supabase
    .from('workspaces')
    .select('id')
    .eq('id', workspaceId)
    .eq('freelancer_id', user.id)
    .maybeSingle();
  if (wsErr || !ws) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  try {
    const result = await syncIntegrations(supabase, workspaceId);
    console.info('[postiz] sync', { workspaceId, userId: user.id, ...result });
    return NextResponse.json({ ok: true, ...result });
  } catch (err) {
    if (err instanceof PostizApiError) {
      console.error('[postiz] sync api error', {
        workspaceId,
        userId: user.id,
        status: err.status,
      });
      return NextResponse.json(
        { ok: false, error: err.message, status: err.status },
        { status: err.isRateLimited ? 429 : 502 },
      );
    }
    const message = err instanceof Error ? err.message : 'Unknown error';
    console.error('[postiz] sync failed', { workspaceId, userId: user.id, message });
    return NextResponse.json({ ok: false, error: message }, { status: 500 });
  }
}
