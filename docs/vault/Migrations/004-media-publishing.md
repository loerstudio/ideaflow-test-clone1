---
type: migration
status: applied
tags: [migration, media, storage, workflow]
aliases: [Migration 004, Media publishing]
---

# 004 — Media publishing

**File**: `supabase/migrations/004_media_publishing.sql`
**Data**: 2026-04-20
**Scope**: schema media + workflow esteso post + storage bucket

## Aggiunte

### Enum nuovi
- `media_kind`: image | video
- `media_proc_status`: pending | processing | ready | failed
- `media_job_type`: compress | thumbnail | exif_strip | probe
- `media_job_status`: pending | running | done | failed

### Tabelle
- `media_assets` — file metadata completo (soft delete, retention, processing status)
- `post_version_media` — join N-N con sort_order
- `media_processing_jobs` — queue async (non usata attivamente, preparata)

### Estensione `posts`
- Nuovi stati: `submitted`, `changes_requested`, `approved`, `scheduled`, `failed` ([[Architecture/Workflow-states]])
- Colonne: `submitted_at`, `approved_at`, `published_at`, `publish_error`
- `UPDATE posts SET status='submitted' WHERE status='ready'` (migrazione dati legacy)

### Storage
- Bucket `media` privato, cap 500MB, whitelist mime
- Funzione helper `media_workspace_from_path(p text) RETURNS uuid`
- Policy RLS storage.objects:
  - freelancer owner workspace → ALL
  - workspace member (client) → SELECT

## Decisioni collegate
- [[Decisions/2026-04-20-media-per-post]] — media a livello post (stesso set per tutte piattaforme)
- [[Decisions/2026-04-20-soft-delete-media]] — soft delete invece di hard

## Warning generati (risolti in 005)
- search_path mutable su `media_workspace_from_path`
- Policy `auth.uid()` non subselect
- FK `media_assets.uploaded_by_id` senza index

Fix in [[005-perf-security-fix]].

## Test
Pipeline upload: [[Features/Media-pipeline]]
