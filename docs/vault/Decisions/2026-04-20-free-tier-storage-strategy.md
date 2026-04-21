---
type: decision
tags: [decision, storage, free-tier, media]
date: 2026-04-20
status: accepted
---

# Strategy free tier Supabase Storage

## Contesto

Supabase Storage free tier ha **50 MB hard cap globale** per file (non modificabile senza upgrade Pro 25€/mese). User non vuole upgrade.

`file_size_limit` settato sul bucket (500 MB) è ignorato — prevale il global project limit.

## Opzioni

- **A) Upgrade Pro** — 25€/mese, alza limit a 5 GB. Rifiutato.
- **B) Comprimere SEMPRE i video** lato server con strategia adattiva, target output < 45 MB
- **C) Storage alternativo** (Vercel Blob, R2, S3) — outside scope MVP, futuro

## Decisione

**B**. Pipeline rivista per garantire output sempre < 45 MB.

## Implementazione

### Validators (`src/lib/types.ts` + `src/lib/media/validators.ts`)
- Image cap: **30 MB** input (compress poco efficace su immagini già compresse)
- Video cap: **200 MB** input (compress molto efficace)
- Files oltre cap: rifiutati a monte client + server

### Pipeline video adattiva (`src/lib/media/pipeline.ts::compressVideoIfNeeded`)
3 pass progressivi:

| Pass | CRF | Max scale | Audio bitrate |
|---|---|---|---|
| 1 | 24 | 1080p | 96 kbps AAC |
| 2 | 28 | 720p | 96 kbps AAC |
| 3 | 32 | 480p | 96 kbps AAC |

Dopo ogni pass: check size. Se `≤ TARGET_MAX_BYTES` (45 MB) → accetta. Altrimenti next pass (più aggressivo).

Se anche pass 3 supera target → throw `MediaPipelineError('compress', ...)` con messaggio chiaro all'utente di ridurre durata o pre-comprimere.

### Pipeline immagine (`compressImageIfNeeded`)
Solo se input > 45 MB → re-encode con scale max 2048 + qualità ~75%. Singolo pass.

### Safety check post-pipeline
Sezione 5b in `upload.ts`: dopo compress, verifica size effettiva. Throw `size_check` se ancora > target.

## Conseguenze

- Tutti i video vengono ricompressi (anche piccoli) → +tempo upload, -qualità minima
- Video lunghi/complessi possono essere rifiutati con errore chiaro
- Output garantito ≤ 45 MB → nessun fallimento upload Storage
- UX uploader aggiornato con limiti reali

## Migration path → Pro

Quando si upgraderà a Pro:
1. Cambiare `TARGET_MAX_BYTES` in `pipeline.ts` a `45 * 1024 * 1024 * 100` (4.5 GB realistic)
2. Cambiare `IMAGE_MAX_BYTES` / `VIDEO_MAX_BYTES` in `types.ts` a valori più larghi
3. (Opz.) Reintrodurre `VIDEO_COMPRESS_THRESHOLD_BYTES > 0` per saltare compress su video piccoli
4. Update copy uploader

## Collegati
- [[Features/Media-pipeline]]
- [[Operations/Troubleshooting]]
- [[Migrations/004-media-publishing]]
