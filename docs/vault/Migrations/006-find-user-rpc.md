---
type: migration
status: applied
tags: [migration, rpc, security-definer]
---

# 006 — find_user_by_email RPC

**File**: `supabase/migrations/006_find_user_rpc.sql`
**Data**: 2026-04-20

## Problema
Policy `users_own` permetteva `SELECT` solo su `auth.uid() = id`. Risultato: il freelancer NON poteva cercare un cliente per email durante `/clients → AssignClientForm`. La query ritornava zero righe → errore "utente non trovato" anche con email corretta.

## Soluzione
RPC `find_user_by_email(p_email text) RETURNS TABLE(id uuid, role text)` con `SECURITY DEFINER` + `set search_path = ''`.

- Bypassa RLS `users_own`
- Espone solo `id + role`, niente PII (nome, email, etc)
- Grant `authenticated` (revoked `public, anon`)

## Uso
```ts
const { data } = await supabase.rpc('find_user_by_email', { p_email: email })
const targetUser = data?.[0] // { id, role } | undefined
```

Usato in `src/lib/workspace/actions.ts::assignClient`.
