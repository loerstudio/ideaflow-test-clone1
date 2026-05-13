// src/app/api/postiz/integrations/route.ts
//
// GET /api/postiz/integrations — lista account social connessi a Postiz.
// Test endpoint per verificare che POSTIZ_API_KEY funzioni end-to-end via Next.js.
// Auth: richiede sessione Supabase valida (no chiamate anonime).

import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { listIntegrations } from '@/lib/postiz/client';
import { PostizApiError } from '@/lib/postiz/types';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const integrations = await listIntegrations();
    console.info('[postiz] integrations.list', { userId: user.id, count: integrations.length });
    return NextResponse.json({ ok: true, integrations });
  } catch (err) {
    if (err instanceof PostizApiError) {
      // NEVER log err.body verbatim — Postiz error responses sometimes echo
      // the supplied Authorization header (raw API key). Log status only.
      console.error('[postiz] api error', { userId: user.id, status: err.status });
      return NextResponse.json(
        { ok: false, error: err.message, status: err.status },
        { status: err.isRateLimited ? 429 : 502 },
      );
    }
    const message = err instanceof Error ? err.message : 'Unknown error';
    console.error('[postiz] integrations.list failed', { userId: user.id, message });
    return NextResponse.json({ ok: false, error: message }, { status: 500 });
  }
}
