---
type: decision
tags: [decision, ux, privacy]
date: 2026-04-20
status: accepted
---

# Client picker (lista) vs flusso invito con token

## Contesto
Il freelancer deve associare clienti ai workspace. Opzioni:
- **A) Click-to-add** — lista client registrati, bottone "Aggiungi"
- **B) Flusso invito** — form email → token generato → link per il cliente → auto-associazione al signup
- **C) Drag&drop vero** — `@dnd-kit`, card trascinabili

## Decisione
**A** per MVP. **B** rimandato come enhancement (più privato, più professionale).

## Motivazioni
- A sblocca il test immediatamente (20 min di lavoro)
- B richiede tabella `invitations`, email service, route speciale — ~45 min
- C tecnicamente più ricco ma UX identica all'A nel risultato
- User base piccola → privacy leak accettabile

## Implementazione A
- RPC `list_available_clients(workspace_id)` SECURITY DEFINER ([[Migrations/007-list-available-clients]])
- Componente `ClientPicker` + action `addClientToWorkspace`
- Filtro automatico: non appare chi è già nel workspace

## Trade-off privacy
Tutti i freelancer vedono email di tutti i client registrati. Accettabile per MVP, da ridurre in production con B.

## Follow-up pianificato
Tabella `invitations` (token, email, workspace_id, expires_at, used_at) + route `/register?invite=...` con auto-join.

## Collegati
- [[Features/Auth]]
- [[Migrations/007-list-available-clients]]
