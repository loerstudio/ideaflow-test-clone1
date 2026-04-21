# IdeaFlow Calendar — Sprint 1 Design Spec

> Month view rebuild: unified view of posts, appointments and ideas with filtering, details panel, and a mobile-first drawer.

**Date:** 2026-04-21
**Author:** brainstorming session with Claude
**Status:** proposed (pending user approval)
**Scope:** Sprint 1 of 3 (Month view). Week view (Sprint 2) and Agenda view (Sprint 3) are out of scope.

---

## 1. Problem

The current calendar at `/calendar` is a minimal month grid that only displays scheduled posts. It is:

- **Functionally limited**: no way to see appointments or ideas on the calendar, no filtering, no day detail, overflow `+N` is not clickable.
- **Aesthetically weak**: flat cells, ASCII arrows for navigation, no today/weekend differentiation, no empty state.

The user (freelancer) needs a single place to see all schedulable entities (posts, appointments, ideas with deadline) and switch what is visible via a filter.

## 2. Goal

Rebuild the freelancer calendar `/calendar` (month view) as a **split layout** with:

- A compact header (navigation, month filter, global `+ Nuovo` CTA).
- A **persistent left panel** that shows the currently selected day's events in detail (default: today).
- A **month grid** that displays up to 3 events per day using a unified visual language across the three entity types.
- **Filter dropdown** with multi-select entity types, persisted in `localStorage`.
- A **schema extension** so ideas can have an optional `deadline` and appear on the calendar.

The Sprint must ship a usable MVP. Week view and Agenda view are separate sprints.

## 3. Non-goals (Sprint 1)

Explicitly **not** in scope:

- Week view, Day view, Agenda view (Sprint 2 / Sprint 3).
- Drag-and-drop rescheduling (Roadmap item 08).
- Inline quick-add inside cells (user always navigates to a form).
- Multi-workspace view (the calendar displays only the currently active workspace).
- Platform-specific indicators (IG, LinkedIn, etc.).
- Client-side calendar view (`/client/calendar`) — any changes there are out of scope.
- Activity feed (Roadmap item 07).

## 4. Visual design (approved in brainstorming)

### 4.1 Layout

- **Header (top, full-width)**: `‹ Aprile 2026 › [Oggi-gradient] ………………… [Tutti i tipi ▾] [+ Nuovo]`.
- **Body (below header)** is a two-column grid:
  - **Left panel**: 280 px fixed, `background: --surface-2`, border, rounded 12 px. Persistent. Shows selected day's details.
  - **Right grid**: flex-1, standard 7-column weekday grid. Cells are compact (~110–140 px minimum height).
- **Breakpoint**: the split is active at `lg:` (1024 px) and above. Below, layout collapses to grid-only; tapping a cell opens a drawer (see §4.6).

### 4.2 Header

- Nav group `‹ › Oggi` all on the left next to the title. The `Oggi` button uses the **primary gradient** (`linear-gradient(135deg, #8B47D6, #6D28D9)`) to match the `+ Nuovo` CTA, but with smaller padding (`5px 12px`).
- Filter dropdown `[Tutti i tipi ▾]` on the right.
- Primary CTA `+ Nuovo` on the far right (gradient pill, existing style).
- The filter and the CTA both open menus on click (see §4.5).

### 4.3 Entity visual treatment (mix of D + C, variant V1)

All three entities use a **left border stripe + background tint**. Single 11 px font, 1-line truncate, 3 px left border.

| Entity | Background | Left border | Text color | Notes |
|---|---|---|---|---|
| Post | `rgba(168,85,247,0.12)` | solid `#A855F7` | `--text-primary` | Plain title |
| Appointment | `linear-gradient(135deg, rgba(168,85,247,0.28), rgba(109,40,217,0.14))` | solid `#C084FC` | `#fff`, `font-weight: 500` | `HH:mm` prefix (mono, 10 px, opacity 0.9) |
| Idea | `rgba(192,132,252,0.05)` | dashed `rgba(192,132,252,0.55)` | `--text-muted` italic | Plain text, no time |

### 4.4 Day cells

- Day number in top-left, 12 px / 600 weight, `--text-muted`.
- **Today**: `box-shadow: inset 0 0 0 1.5px var(--accent)` ring + "Oggi" pill (accent-light). Day number switches to `--accent-light`/700.
- **Selected day**: `box-shadow: inset 0 0 0 2px var(--accent-light)` + `background: rgba(192,132,252,0.04)` tint. Day number `--accent-light`/700.
- **Weekend** (Sat, Sun): `background: #0F0E1A` (one tone darker than `--background`).
- **Other-month leading/trailing days**: `opacity: 0.35`, `background: #0A0912`.
- Max 3 event pills per cell. If more, render `+N altri` as a small badge (accent-light, bg 8% accent, 9 px text).

