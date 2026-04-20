// src/lib/media/upload.ts
//
// Orchestratore upload: chiamato dall'API route /api/media/upload.
// Esegue pipeline completa e ritorna MediaAsset.

import { randomUUID } from 'node:crypto'
import { writeFile, readFile, unlink, stat } from 'node:fs/promises'

import { createClient } from '@/lib/supabase/server'
import type { MediaAsset } from '@/lib/types'
import {
  buildStoragePath,
  buildThumbnailPath,
  buildTempPath,
  buildIntermediateTempPath,
  buildTempThumbnailPath,
  extFromMime,
} from './paths'
import {
  detectKind,
  validateMime,
  validateSize,
  reelsDurationWarning,
  MediaValidationError,
} from './validators'
import {
  probeMedia,
  stripExif,
  compressVideoIfNeeded,
  compressImageIfNeeded,
  generateThumbnail,
  TARGET_MAX_BYTES,
} from './pipeline'

export interface UploadResult {
  asset: MediaAsset
  warnings: string[]
}

/** Errore non-validation (storage, db, ffmpeg). */
export class MediaPipelineError extends Error {
  step: string
  constructor(step: string, message: string, cause?: unknown) {
    super(`[${step}] ${message}`)
    this.name = 'MediaPipelineError'
    this.step = step
    if (cause) (this as unknown as { cause?: unknown }).cause = cause
  }
}

/**
 * Pipeline upload completa.
 *  1. validate mime + size
 *  2. write tmp
 *  3. exif strip
 *  4. probe
 *  5. compress video (condizionale)
 *  6. thumbnail
 *  7. upload main + thumb a storage
 *  8. insert media_assets
 *  9. cleanup
 */
