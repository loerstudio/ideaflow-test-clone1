---
type: migration
status: applied
tags: [migration, notifications, realtime, trigger]
---

# 010 — Notifications

**File**: `supabase/migrations/010_notifications.sql`
**Data**: 2026-04-20

## Aggiunte

### Enum `notification_type`
7 varianti: `post_submitted`, `post_approved`, `post_changes_requested`, `post_rejected`, `idea_submitted`, `idea_approved`, `idea_rejected`.

### Tabella `notifications`
- `recipient_id` (FK auth.users, cascade)
- `actor_id` (nullable, FK auth.users, set null on delete)
- `type`, `title`, `body`, `link`, `workspace_id`, `metadata (jsonb)`
- `read_at` timestamptz null
- Index: `(recipient_id, created_at desc)`, partial `(recipient_id, read_at) where read_at is null`

### RLS (3 policy self)
- SELECT own, UPDATE own (mark read), DELETE own

### Trigger SECURITY DEFINER

**`notify_post_status_change`** — after insert/update of `status` on `posts`:
- `submitted` → notifica cliente (primo workspace_member)
- `approved` / `changes_requested` / `rejected` → notifica freelancer
- Link: `/posts/<id>` (admin) o `/client/calendar` (client)

**`notify_idea_event`** — after insert or update of `status` on `video_ideas`:
- INSERT → notifica freelancer (`idea_submitted`)
- UPDATE status → notifica cliente (`idea_approved` / `idea_rejected`)

## Realtime
Tabella aggiunta a publication `supabase_realtime`:
```sql
alter publication supabase_realtime add table public.notifications;
```

## UI
- Bell icon con badge count: `components/notifications/NotificationBell.tsx`
- Subscription live via `supabase.channel().on('postgres_changes', ...)` filter `recipient_id=eq.<userId>`
- Mark single / all as read: `lib/notifications/actions.ts`

## Collegati
- [[Features/Notifications]]
