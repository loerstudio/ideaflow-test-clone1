---
type: architecture
tags: [architecture, workflow, state-machine]
aliases: [Post workflow, Post states]
---

# Workflow stati post

## Stati (8)

| Stato | Significato | Terminale? |
|---|---|---|
| `draft` | Freelancer sta lavorando | No |
| `submitted` | Freelancer ha sottomesso al cliente per review | No |
| `changes_requested` | Cliente ha chiesto modifiche | No |
| `approved` | Cliente ha approvato | No |
| `rejected` | Cliente ha rifiutato (terminale) | Sì |
| `scheduled` | Approvato + data pianificata | No |
| `published` | Pubblicato (terminale) | Sì |
| `failed` | Errore pubblicazione | No (retry) |

## Transizioni valide

```
draft ──► submitted
submitted ──► approved | changes_requested | rejected
changes_requested ──► draft | submitted
approved ──► scheduled | published
scheduled ──► published | failed | approved
failed ──► scheduled | approved
published, rejected (terminali)
```

Enforce: lato app via `POST_STATUS_TRANSITIONS` in `src/lib/types.ts`.
Il DB enforce solo CHECK constraint sul valore (no state machine DB-side).

## Transizioni automatiche

### Trigger `notify_post_status_change` (DB)
Inserisce in `notifications` quando `status` cambia:

| Nuovo status | Notifica a | Type |
|---|---|---|
| `submitted` | cliente | `post_submitted` |
| `approved` | freelancer | `post_approved` |
| `changes_requested` | freelancer | `post_changes_requested` |
| `rejected` | freelancer | `post_rejected` |

### Server Actions che cambiano status
- `lib/posts/actions.ts::updatePostStatus` — generico admin (usa [[Components/PostActions]])
- `lib/posts/approval-actions.ts::approvePost` — lato cliente → `approved` + `approved_at`
- `lib/posts/approval-actions.ts::requestChanges` — lato cliente → `changes_requested`
- `lib/posts/approval-actions.ts::rejectPost` — lato cliente → `rejected`

## Timestamp lifecycle

`posts` ha 4 timestamp derivati:
- `submitted_at` — setato a mano da app (non auto-trigger, futuro miglioramento)
- `approved_at` — setato da `approvePost`
- `published_at` — setato quando admin segna pubblicato
- `publish_error` — testo errore su `status=failed`

## Legacy

Lo stato `ready` era presente in schema 001/002, rimosso in [[Migrations/004-media-publishing]] con `update posts set status='submitted' where status='ready'`.

## UI

- Badge colorato per stato: [[Components/PostStatusBadge]]
- Bottoni azione contestuali: [[Components/PostActions]]
- Card approvazione cliente: `components/client/PostApprovalCard.tsx`

## Collegati
- [[Features/Post-approval]]
- [[Features/Notifications]]