### 4.5 Filter dropdown behavior

- Button label reflects current selection: `Tutti i tipi` when all three are selected, or a count (e.g. `Post + appuntamenti`) otherwise.
- Menu items are **multi-select checkboxes**: Post, Appuntamenti, Idee. At least one must remain selected: when only one checkbox is currently checked, that checkbox is rendered `disabled` (with `aria-disabled="true"` and a tooltip "Almeno un tipo deve essere selezionato") so the user cannot produce an empty calendar.
- Persisted to `localStorage` under key `ideaflow:calendar:filter:v1` as a JSON array (`["post","appointment","idea"]`). Read on mount. Changing the filter updates state and storage synchronously.
- Closes on outside click and on `Esc`.

### 4.6 `+ Nuovo` dropdown

Three items, each is a `<Link>` that navigates to the respective form:

- **Nuovo post** → `/posts/new`
- **Nuovo appuntamento** → `/appointments/new` (route must exist or be created; see §6.4)
- **Nuova idea** → `/ideas/new` (same caveat)

### 4.7 Left panel (day detail)

- Header line: day title (`Mercoledì 15 Aprile`, capitalized) + subtitle (`5 eventi` or `Nessun evento`).
- A row of counter "chips": `2 post`, `2 appuntamenti`, `1 idea`. Only non-zero counts are rendered.
- Full list of events for the selected day, rendered with a larger variant of the same pill styles (6-8 px padding, 12 px font, metadata line showing status / duration / location when available).
- Clicking an event navigates to its page (same as clicking the pill in the grid).
- **Empty state** (selected day has no events): dashed card, "Questo giorno è libero." with a small CTA button inviting to program something.

### 4.8 Empty month state

When `getCalendarEvents` returns 0 events for the visible month **and** the user has not filtered to exclude types (i.e. the calendar is truly empty, not filter-hidden):

- Replace the grid with a centered empty-state card.
- Lucide `Calendar` icon, 48 px, opacity 0.5.
- "Nessun evento questo mese" heading + subtitle + `+ Crea il primo` CTA that opens the `+ Nuovo` menu.

If the empty state is caused by filters hiding everything, show a different message inside the grid area: "Nessun evento per i filtri selezionati" with a `Reimposta filtri` button.

### 4.9 Mobile (< 1024 px)

- Left panel is removed from the layout.
- Grid is full-width, cells sized the same as desktop.
- Tapping a day cell opens a **bottom drawer** (slides up from the bottom) showing the same content as the left panel.
- Drawer behavior:
  - `role="dialog" aria-modal="true"`, focus trap while open.
  - Close on Esc, on tap outside, on swipe-down (nice-to-have — if we don't ship swipe in Sprint 1 it's acceptable), on X button.
  - Returns focus to the cell that triggered it on close.
- The `+ Nuovo` button remains in the header, reachable before the grid in tab order.

## 5. Data model

### 5.1 New migration `011_ideas_deadline.sql`

```sql
alter table public.video_ideas
  add column deadline date null;

comment on column public.video_ideas.deadline is
  'Optional date when the idea should be reviewed or becomes actionable. Nullable: most ideas stay in backlog without deadline.';

create index if not exists video_ideas_deadline_idx
  on public.video_ideas (workspace_id, deadline)
  where deadline is not null;
```

RLS is unchanged: existing policies on `video_ideas` already restrict by workspace membership.

### 5.2 Ideas form change

`IdeaForm` (existing, location to confirm in the implementation plan) gets an optional `deadline` date input below the existing fields. The server action that inserts the idea receives `deadline: string | null` and passes it to the Supabase `insert`.

### 5.3 `CalendarEvent` union type (TypeScript)

Add to `src/lib/types.ts`:

```typescript
export type CalendarEntityType = 'post' | 'appointment' | 'idea'

interface CalendarEventBase {
  id: string
  type: CalendarEntityType
  date: string        // ISO date yyyy-mm-dd used for bucketing into day cells
  title: string
  href: string        // canonical URL for the navigation target
}

export interface CalendarPostEvent extends CalendarEventBase {
  type: 'post'
  status: PostStatus
}

export interface CalendarAppointmentEvent extends CalendarEventBase {
  type: 'appointment'
  time: string        // HH:mm derived from appointment_slots.datetime
  duration_minutes: number
  location: string | null
  slotStatus: SlotStatus
}

export interface CalendarIdeaEvent extends CalendarEventBase {
  type: 'idea'
}

export type CalendarEvent =
  | CalendarPostEvent
  | CalendarAppointmentEvent
  | CalendarIdeaEvent
```

### 5.4 Query aggregator

New module `src/lib/calendar/queries.ts` exports:

