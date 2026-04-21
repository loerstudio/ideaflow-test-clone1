---
type: migration
status: applied
tags: [migration, auth, invitations, security, privacy]
date: 2026-04-21
---

# 012 — Workspace invitations

**File**: `supabase/migrations/012_workspace_invitations.sql`
**Commit**: forthcoming this session

## Scopo

Sostituire il privacy leak di `list_available_clients` (vedi [[007-list-available-clients]]), che esponeva l'elenco completo dei client registrati a qualunque freelancer. Ora il freelancer genera un invito per una specifica email; solo chi si registra con quella email consuma il token e si auto-associa al workspace. Nessun altro dato utente condiviso.

## Tabella

`public.workspace_invitations`:
- `id uuid pk`
- `token text unique` — opaque URL-safe (256-bit entropy), usato in `/register?invite=<token>`
- `email text` — email target, case-insensitive match al momento dell'accettazione
- `workspace_id uuid fk workspaces`
- `invited_by_id uuid fk auth.users` — freelancer creatore
- `expires_at timestamptz default now()+7d`
- `used_at timestamptz null` — null = consumabile
- `used_by_id uuid null fk auth.users`
- `created_at timestamptz`

## Indici

- `workspace_invitations_workspace_idx (workspace_id, used_at)` — usato dalla lista pending per workspace.
- `workspace_invitations_email_idx (lower(email)) where used_at is null` — partial, supporta check duplicati.

## RLS

RLS enabled. Policy `authenticated` only:
- `invitations_owner_select` — SELECT: solo freelancer proprietario del workspace.
- `invitations_owner_insert` — INSERT: `invited_by_id = auth.uid()` AND freelancer owner.
- `invitations_owner_delete` — DELETE: freelancer owner.

Niente UPDATE policy: il solo update supportato è il flip `used_at` fatto dalla RPC security definer.

## RPC

### `preview_invitation(p_token text)`
- `security definer stable`
- Callable da `anon` + `authenticated` (preview pre-login per `/register?invite=...`).
- Nasconde token scaduti. Restituisce `workspace_id, workspace_name, email, expires_at, used`.
- Non espone `invited_by_id`, nessun dato user.

### `accept_invitation(p_token text)`
- `security definer plpgsql`
- Callable solo `authenticated`.
- Valida: caller=`client` role, token esistente+non scaduto+non usato, email matcha caller email (case-insensitive).
- Side-effects idempotenti: insert `workspace_members` ON CONFLICT DO NOTHING, UPDATE `used_at=now(), used_by_id=caller`.
- Returns `workspace_id` on success.
- Errori strutturati: `AUTH_REQUIRED`, `NOT_A_CLIENT`, `INVITATION_INVALID_OR_EXPIRED`, `EMAIL_MISMATCH`.

## Flusso applicativo

1. Freelancer su `/clients` → `InvitationForm` → `createInvitation(workspaceId, email)` action → INSERT row, return `{ token, url: "${origin}/register?invite=${token}" }`.
2. UI mostra il link con bottone **Copia**. Freelancer lo manda al cliente (fuori banda: email, WhatsApp, etc.).
3. Cliente apre il link → `/register?invite=<token>` → page chiama `previewInvitation(token)` server-side → prefill+lock email, force role=client, mostra nome workspace.
4. Cliente registra:
   - **Email confirm OFF**: session immediata → `RegisterForm` chiama `acceptInvitationByToken(token)` → redirect `/client/calendar`.
   - **Email confirm ON** (attuale): session null → `setPendingInvite(token)` salva cookie httpOnly → panel "Controlla email". Alla conferma email + primo login, `LoginForm` legge cookie via `consumePendingInvite()` → chiama `acceptInvitationByToken` → redirect.
5. `/clients` mostra lista pending invitations per workspace, ciascuna con Copy link + Revoke.

## Deprecazione `list_available_clients`

RPC 007 rimane nel DB per backward compat (nessun drop) ma **non è più chiamata** dall'app. Cleanup in futuro con migration drop.

## Rollback

```sql
drop function if exists public.accept_invitation(text);
drop function if exists public.preview_invitation(text);
drop table if exists public.workspace_invitations;
```

## Collegati
- [[Migrations/_Index]]
- [[Features/Auth]]
- [[Decisions/2026-04-20-client-picker-vs-invitations]] — decisione originale di posticipare
- ADR superseded de-facto: picker A → invito B
