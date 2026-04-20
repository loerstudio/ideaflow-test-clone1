// src/lib/media/pipeline.ts
//
// Pipeline media: probe → exif strip → (compress) → thumbnail.
// Wrapper su CLI ffmpeg/ffprobe/exiftool. Solo Node runtime (child_process).
//
// CONFIG FREE TIER:
//   Supabase Storage cap globale 50 MB per file.
//   → Comprimiamo SEMPRE i video (nessuna soglia).
//   → Output target < 45 MB con margine sicurezza.
//   → Retry più aggressivo se primo pass supera target.

import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import { stat } from 'node:fs/promises'

const exec = promisify(execFile)

const FFPROBE_TIMEOUT_MS = 30_000
const FFMPEG_TIMEOUT_MS  = 5 * 60_000      // 5 min per compress
const EXIFTOOL_TIMEOUT_MS = 30_000

/** Bytes target massimo dopo compress (sotto 50 MB Supabase free tier cap, con margine). */
export const TARGET_MAX_BYTES = 45 * 1024 * 1024

/** Soglia oltre cui video viene COMPRESSO (sempre 0 = sempre comprimi su free tier). */
export const VIDEO_COMPRESS_THRESHOLD_BYTES = 0

export interface ProbeResult {
  width: number | null
  height: number | null
  durationSeconds: number | null
}

/** Estrae width/height/duration via ffprobe. Null se non disponibile. */
export async function probeMedia(filePath: string): Promise<ProbeResult> {
  const { stdout } = await exec(
    'ffprobe',
    [
      '-v', 'quiet',
      '-print_format', 'json',
      '-show_format',
      '-show_streams',
      filePath,
    ],
    { timeout: FFPROBE_TIMEOUT_MS, maxBuffer: 4 * 1024 * 1024 },
  )

  const json = JSON.parse(stdout) as {
    streams?: Array<{
      codec_type?: string
      width?: number
      height?: number
      duration?: string
    }>
    format?: { duration?: string }
  }

  const videoStream = json.streams?.find((s) => s.codec_type === 'video')

  const width  = videoStream?.width  ?? null
  const height = videoStream?.height ?? null

  const durationStr = json.format?.duration ?? videoStream?.duration ?? null
  const durationSeconds = durationStr != null ? Number.parseFloat(durationStr) : null

  return {
    width,
    height,
    durationSeconds: Number.isFinite(durationSeconds) ? durationSeconds : null,
  }
}

/** Strippa TUTTI i metadati (incluso GPS, autore, data scatto, sw camera). Overwrite in-place. */
export async function stripExif(filePath: string): Promise<void> {
  await exec(
    'exiftool',
    ['-all=', '-overwrite_original', filePath],
    { timeout: EXIFTOOL_TIMEOUT_MS, maxBuffer: 1 * 1024 * 1024 },
  )
}

/** Esegue ffmpeg con preset specifico. Throw on failure. */
async function runFfmpeg(inPath: string, outPath: string, opts: { crf: number; maxSize: number }): Promise<void> {
  await exec(
    'ffmpeg',
    [
      '-y',
      '-i', inPath,
      '-c:v', 'libx264',
      '-preset', 'medium',
      '-crf', String(opts.crf),
      '-vf', `scale='min(${opts.maxSize},iw)':'-2'`,
      '-c:a', 'aac',
      '-b:a', '96k',
      '-movflags', '+faststart',
      outPath,
    ],
    { timeout: FFMPEG_TIMEOUT_MS, maxBuffer: 4 * 1024 * 1024 },
  )
}

/**
 * Compressione video adattiva. Strategia free-tier:
 *   1. Pass 1: H.264 CRF 24, max 1080p, AAC 96k, faststart
 *   2. Se output > TARGET_MAX_BYTES → Pass 2: CRF 28, max 720p
 *   3. Se ancora > TARGET_MAX_BYTES → Pass 3: CRF 32, max 480p
 *   4. Se ancora troppo → throw error chiaro
 *
 * Restituisce { compressed, finalPath, attempts }.
 */
