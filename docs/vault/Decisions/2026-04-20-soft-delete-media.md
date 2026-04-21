---
type: decision
tags: [decision, media, retention]
date: 2026-04-20
status: accepted
---

# Soft delete media + retention

## Decisione
- `media_assets` ha `deleted_at timestamptz null` (soft delete) e `retention_until timestamptz null`
- `post_version_media` FK a `media_assets` con `ON DELETE RESTRICT` (non cancellabile se ancora referenziato)

## Motivazioni
- Cliente o freelancer potrebbe recuperare media "per sbaglio cancellato"
- Permette analytics/audit storici anche dopo cancellazione post
- Cleanup storage può avvenire asincrono (retention job) invece di immediato

## Conseguenze
- Query `listWorkspaceMedia` filtra `.is('deleted_at', null)`
- RLS `media_assets_client_select` filtra `deleted_at is null`
- Cleanup job (retention cron) non ancora implementato — TODO

## Collegati
- [[Migrations/004-media-publishing]]
