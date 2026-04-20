// src/lib/media/validators.ts
//
// Validazione input upload. Stesso check sia client che server (defense-in-depth).

import { MEDIA_LIMITS, type MediaKind } from '@/lib/types'

export class MediaValidationError extends Error {
  code: string
  constructor(code: string, message: string) {
    super(message)
    this.code = code
    this.name = 'MediaValidationError'
  }
}

export function detectKind(mime: string): MediaKind {
  if (MEDIA_LIMITS.ALLOWED_IMAGE_MIMES.includes(mime as never)) return 'image'
  if (MEDIA_LIMITS.ALLOWED_VIDEO_MIMES.includes(mime as never)) return 'video'
  throw new MediaValidationError('UNSUPPORTED_MIME', `Mime non supportato: ${mime}`)
}

export function validateMime(mime: string): void {
  detectKind(mime) // throws if not supported
}

export function validateSize(sizeBytes: number, kind: MediaKind): void {
  if (sizeBytes <= 0) {
    throw new MediaValidationError('EMPTY_FILE', 'File vuoto')
  }
  const max = kind === 'image' ? MEDIA_LIMITS.IMAGE_MAX_BYTES : MEDIA_LIMITS.VIDEO_MAX_BYTES
  if (sizeBytes > max) {
    const mb = Math.round(max / (1024 * 1024))
    throw new MediaValidationError(
      'FILE_TOO_LARGE',
      `File troppo grande: ${formatMb(sizeBytes)} (max ${mb} MB per ${kind === 'image' ? 'immagine' : 'video'})`
    )
  }
  if (sizeBytes > MEDIA_LIMITS.MAX_FILE_BYTES) {
    throw new MediaValidationError('FILE_OVER_BUCKET_LIMIT', 'File supera il limite del bucket storage')
  }
}

/** Soft warning per Reels. NON throws — restituisce stringa null se OK. */
export function reelsDurationWarning(durationSeconds: number | null): string | null {
  if (durationSeconds == null) return null
  if (durationSeconds > MEDIA_LIMITS.REELS_MAX_SECONDS) {
    return `Durata ${durationSeconds.toFixed(1)}s supera il limite Reels/Shorts/TikTok di ${MEDIA_LIMITS.REELS_MAX_SECONDS}s. Funziona su feed/post ma non come Reel.`
  }
  return null
}

function formatMb(bytes: number): string {
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}
