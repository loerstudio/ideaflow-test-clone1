---
type: index
tags: [migration, index, database]
aliases: [Migrations, Migrations index]
---

# Migrations — elenco cronologico

Tutte in `supabase/migrations/NNN_name.sql`. Applicate via `mcp__supabase__apply_migration` (MCP). Registrate in `supabase_migrations.schema_migrations`.

| # | File | Data applicazione | Descrizione |
|---|---|---|---|
| 001 | `001_schema.sql` | 2026-04-14 | Schema base: users, workspaces, posts, post_versions, post_approvals ([[001-schema]]) |
| 002 | `002_rls.sql` | 2026-04-14 | RLS policies freelancer/client split ([[002-rls]]) |
| 003 | `003_collab.sql` | 2026-04-15 | Collab: messages, video_ideas, appointment_slots ([[003-collab]]) |
| 004 | `004_media_publishing.sql` | 2026-04-20 | Media assets + workflow esteso post + bucket storage ([[004-media-publishing]]) |
| 005 | `005_perf_security_fix.sql` | 2026-04-20 | Fix warning advisor (search_path, auth.uid() subselect, FK index) ([[005-perf-security-fix]]) |
| 006 | `006_find_user_rpc.sql` | 2026-04-20 | RPC `find_user_by_email` ([[006-find-user-rpc]]) |
| 007 | `007_list_available_clients.sql` | 2026-04-20 | RPC `list_available_clients` ([[007-list-available-clients]]) |
| 008 | `008_users_freelancer_read_members.sql` | 2026-04-20 | Policy: freelancer legge propri client ([[008-users-freelancer-read-members]]) |
| 009 | `009_ideas_delete_policies.sql` | 2026-04-20 | Policy DELETE ideas (owner + freelancer) ([[009-ideas-delete-policies]]) |
| 010 | `010_notifications.sql` | 2026-04-20 | Tabella notifications + 2 trigger automatici ([[010-notifications]]) |
| 011 | `011_ideas_deadline.sql` | 2026-04-21 | Optional deadline date on `video_ideas` so ideas appear on the calendar ([[011-ideas-deadline]]) |
| 012 | `012_workspace_invitations.sql` | 2026-04-21 | Invitation-token flow: `workspace_invitations` table + `preview_invitation` / `accept_invitation` RPC. Replaces `list_available_clients` privacy leak ([[012-workspace-invitations]]) |
| 013 | `013_client_review_post.sql` | 2026-04-21 | SECURITY DEFINER RPC `client_review_post` che centralizza la review cliente (approvals + posts.status). Fix silent-no-op quando client faceva UPDATE su posts senza RLS ([[013-client-review-post]]) |

## Policy-changes e RPC riassunto

- RPC registrate:
  - `find_user_by_email(p_email text)` → id, role
  - `list_available_clients(p_workspace_id uuid)` → id, email, created_at (⚠️ deprecated dal 012, no longer used dalla UI)
  - `media_workspace_from_path(p text)` → uuid (helper)
  - `preview_invitation(p_token text)` → workspace_id, workspace_name, email, expires_at, used (pubblica, safe pre-login)
  - `accept_invitation(p_token text)` → workspace_id (autenticata, valida email+role, idempotent su membership)

- Trigger automatici:
  - `on_auth_user_created` (auth.users → public.users)
  - `notify_post_status_change` (posts.status → notifications)
  - `notify_idea_event` (video_ideas → notifications)

## Verifica live

```ts
// via MCP
mcp__supabase__list_migrations()
mcp__supabase__get_advisors({ type: 'security' })
mcp__supabase__get_advisors({ type: 'performance' })
```

## Come rigenerare types TypeScript

```ts
mcp__supabase__generate_typescript_types()
// copia output → src/lib/database.types.ts (NO EDIT BY HAND)
```

O via CLI:
```bash
supabase gen types typescript --project-id omopmpyqgnfhjrggxsgg > src/lib/database.types.ts
```
