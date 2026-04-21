---
type: index
tags: [roadmap, macro, strategy]
aliases: [Macro-roadmap, Strategia, Produzione]
updated: 2026-04-21
---

# 🗺️ Macro-roadmap ufficiale

Struttura macro delle aree da completare per arrivare a webapp **effettivamente usabile in produzione**. Ogni macro ha sotto-task già dettagliati nei file linkati.

> Per la roadmap tattica (item atomici a priorità alta/media/bassa) → [[Roadmap]] + [[Roadmap.base]]

---

## A. ✅ Calendar Sprint 1 — SHIPPED (2026-04-21)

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

## B. 📅 Calendar Sprint 2 — Week view

Non ancora specificato. Da brainstormare dopo Sprint 1. Appuntamenti protagonisti (colonne giorno × fasce orarie).

## C. 📋 Calendar Sprint 3 — Agenda view

Non ancora specificato. Vista lista cronologica, mobile-first.

## D. ✅ Polish UX Roadmap atomici

Note in `Roadmap/`. 🔴 alta prio prima, 🟡 media, 🟢 bassa. Indice live: [[Roadmap.base]].

- 🔴 [[Roadmap/01-verify-media-upload-e2e]] · [[Roadmap/02-toast-server-actions]] · [[Roadmap/03-fix-post-version-media]]
- 🟡 [[Roadmap/04-card-premium-all-pages]] · [[Roadmap/05-skeleton-loaders]] · [[Roadmap/06-bottom-bar-mobile]] · [[Roadmap/07-activity-feed-dashboard]] · [[Roadmap/08-calendar-drag-drop]]
- 🟢 [[Roadmap/09-invitations-token-flow]] · [[Roadmap/10-cron-media-retention]] · [[Roadmap/13-fix-vitest-globals-types]] · [[Roadmap/14-dark-light-mode-toggle]] · [[Roadmap/15-email-confirmation]]

## E. 🚀 Pubblicazione social (killer feature)

- [[Roadmap/11-ayrshare-social-publishing]] — **non iniziata**. Senza questa la webapp non pubblica davvero sui social → rimane un "planning tool" non un "publishing tool".

## F. 🏭 Production readiness

- [[Roadmap/12-signed-upload-url-refactor]] — upload > 100MB fuori cap Vercel
- [[Roadmap/_Production-deploy]] — checklist deploy completa (Sentry, analytics, custom domain, ffmpeg external, backup DB, `TZ=Europe/Rome` env, …)

## G. 🧪 Testing e qualità

- Coverage E2E (Playwright) — non ancora presente
- WCAG audit completo (non solo auth): dashboard, calendar, post editor, chat, appointments, ideas, settings
- Lighthouse score baseline

## H. 📖 Docs utente

- README utente (uso come freelancer / come cliente)
- Video demo
- FAQ troubleshooting utente finale

---

## Collegati
- [[_Home]]
- [[_Resume]]
- [[Roadmap]]
