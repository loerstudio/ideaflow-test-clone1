---
type: decision
tags: [decision, rls, security]
date: 2026-04-20
status: accepted
---

# Isolamento dati: RLS vs application-level

## Contesto
Isolare multi-tenant (freelancer vs cliente). Opzioni:
- RLS DB-side (policy per tabella)
- Filtro `where userId = ...` in ogni query app-level
- Repository pattern con contesto utente

## Decisione
**RLS DB-side** come guardiano primario + check applicativi dove serve errori user-friendly.

## Motivazioni
- Difesa in profondità: anche una query bug non leaker dati
- Supabase Auth integra nativamente `auth.uid()`
- Riduce cognitive load (dimentichi filtri → RLS ti salva)
- Policy sono versionate in migrations

## Trade-off
- Debug più difficile (zero rows con policy restrittive → "perché?")
- Performance: `auth.uid()` re-eval per riga se non subselect ([[Migrations/005-perf-security-fix]])
- Alcune query cross-user richiedono RPC SECURITY DEFINER ([[Migrations/006-find-user-rpc]])

## Conseguenze
- Creata policy granulare `users_freelancer_read_members` ([[Migrations/008-users-freelancer-read-members]]) invece di allargare `users_own`
- RPC per lookup inter-utente ([[006-find-user-rpc]], [[007-list-available-clients]])
- Advisor Supabase integrato in workflow dev per scoprire warning

## Collegati
- [[Architecture/RLS-policies]]
