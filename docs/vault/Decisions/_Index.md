---
type: index
tags: [decision, adr, index]
aliases: [Decisions, ADRs]
---

# Architectural Decision Records (ADR)

Scelte tecniche documentate. Ogni nota spiega contesto, opzioni considerate, scelta finale, conseguenze.

## Elenco

- [[2026-04-20-stack-supabase]] — stack: Supabase (confermato) vs Neon+Clerk
- [[2026-04-20-supabase-sdk-vs-drizzle]] — supabase-js diretto vs Drizzle ORM
- [[2026-04-20-rls-vs-application-level]] — isolamento dati via RLS
- [[2026-04-20-media-per-post]] — media a livello post (non per piattaforma)
- [[2026-04-20-soft-delete-media]] — soft delete invece di hard
- [[2026-04-20-role-from-metadata]] — role in raw_user_meta_data (vs insert manuale)
- [[2026-04-20-design-vibe-premium]] — vibe A premium/editorial con palette preservata
- [[2026-04-20-client-picker-vs-invitations]] — lista client visibile vs flusso invito con token
- [[2026-04-20-proxy-skip-server-actions]] — proxy skip POST con next-action header
- [[2026-04-20-free-tier-storage-strategy]] — compressione adattiva per Supabase free tier 50 MB cap
- [[2026-04-21-palette-viola-nero-canonica]] — palette canonica: viola/nero (non Terra di Siena). Supersede CLAUDE.md globale per IdeaFlow.
