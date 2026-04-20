---
tags: [roadmap, todo, planning]
aliases: [Roadmap, TODO]
---

# 🗺️ Roadmap

TODO prioritizzati per le prossime sessioni. Ogni item ha priorità (🔴 alta, 🟡 media, 🟢 bassa) + stima tempo + dipendenze.

---

## 🔴 Alta priorità (sblocca uso reale)

### 1. Verifica upload media end-to-end (free tier strategy)
**Tempo**: 5 min
**Dipendenze**: nessuna (free tier permanente confermato)

- [ ] Test upload immagine < 5MB su `/posts/new`
- [ ] Test upload immagine 25MB (compress trigger)
- [ ] Test upload video 30MB (compress 1 pass 1080p)
- [ ] Test upload video 80-150MB (compress retry 720p o 480p)
- [ ] Test upload video > 200MB → deve bloccare client-side
- [ ] Verifica thumbnail rendering nel post editor + post detail
- [ ] Vedi [[Decisions/2026-04-20-free-tier-storage-strategy]]

### 2. Toast su tutte le Server Actions
**Tempo**: 30 min
**File**: tutti i form components

Sostituire alert/setError inline con `useToast()` per UX consistente.

- [ ] AssignClientForm
- [ ] WorkspaceForm
- [ ] IdeaForm + IdeaCard review
- [ ] SlotForm + SlotList confirm/cancel
- [ ] MessageForm
- [ ] PostEditor save errors

### 3. Fix global error: form salva post quando ci sono media
**Tempo**: 10 min
**Da verificare**: `media_ids` realmente salvati in `post_version_media` dopo `createPost`

- [ ] Crea post con 2 immagini
- [ ] Verifica DB: `select * from post_version_media where post_version_id in (...)` deve mostrare 2 righe
- [ ] Verifica edit post: thumbnail già presenti pre-popolano la lista

---

## 🟡 Media priorità (polish UX)

### 4. Apply `.card-premium` a tutte le pagine principali
**Tempo**: 30 min

Già su: dashboard stat cards, PostApprovalCard, post detail versions.
Da estendere a:
- [ ] `/clients` workspace cards
- [ ] `/calendar` post cards
- [ ] `/ideas` IdeaCard
- [ ] `/chat` workspace cards
- [ ] `/appointments` SlotList items

### 5. Skeleton loaders durante fetch
**Tempo**: 45 min

Classe `.skeleton` già definita. Da applicare:
- [ ] Dashboard stat values (mentre fetch posts)
- [ ] Lista post calendar
- [ ] Lista clienti
- [ ] Lista chat threads
- [ ] Thumbnail caricamento (placeholder shimmer)

### 6. Bottom-bar mobile (Android-style)
**Tempo**: 1 h
**Riferimento**: CLAUDE.md globale specifica "navigazione bottom-bar"

- [ ] Componente `MobileNav` con 5 tab principali
- [ ] Visibile solo su `<lg:hidden`
- [ ] Sidebar nascosta su mobile
- [ ] Active state con gradient + icon fill
- [ ] Stesso comportamento per layout client

### 7. Activity feed dashboard
**Tempo**: 1 h

Sezione "Attività recente" con timeline ultimi 10 eventi:
- post creati
- post approvati/rifiutati
- nuove idee
- messaggi

Query: union su 4 tabelle ordinate per `created_at desc limit 10`.

### 8. Calendar drag&drop per spostare post
**Tempo**: 2 h
**Dipendenze**: `npm install @dnd-kit/core @dnd-kit/sortable`

- [ ] Wrap CalendarView in DndContext
- [ ] Post cards `useDraggable`
- [ ] Day cells `useDroppable`
- [ ] On drop → `updatePostScheduledAt(postId, newDate)` server action
- [ ] Toast conferma + revalidate

---

## 🟢 Bassa priorità (nice-to-have)

### 9. Flusso invitations con token
**Tempo**: 45 min

Sostituisce `list_available_clients` (privacy issue: espone tutti i client a tutti i freelancer).

- [ ] Migration `011_invitations.sql`: tabella `invitations(token, email, workspace_id, expires_at, used_at)`
- [ ] Action `createInvitation(workspaceId, email)` → genera token + URL `/register?invite=<token>`
- [ ] RegisterForm: rileva `?invite=` → leggi invitation → auto-join workspace dopo signup
- [ ] UI in `/clients`: "Invita cliente" + bottone "Copia link"
- [ ] Cleanup: cron expire dopo 7 giorni

### 10. Cron retention cleanup media
**Tempo**: 30 min

- [ ] Route `/api/cron/media-retention` GET
- [ ] Logica: `update media_assets set deleted_at = now() where retention_until < now() and deleted_at is null`
- [ ] Storage cleanup: per ogni media con `deleted_at` > 30gg, rimuovi da bucket
- [ ] Configurare in `vercel.ts` cron daily 3am
- [ ] Test: `curl localhost:3000/api/cron/media-retention`

### 11. Pubblicazione social via Ayrshare (Agente 4 originale)
**Tempo**: 4 h
**Dipendenze**: account Ayrshare, MCP server `vanman2024/ayrshare-mcp` installato

Originalmente nei prompt iniziali. Skippato perché MCP non installato.

- [ ] Setup account Ayrshare + API key in `.env.local`
- [ ] Action `publishPost(postId)` chiama API per ogni post_version
- [ ] Status update: scheduled → published o failed
- [ ] Cron per auto-pubblicazione quando `scheduled_at <= now()`

### 12. Refactor signed upload URL (production-ready)
**Tempo**: 1.5 h
**Dipendenze**: deploy Vercel imminente

Necessario perché Vercel limita body request a 100MB.

- [ ] Action `requestUploadUrl(workspaceId, mimeType)` → genera signed URL Supabase
- [ ] Client: upload diretto a Storage (bypassa Vercel)
- [ ] Action `notifyUploadComplete(mediaId)` → trigger pipeline async
- [ ] Worker: usa `media_processing_jobs` queue + cron poll OR Supabase webhook

### 13. Fix test TypeScript globals
**Tempo**: 5 min cosmetico

In `tsconfig.json` aggiungere:
```json
"compilerOptions": {
  "types": ["vitest/globals"]
}
```

Eliminerà i 67 errori "Cannot find name 'describe'".

### 14. Dark/light mode toggle
**Tempo**: 1 h

CLAUDE.md richiede toggle manuale + persist localStorage. Attualmente solo dark.

### 15. Email confirmation Supabase
**Tempo**: 15 min

Dashboard Supabase → Auth → Email → enable "Confirm email". Aggiornare RegisterForm con messaggio "Controlla email per confermare".

---

## 🚧 Production deploy checklist

Prima di shippare a Vercel ([[Operations/Deploy]]):

- [ ] Decidere ffmpeg in production (signed URL + worker esterno)
- [ ] Variabili env Vercel
- [ ] Test E2E flusso completo su preview
- [ ] Backup DB pre-deploy
- [ ] Custom domain
- [ ] Sentry / error tracking
- [ ] Analytics (PostHog / Vercel)

---

## Notes

- **Estensioni utili Obsidian**: Dataview (query live su tag), Excalidraw (diagrammi), Templater
- **Per ogni TODO completato**: spuntare qui + creare nota dettagliata in `Features/` o `Sessions/`
- **Priorità mobile**: items 4-6 sono polish, non bloccanti per uso reale

## Collegati
- [[_Home]]
- [[_Resume]]
- [[Sessions/2026-04-20-sprint]]
