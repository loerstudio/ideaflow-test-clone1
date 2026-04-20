---
type: feature
status: active
tags: [feature, workflow, approval, client]
created: 2026-04-20
---

# Post approval

Ciclo di revisione cliente → freelancer per ogni post prima della pubblicazione.

## Flusso

```
FREELANCER                      CLIENTE
    │                              │
    ├─ crea post (draft)           │
    ├─ attacca media               │
    ├─ compila caption/piattaforma │
    ├─ salva → draft               │
    │                              │
    ├─ clicca "Sottometti"         │
    │  → status: submitted         │
    │  → trigger insert notif      │
    │                              ▼
    │                         🔔 notifica "Nuovo post"
    │                              │
    │                         /client/calendar
    │                         → vede PostApprovalCard
    │                         → espande, vede media + caption
    │                              │
    │                         ┌────┼────┬──────────┐
    │                         ▼    ▼    ▼
    │                     Approva  Mod  Rifiuta
    │                         │    │    │
    │                         │    │    │
    │  ← trigger insert notif ─────┴────┘
    ▼
🔔 "Post approvato" (oppure "Modifiche richieste")
    │
    ├─ /posts/[id] → feedback cliente visibile
    ├─ se approved → "Segna pubblicato" → published
    ├─ se changes_requested → modifica → ri-sottometti (loop)
    └─ se rejected → terminale
```

## Componenti chiave

### Lato cliente
- `src/app/client/calendar/page.tsx` — hub con 3 sezioni: da approvare / in programmazione / pubblicati
- `src/components/client/PostApprovalCard.tsx` — card espandibile con media + caption + tab piattaforme + 3 bottoni action

### Lato freelancer
- `src/app/(freelancer)/posts/[id]/page.tsx` — detail view con feedback cliente + PostActions
- `src/components/posts/PostActions.tsx` — bottoni contestuali (Sottometti, Segna pubblicato, Cancella)
- `src/app/(freelancer)/dashboard/page.tsx` — contatore "In attesa approvazione"

## Server actions

In `src/lib/posts/approval-actions.ts`:
- `approvePost(postId, comment?)` → `status: approved`, upsert `post_approvals`
- `requestChanges(postId, comment)` → `status: changes_requested` (commento obbligatorio)
- `rejectPost(postId, comment?)` → `status: rejected` (terminale)

Cambio status triggera `notify_post_status_change` → insert notifica automatica.

## Collegati
- [[Architecture/Workflow-states]]
- [[Features/Notifications]]
- [[Migrations/010-notifications]]