export async function processAndUploadMedia(input: {
  workspaceId: string
  uploaderUserId: string
  file: Blob
  mimeType: string
  fileName: string
}): Promise<UploadResult> {
  const { workspaceId, uploaderUserId, file, mimeType, fileName } = input
  const warnings: string[] = []

  // 1. validate
  validateMime(mimeType)
  const kind = detectKind(mimeType)
  const initialSize = file.size
  validateSize(initialSize, kind)

  // 2. write tmp
  const mediaId = randomUUID()
  const ext = extFromMime(mimeType)
  let mainTmp = buildTempPath(mediaId, ext)
  const thumbTmp = buildTempTumbPathWrap(mediaId)

  const cleanup: string[] = []
  cleanup.push(mainTmp, thumbTmp)

  try {
    const buffer = Buffer.from(await file.arrayBuffer())
    await writeFile(mainTmp, buffer)

    // 3. exif strip (per immagini e video con metadata)
    let exifStripped = false
    try {
      await stripExif(mainTmp)
      exifStripped = true
    } catch (err) {
      warnings.push(`ExifTool fallito: ${(err as Error).message}. Upload prosegue senza strip.`)
    }

    // 4. probe
    let probe: Awaited<ReturnType<typeof probeMedia>>
    try {
      probe = await probeMedia(mainTmp)
    } catch (err) {
      throw new MediaPipelineError('probe', `ffprobe fallito: ${(err as Error).message}`, err)
    }

    if (kind === 'video' && probe.durationSeconds == null) {
      throw new MediaPipelineError('probe', 'Video senza durata estraibile')
    }

    // soft warning Reels
    const reelsWarn = reelsDurationWarning(probe.durationSeconds)
    if (reelsWarn) warnings.push(reelsWarn)

    // 5. compress (video sempre, immagine solo se > target).
    //    Su free tier Supabase Storage: cap 50 MB. Output garantito < 45 MB.
    if (kind === 'video') {
      const compressedTmp = buildIntermediateTempPath(mediaId, 'compressed', ext)
      cleanup.push(compressedTmp)
      try {
        const result = await compressVideoIfNeeded(mainTmp, compressedTmp)
        if (result.compressed) {
          mainTmp = result.finalPath
          if (result.attempts > 1) {
            warnings.push(`Video ricompresso in ${result.attempts} passaggi per stare sotto ${(TARGET_MAX_BYTES / 1024 / 1024).toFixed(0)} MB. Qualità potrebbe risultare ridotta.`)
          }
        }
      } catch (err) {
        // Errore compress per video = blocco fatale (file resterà non uploadabile)
        throw new MediaPipelineError('compress', (err as Error).message, err)
      }
    } else if (kind === 'image') {
      const compressedTmp = buildIntermediateTempPath(mediaId, 'compressed', ext)
      cleanup.push(compressedTmp)
      try {
        const result = await compressImageIfNeeded(mainTmp, compressedTmp)
        if (result.compressed) {
          mainTmp = result.finalPath
          warnings.push(`Immagine ricompressa per stare sotto ${(TARGET_MAX_BYTES / 1024 / 1024).toFixed(0)} MB.`)
        }
      } catch (err) {
        warnings.push(`Compressione immagine fallita: ${(err as Error).message}. Upload originale.`)
      }
    }

    // 5b. Safety check: anche dopo compress il file deve stare sotto target
    const sizeAfterCompress = (await stat(mainTmp)).size
    if (sizeAfterCompress > TARGET_MAX_BYTES) {
      const sizeMb = (sizeAfterCompress / 1024 / 1024).toFixed(1)
      const capMb  = (TARGET_MAX_BYTES / 1024 / 1024).toFixed(0)
      throw new MediaPipelineError(
        'size_check',
        `File ${sizeMb} MB supera il limite ${capMb} MB di Supabase Storage free tier. Riduci dimensioni a monte.`,
      )
    }

    // 6. thumbnail
    try {
      await generateThumbnail(mainTmp, thumbTmp, { kind, durationSeconds: probe.durationSeconds })
    } catch (err) {
      throw new MediaPipelineError('thumbnail', `ffmpeg thumbnail fallito: ${(err as Error).message}`, err)
    }

    // 7. upload a storage
    const storagePath     = buildStoragePath(workspaceId, mediaId, mimeType)
    const thumbnailPath   = buildThumbnailPath(workspaceId, mediaId)
    const finalSize       = (await stat(mainTmp)).size

    const supabase = await createClient()

    const mainBytes  = await readFile(mainTmp)
    const thumbBytes = await readFile(thumbTmp)

    const { error: mainErr } = await supabase.storage
      .from('media')
      .upload(storagePath, mainBytes, {
        contentType: mimeType,
        upsert: false,
      })
    if (mainErr) {
      throw new MediaPipelineError('storage_main', mainErr.message, mainErr)
    }

    const { error: thumbErr } = await supabase.storage
      .from('media')
      .upload(thumbnailPath, thumbBytes, {
        contentType: 'image/jpeg',
        upsert: false,
      })
    if (thumbErr) {
      // best-effort: rimuovi main per evitare orfani
      await supabase.storage.from('media').remove([storagePath])
      throw new MediaPipelineError('storage_thumb', thumbErr.message, thumbErr)
    }

    // 8. insert media_assets
    const { data: inserted, error: insertErr } = await supabase
      .from('media_assets')
      .insert({
        id: mediaId,
        workspace_id: workspaceId,
        uploaded_by_id: uploaderUserId,
        kind,
        mime_type: mimeType,
        storage_path: storagePath,
        thumbnail_path: thumbnailPath,
        file_size_bytes: finalSize,
        width: probe.width,
        height: probe.height,
        duration_seconds: probe.durationSeconds,
        exif_stripped: exifStripped,
        processing_status: 'ready',
      })
      .select('*')
      .single()

    if (insertErr || !inserted) {
      // rollback storage
      await supabase.storage.from('media').remove([storagePath, thumbnailPath])
      throw new MediaPipelineError('db_insert', insertErr?.message ?? 'Insert media_assets fallito', insertErr)
    }

    void fileName // reserved per logging futuro
    return { asset: inserted as MediaAsset, warnings }
  } catch (err) {
    if (err instanceof MediaValidationError || err instanceof MediaPipelineError) throw err
    throw new MediaPipelineError('unknown', (err as Error).message ?? 'errore sconosciuto', err)
  } finally {
    // 9. cleanup tmp (best-effort)
    await Promise.all(
      cleanup.map((p) => unlink(p).catch(() => undefined)),
    )
  }
}

function buildTempTumbPathWrap(mediaId: string): string {
  return buildTempThumbnailPath(mediaId)
}
