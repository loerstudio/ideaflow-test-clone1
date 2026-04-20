---
type: feature
status: active
tags: [feature, collab, chat, ideas, appointments]
created: 2026-04-20
---

# Idee · Chat · Appuntamenti

Feature di collaborazione freelancer ↔ cliente ([[Migrations/003-collab]]).

## Chat
- Tabella `messages` (workspace_id, sender_id, content, read_at)
- Realtime via `UnreadBadge` (subscribe `postgres_changes`)
- Componenti: `MessageList`, `MessageForm`, `UnreadBadge`
- Pagine: `/chat` (lista workspace) + `/chat/[workspaceId]` (thread) + `/client/chat`

## Idee video
- Tabella `video_ideas` (client_id, title, description, platform, status, freelancer_note)
- Enum `idea_status`: pending | approved | rejected
- Cliente propone, freelancer approva/rifiuta (con nota opzionale)
- **DELETE** ora consentito (owner client OR freelancer workspace) — [[Migrations/009-ideas-delete-policies]]
- Componenti: `IdeaForm`, `IdeaCard` (con bottone Trash2 + conferma)
- Notifiche automatiche su insert/update — [[Features/Notifications]]

## Appuntamenti
- Tabella `appointment_slots` (proposed_by_id, datetime, duration_minutes, location, notes, status)
- Enum `slot_status`: proposed | confirmed | cancelled
- Entrambi i ruoli propongono; uno può confermare/cancellare
- Componenti: `SlotForm`, `SlotList`

## Collegati
- [[Migrations/003-collab]]
- [[Features/Notifications]]
