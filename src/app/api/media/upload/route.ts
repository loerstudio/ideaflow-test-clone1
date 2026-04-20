// src/app/api/media/upload/route.ts
//
// POST multipart upload media. Node runtime obbligatorio (child_process per ffmpeg/exiftool).
//
// LIMITE PRODUZIONE: Vercel Functions accettano fino a ~4.5 MB (Hobby) o 100 MB (Pro)
// di request body. Per file più grandi serve refactor a "signed upload URL" pattern:
// client uploads diretto a Supabase Storage, server processa async via job worker.
// Per MVP locale e file < 100MB questa route va bene.

import { NextResponse, type NextRequest } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { processAndUploadMedia, MediaPipelineError } from '@/lib/media/upload'
import { MediaValidationError } from '@/lib/media/validators'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'
export const maxDuration = 300 // 5 min, allineato al timeout ffmpeg

export async function POST(request: NextRequest) {
  // Auth
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  // Parse multipart
  let formData: FormData
  try {
    formData = await request.formData()
  } catch (err) {
    return NextResponse.json(
      { error: 'Body multipart non valido', detail: (err as Error).message },
      { status: 400 },
    )
  }

  const file = formData.get('file')
  const workspaceId = formData.get('workspace_id')

  if (!(file instanceof Blob)) {
    return NextResponse.json({ error: 'Campo "file" mancante o non valido' }, { status: 400 })
  }
  if (typeof workspaceId !== 'string' || workspaceId.length === 0) {
    return NextResponse.json({ error: 'Campo "workspace_id" mancante' }, { status: 400 })
  }

  // Verifica appartenenza workspace (RLS lo farebbe ma errore migliore lato app)
  const { data: ws } = await supabase
    .from('workspaces')
    .select('id')
    .eq('id', workspaceId)
    .eq('freelancer_id', user.id)
    .maybeSingle()
  if (!ws) {
    return NextResponse.json({ error: 'Workspace non trovato o non autorizzato' }, { status: 403 })
  }

  const mimeType = file.type || 'application/octet-stream'
  const fileName = (file as File).name || 'upload'

  try {
    const result = await processAndUploadMedia({
      workspaceId,
      uploaderUserId: user.id,
      file,
      mimeType,
      fileName,
    })

    return NextResponse.json({
      asset: result.asset,
      warnings: result.warnings,
    })
  } catch (err) {
    if (err instanceof MediaValidationError) {
      return NextResponse.json({ error: err.message, code: err.code }, { status: 400 })
    }
    if (err instanceof MediaPipelineError) {
      console.error('[/api/media/upload] pipeline error', err)
      return NextResponse.json(
        { error: err.message, step: err.step },
        { status: 500 },
      )
    }
    console.error('[/api/media/upload] unknown error', err)
    return NextResponse.json({ error: 'Errore interno' }, { status: 500 })
  }
}
