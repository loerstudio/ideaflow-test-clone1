---
type: migration
status: applied
tags: [migration, rls]
---

# 008 — users_freelancer_read_members policy

**File**: `supabase/migrations/008_users_freelancer_read_members.sql`
**Data**: 2026-04-20

## Problema
Dopo l'associazione cliente → workspace, `getWorkspaceMembers` tentava `SELECT * FROM users WHERE id IN (...)` ma veniva bloccato da RLS `users_own` (auth.uid() = id). Risultato: il freelancer non vedeva il nome/email del proprio cliente in `/clients`.

## Soluzione
Nuova policy granulare:
```sql
create policy "users_freelancer_read_members" on public.users
  for select to authenticated
  using (
    exists (
      select 1 from public.workspace_members wm
      join public.workspaces w on w.id = wm.workspace_id
      where wm.client_id = users.id
        and w.freelancer_id = (select auth.uid())
    )
  )
```

Permette al freelancer di leggere profili utente **solo** se sono client in almeno uno dei suoi workspace. Zero privacy leak: niente freelancer può leggere client non collegati a sé.