export async function compressVideoIfNeeded(
  inPath: string,
  outPath: string,
): Promise<{ compressed: boolean; finalPath: string; attempts: number }> {
  const initial = await stat(inPath)

  // Se già abbastanza piccolo + non si vuole forzare → no-op
  if (VIDEO_COMPRESS_THRESHOLD_BYTES > 0 && initial.size < VIDEO_COMPRESS_THRESHOLD_BYTES) {
    return { compressed: false, finalPath: inPath, attempts: 0 }
  }

  const passes: Array<{ crf: number; maxSize: number; label: string }> = [
    { crf: 24, maxSize: 1920, label: '1080p CRF24' },
    { crf: 28, maxSize: 1280, label: '720p CRF28' },
    { crf: 32, maxSize: 854,  label: '480p CRF32' },
  ]

  let attempts = 0
  let lastSize = initial.size
  for (const pass of passes) {
    attempts++
    await runFfmpeg(inPath, outPath, { crf: pass.crf, maxSize: pass.maxSize })
    const out = await stat(outPath)
    lastSize = out.size

    if (out.size <= TARGET_MAX_BYTES) {
      // Successo: output sotto target
      return { compressed: true, finalPath: outPath, attempts }
    }

    // Output ancora troppo grande → prossimo preset più aggressivo
    // Per i pass successivi, ricomprimiamo dall'OUTPUT precedente per evitare
    // di ripartire ogni volta dall'originale enorme. Ma per qualità: parto sempre
    // da inPath. Trade-off: parto da inPath per qualità migliore.
  }

  const sizeMb = (lastSize / 1024 / 1024).toFixed(1)
  throw new Error(
    `Video troppo grande anche dopo compressione 480p CRF32 (${sizeMb} MB > ${(TARGET_MAX_BYTES / 1024 / 1024).toFixed(0)} MB). ` +
    `Riduci la durata o usa un editor per pre-comprimere.`,
  )
}

/**
 * Genera thumbnail jpeg 80% qualità, max 720x720, mantenendo aspect ratio.
 * Per video: estrae frame al secondo 1 (se durata >= 1s, altrimenti 0).
 */
export async function generateThumbnail(
  inPath: string,
  outPath: string,
  opts: { kind: 'image' | 'video'; durationSeconds: number | null },
): Promise<void> {
  const args: string[] = ['-y']

  if (opts.kind === 'video') {
    const seekSec = opts.durationSeconds != null && opts.durationSeconds >= 1 ? '1' : '0'
    args.push('-ss', seekSec, '-i', inPath, '-frames:v', '1')
  } else {
    args.push('-i', inPath)
  }

  args.push(
    '-vf', "scale='min(720,iw)':'min(720,ih)':force_original_aspect_ratio=decrease",
    '-q:v', '5',                             // ~80% qualità jpeg
    outPath,
  )

  await exec('ffmpeg', args, {
    timeout: FFMPEG_TIMEOUT_MS,
    maxBuffer: 4 * 1024 * 1024,
  })
}

/**
 * Comprime un'immagine se troppo grande per il cap free tier.
 * Re-encode JPEG/PNG con scale max 2048 e qualità ridotta.
 */
export async function compressImageIfNeeded(
  inPath: string,
  outPath: string,
): Promise<{ compressed: boolean; finalPath: string }> {
  const initial = await stat(inPath)
  if (initial.size <= TARGET_MAX_BYTES) {
    return { compressed: false, finalPath: inPath }
  }

  await exec(
    'ffmpeg',
    [
      '-y',
      '-i', inPath,
      '-vf', "scale='min(2048,iw)':'-2'",
      '-q:v', '6',                       // jpeg qualità ~75%
      outPath,
    ],
    { timeout: FFMPEG_TIMEOUT_MS, maxBuffer: 4 * 1024 * 1024 },
  )

  return { compressed: true, finalPath: outPath }
}
