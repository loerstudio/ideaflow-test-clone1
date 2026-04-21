---
type: session
tags: [session, sprint, log, a11y, calendar]
date: 2026-04-21
status: in-progress
---

# Sessione 2026-04-21 — a11y auth + calendar planning + Sprint 1 start

## TL;DR

- Installato plugin globale `Community-Access/accessibility-agents` (51 agenti WCAG, 3 hook enforcement).
- Audit WCAG 2.2 AA del flusso auth: rilevati 5 blocker + 7 quick wins. Tutti risolti.
- Vault Obsidian ristrutturato: Roadmap atomica, _Resume compatto, Templates/, _Archive/, gitignore .obsidian parziale.
- Design-skills (40 note) archiviate in `_Archive/` fuori da graph + search.
- Decisione palette viola/nero canonica (ADR).
- Fix dropdown WorkspaceSwitcher (z-index + a11y semantics).
- Brainstorm + spec + plan del calendario Sprint 1 (month view).
- Calendar Sprint 1 in corso: Task 1-4/20 completi.

## Cosa abbiamo fatto

### 1. Installer accessibility-agents

`curl | bash` ispezionato prima di eseguire. Repo `Community-Access/accessibility-agents` legit (233⭐ MIT). Installato global con `--global --yes` (no Copilot/Codex/Gemini).

Installati:
- 51 agenti specialisti (accessibility-lead coordinator, wcag-guide, contrast-master, forms-specialist, keyboard-navigator, screen-reader-lab, playwright-scanner, mobile, pdf, office, markdown, ...).
- 3 hook enforcement: UserPromptSubmit (detect UI keywords), PreToolUse (blocca edit UI), PostToolUse (unlocks).
- Auto-update daily 9 AM via launchd.

### 2. Audit + fix WCAG auth flow

Delegato a `accessibility-lead`, review dei 5 file `(auth)/layout.tsx + login/page.tsx + register/page.tsx + LoginForm.tsx + RegisterForm.tsx + globals.css`.

**Blocker risolti** (commit `0c46dc6`):
- C1 (SC 3.3.1 + 4.1.3): `aria-invalid` + `aria-describedby` su errori
- C2 (SC 3.3.1 + 2.4.3): `flushSync` + `errorRef.focus()` post-errore
- C3 (SC 2.1.1 + 4.1.2): radio custom → `<fieldset>` + `<input type="radio">` nativo + `peer-*` Tailwind
- C4 (SC 1.4.3): gradient submit `#A855F7→#6D28D9` → `#8B47D6→#6D28D9` (contrast 5.35:1, AA pass)
- C5 (SC 2.4.7): moot con C3

**Quick wins** (commit `0c46dc6`):
- M1: h2 "Accedi"/"Crea account" → h1 + mobile brand demoto a `<p>`
- M2: `aria-busy` + live region sr-only
- M3: AlertCircle icon + `text-red-300` + panel red
- M5: hint password persistente + `aria-describedby`
- M6: `autocomplete` email / current-password / new-password / name
- m10: `export const metadata` per-page title

**Polish pass** (commit `6595f84`):
- m2: `--text-muted #7A7895` → `#908DA8` (4.16:1 FAIL → 5.67:1 PASS AA)
- m5: `.skip-link` utility + `id="main"` su (auth) layout
- m7: `<aside>` → `<section aria-label>`
- m4: rimosso dead `border-radius: 6px` da `:focus-visible`
- Cleanup `emailRef` dead code in LoginForm

Re-verifica accessibility-lead: **GO per merge**.

### 3. Vault Obsidian restructure

Commit `8bc24c7` + `a297ead`:
- `Roadmap.md` monolitico → `Roadmap/` con 16 note atomiche (01-15 + `_Production-deploy.md`) + index Dataview.
- `_Resume.md` ridotto da 1078 tok → 593 tok (-45%). Setup CLI/env spostato in `Operations/Development.md`.
- `Design-skills/` (40 note, 48% del vault) → `_Archive/` + `userIgnoreFilters` in `app.json`.
- `Templates/` con 5 scaffold (roadmap-item, decision-adr, feature, session, migration).
- `_Home.md` ora usa query Dataview per Features + Sessions live.
- Plugin community installati: Dataview, Templater, Linter, Tag Wrangler.
- `.gitignore` share di `.obsidian/app.json`, `core-plugins.json`, `templates.json`, `community-plugins.json`, `plugins/*/manifest.json`; ignora `workspace.json` e `plugins/*/data.json`.
- Orfani grafo 12 → 0 (aggiunti `## Collegati` su ogni roadmap item).

Token entry-point: 3321 → 1452 (-56%).

### 4. Fix WorkspaceSwitcher dropdown

Bug utente: dropdown workspace illeggibile dietro ad altro contenuto.

**Causa**: `TopBar` usa `backdrop-blur-xl` → stacking context isolato. Dropdown con `z-20` finiva sotto altri elementi (NotificationBell usa `z-50`).

**Fix** (commit `7cbf151`):
- Menu: `z-20` → `z-50`. Backdrop: `z-10` → `z-40`.
- `--surface` → `--surface-2` + `backdrop-blur-xl` + shadow multi-layer.
- A11y: `aria-expanded`, `aria-haspopup="menu"`, `aria-controls`, `role="menu"`, `role="menuitemradio" aria-checked`, chevron rotate 180°, Esc chiude + focus ritorno.

Pattern documentato in [[Operations/Troubleshooting]] sezione UI.

