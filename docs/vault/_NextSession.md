---
tags: [handoff, restart, briefing]
aliases: [NextSession, Handoff]
date: 2026-04-21
status: active
---

# 🚦 NEXT SESSION — handoff

> **L'utente ha eseguito un `/clear` ed è ripartito. Questa nota è il punto di ingresso della nuova sessione.**

## Protocollo di ripartenza (ordine obbligato)

### 1. Lettura minima iniziale (< 2k token)

1. Questo file `_NextSession.md`
2. `_Resume.md` (stato + macro-roadmap)
3. `_Home.md` (solo indice, opzionale)

Non leggere il plan completo o le sessioni passate se non serve.

### 2. Prima risposta all'utente: "Come rendere effettivamente utile la webapp"

La **prima cosa** che l'utente si aspetta dopo il restart è questa risposta. Usa la sezione [[#🎯 Come rendere la webapp effettivamente utile]] più sotto — è già scritta, non rigenerarla da zero.

Adatta il tono (caveman mode è attivo dai hook), ma il **contenuto** è quello.

### 3. Dopo la risposta → riprendere roadmap

Solo dopo che l'utente ha letto e risposto, continuare con la **priorità ordinata** (sezione [[#🗺️ Priorità di esecuzione]]).

Se l'utente dice "procedi", partire dalla **Fase 2: i 5 pilastri di utilità**. Sprint 1 calendar è **completo**.

---

## 📸 Stato al momento dell'handoff

- **Data**: 2026-04-21 (fine giornata, post-Sprint 1)
- **Branch**: `feat/foundation-auth` — pushed, synced con origin
- **Ultimo commit**: `7738479` (docs vault: session log Sprint 1)
- **Test**: 119/119 vitest passing · 0 errori TS app code
- **DB**: 11 migrations · Supabase `omopmpyqgnfhjrggxsgg`
- **Sprint appena chiuso**: ✅ Calendar Sprint 1 — **20/20 task**. Nuovo calendario freelancer live (split layout, filtro, drawer mobile, idee con deadline, a11y lead GO)
- **Mode**: **inline execution, low-token** + accessibility-lead pre-consult + final audit a ogni sprint
- **Stack confermato**: Supabase + Next.js 16 + Tailwind v4 + Vitest
- **Palette canonica**: viola/nero (ADR [[Decisions/2026-04-21-palette-viola-nero-canonica]])
- **Vault = single source of truth**

### File di riferimento primari

- Session log Sprint 1: [[Sessions/2026-04-21-calendar-sprint-1]]
- Plan calendar Sprint 1: `docs/superpowers/plans/2026-04-21-calendar-sprint-1-implementation.md`
- Spec calendar Sprint 1: `docs/superpowers/specs/2026-04-21-calendar-sprint-1-design.md`

### Known limitations Sprint 1 (da prendere in Sprint 2 o polish)

- No arrow-key nav nel mese (Tab-only fallback, autorizzato da spec §7).
- `matchMedia` non risegue rotazioni lg↔mobile con drawer aperto (edge case).
- DayCell `day === null` branch è dead code (MonthGrid fillerisce sempre).

### Nota TZ da non dimenticare

Date helpers usano `Date` local + `toISOString()`. Deploy su Vercel richiede `TZ=Europe/Rome` env var OPPURE refactor dei helpers. Affrontare in deploy checklist (Fase 2.5).

---

## 🎯 Come rendere la webapp effettivamente utile

**Diagnosi breve**: IdeaFlow oggi pianifica, approva, gestisce media — ma **non pubblica davvero**. Il workflow finisce con `status=scheduled` e non va oltre. È un Trello-per-post molto rifinito, non un publishing tool.

Anche se l'utente non pubblica, mancano **5 pilastri** per trasformarla in SaaS reale. Ordinati per impatto:

### Pilastro 1 — Publishing reale (KILLER)

- [[Roadmap/11-ayrshare-social-publishing]] — **4h, non iniziata**.
- Integrazione Ayrshare (API gateway multi-social): IG, LinkedIn, FB, TikTok, X.
- Senza questa → l'utente DEVE fare copy-paste manuale su ogni piattaforma → il valore della webapp si ferma al 30%.
- Con questa → tap "Pubblica" esegue davvero su tutti i canali dei post_versions.
- **Questa da sola sblocca il 70% del valore di prodotto.**

### Pilastro 2 — Onboarding cliente sicuro

- [[Roadmap/09-invitations-token-flow]] — **45min, non iniziata**.
- Attuale: `list_available_clients` RPC espone TUTTI gli utenti `role=client` a TUTTI i freelancer (privacy leak serio — non-usabile per clienti reali).
- Con token flow: freelancer genera link invito → cliente si registra via quel link e viene auto-aggiunto al workspace. Zero leak.
- Sbloca: onboarding professionale, fiducia enterprise, privacy-by-design.

### Pilastro 3 — Production deployability

