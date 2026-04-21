---
type: architecture
tags: [architecture, rls, security, supabase]
aliases: [RLS, Row Level Security, Policies]
---

# RLS policies

Tutte le tabelle hanno RLS **attiva**. Ogni scrittura/lettura filtra implicitamente per utente autenticato.

## Pattern generali

### Isolamento freelancer ↔ cliente
- **Freelancer** vede/gestisce dati dei propri workspace (`workspaces.freelancer_id = auth.uid()`)
- **Cliente** vede solo workspace a cui è assegnato (`workspace_members.client_id = auth.uid()`)
- Post/versions/approvals/messages: RLS joina su `workspace_members`

### Ottimizzazione `(select auth.uid())`
Usare `(select auth.uid())` invece di `auth.uid()` nelle policy evita re-evaluation per riga (performance pattern Supabase).

Vedi [[Migrations/005-perf-security-fix]] per fix su policy introdotte in 004.

## Policy per tabella (riassunto)

| Tabella | SELECT | INSERT | UPDATE | DELETE |
|---|---|---|---|---|
| `users` | self + freelancer→propri client (008) | system (trigger) | self | — |
| `workspaces` | freelancer own + client member | freelancer self | freelancer self | freelancer self |
| `workspace_members` | both roles | freelancer | freelancer | freelancer |
| `posts` | freelancer own + client member | freelancer | freelancer | freelancer |
| `post_versions` | come `posts` | come `posts` | come `posts` | come `posts` |
| `post_approvals` | freelancer read + client self | client self | client self | — |
| `messages` | workspace members | sender_id=self | read_at only | — |
| `video_ideas` | workspace members | client self | freelancer | owner client OR freelancer ws (009) |
| `appointment_slots` | workspace members | member | member | — |
| `media_assets` | freelancer all + client select | freelancer | freelancer | freelancer |
| `post_version_media` | come `post_versions` | freelancer | freelancer | freelancer |
| `media_processing_jobs` | freelancer read | service_role | — | — |
| `notifications` | recipient self | trigger SECURITY DEFINER | recipient self | recipient self |
| `storage.objects` (bucket media) | workspace member | freelancer | freelancer | freelancer |

## Pattern SECURITY DEFINER

Per operazioni che richiedono bypass RLS (lookup cross-user), si usano **RPC function** `SECURITY DEFINER` con `set search_path = ''`:

- [[Migrations/006-find-user-rpc]] — `find_user_by_email` per lookup email al momento dell'associazione workspace
- [[Migrations/007-list-available-clients]] — lista client non ancora associati
- Trigger `handle_new_user`, `notify_post_status_change`, `notify_idea_event` — insert cross-user

## Linting via advisor Supabase

- `get_advisors(security)` → segnala policy `with check (true)`, function search_path mutable, leaked password protection
- `get_advisors(performance)` → auth_rls_initplan, unindexed FK, multiple permissive policies

Warning residui noti (pre-esistenti, non bloccanti):
- `handle_new_user` search_path mutable (policy Supabase standard)
- `appointment_slots.slots_update` + `messages.messages_update_read_at` → `with check (true)` (design intenzionale: aggiornano solo `read_at` o `status`)
- 4 FK pre-existing non indicizzate (workspace_members, messages.sender, video_ideas.client, appointment_slots.proposed_by) — impatto trascurabile

## Collegati
- [[Architecture/Data-model]]
- [[Features/Auth]]
- [[Decisions/2026-04-20-rls-vs-application-level]]
