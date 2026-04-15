# IdeaFlow — Piano 4: Collaborazione Cliente

## Goal

Aggiungere tre sistemi di collaborazione tra freelancer e cliente all'interno di ogni workspace: chat asincrona con badge live, proposte video del cliente con workflow di approvazione, agenda appuntamenti condivisa per sessioni di registrazione.

## Prerequisito — Associazione cliente/workspace

Prima di costruire qualsiasi sub-sistema, serve collegare un cliente a un workspace. Approccio: aggiungere `client_id uuid null references auth.users(id)` alla tabella `workspaces`. Il freelancer associa un cliente esistente dal pannello Clienti inserendo la sua email. Se il cliente non ha ancora un account, si registra normalmente e poi viene associato.

Questo prerequisito è il primo task di Piano 4 — senza di esso le RLS dei tre sub-sistemi non possono funzionare.

---

## Perimetro

- Nessuna modifica funzionale alle feature esistenti (post, calendario, workspace)
- Tutto workspace-scoped: ogni workspace ha la sua chat, le sue idee, i suoi appuntamenti
- Il cliente accede solo al suo workspace — non vede dati di altri clienti
- Il freelancer vede tutti i workspace in un'unica scheda per feature

---

## Sub-sistema 1: Chat

### Descrizione

Messaggistica asincrona tra freelancer e cliente per ogni workspace. Sostituisce lo scambio informale su WhatsApp. Badge in tempo reale nella sidebar per entrambi.

### Schema DB

```sql
create table messages (
  id          uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references workspaces(id) on delete cascade,
  sender_id   uuid not null references auth.users(id),
  content     text not null check (char_length(content) > 0),
  read_at     timestamptz null,
  created_at  timestamptz not null default now()
);

create index on messages (workspace_id, created_at desc);
create index on messages (workspace_id, read_at) where read_at is null;
```

### RLS

- `SELECT`: sender_id = auth.uid() OR workspace_id appartiene a workspace dove auth.uid() è freelancer o client membro
- `INSERT`: sender_id = auth.uid() AND workspace_id appartiene a workspace dell'utente
- `UPDATE` (read_at): solo il destinatario può marcare come letto

### Comportamento

**Freelancer:**
- Nuova voce "Chat" nella Sidebar con badge rosso = totale messaggi non letti su tutti i workspace
- Pagina `/chat`: lista workspace con anteprima ultimo messaggio e contatore non letti
- Pagina `/chat/[workspaceId]`: thread messaggi, form invio, scroll verso il basso
- Aprendo una chat: UPDATE `read_at = now()` su tutti i messaggi non letti del workspace

**Cliente:**
- Stessa voce "Chat" nel layout client con badge
- Pagina `/client/chat`: thread con il freelancer (workspace unico)
- Stessa logica segnatura letto

**Badge live:**
- Componente client `UnreadBadge` si sottoscrive al canale Supabase Realtime `messages:workspace_id=eq.{id}` per INSERT
- Aggiorna il contatore localmente senza reload
- `prefers-reduced-motion` non impatta (badge è statico, no animazione)

### File

```
src/app/(freelancer)/chat/page.tsx                  ← lista workspace con preview
src/app/(freelancer)/chat/[workspaceId]/page.tsx     ← thread chat
src/app/client/chat/page.tsx                         ← thread unico cliente
src/components/chat/MessageList.tsx                  ← lista messaggi (client)
src/components/chat/MessageForm.tsx                  ← form invio messaggio (client)
src/components/chat/UnreadBadge.tsx                  ← badge Realtime (client)
src/lib/chat/queries.ts                              ← getMessages, getUnreadCount
src/lib/chat/actions.ts                              ← sendMessage, markAsRead
```

---

## Sub-sistema 2: Proposte Video (Idee)

### Descrizione

Il cliente propone idee per video/contenuti. Il freelancer le vede, le approva o rifiuta con nota opzionale. Workflow semplice senza dipendenza dalla chat.

### Schema DB

```sql
create type idea_status as enum ('pending', 'approved', 'rejected');

create table video_ideas (
  id              uuid primary key default gen_random_uuid(),
  workspace_id    uuid not null references workspaces(id) on delete cascade,
  client_id       uuid not null references auth.users(id),
  title           text not null check (char_length(title) > 0),
  description     text not null check (char_length(description) > 0),
  platform        text null,   -- instagram | linkedin | facebook | tiktok | x | null
  status          idea_status not null default 'pending',
  freelancer_note text null,
  created_at      timestamptz not null default now()
);

create index on video_ideas (workspace_id, status, created_at desc);
```

