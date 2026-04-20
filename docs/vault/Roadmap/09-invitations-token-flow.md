---
type: roadmap
priority: bassa
effort: "45min"
status: todo
tags: [roadmap, auth, security]
created: 2026-04-20
---

# Flusso invitations con token

Sostituisce `list_available_clients` (privacy issue: espone tutti i client a tutti i freelancer).

## Checklist

- [ ] Migration `011_invitations.sql`: tabella `invitations(token, email, workspace_id, expires_at, used_at)`
- [ ] Action `createInvitation(workspaceId, email)` → genera token + URL `/register?invite=<token>`
- [ ] RegisterForm: rileva `?invite=` → leggi invitation → auto-join workspace dopo signup
- [ ] UI in `/clients`: "Invita cliente" + bottone "Copia link"
- [ ] Cleanup: cron expire dopo 7 giorni

## Collegati
- [[Roadmap]]
- [[Features/Auth]]
- [[Architecture/RLS-policies]]
