// src/lib/media/paths.ts
//
// Convenzione path per storage bucket "media":
//   {workspace_id}/{media_id}.{ext}            ← file principale
//   {workspace_id}/{media_id}_thumb.jpg        ← thumbnail
//
// Il bucket usa workspace_id come primo segmento per RLS storage policy
// (vedi `media_workspace_from_path` in migration 004).

const VALID_UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

function assertUuid(value: string, label: string): void {
  if (!VALID_UUID.test(value)) {
    throw new Error(`${label} non è un UUID valido: ${value}`)
  }
}

/** Estensione normalizzata da mime type. Lowercase, niente punto. */
export function extFromMime(mime: string): string {
  const map: Record<string, string> = {
    'image/jpeg':      'jpg',
    'image/png':       'png',
    'image/webp':      'webp',
    'image/gif':       'gif',
    'video/mp4':       'mp4',
    'video/quicktime': 'mov',
    'video/webm':      'webm',
  }
  const ext = map[mime]
  if (!ext) throw new Error(`Mime non supportato: ${mime}`)
  return ext
}

export function buildStoragePath(workspaceId: string, mediaId: string, mime: string): string {
  assertUuid(workspaceId, 'workspaceId')
  assertUuid(mediaId, 'mediaId')
  return `${workspaceId}/${mediaId}.${extFromMime(mime)}`
}

export function buildThumbnailPath(workspaceId: string, mediaId: string): string {
  assertUuid(workspaceId, 'workspaceId')
  assertUuid(mediaId, 'mediaId')
  return `${workspaceId}/${mediaId}_thumb.jpg`
}

/** Path filesystem locale per pipeline (tmp). */
export function buildTempPath(mediaId: string, ext: string): string {
  assertUuid(mediaId, 'mediaId')
  if (!/^[a-z0-9]+$/i.test(ext)) throw new Error(`Estensione non valida: ${ext}`)
  return `/tmp/ideaflow-media-${mediaId}.${ext}`
}

/** Tmp path per file intermedio (es. video compresso) con suffisso identificativo. */
export function buildIntermediateTempPath(mediaId: string, suffix: string, ext: string): string {
  assertUuid(mediaId, 'mediaId')
  if (!/^[a-z0-9_-]+$/i.test(suffix)) throw new Error(`Suffix non valido: ${suffix}`)
  if (!/^[a-z0-9]+$/i.test(ext)) throw new Error(`Estensione non valida: ${ext}`)
  return `/tmp/ideaflow-media-${mediaId}.${suffix}.${ext}`
}

export function buildTempThumbnailPath(mediaId: string): string {
  assertUuid(mediaId, 'mediaId')
  return `/tmp/ideaflow-media-${mediaId}_thumb.jpg`
}
