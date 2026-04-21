---
type: decision
tags: [decision, orm, supabase]
date: 2026-04-20
status: accepted
---

# SDK Supabase diretto vs Drizzle ORM

## Contesto
Possibilità di usare Drizzle ORM o altro type-safe query builder sopra Postgres. Supabase-js è il client ufficiale.

## Decisione
Usare `@supabase/supabase-js` **direttamente**, senza ORM.

## Motivazioni
- RLS è già isolamento tipizzato — niente bisogno di repository pattern
- Types auto-generati da MCP (`database.types.ts`) coprono tabelle + RPC
- Meno stack da mantenere
- Storage, Auth, Realtime integrati → aggiungere un ORM spezzerebbe il flusso
- Query complesse (join annidati) fatte via `.select('*, post_versions(*, post_version_media(*, media_assets(*)))')`

## Conseguenze
- No migration via codice TS (solo SQL in `supabase/migrations/`)
- Query builder typing meno espressivo di Drizzle ma sufficiente
- Se in futuro servono query avanzate: valutare `.rpc()` + SQL function

## Collegati
- [[Architecture/Stack]]
