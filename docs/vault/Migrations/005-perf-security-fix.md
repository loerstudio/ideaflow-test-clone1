---
type: migration
status: applied
tags: [migration, performance, security, rls]
---

# 005 — Perf & security fix

**File**: `supabase/migrations/005_perf_security_fix.sql`
**Data**: 2026-04-20
**Scope**: fix warning advisor introdotti da [[004-media-publishing]]

## Cambi

### 1. Function search_path lockdown
`media_workspace_from_path()` → aggiunto `set search_path = ''` (prevent hijacking via search_path).

### 2. FK index
- `media_assets.uploaded_by_id` → `create index media_assets_uploaded_by_id_idx`

### 3. Policy rewrite — `(select auth.uid())` pattern
Riscritte 7 policy introdotte in 004 sostituendo `auth.uid()` diretto con subselect, per evitare re-evaluation per riga (pattern Supabase performance):
- `media_assets_freelancer_all`
- `media_assets_client_select`
- `pvm_freelancer_all` + `pvm_client_select`
- `media_jobs_freelancer_select`
- `media_storage_freelancer_all` + `media_storage_client_select`

## Warning rimasti (pre-esistenti, non toccati)
- `handle_new_user` search_path mutable
- Policy file 001-003 con `auth.uid()` non subselect (~16)
- 4 FK non indicizzate (file 001/003)
- `slots_update` + `messages_update_read_at` `with check (true)` — design intenzionale

Refactor completo pre-existing rimandato a migration 011 futura (se serve).
