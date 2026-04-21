---
type: migration
status: applied
tags: [migration, rpc, ui]
---

# 007 — list_available_clients RPC

**File**: `supabase/migrations/007_list_available_clients.sql`
**Data**: 2026-04-20

## Scopo
UX miglioramento: invece di digitare email a mano, il freelancer vede una lista di client registrati NON ancora associati al workspace e clicca "Aggiungi".

## RPC
```sql
list_available_clients(p_workspace_id uuid)
  RETURNS TABLE(id uuid, email text, created_at timestamptz)
  SECURITY DEFINER
```

Filtro: `role = 'client'` AND `NOT EXISTS in workspace_members(workspace_id, client_id)`.

## Trade-off privacy
Espone email di TUTTI i client registrati ai freelancer. Accettabile per MVP (user base piccola). Mitigazione futura: sistema invitations con token dedicato.

## UI consumer
`src/components/workspace/ClientPicker.tsx` + `src/app/(freelancer)/clients/page.tsx`.
