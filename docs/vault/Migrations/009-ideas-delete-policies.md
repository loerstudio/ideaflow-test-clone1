---
type: migration
status: applied
tags: [migration, rls, delete]
---

# 009 — ideas delete policies

**File**: `supabase/migrations/009_ideas_delete_policies.sql`
**Data**: 2026-04-20

## Problema
`video_ideas` aveva policy SELECT/INSERT/UPDATE ma **nessuna DELETE**. Quando `deleteIdea` action tentava il delete, RLS bloccava silenziosamente.

## Soluzione
2 policy DELETE:

1. **`ideas_delete_owner_client`** — cliente cancella solo le idee che ha proposto lui:
   ```sql
   using (client_id = (select auth.uid()))
   ```

2. **`ideas_delete_workspace_freelancer`** — freelancer cancella qualsiasi idea nei propri workspace:
   ```sql
   using (
     exists (
       select 1 from public.workspaces w
       where w.id = video_ideas.workspace_id
         and w.freelancer_id = (select auth.uid())
     )
   )
   ```

## Collegati
- Action: `src/lib/ideas/actions.ts::deleteIdea` con pre-check application level + RLS enforcement DB
- UI: `src/components/ideas/IdeaCard.tsx` props `canDelete`
