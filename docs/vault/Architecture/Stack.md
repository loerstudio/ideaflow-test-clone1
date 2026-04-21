---
type: architecture
tags: [architecture, stack, tech]
aliases: [Stack, Tech stack]
---

# Stack tecnologico

## Frontend
- **Next.js 16.2.3** — App Router
  - File convention `proxy.ts` (rinominato da `middleware.ts` in v16)
  - Server Components default, `'use client'` solo quando necessario
- **React 19.2**
- **Tailwind CSS v4** — plugin `@tailwindcss/postcss`, config via `@theme` in `globals.css`
- **TypeScript 5**
- Fonts: **Space Grotesk** (display), **Plus Jakarta Sans** (body), **Geist Mono**
- Icons: **lucide-react**

## Backend / DB
- **Supabase**
  - Auth con email/password, trigger `handle_new_user` per profilo
  - Postgres con **RLS** su tutte le tabelle
  - Storage bucket `media` privato con policy per workspace
  - Realtime subscription su `notifications`
- Server Actions Next.js per mutazioni
- Route handlers Node runtime per operazioni binarie (media upload)

## Media processing
- **ffmpeg 8.1** — ffprobe (metadata), compress H.264, thumbnail
- **exiftool 13.55** — strip GPS/metadata sensibili

## Dev tools
- **Vitest 4** + React Testing Library
- **Supabase CLI 2.90**
- **MCP Supabase** — accesso DB live durante dev da Claude

## Principi
- RLS su tutto: mai leggere/scrivere senza policy coerenti
- Migrations numerate `NNN_name.sql` in `supabase/migrations/`
- Component-first: `src/components/*` riusabili
- Server Actions in `src/lib/<dominio>/actions.ts`, queries in `queries.ts`
- Types domain-level in `src/lib/types.ts`, raw DB types in `src/lib/database.types.ts` (auto-generato)

## Esclusi per scelta
- ❌ Drizzle ORM, TypeORM — si usa direttamente `@supabase/supabase-js` (vedi [[Decisions/2026-04-20-supabase-sdk-vs-drizzle]])
- ❌ Auth.js / Clerk — Supabase Auth è sufficiente ([[Decisions/2026-04-20-stack-supabase]])
- ❌ shadcn-ui — componenti custom minimalisti per pieno controllo design

## Collegati
- [[Architecture/Data-model]]
- [[Architecture/Folder-structure]]
- [[Features/Design-system]]
