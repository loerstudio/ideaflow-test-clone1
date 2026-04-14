# IdeaFlow — Design Spec
**Data:** 2026-04-14
**Versione:** 1.0

---

## Contesto e obiettivo

IdeaFlow è uno strumento per freelancer social media manager che gestiscono più clienti. Risolve due problemi principali:
1. **Pianificazione editoriale** — calendario visivo con post multi-piattaforma
2. **Gestione multi-cliente** — workspace isolati per cliente con switch rapido

Il v1 non include pubblicazione automatica via API social né generazione AI. Questi sono esplicitamente in roadmap.

---

## Utenti

| Ruolo | Descrizione |
|---|---|
| `freelancer` | Crea workspace, gestisce post, invita clienti. Accesso completo al proprio set di workspace. |
| `client` | Accede a un singolo workspace assegnato dal freelancer. Sola lettura + approvazione post. |

---

## Architettura

**Stack:** Next.js 16 App Router · Supabase (Auth + PostgreSQL + RLS) · Tailwind CSS v4 · Vitest

**Isolamento dati:** Supabase Row Level Security garantisce che:
- Un freelancer vede solo i propri workspace
- Un cliente vede solo i post del workspace a cui è associato
- Un cliente può scrivere solo su `post_approvals`

**Auth:**
- Supabase Auth con ruoli custom nel campo `role` su tabella `users`
- Middleware Next.js protegge le route per ruolo
- Invito cliente via email → link di registrazione con workspace pre-associato

---

## Modello dati

```sql
users
  id          uuid PK
  email       text UNIQUE
  role        text CHECK (role IN ('freelancer', 'client'))
  created_at  timestamptz

workspaces
  id             uuid PK
  name           text
  freelancer_id  uuid FK → users.id
  created_at     timestamptz

workspace_members
  workspace_id  uuid FK → workspaces.id
  client_id     uuid FK → users.id
  PRIMARY KEY (workspace_id, client_id)

posts
  id            uuid PK
  workspace_id  uuid FK → workspaces.id
  title         text
  status        text CHECK (status IN ('draft', 'ready', 'published', 'rejected'))
  scheduled_at  timestamptz
  created_at    timestamptz

post_versions
  id          uuid PK
  post_id     uuid FK → posts.id
  platform    text CHECK (platform IN ('instagram', 'linkedin', 'facebook', 'tiktok', 'x'))
  caption     text
  media_urls  text[]   -- URL da Supabase Storage, bucket `post-media`, path {workspace_id}/{post_id}/{platform}/
  hashtags    text[]

post_approvals
  id          uuid PK
  post_id     uuid FK → posts.id
  client_id   uuid FK → users.id
  status      text CHECK (status IN ('pending', 'approved', 'rejected'))
  comment     text
  created_at  timestamptz
```

---

## Navigazione e schermate

### Freelancer

Layout: sidebar sinistra + top bar con workspace switcher.

| Route | Schermata |
|---|---|
| `/dashboard` | Panoramica: post in scadenza, post in attesa approvazione, attività recente |
| `/calendar` | Vista mensile/settimanale. Post colorati per stato. Drag & drop per spostare. |
| `/posts/new` | Editor: titolo, data/ora, selezione piattaforme, tab per versione (IG · LinkedIn · FB · TikTok · X), upload media |
| `/clients` | Lista clienti, crea workspace, invia invito via email |
| `/settings` | Impostazioni account freelancer |

### Client

Layout minimale, no sidebar.

| Route | Schermata |
|---|---|
| `/client/calendar` | Calendario sola lettura, filtro per piattaforma |
| `/client/posts/[id]` | Dettaglio post con tutte le versioni. Pulsante Approva / Rifiuta + commento opzionale |

---

## Flussi critici

### 1. Onboarding freelancer
```
Registrazione → crea primo workspace → invita cliente via email
→ cliente si registra → accede al workspace
```

### 2. Creazione post
```
Nuovo post → seleziona piattaforme → compila versioni per piattaforma
→ salva bozza → cambia stato a "ready" → cliente riceve notifica email
```

### 3. Approvazione cliente
```
Login cliente → vede post in attesa → apre dettaglio
→ Approva o Rifiuta + commento → freelancer vede aggiornamento in dashboard
```

### 4. Workspace switch (freelancer)
```
Clicca switcher in top bar → seleziona cliente
→ calendario e post si aggiornano per il workspace selezionato
```

---

## Testing

| Layer | Cosa testare |
|---|---|
| Unit | Logica transizioni stato post (draft → ready → published → rejected), validazione form post |
| Integration | RLS: cliente non vede workspace altrui · freelancer non vede dati di altri freelancer |
| E2E (roadmap) | Flusso completo onboarding + ciclo approvazione |

Framework: **Vitest** (già configurato nel progetto).

---

## Fuori scope v1

- Pubblicazione automatica via API social (Instagram Graph API, LinkedIn API, ecc.)
- Generazione caption con AI
- Permessi granulari per ruolo client
- Analytics performance post
- Billing / abbonamenti / piani

---

## Roadmap v2+

1. Pubblicazione automatica (OAuth per ogni piattaforma)
2. AI caption generation
3. Analytics base (reach, engagement importati dalle API)
4. Billing (Stripe)
