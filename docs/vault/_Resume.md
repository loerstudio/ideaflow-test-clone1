---
tags: [resume, restart, briefing]
aliases: [Resume, Restart, Briefing]
---

# 🚀 Resume — restart guide

Apri questa nota per prima a inizio sessione Claude.

## Prompt per ripartire

**Per restart dopo un `/clear` con handoff preparato (caso standard dal 2026-04-21):**

```
Riprendiamo IdeaFlow. Leggi PRIMA:
- docs/vault/_NextSession.md (handoff con protocollo di ripartenza)

Poi segui il protocollo di quella nota: la prima risposta deve essere
"Come rendere effettivamente utile la webapp". Dopo continuiamo
con la priorità di esecuzione.
```

**Per restart generico (senza handoff):**

```
Riprendiamo IdeaFlow. Leggi:
- docs/vault/_Home.md
- docs/vault/_Resume.md
- docs/vault/Roadmap.md
- ultima sessione in docs/vault/Sessions/

Poi dimmi cosa hai capito e quale item della roadmap affrontiamo.
```

## Stato corrente

- **Branch**: `feat/foundation-auth` (default su GitHub `Trilligianni/ideaflow`) — pushed
- **Test**: 134/134 vitest passing · 0 errori TS app code
- **DB**: 13 migrations applicate su Supabase `omopmpyqgnfhjrggxsgg` (ultima `013_client_review_post`)
- **Ultima sessione**: [[Sessions/2026-04-21-pilastri-3-5-and-bugfixes]] — Pilastri 3+5 spediti, 3 bugfix, dropdown ancora rotto
- **Email confirmation**: ✅ attivato dashboard Supabase
- **Pilastri fatti**: ✅ 5 (email), ✅ 3 (invitations)
- **Pilastri aperti**: 4 (bottom-bar mobile), 2 (Ayrshare)
- **🔴 Bug aperto**: dropdown menu si aprono in fondo alla pagina (due fix non hanno risolto). Diagnostica da riprendere prossima sessione.

### Macro-roadmap ufficiale

Vedi sezione "Macro-roadmap ufficiale" più sotto in questo file.

### Feature attive

Auth, workspace management, post CRUD + workflow 8 stati, media pipeline (ffmpeg+exiftool), approval flow con feedback, notifiche realtime + bell, toast, dashboard charts, idee, chat realtime, appointments.

### Pending utente

Nessuna. Free tier confermato (no upgrade). Pipeline ricomprime sempre i video con strategia adattiva 1080p→720p→480p, output <45MB sotto cap Supabase 50MB.

Limiti pratici:
- Immagini ≤ 30 MB
- Video ≤ 200 MB pre-compress
- Output finale ≤ 45 MB (errore chiaro se non possibile)

Dettagli: [[Decisions/2026-04-20-free-tier-storage-strategy]].

## TODO

Vedi [[Roadmap]] — tabella live Dataview. Prioritari 🔴: 3 item (verify media, toast actions, fix post_version_media).

## 🗺️ Macro-roadmap ufficiale (2026-04-21)

Struttura macro delle aree da completare per arrivare a webapp **effettivamente usabile in produzione**. Ogni macro ha sotto-task già dettagliati nei file linkati.

### A. ✅ Calendar Sprint 1 — SHIPPED (2026-04-21)

Plan: `docs/superpowers/plans/2026-04-21-calendar-sprint-1-implementation.md` · [[Sessions/2026-04-21-calendar-sprint-1]]

- [x] Task 1 — Migration `011_ideas_deadline`
- [x] Task 2 — Vault doc migration
- [x] Task 3 — Types (`VideoIdea.deadline` + `CalendarEvent`)
- [x] Task 4 — Date helpers TDD
- [x] Task 5-6 — Query aggregator + server action
- [x] Task 7-15 — 9 componenti UI
- [x] Task 16 — IdeaForm deadline input
- [x] Task 17-18 — Wire `/calendar` + delete vecchio
- [x] Task 19 — `accessibility-lead` review (GO con M1 fix applicato inline)
- [x] Task 20 — Final push + session log

**Outcome**: calendario freelancer nuovo con split layout + drawer mobile + filtro + idee con deadline sul mese. 119/119 test. A11y lead GO.

### B. 📅 Calendar Sprint 2 — Week view

Non ancora specificato. Da brainstormare dopo Sprint 1. Appuntamenti protagonisti (colonne giorno × fasce orarie).

### C. 📋 Calendar Sprint 3 — Agenda view

Non ancora specificato. Vista lista cronologica, mobile-first.

### D. ✅ Polish UX Roadmap atomici (già su vault)

Note in `Roadmap/`. 🔴 alta prio prima, 🟡 media, 🟢 bassa.

- 🔴 [[Roadmap/01-verify-media-upload-e2e]] · [[Roadmap/02-toast-server-actions]] · [[Roadmap/03-fix-post-version-media]]
- 🟡 [[Roadmap/04-card-premium-all-pages]] · [[Roadmap/05-skeleton-loaders]] · [[Roadmap/06-bottom-bar-mobile]] · [[Roadmap/07-activity-feed-dashboard]] · [[Roadmap/08-calendar-drag-drop]]
- 🟢 [[Roadmap/09-invitations-token-flow]] · [[Roadmap/10-cron-media-retention]] · [[Roadmap/13-fix-vitest-globals-types]] · [[Roadmap/14-dark-light-mode-toggle]] · [[Roadmap/15-email-confirmation]]

### E. 🚀 Pubblicazione social (killer feature)

- [[Roadmap/11-ayrshare-social-publishing]] — **non iniziata**. Senza questa la webapp NON pubblica davvero sui social → rimane un "planning tool" non un "publishing tool".

### F. 🏭 Production readiness

- [[Roadmap/12-signed-upload-url-refactor]] — upload > 100MB fuori cap Vercel
- [[Roadmap/_Production-deploy]] — checklist deploy completa (Sentry, analytics, custom domain, ffmpeg external, backup DB, TZ=Europe/Rome env, …)

### G. 🧪 Testing e qualità

- Coverage E2E (Playwright) — non ancora presente
- WCAG audit completo (non solo auth): dashboard, calendar, post editor, chat, appointments, ideas, settings
- Lighthouse score baseline

### H. 📖 Docs utente

- README utente (uso come freelancer / come cliente)
- Video demo
- FAQ troubleshooting utente finale

## Setup ambiente

Procedure complete in [[Operations/Development]] (CLI tools, dev server, health check, MCP Supabase, workflow migration).

## Convenzioni vault per nuove modifiche

| Cosa creo | Dove |
|---|---|
| Nuova migration | `Migrations/NNN-name.md` + aggiorna `Migrations/_Index.md` |
| Decisione tecnica | `Decisions/YYYY-MM-DD-titolo.md` + aggiorna `Decisions/_Index.md` |
| Nuova feature | `Features/<Nome>.md` |
| Bug fix non banale | sezione in `Operations/Troubleshooting.md` |
| Fine sessione | `Sessions/YYYY-MM-DD-titolo.md` con riepilogo + TODO |
| Nuovo roadmap item | `Roadmap/NN-slug.md` con frontmatter standard |

**Frontmatter standard** per note operative:
```yaml
---
type: feature | decision | migration | session | roadmap | operation
status: draft | active | done | deprecated
tags: [...]
created: YYYY-MM-DD
---
```

## Collegati
- [[_Home]]
- [[Roadmap]]
- [[Operations/Development]]
- [[Operations/Troubleshooting]]