- [[Roadmap/12-signed-upload-url-refactor]] — **1.5h**.
- [[Roadmap/_Production-deploy]] — **4-6h**.
- Problema: Vercel limita body request a 100MB. Con video reali (fino a 200MB pre-compression) l'app oggi NON si può deployare così com'è.
- Fix: signed URL Supabase → upload diretto da client a Storage → webhook che triggera pipeline async.
- Più: Sentry error tracking, analytics (Vercel Analytics gratis), custom domain, backup DB, `TZ=Europe/Rome`, ffmpeg runtime deciso (attualmente gira su Vercel function — NON funziona in produzione perché ffmpeg non è nel runtime).

### Pilastro 4 — Mobile UX

- [[Roadmap/06-bottom-bar-mobile]] — **1h**.
- ~60% del traffico web è mobile. Attualmente sidebar desktop-first, mobile hamburger rompe flow.
- Con bottom-bar Android-style (5 tab: Calendar, Post, Chat, Idee, Profilo) → UX nativa.
- Richiesto esplicitamente dal CLAUDE.md globale.

### Pilastro 5 — Email verification + security baseline

- [[Roadmap/15-email-confirmation]] — **15min**.
- Oggi: chiunque registra un account senza verifica email. Spam facile, account fake, zero deliverability.
- Fix: toggle in dashboard Supabase Auth + messaggio "controlla email" in RegisterForm.

### Piatto forte: se chiedi "cosa farei io per primo"

**Dopo Calendar Sprint 1** (in corso), ordine bruciato:
1. Email confirmation (15 min, quick win security)
2. Ayrshare publishing (4h, **unlocks 70% del valore**)
3. Invitations token (45 min, fix privacy critico)
4. Bottom-bar mobile (1h, unlocks mobile)
5. Signed upload URL + deploy Vercel (5-8h, abilita produzione)

Totale: ~10-14h di lavoro per passare da "prototipo pianificatore" a "SaaS pubblicabile realmente utile".

### Layer UX polish (parallelo / successivo)

Tutto il backlog polish (toast, skeleton, card-premium, activity feed, dark/light toggle) **non sposta l'utilità reale** — sposta la percezione. Da fare DOPO i 5 pilastri, non prima. Salvo "toast server actions" che è un quick win di consistenza.

---

## 🗺️ Priorità di esecuzione (dopo la risposta sopra)

Sequenza proposta, ordinata per massimo valore-per-ora:

### Fase 1 — Complete in-flight (blocking)

1. **Calendar Sprint 1** — finire Task 5-20 del plan. Stima: 6-10h inline execution. Necessario perché molti componenti calendar dipendono da questi.

### Fase 2 — I 5 pilastri di utilità

2. [[Roadmap/15-email-confirmation]] — 15 min
3. [[Roadmap/11-ayrshare-social-publishing]] — 4h (major feature, servirà brainstorm + spec prima)
4. [[Roadmap/09-invitations-token-flow]] — 45 min
5. [[Roadmap/06-bottom-bar-mobile]] — 1h (ritorna dall'accessibility-lead per a11y mobile)
6. [[Roadmap/12-signed-upload-url-refactor]] — 1.5h + **deploy pilot** su Vercel preview

### Fase 3 — Polish UX

7. [[Roadmap/02-toast-server-actions]] — 30 min (coerenza feedback)
8. [[Roadmap/07-activity-feed-dashboard]] — 1h (dashboard "viva")
9. [[Roadmap/04-card-premium-all-pages]] + [[Roadmap/05-skeleton-loaders]] — 75 min

### Fase 4 — Audit completo + produzione

10. **Accessibility audit completo** (non solo auth): dashboard, calendar, post editor, chat, appointments, ideas, client portal. Via `accessibility-lead` con tutti i moduli in scope.
11. **Playwright E2E** suite: happy path auth → workspace → post → approval → publish → notification.
12. [[Roadmap/_Production-deploy]] + Sentry + analytics + custom domain → **deploy stabile**.

### Fase 5 — Calendar Sprint 2+3 (se servono)

13. Sprint 2 — Week view (colonne giorno × ore)
14. Sprint 3 — Agenda view (lista cronologica mobile-first)
15. Drag&drop calendar [[Roadmap/08-calendar-drag-drop]]

### Fase 6 — Nice-to-have

16. Dark/light toggle, cron retention media, vitest globals fix, email confirmation polish.

---

## 🧹 Mode operativo per velocità

- **Inline execution** (no subagent per ogni task — conserva token).
- Commit atomici con Conventional Commits.
- Test + typecheck checkpoint ogni **3 task** (non ogni task).
- `accessibility-lead` solo a fine Sprint 1 + a fine Pilastro 4 + audit finale Fase 4.
- Brainstorming skill (`superpowers:brainstorming`) prima di Pilastro 2 (Ayrshare) — è major feature con decisioni da prendere.

## Collegati

- [[_Home]]
- [[_Resume]]
- [[Roadmap]]
- [[Sessions/2026-04-21-a11y-calendar-planning]]
- [[Decisions/2026-04-21-palette-viola-nero-canonica]]
- Plan: `docs/superpowers/plans/2026-04-21-calendar-sprint-1-implementation.md`
- Spec: `docs/superpowers/specs/2026-04-21-calendar-sprint-1-design.md`
