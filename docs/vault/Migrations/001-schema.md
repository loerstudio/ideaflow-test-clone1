---
type: migration
status: applied
tags: [migration, foundation]
---

# 001 — Schema base

**File**: `supabase/migrations/001_schema.sql`
**Data**: 2026-04-14

6 tabelle core: `users`, `workspaces`, `workspace_members`, `posts`, `post_versions`, `post_approvals`. Tutte con PK uuid via `gen_random_uuid()`.

Vedi [[Architecture/Data-model]] per ER completo.

Check constraint iniziale `posts.status in ('draft', 'ready', 'published', 'rejected')` → esteso in [[004-media-publishing]].
