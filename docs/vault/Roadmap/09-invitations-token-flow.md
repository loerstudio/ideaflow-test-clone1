---
type: roadmap
priority: alta
effort: "45min"
status: done
tags: [roadmap, auth, security]
created: 2026-04-20
completed: 2026-04-21
---

# Flusso invitations con token

Sostituisce `list_available_clients` (privacy issue: espone tutti i client a tutti i freelancer).

## Stato 2026-04-21 — DONE

- [x] Migration 012 `workspace_invitations` + RPC `preview_invitation` / `accept_invitation`
- [x] Action `createInvitation(workspaceId, email)` → genera token + URL `/register?invite=<token>` (retry on collision, revalidates /clients)
- [x] Action `revokeInvitation`, `acceptInvitationByToken`; `setPendingInvite` / `consumePendingInvite` cookie actions per gestire round-trip email-confirm
- [x] RegisterForm: rileva `?invite=`, lock email+ruolo, passa preview workspace name, auto-accept su session immediata o stash pending cookie
- [x] LoginForm: consume pending invite al primo accesso client
- [x] UI `/clients`: InvitationForm + lista PendingInvitation con Copia / Revoca
- [x] ClientPicker rimosso dalla UI (RPC 007 resta nel DB per compat, non più chiamata)
- [x] `AssignClientForm` mantenuto come fallback explicit-email
- [x] Tests: 15 nuovi (RegisterForm invite flow + InvitationForm), 134/134 passing

## Expire automatico

Il campo `expires_at` default è `now()+7d`. La RPC `preview_invitation` esclude già i token scaduti. La pulizia fisica della riga è opzionale: aggiungere cron Supabase `pg_cron` solo se la tabella diventa grande (improbabile per user base piccola).

## Collegati
- [[Roadmap]]
- [[Features/Auth]]
- [[Architecture/RLS-policies]]
- [[Migrations/012-workspace-invitations]]
- Commit migration + code: forthcoming
