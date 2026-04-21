---
type: handoff
tags: [handoff, restart, briefing]
aliases: [NextSession, Handoff]
date: 2026-04-21
status: active
---

# 🚦 NEXT SESSION — handoff

> **L'utente ha eseguito un `/clear` ed è ripartito. Questa nota è il punto di ingresso della nuova sessione.**

## Lettura minima iniziale (< 2k token)

1. Questo file `_NextSession.md`
2. Ultima sessione: [[Sessions/2026-04-21-pilastri-3-5-and-bugfixes]]
3. [[_Resume]] solo se serve orientamento generale

Per contesto strategico: [[Macro-roadmap]]. Per TODO tattici: [[Roadmap.base]].

## 📸 Stato snapshot

- **Data handoff**: 2026-04-21 (tarda sera)
- **Branch**: `feat/foundation-auth` — pushed, synced con origin
- **Ultimo commit**: `0e26c95` (dropdown viewport-pinned wrapper — NON RISOLVE ancora)
- **Test**: 134/134 vitest passing · 0 errori TS app code
- **DB**: 13 migrations · Supabase `omopmpyqgnfhjrggxsgg`
- **Pilastri completati**: 5 (email confirmation), 3 (invitations token)
- **Pilastri aperti**: 4 (bottom-bar mobile), 2 (Ayrshare)
- **Bug aperto**: 🔴 dropdown menu si aprono in fondo alla pagina invece che attaccati al trigger

---

## 🔴 Priorità 1 — Bug dropdown positioning

Menu si apre a y≈940 quando trigger è a y≈290. Due fix non hanno risolto:
- `f6f877a` portal con `position: fixed`
- `0e26c95` wrapper viewport-pinned + absolute inside

Vedi [[Sessions/2026-04-21-pilastri-3-5-and-bugfixes#problema-aperto-dropdown-positioning]].

### Diagnostica richiesta

Prima di scrivere altro codice, chiedi all'utente di:
1. Aprire DevTools console nel browser
2. Cliccare su **palestra_demo2** (WorkspaceSwitcher) o un altro dropdown
3. Copiare l'output dei `console.log` che stiamo per aggiungere temporaneamente

Aggiungi questo log in `src/components/ui/DropdownPortal.tsx` dentro `measure()`:

```ts
console.log('DropdownPortal measure', {
  trigger: triggerRef.current,
  rect: triggerRef.current?.getBoundingClientRect(),
  viewportH: window.innerHeight,
  viewportW: window.innerWidth,
  menuH: menuRef.current?.offsetHeight,
  scrollX: window.scrollX,
  scrollY: window.scrollY,
})
```

Con i valori reali si capisce se il problema è:
- misurazione errata del trigger rect
- rendering/CSS che ignora le coords calcolate
- ancestor con `transform:`/`filter:`/`contain:` che crea un containing block rotto

### Step consigliati

1. Chiedi console.log output.
2. Grep su tutti i file CSS/JSX per `transform:`, `filter:`, `backdrop-filter:`, `contain:`, `will-change`.
3. Verifica che non esistano import vecchi di DropdownPortal da altre location.
4. Prova restart dev server (hot-reload potrebbe non aver preso i fix).

Se la diagnostica mostra rect corretto ma menu in posizione sbagliata → problema CSS/browser. Possibili soluzioni:
- Native HTML `<dialog>` + `showModal()` (Chrome/Safari supportano positioning anchor)
- Libreria dedicata `@floating-ui/react`
- Render inline (no portal) con `isolation: isolate` sui parent + z-index altissimo

### File di riferimento

- Portal sospetto: `src/components/ui/DropdownPortal.tsx`
- Consumer dropdown: `src/components/calendar/CalendarFilter.tsx`, `src/components/calendar/NewItemDropdown.tsx`, `src/components/layout/WorkspaceSwitcher.tsx`, `src/components/notifications/NotificationBell.tsx`
- Layout container: `src/app/(freelancer)/layout.tsx`
- CSS globale: `src/app/globals.css`

## 🟡 Priorità 2 — Dopo dropdown risolto: Pilastro 4

[[Roadmap/06-bottom-bar-mobile]] — 1h. Bottom-bar mobile con 5 tab (Calendar, Post, Chat, Idee, Profilo) stile Android. ~60% traffico mobile oggi mal servito.

## 🟢 Priorità 3 — Pilastro 2

[[Roadmap/11-ayrshare-social-publishing]] — 4h + brainstorm. Publishing reale multi-social via Ayrshare API gateway. Sblocca 70% del valore di prodotto.

## Fase 3 — Production

- [[Roadmap/12-signed-upload-url-refactor]] — 1.5h
- [[Roadmap/_Production-deploy]] — 4-6h (Sentry, analytics, TZ=Europe/Rome, ffmpeg runtime)

---

## 🧹 Mode operativo per velocità

- **Inline execution** (no subagent per ogni task — conserva token).
- `accessibility-lead` solo a fine Pilastro o quando bloccati su a11y.
- Commit atomici con Conventional Commits.
- Test + typecheck checkpoint ogni **3 task**.

## Collegati

- [[_Home]]
- [[_Resume]]
- [[Macro-roadmap]]
- [[Sessions/2026-04-21-pilastri-3-5-and-bugfixes]]
- [[Sessions/2026-04-21-calendar-sprint-1]]
