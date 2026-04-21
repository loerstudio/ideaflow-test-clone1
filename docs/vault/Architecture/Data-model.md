---
type: architecture
tags: [architecture, database, data-model]
aliases: [Data model, Schema, ER]
---

# Data model

## Tabelle (schema `public`)

### Core (migrations 001-003)
- `users` — profilo locale (specchio `auth.users`), `role: freelancer | client`
- `workspaces` — appartiene a un freelancer
- `workspace_members` — N-N: clients associati a workspace
- `posts` — contenuto con lifecycle stato (vedi [[Architecture/Workflow-states]])
- `post_versions` — variante per piattaforma (caption + hashtags)
- `post_approvals` — risposta cliente al post (approvato/rifiutato + commento)
- `messages` — chat workspace
- `video_ideas` — proposte cliente
- `appointment_slots` — meeting proposti

### Media (migration 004)
- `media_assets` — file con metadata (kind, mime, dimensions, duration, exif_stripped, retention_until, deleted_at)
- `post_version_media` — join N-N `post_versions` ↔ `media_assets` con `sort_order`
- `media_processing_jobs` — queue (non ancora usata, preparata per async worker)

### Notifiche (migration 010)
- `notifications` — recipient/actor/type/title/body/link + realtime

## Relazioni chiave

```
auth.users ──1:1── public.users ──1:N── workspaces
                         │                │
                         │                ├──1:N── posts ──1:N── post_versions ──1:N── post_version_media
                         │                │                                │
                         │                │                                └──1:N── post_approvals
                         │                │
                         │                ├──1:N── messages
                         │                ├──1:N── video_ideas
                         │                └──1:N── appointment_slots
                         │
                         └──1:N── workspace_members (client_id → users.id)
```

## Enum

- `idea_status`: `pending | approved | rejected`
- `slot_status`: `proposed | confirmed | cancelled`
- `media_kind`: `image | video`
- `media_proc_status`: `pending | processing | ready | failed`
- `media_job_type`: `compress | thumbnail | exif_strip | probe`
- `media_job_status`: `pending | running | done | failed`
- `notification_type`: 7 varianti (post_* + idea_*)

## Post status (check constraint, non enum per legacy — vedi [[Architecture/Workflow-states]])

`draft | submitted | changes_requested | approved | rejected | scheduled | published | failed`

## Storage bucket `media`
- Privato, signed URL required
- Cap 500 MB per file, whitelist mime jpg/png/webp/gif/mp4/mov/webm
- Convenzione path: `{workspace_id}/{media_id}.{ext}`, thumbnail: `{workspace_id}/{media_id}_thumb.jpg`
- RLS via funzione helper `media_workspace_from_path()`

## RPC functions

- `find_user_by_email(p_email)` — [[Migrations/006-find-user-rpc]]
- `list_available_clients(p_workspace_id)` — [[Migrations/007-list-available-clients]]
- `media_workspace_from_path(p)` — helper RLS storage

## Trigger automatici

- `on_auth_user_created` → crea riga `public.users` con ruolo da metadata
- `notify_post_status_change` → inserisce in `notifications` su transizione stato post
- `notify_idea_event` → notifica insert/update su idee

## Collegati
- [[Architecture/RLS-policies]]
- [[Architecture/Workflow-states]]
- [[Migrations/_Index]]
