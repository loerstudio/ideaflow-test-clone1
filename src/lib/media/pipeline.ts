// src/lib/media/pipeline.ts
//
// Pipeline media: probe → exif strip → (compress) → thumbnail.
// Wrapper su CLI ffmpeg/ffprobe/exiftool. Solo Node runtime (child_process).

import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import { stat } from 'node:fs/promises'

const exec = promisify(execFile)

const FFPROBE_TIMEOUT_MS = 30_000
const FFMPEG_TIMEOUT_MS  = 5 * 60_000      // 5 min per compress
const EXIFTOOL_TIMEOUT_MS = 30_000

/**
 * Bytes oltre cui ricomprimere video. < soglia → upload as-is.
 * Default 30 MB per stare sotto il **global project limit Supabase Storage**
 * (50 MB free tier). Se hai alzato il limit project-side puoi salire a 100 MB.
 */
export const VIDEO_COMPRESS_THRESHOLD_BYTES = 30 * 1024 * 1024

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

/**
 * Compressione video → H.264 + AAC, max 1080p, faststart per streaming.
 * Restituisce path file output (sostituisce input). Se input < soglia, no-op.
 */
export async function compressVideoIfNeeded(inPath: string, outPath: string): Promise<{ compressed: boolean; finalPath: string }> {
  const { size } = await stat(inPath)
  if (size < VIDEO_COMPRESS_THRESHOLD_BYTES) {
    return { compressed: false, finalPath: inPath }
  }

  await exec(
    'ffmpeg',
    [
      '-y',                                  // overwrite
      '-i', inPath,
      '-c:v', 'libx264',
      '-preset', 'medium',
      '-crf', '23',
      '-vf', "scale='min(1920,iw)':-2",      // max 1920 di lato lungo, mantieni AR, height even
      '-c:a', 'aac',
      '-b:a', '128k',
      '-movflags', '+faststart',
      outPath,
    ],
    { timeout: FFMPEG_TIMEOUT_MS, maxBuffer: 4 * 1024 * 1024 },
  )

  return { compressed: true, finalPath: outPath }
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
