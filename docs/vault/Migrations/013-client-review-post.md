---
type: migration
status: applied
tags: [migration, auth, rls, approvals, bugfix]
date: 2026-04-21
---

# 013 — Client review post RPC (bugfix)

**File**: `supabase/migrations/013_client_review_post.sql`

## Scopo

Fix del bug segnalato dall'utente: cliente premeva "Approva" su una proposta, l'UI mostrava "Post approvato" per un istante ma la decisione **non veniva salvata**.

## Causa

L'action `approvePost` (+ sibling `requestChanges`, `rejectPost`) faceva due scritture:

1. `upsert` su `post_approvals` → successo (RLS del client permette la propria riga).
2. `update` su `posts` → **matchava 0 righe ma restituiva `error=null, data=[]`** perché l'unica policy UPDATE su `posts` è `posts_freelancer_all`: nessuna UPDATE per `role=client`.

Risultato: approval registrato ma `posts.status` invariato → dopo `router.refresh()` il post sembrava ancora pendente, il badge tornava "submitted", UI si "resettava".

## Fix: RPC unica SECURITY DEFINER

`public.client_review_post(p_post_id uuid, p_decision text, p_comment text default null)`:

- Autorizzazione in funzione (non via RLS):
  - `AUTH_REQUIRED` se `auth.uid()` nullo
  - `NOT_A_CLIENT` se `users.role != 'client'`
  - `POST_NOT_FOUND` / `POST_NOT_REVIEWABLE` / `NOT_WORKSPACE_MEMBER`
  - `INVALID_DECISION`, `COMMENT_REQUIRED` (solo per `changes`)
- Mapping decisione:
  - `approve` → `posts.status='approved'` + `approved_at=now()`, `post_approvals.status='approved'`
  - `changes` → `posts.status='changes_requested'`, `post_approvals.status='rejected'` + commento obbligatorio
  - `reject` → `posts.status='rejected'` (terminale), `post_approvals.status='rejected'` + commento opzionale
- Idempotente su `post_approvals` via `on conflict (post_id, client_id) do update`.
- Non espande RLS lato cliente: non aggiungiamo una policy UPDATE permissiva su `posts`, che sarebbe un'attack surface più ampia.

## Rollback

```sql
drop function if exists public.client_review_post(uuid, text, text);
```

E revert `src/lib/posts/approval-actions.ts` al doppio-write precedente (ma tornerebbe il bug).

## Collegati
- [[Migrations/_Index]]
- [[Features/Posts]]
- Commit: forthcoming this session
