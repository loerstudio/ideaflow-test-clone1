---
type: decision
tags: [decision, stack, supabase]
date: 2026-04-20
status: accepted
---

# Stack: confermato Supabase

## Contesto
Il CLAUDE.md globale dell'utente (scritto 2026-04-20) suggeriva di usare **Neon + Clerk + Drizzle** per motivi di vincoli free tier Supabase (2 progetti/account). Il codice esistente era già su Supabase con schema applicato, dati reali (users, workspaces, posts), RLS configurate, trigger, storage bucket.

## Opzioni
- **A) Migrare a Neon + Clerk + Drizzle** — coerenza con CLAUDE.md globale, perdita ~2 settimane lavoro, ricostruzione schema/auth/storage
- **B) Restare Supabase** — coerenza con codice reale, CLAUDE.md globale divergente ma non applicabile retroattivamente
- **C) Dual-stack temporaneo** — troppo oneroso

## Decisione
**B**. Il codice è la fonte di verità. CLAUDE.md globale non si applica a progetto già avviato.

## Conseguenze
- Tutti i piani/spec precedenti (`docs/superpowers/`) validi
- MCP Supabase installato per dev flow
- Nessun costo migrazione
- Rischio vincoli free tier: accettabile per ora (un solo progetto attivo)

## Collegati
- [[Architecture/Stack]]