### RLS

- `SELECT`: workspace_id appartiene a workspace dell'utente (freelancer o client)
- `INSERT`: client_id = auth.uid() AND workspace è del cliente
- `UPDATE`: freelancer del workspace può aggiornare status e freelancer_note; cliente non può modificare dopo invio

### Comportamento

**Cliente:**
- Scheda "Idee" nel layout client
- Form: titolo (required), descrizione (required), piattaforma (select opzionale)
- Lista delle proprie proposte con status badge (In attesa / Approvata / Rifiutata) e nota del freelancer

**Freelancer:**
- Scheda "Idee" nella Sidebar con badge = totale idee `pending` non viste
- Pagina `/ideas`: lista idee raggruppate per workspace, filtrabili per status
- Per ogni idea: Approva / Rifiuta + campo nota facoltativa
- Azione Approva/Rifiuta: server action che aggiorna status + freelancer_note

**Badge:** conteggio idee con `status = 'pending'` caricate lato server (no Realtime — refresh sufficiente alla navigazione).

### File

```
src/app/(freelancer)/ideas/page.tsx                 ← lista tutte le idee
src/app/client/ideas/page.tsx                       ← form + lista proprie idee
src/components/ideas/IdeaForm.tsx                   ← form proposta (client)
src/components/ideas/IdeaCard.tsx                   ← card idea con azioni (freelancer)
src/lib/ideas/queries.ts                            ← getIdeas, getPendingCount
src/lib/ideas/actions.ts                            ← submitIdea, reviewIdea
```

---

## Sub-sistema 3: Appuntamenti

### Descrizione

Calendario condiviso per organizzare sessioni di registrazione fisiche. Entrambi possono proporre slot. L'altro conferma o lascia aperto per proporre un'alternativa.

### Schema DB

```sql
create type slot_status as enum ('proposed', 'confirmed', 'cancelled');

create table appointment_slots (
  id              uuid primary key default gen_random_uuid(),
  workspace_id    uuid not null references workspaces(id) on delete cascade,
  proposed_by_id  uuid not null references auth.users(id),
  datetime        timestamptz not null,
  duration_minutes int not null default 60,
  location        text null,
  notes           text null,
  status          slot_status not null default 'proposed',
  created_at      timestamptz not null default now()
);

create index on appointment_slots (workspace_id, datetime asc);
```

### RLS

- `SELECT`: workspace_id appartiene a workspace dell'utente
- `INSERT`: proposed_by_id = auth.uid() AND workspace è dell'utente
- `UPDATE`: membro del workspace può confermare o cancellare

### Comportamento

**Entrambi:**
- Scheda "Appuntamenti" (freelancer: sidebar; cliente: layout client)
- Lista slot ordinata per data: proposti + confermati + prossimi in evidenza
- Bottone "Proponi data": form con data/ora, durata (default 60 min), luogo, note

**Conferma:**
- Chi non ha proposto lo slot vede il bottone "Conferma" → status → `confirmed`
- Chi ha proposto non può confermare il proprio (deve aspettare l'altro)
- Slot confermati appaiono evidenziati (bordo viola accent)

**Cancellazione:**
- Freelancer può cancellare qualsiasi slot (confirmed o proposed)
- Cliente può cancellare solo i propri slot proposed

**Badge freelancer:** conteggio slot `proposed` dal cliente non ancora gestiti (server-side).

### File

```
src/app/(freelancer)/appointments/page.tsx          ← lista + form proposta
src/app/client/appointments/page.tsx                ← lista + form proposta
src/components/appointments/SlotList.tsx            ← lista slot con azioni
src/components/appointments/SlotForm.tsx            ← form proposta appuntamento
src/lib/appointments/queries.ts                     ← getSlots, getPendingCount
src/lib/appointments/actions.ts                     ← proposeSlot, confirmSlot, cancelSlot
```

---

## Sidebar — nuove voci

**Layout freelancer** (`Sidebar.tsx`):
```
Dashboard
Calendario
Clienti
──────────
Chat        [badge non letti — Realtime]
Idee        [badge pending — server]
Appuntamenti [badge proposti — server]
──────────
Esci
```

**Layout cliente** (nuovo layout client con nav):
```
Calendario
Chat
Idee
Appuntamenti
```

---

## Non incluso

- Notifiche email
- Allegati/immagini nei messaggi
- Modifica messaggi inviati
- Conversazioni multi-thread o per-post
- Videochiamate
