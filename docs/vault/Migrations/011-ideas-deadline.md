---
type: migration
status: applied
tags: [migration, ideas, calendar]
date: 2026-04-21
---

# 011 — Ideas deadline

**File**: `supabase/migrations/011_ideas_deadline.sql`

## Scopo

Aggiunge `deadline date null` a `video_ideas` per permettere alle idee di apparire sul calendario. Abilita la visualizzazione unified di post + appuntamenti + idee (Sprint 1 calendar).

## Tabelle / colonne

- `video_ideas`:
  - +`deadline date null` — opzionale. Le idee con `deadline = null` restano solo in backlog.

## Indici

- `video_ideas_deadline_idx (workspace_id, deadline) where deadline is not null` — partial index, usato dalla query mensile del calendario.

## Policy

Invariate. Le RLS esistenti su `video_ideas` già restringono per workspace membership.

## Rollback

```sql
drop index if exists public.video_ideas_deadline_idx;
alter table public.video_ideas drop column if exists deadline;
```

## Collegati
- [[Migrations/_Index]]
- [[Features/Ideas-chat-appointments]]
- Spec: `docs/superpowers/specs/2026-04-21-calendar-sprint-1-design.md`
