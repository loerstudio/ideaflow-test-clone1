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
3. Ultima sessione: [[Sessions/2026-04-21-pilastri-3-5-and-bugfixes]]

### 2. Prima risposta all'utente: diagnostica dropdown

**La prima cosa da fare è risolvere il bug dropdown positioning** che è rimasto aperto a fine sessione scorsa dopo due tentativi.

### 3. Diagnostica richiesta

Prima di scrivere altro codice, chiedi all'utente di:
1. Aprire DevTools console nel browser
2. Cliccare su **palestra_demo2** (WorkspaceSwitcher) o un altro dropdown
3. Copiare l'output dei `console.log` che stiamo per aggiungere temporaneamente

Poi aggiungi questo log in `src/components/ui/DropdownPortal.tsx` dentro `measure()`:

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
- ancestor con transform/filter/contain che crea un containing block rotto

---

## 📸 Stato al momento dell'handoff

- **Data**: 2026-04-21 (tarda sera)
- **Branch**: `feat/foundation-auth` — pushed, synced con origin
- **Ultimo commit**: `0e26c95` (dropdown viewport-pinned wrapper — NON RISOLVE ancora)
- **Test**: 134/134 vitest passing · 0 errori TS app code
- **DB**: 13 migrations · Supabase `omopmpyqgnfhjrggxsgg`
- **Email confirmation**: ✅ attivato dashboard
- **Pilastri completati**: 5 (email confirmation), 3 (invitations token)
- **Pilastri aperti**: 4 (bottom-bar mobile), 2 (Ayrshare)
- **Bug aperto**: 🔴 dropdown menu si aprono in fondo alla pagina invece che attaccati al trigger

## Priorità di esecuzione (ordinata)

### 🔴 PRIMA di tutto — Bug dropdown positioning

Menu si apre a y≈940 quando trigger è a y≈290. Due fix non hanno risolto:
- `f6f877a` portal con `position: fixed`
- `0e26c95` wrapper viewport-pinned + absolute inside

Vedi [[Sessions/2026-04-21-pilastri-3-5-and-bugfixes#problema-aperto-dropdown-positioning]].

Step consigliati:
1. Chiedi console.log output (vedi "Diagnostica richiesta" sopra).
2. Grep su tutti i file CSS/JSX per `transform:`, `filter:`, `backdrop-filter:`, `contain:`, `will-change`.
3. Verifica che non esistano import vecchi di DropdownPortal da altre location.
4. Prova a restartare dev server dall'utente (hot-reload potrebbe non aver preso i fix).

Se la diagnostica mostra rect corretto ma menu in posizione sbagliata → problema di CSS/browser. Possibili soluzioni:
- Usare native HTML `<dialog>` element (Chrome/Safari supportano `showModal()` con positioning anchor)
- Installare libreria dedicata `@floating-ui/react`
- Render inline (non portal) con `isolation: isolate` sui parent e z-index altissimo

### 🟡 Dopo dropdown risolto — Pilastro 4

[[Roadmap/06-bottom-bar-mobile]] — 1h. Bottom-bar mobile con 5 tab (Calendar, Post, Chat, Idee, Profilo) stile Android. ~60% traffico mobile oggi mal servito.

### 🟢 Poi — Pilastro 2

[[Roadmap/11-ayrshare-social-publishing]] — 4h + brainstorm. Publishing reale multi-social via Ayrshare API gateway. Sblocca 70% del valore di prodotto.

### Fase 3 — Production

- [[Roadmap/12-signed-upload-url-refactor]] — 1.5h
- [[Roadmap/_Production-deploy]] — 4-6h (Sentry, analytics, TZ=Europe/Rome, ffmpeg runtime)

---

## 🧹 Mode operativo per velocità

- **Inline execution** (no subagent per ogni task — conserva token).
- `accessibility-lead` solo a fine Pilastro o quando bloccati su a11y.
- Commit atomici con Conventional Commits.
- Test + typecheck checkpoint ogni **3 task**.

## File di riferimento primari

- Portal sospetto: `src/components/ui/DropdownPortal.tsx`
- Consumer dropdown: `src/components/calendar/CalendarFilter.tsx`, `src/components/calendar/NewItemDropdown.tsx`, `src/components/layout/WorkspaceSwitcher.tsx`, `src/components/notifications/NotificationBell.tsx`
- Layout container: `src/app/(freelancer)/layout.tsx`
- CSS globale: `src/app/globals.css`
- Session log completa: [[Sessions/2026-04-21-pilastri-3-5-and-bugfixes]]

## Collegati

- [[_Home]]
- [[_Resume]]
- [[Roadmap]]
- [[Sessions/2026-04-21-pilastri-3-5-and-bugfixes]]
- [[Sessions/2026-04-21-calendar-sprint-1]]