```typescript
interface GetCalendarEventsArgs {
  workspaceId: string
  monthStart: Date        // first-of-month at 00:00 local
  monthEnd: Date          // first-of-next-month at 00:00 local
  types: CalendarEntityType[]
}

export async function getCalendarEvents(
  args: GetCalendarEventsArgs
): Promise<CalendarEvent[]>
```

Implementation fetches in parallel (`Promise.all`) from three sources and only queries the sources whose entity type is in `args.types`:

- `posts` where `scheduled_at` is within `[monthStart, monthEnd)` and `workspace_id = args.workspaceId`.
- `appointment_slots` where `datetime` is within the same range, `workspace_id = args.workspaceId`, and `status in ('proposed','confirmed')` (cancelled slots are excluded).
- `video_ideas` where `deadline` is within the same range and `workspace_id = args.workspaceId`.

Each row is mapped to a `CalendarEvent`. Sort by `(date, time?, type)` so that appointments in the same day come out in time order and posts/ideas (no time) follow.

## 6. Components

### 6.1 Page

`src/app/(freelancer)/calendar/page.tsx` (rewrite):

- Resolves active workspace (existing helper).
- If no workspace, renders the existing empty-state.
- Otherwise renders `<CalendarScreen workspaceId={...} />` (new, a client component that owns all state).

Because the filter and selected-day state live client-side and need `localStorage`, the page is thin; the heavy lifting moves to `CalendarScreen`. The initial event fetch happens in the client via a server action called on mount (or a `use`/Suspense pattern — implementation detail). Accept one more network round-trip in exchange for straightforward state management.

> **Note to implementation**: if the team prefers RSC-first, the page can fetch the initial month server-side and pass initial events as props, then reuse a server action for month navigation. Either approach is acceptable; pick the simpler one when writing the plan.

### 6.2 New components

Structure under `src/components/calendar/`:

- `CalendarScreen.tsx` (client) — owns state: `selectedDay`, `filter`, `visibleMonth`, `events`, `drawerOpen`. Renders header + split body. Fetches events on month change.
- `CalendarHeader.tsx` — stateless presentational: props `visibleMonth`, `onPrev`, `onNext`, `onToday`, `filter`, `onFilterChange`, `onNewItem`.
- `CalendarFilter.tsx` — multi-select menu with checkboxes. Persists to `localStorage`.
- `NewItemDropdown.tsx` — three links (Post / Appuntamento / Idea).
- `MonthGrid.tsx` — pure presentational: renders 7 × N grid of `DayCell`. Props include `today`, `selectedDay`, `events`, `onSelectDay`, `onEventClick`.
- `DayCell.tsx` — one cell. Renders up to 3 `EventPill`s + `+N`. Handles cell click (select day) vs event click (navigate). Uses roles described in §7.
- `EventPill.tsx` — one pill, variant-aware (post / appointment / idea). Size variant `compact` (cell) or `detail` (left panel).
- `DayDetailPanel.tsx` — left panel. Stateless: receives `day`, `events`. Shows counters, list, empty state.
- `MobileDrawer.tsx` — bottom drawer for < 1024 px. Wraps `DayDetailPanel`. Handles focus trap, Esc, overlay click.

### 6.3 Existing components touched

- `CalendarView.tsx` + `CalendarDay.tsx`: **delete** once `CalendarScreen` + `MonthGrid` + `DayCell` are in place.
- `IdeaForm.tsx`: add the optional deadline input.
- `src/lib/ideas/actions.ts` (or similar): pass `deadline` through the server action.
- `src/lib/types.ts`: add `deadline` to the `Idea` interface and export the new `CalendarEvent` types.

### 6.4 Route caveat — `Nuovo appuntamento` and `Nuova idea`

Before wiring the `+ Nuovo` menu, verify that `/appointments/new` and `/ideas/new` routes exist. If they don't, the implementation plan must include creating thin wrappers that simply render the existing `SlotForm` / `IdeaForm`. Use existing routes if already available.

## 7. Accessibility requirements

This spec will go through the `accessibility-lead` agent before merge. Baseline requirements:

- Every interactive element is a native `<button>` or `<a>`. No `<div onclick>`.
- **Keyboard navigation**:
  - Tab order: `‹`, month title (not tabbable), `›`, Oggi, filter, +Nuovo, then into grid.
  - Inside the grid, cells are focusable. Enter / Space on a focused cell selects the day and moves focus to the first event in the left panel (or to the empty state CTA).
  - Enter on an event pill navigates to its page.
  - Arrow keys on a focused cell move focus to neighbouring cells (`ArrowLeft/Right/Up/Down`), wrapping across weeks; `Home` / `End` jump to week start / end; `PageUp` / `PageDown` navigate months. This is the ARIA grid pattern; if we cannot land the full pattern in Sprint 1, Tab-only traversal is an acceptable fallback documented as known limitation.
  - Esc closes the drawer on mobile and closes any open dropdown.
