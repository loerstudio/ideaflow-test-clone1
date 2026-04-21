---
type: migration
status: applied
tags: [migration, feature, collab]
---

# 003 — Collaborazione

**File**: `supabase/migrations/003_collab.sql`
**Data**: 2026-04-15

3 tabelle nuove:
- `messages` — chat workspace (realtime)
- `video_ideas` — proposte da cliente (con `idea_status` enum)
- `appointment_slots` — slot meeting (con `slot_status` enum)

RLS: tutti i membri workspace leggono; insert limitato al ruolo appropriato.

Per DELETE su `video_ideas` vedi [[009-ideas-delete-policies]] (aggiunto dopo).

Vedi [[Features/Ideas-chat-appointments]].
