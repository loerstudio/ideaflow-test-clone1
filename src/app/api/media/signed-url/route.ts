// src/app/api/media/signed-url/route.ts
//
// GET /api/media/signed-url?path={storage_path}
// Ritorna URL firmata 10 min per render thumbnail/preview lato client.
// Auth implicita via cookie sessione + RLS storage policy.

import { NextResponse, type NextRequest } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function GET(request: NextRequest) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const path = request.nextUrl.searchParams.get('path')
  if (!path) return NextResponse.json({ error: 'Param "path" mancante' }, { status: 400 })

  const { data, error } = await supabase.storage.from('media').createSignedUrl(path, 600)
  if (error || !data) {
    return NextResponse.json({ error: error?.message ?? 'Signed URL non generata' }, { status: 404 })
  }
  return NextResponse.json({ url: data.signedUrl })
}
