---
type: feature
status: active
tags: [feature, media, ffmpeg, exiftool, pipeline]
aliases: [Media pipeline, Upload pipeline]
created: 2026-04-20
---

# Media pipeline

## Componenti

1. **Client**: `MediaUploader.tsx` — drag&drop + validazione client-side (mime/size)
2. **API route**: `/api/media/upload` (runtime nodejs, maxDuration 300s) — multipart
3. **Orchestratore**: `src/lib/media/upload.ts::processAndUploadMedia`
4. **Wrapper CLI**: `src/lib/media/pipeline.ts`
5. **Validators**: `src/lib/media/validators.ts`
6. **Paths helpers**: `src/lib/media/paths.ts`

## Pipeline step-by-step

```
┌─────────────────────────────────────────────────────────────┐
│ Client → POST /api/media/upload (multipart)                 │
└───────────────────────────┬─────────────────────────────────┘
                            ▼
          ┌─────────────────────────────┐
          │ 1. auth + workspace check    │
          │ 2. validate mime + size      │
          │ 3. write /tmp/<id>.<ext>     │
          │ 4. exiftool -all=            │ (strip GPS + tutto)
          │ 5. ffprobe → metadata        │ (width, height, duration)
          │ 6. (video > 100MB)           │
          │    ffmpeg compress           │ (H.264 + AAC + 1080p + faststart)
          │ 7. ffmpeg thumbnail          │ (720x720 jpeg q5)
          │ 8. storage upload main       │ (bucket media)
          │ 9. storage upload thumb      │
          │ 10. insert media_assets row  │
          │ 11. cleanup /tmp             │
          └──────────────┬──────────────┘
                         ▼
              { asset: MediaAsset, warnings: [] }
```

## Limiti

- Immagini ≤ 50 MB (jpeg/png/webp/gif)
- Video ≤ 500 MB (mp4/mov/webm)
- Video durata > 90s → warning "not Reels-compatible" ma upload OK
- Bucket cap 500MB enforce DB-side

## Exif stripping

`exiftool -all= -overwrite_original {file}` — rimuove **tutti** i metadati (GPS, autore, data, software, ecc). Flag `exif_stripped=true` in `media_assets`.

## Storage layout

```
media/
  {workspace_id}/
    {media_id}.{ext}         ← file principale
    {media_id}_thumb.jpg     ← thumbnail
```

RLS policy storage.objects usa `media_workspace_from_path(name)` per estrarre il workspace_id dal path.

## Integrazione post

Nel `PostEditor` l'upload è sempre visibile (toggle rimosso per ridurre attrito). Media attaccati al post tramite join `post_version_media` con stesso set per tutte le versioni ([[Decisions/2026-04-20-media-per-post]]).

## Thumbnail render

Client: `MediaThumbnail.tsx` fetcha signed URL (10 min) da `/api/media/signed-url?path=...` e renderizza img tag.

## Limitazione production

Vercel Functions accettano body max 4.5MB (Hobby) o 100MB (Pro). Per file > 100MB in production servirà refactor a **signed upload URL pattern**: client upload diretto a Supabase Storage, server processa async via `media_processing_jobs` queue.

## Pagina test

`/media-test` — UI demo per testare pipeline in isolamento. Mostra tutti i metadata (dimensioni, durata, exif_stripped, processing_status).

## Collegati
- [[Migrations/004-media-publishing]]
- [[Architecture/Data-model]]