- **Screen reader**:
  - Each cell has an accessible name derived from `${weekday} ${day} ${month}, ${n} eventi` (e.g. "Mercoledì 15 Aprile, 5 eventi") via `aria-label`.
  - Today's cell is flagged with `aria-current="date"`.
  - Selected cell is flagged with `aria-selected="true"` inside the grid role.
  - Each event pill exposes the entity type via visually-hidden text (`<span class="sr-only">Post: </span>`) so SR users know the type without relying on border/fill.
  - The left panel announces day changes via a polite live region (e.g. an `aria-live="polite"` region that narrates "Giorno selezionato: Mercoledì 15 Aprile, 5 eventi").
- **Contrast**: palette is already AA-conformant post-ADR 2026-04-21. New chip / badge colours in this spec inherit `--accent-light` on `--surface-2` which exceeds 7:1.
- **Mobile drawer**: `role="dialog"`, `aria-modal="true"`, `aria-labelledby` pointing to the day title; focus trap while open; Esc closes; focus returns to triggering cell.
- **Reduced motion**: drawer slide and any `translateY` hover animations are disabled under `prefers-reduced-motion: reduce`.

## 8. Tests

Vitest coverage target:

- `src/lib/calendar/queries.ts` — unit tests with a mocked Supabase client: filter by types, correct date ranges, cancelled slots excluded, sort order.
- `src/test/calendar/EventPill.test.tsx` — renders three variants with correct classes, time prefix for appointment only.
- `src/test/calendar/DayCell.test.tsx` — shows up to 3 events, `+N` when more, cell click selects day, event click navigates (use spy on `router.push`).
- `src/test/calendar/CalendarFilter.test.tsx` — menu opens on click, toggles items, writes to `localStorage`, reads on mount, cannot unselect last type.
- `src/test/calendar/DayDetailPanel.test.tsx` — renders chips for non-zero counts, empty state when no events, each pill exposes the entity type label to SR.
- `src/test/calendar/MobileDrawer.test.tsx` — opens on cell tap (< 1024 px mocked via matchMedia), Esc closes, focus trap, aria attributes.

Update the existing `src/test/calendar/CalendarView.test.tsx` or replace it with `CalendarScreen.test.tsx` depending on which is still relevant after the rewrite.

Typecheck passes. No new lint warnings.

## 9. Performance notes

- Each month query hits three tables. For the expected scale (a freelancer with a handful of workspaces) this is trivial. The combined query returns well under 1000 rows per month.
- The left panel filters events client-side (since we already fetched the whole month). No extra query on day selection.
- Drawer and filter menu are code-split via `next/dynamic` only if bundle analysis flags them as heavy; default is eager import (simpler).

## 10. Rollout and risk

- Work happens on branch `feat/foundation-auth` or a dedicated `feat/calendar-sprint-1` branch — the plan will decide.
- The existing `/calendar` page continues to work during the transition (we do not delete files until the new components are wired in the final step of the plan).
- Migration `011_ideas_deadline.sql` is additive and reversible: `alter table ... drop column deadline` rolls back.
- The `IdeaForm` change is backwards compatible: the column is nullable, old clients send `null`.

## 11. Acceptance criteria

The Sprint ships when:

1. `/calendar` on desktop (≥ 1024 px) shows the split layout as designed, with today selected by default and all three entity types present when the filter is "Tutti i tipi".
2. The filter dropdown changes which entity types render and persists across reloads via `localStorage`.
3. Clicking a day cell (not an event) updates the left panel.
4. Clicking an event on the grid or in the panel navigates to the entity's page.
5. `+ Nuovo` opens a menu with three working links.
6. On viewports < 1024 px, a cell tap opens a bottom drawer with the same content; the drawer closes via Esc, outside tap, and a visible close button.
7. The ideas form accepts an optional deadline and the idea then appears on the calendar.
8. All listed vitest suites pass; typecheck clean.
9. The accessibility-lead agent approves the PR (§7 requirements) or flags only non-blocking polish items.

## 12. Deferred to Sprint 2 / Sprint 3

- **Sprint 2** — Week view (7 × hours grid), appointment-centric.
- **Sprint 3** — Agenda view (chronological list), mobile-first.

Both are independent and can be prioritised against other roadmap items after Sprint 1 ships.

## References

- ADR [[Decisions/2026-04-21-palette-viola-nero-canonica]] — canonical palette.
- Vault [[Features/Design-system]] — tokens and utilities.
- Vault [[Architecture/Data-model]] — existing schema for `video_ideas`, `appointment_slots`, `posts`.
- Accessibility hooks — all UI changes pass the global `accessibility-lead` gate before merge.
- Previous audit commits: `0c46dc6`, `6595f84` — set the baseline for a11y standards applied to auth flow; same bar applies here.