### 5. Calendar Sprint 1 — brainstorm + spec + plan

Brainstorm visuale con Obsidian non-applicabile, uso `superpowers:brainstorming` + visual companion browser (mockup HTML).

**Decisioni prese**:
- **Job calendario**: planning + execution hub + content review + appuntamenti (con filtro dropdown tipi).
- **Entità**: post + appuntamenti + idee (richiede migration `deadline date null` su `video_ideas`).
- **Viste**: Mese (Sprint 1) + Settimana (Sprint 2) + Agenda (Sprint 3).
- **Scope Sprint 1**: month view + filtro tipi + migration idee + visualizzazione 3 tipi + split layout con pannello sinistro.
- **Visual**: mix D+C V1 (border stripe + background per tipo). Post viola tenue · Appt gradient + orario · Idea tratteggiata muted.
- **Layout**: header C compatto (‹ Aprile 2026 › Oggi[gradient] / [Tutti i tipi ▾] / [+ Nuovo]) + split body panel sinistro 280px + grid dx.
- **Behavior**: click evento → naviga pagina dedicata. Click cella → seleziona giorno + aggiorna pannello. Popover inline rimosso (pannello unico source).
- **Mobile**: drawer da sotto al click cella.
- **Overflow**: max 3 eventi + "+N" cliccabile (seleziona giorno).
- **Empty state**: mese vuoto = card dashed con icona Calendar + CTA.

**Spec**: `docs/superpowers/specs/2026-04-21-calendar-sprint-1-design.md` (commit `44d6fe9`).
**Plan**: `docs/superpowers/plans/2026-04-21-calendar-sprint-1-implementation.md` 20 task (commit `9e062fb`).

### 6. Calendar Sprint 1 — esecuzione subagent-driven

Task completati (commit):
- **T1** `bcc2be4`: migration `011_ideas_deadline.sql` (applied via MCP).
- **T2** `756c58f`: vault doc `Migrations/011-ideas-deadline.md` + `_Index.md`.
- **T3** `267627e`: types `VideoIdea.deadline` + `CalendarEvent` discriminated union.
- **T4** `e73923d`: `src/lib/calendar/dates.ts` + 6 test (TDD, `monthStart`, `monthEnd`, `groupEventsByDay`, `formatDayTitle`).

**Nota TZ**: `monthStart/monthEnd` producono `Date` in local time + `.toISOString()` in Task 5 → assume server TZ = Europe/Rome. Da forzare `TZ=Europe/Rome` in Vercel env OR rewrite helpers con offset esplicito.

## Test status fine sessione (parziale — sprint in corso)

- 81/81 vitest passing (75 pre-esistenti + 6 nuovi T4)
- 0 errori TypeScript app code (67 test globals pre-esistenti)
- MCP Supabase `apply_migration` + `execute_sql` funzionanti

## Commit fatti oggi

```
9e062fb docs(plan): calendar Sprint 1 implementation plan (20 tasks)
44d6fe9 docs(spec): calendar Sprint 1 design — month view split layout
7cbf151 fix(ui): WorkspaceSwitcher dropdown z-index + a11y semantics
a297ead docs(vault): link roadmap items to parents so graph shows no orphans
8bc24c7 docs(vault): restructure for Obsidian + token efficiency
6595f84 style(a11y): polish pass — close pre-existing minor findings
0c46dc6 feat(a11y): WCAG 2.2 AA compliance for auth flow
bcc2be4 feat(db): add optional deadline to video_ideas (migration 011)
756c58f docs(vault): migration 011 — ideas.deadline
267627e feat(types): add VideoIdea.deadline + CalendarEvent union
e73923d feat(calendar): date helpers with tests
9a76e81 chore(vault): obsidian graph config drift
```

## TODO continuazione Sprint 1 (Task 5-20)

Vedi [[Roadmap]] e il plan in `docs/superpowers/plans/2026-04-21-calendar-sprint-1-implementation.md`.

**Residual (16 task)**:
- Data layer: T5 queries aggregator, T6 server action
- UI components: T7 EventPill, T8 DayCell, T9 MonthGrid, T10 DayDetailPanel, T11 CalendarFilter, T12 NewItemDropdown, T13 CalendarHeader, T14 MobileDrawer, T15 CalendarScreen
- Feature: T16 IdeaForm deadline
- Wiring: T17 rewire /calendar, T18 delete vecchio CalendarView
- Quality: T19 accessibility-lead review, T20 final test + push + session log update

## Come riprendere

1. Apri Obsidian su `docs/vault/`.
2. Leggi [[_Home]] per stato corrente.
3. Leggi [[_Resume]] per briefing rapido.
4. Apri spec (`docs/superpowers/specs/2026-04-21-calendar-sprint-1-design.md`) e plan (`docs/superpowers/plans/2026-04-21-calendar-sprint-1-implementation.md`).
5. `cd /Users/trilligianni/ideaflow && npm run dev` per server.
6. Continuare da Task 5 del plan.

## Collegati
- [[_Home]]
- [[Roadmap]]
- [[Features/Auth]]
- [[Features/Design-system]]
- [[Decisions/2026-04-21-palette-viola-nero-canonica]]
- [[Migrations/011-ideas-deadline]]
- [[Operations/Troubleshooting]]
- [[Sessions/2026-04-20-sprint]]
- Spec: `docs/superpowers/specs/2026-04-21-calendar-sprint-1-design.md`
- Plan: `docs/superpowers/plans/2026-04-21-calendar-sprint-1-implementation.md`
