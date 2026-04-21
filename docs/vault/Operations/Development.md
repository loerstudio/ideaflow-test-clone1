---
type: operation
tags: [operations, dev, setup]
---

# Development

## Prerequisiti

```bash
# Node 20+, ffmpeg, exiftool, supabase CLI
brew install ffmpeg exiftool supabase/tap/supabase
```

## Setup progetto

```bash
cd /Users/trilligianni/ideaflow
npm install
cp .env.example .env.local   # se non esiste
```

`.env.local` contiene:
```
NEXT_PUBLIC_SUPABASE_URL=https://omopmpyqgnfhjrggxsgg.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=<publishable_key>
```

## Avvio dev

```bash
npm run dev
# http://localhost:3000
```

## MCP Supabase (per dev con Claude)

Configurazione in `.mcp.json`:
```json
{
  "mcpServers": {
    "supabase": {
      "type": "http",
      "url": "https://mcp.supabase.com/mcp?project_ref=omopmpyqgnfhjrggxsgg"
    }
  }
}
```

Auth: Claude Code → `/mcp` → select supabase → Authenticate (OAuth browser).

Tool disponibili:
- `list_tables`, `list_migrations`, `list_extensions`
- `apply_migration`, `execute_sql`
- `get_advisors` (security/performance)
- `generate_typescript_types`
- `get_logs`
- Branching: `list_branches`, `create_branch`, `merge_branch` (richiede piano Pro)

## Workflow migration

1. Scrivi `supabase/migrations/NNN_nome.sql`
2. Applica via MCP: `apply_migration({ name: 'nome', query: '...' })` (registra anche in `schema_migrations`)
3. Rigenera types: `generate_typescript_types()` → copia in `src/lib/database.types.ts`
4. Aggiorna domain types in `src/lib/types.ts` se serve
5. Advisors check: `get_advisors(security)` + `get_advisors(performance)` → fix warnings miei
6. Aggiorna documentazione: crea `docs/vault/Migrations/NNN-nome.md` + aggiorna `Migrations/_Index.md`
7. Typecheck + test: `npx tsc --noEmit && npx vitest run`
8. Commit

## Script utili

```bash
# typecheck app code (ignore test globals pre-esistenti)
npx tsc --noEmit 2>&1 | grep -v "test/" | grep -v "Cannot find name"

# test full
npx vitest run

# test watch
npx vitest

# lint
npm run lint
```

## Health check inizio sessione

```bash
cd /Users/trilligianni/ideaflow
git status                     # tree clean atteso
git log --oneline -5
npx tsc --noEmit 2>&1 | grep -v "test/" | grep -v "Cannot find name" | head -5
npx vitest run | tail -3
```

Se test rotti / typecheck rosso → fix prima di nuovo lavoro.

### CLI tools check

```bash
which ffmpeg && ffmpeg -version | head -1    # 8.1
which exiftool && exiftool -ver              # 13.55
which supabase && supabase --version         # 2.90
node --version                               # v20+
```

Se mancano: `brew install ffmpeg exiftool supabase/tap/supabase`.

## Troubleshooting MCP

- Se `/mcp` non mostra supabase: riavvia Claude Code (legge `.mcp.json` a startup)
- Errore "Project reference missing" su `list_branches` → piano free, branching non disponibile

## Collegati
- [[Operations/Testing]]
- [[Operations/Troubleshooting]]
