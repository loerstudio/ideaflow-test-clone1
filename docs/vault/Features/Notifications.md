---
type: feature
status: active
tags: [feature, notifications, realtime]
created: 2026-04-20
---

# Notifications

Sistema notifiche realtime con bell dropdown + trigger DB automatici.

## Architettura

```
Evento DB (post status / idea status)
        │
        ▼
  Trigger SQL SECURITY DEFINER
        │
        ▼
  INSERT public.notifications (recipient_id, type, title, link, ...)
        │
        ▼
  Supabase Realtime broadcast via supabase_realtime publication
        │
        ▼
  Client subscription (filter recipient_id=eq.<userId>)
        │
        ▼
  UI: NotificationBell aggiorna state (count +1, lista prepend)
```

## Tipi notifica

| Type | Recipient | Trigger |
|---|---|---|
| `post_submitted` | cliente | freelancer cambia post a `submitted` |
| `post_approved` | freelancer | cliente approva |
| `post_changes_requested` | freelancer | cliente richiede modifiche |
| `post_rejected` | freelancer | cliente rifiuta |
| `idea_submitted` | freelancer | cliente crea nuova idea |
| `idea_approved` | cliente | freelancer approva idea |
| `idea_rejected` | cliente | freelancer rifiuta idea |

## Componenti

- `NotificationBell.tsx` — bell icon con badge count + dropdown + realtime subscription
- Montato in `TopBar` (admin) e `client/layout` (client)

## Server

- Query: `src/lib/notifications/queries.ts` (`getNotifications`, `getUnreadNotificationsCount`)
- Actions: `src/lib/notifications/actions.ts` (`markNotificationRead`, `markAllNotificationsRead`)

## UX

- Badge viola con glow su bell quando unread > 0
- Click singola notifica → mark read + naviga al link
- "Segna tutte come lette" bottone nel header dropdown
- Item unread: background viola tenue + dot viola a destra + text bold
- Icona + colore per tipo (verde approvati, ambra modifiche, rosso rifiuti)

## Collegati
- [[Migrations/010-notifications]]
- [[Features/Post-approval]]
