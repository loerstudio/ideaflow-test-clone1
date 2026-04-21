# Calendar Sprint 1 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Rebuild the freelancer month calendar as a split layout that shows posts, appointments, and ideas (with deadline) in a unified visual language, with a persistent day-detail panel, multi-select entity filter, and a mobile bottom drawer.

**Architecture:** The page at `/calendar` stays a React Server Component that resolves the active workspace and fetches the initial month via a new `getCalendarEvents` aggregator. State (month navigation, filter, selected day, drawer open) lives in a client `CalendarScreen` component. Month navigation triggers a server action that re-fetches events. The three entity types share a single `EventPill` primitive. Ideas get a new nullable `deadline date` column via migration `011`.

**Tech Stack:** Next.js 16.2 (App Router, RSC + Server Actions) · Supabase (`@supabase/ssr`, `@supabase/supabase-js`) · TypeScript · Tailwind CSS v4 · lucide-react · Vitest + React Testing Library · Supabase MCP for migrations

**Spec:** [`docs/superpowers/specs/2026-04-21-calendar-sprint-1-design.md`](../specs/2026-04-21-calendar-sprint-1-design.md) · commit `44d6fe9`

**Branch:** continue on `feat/foundation-auth` (no dedicated branch — the project works directly on the feature branch per `_Resume.md`).

---

## File map

### New files

| Path | Responsibility |
|---|---|
| `supabase/migrations/011_ideas_deadline.sql` | Add `deadline date null` to `video_ideas` + filtered index |
| `docs/vault/Migrations/011-ideas-deadline.md` | Vault doc for the migration |
| `src/lib/calendar/dates.ts` | Pure date helpers: `monthStart`, `monthEnd`, `groupEventsByDay`, `formatDayTitle` |
| `src/lib/calendar/queries.ts` | `getCalendarEvents` aggregator over posts + appointment_slots + video_ideas |
| `src/lib/calendar/actions.ts` | Server action `fetchCalendarMonth` for client-driven month navigation |
| `src/components/calendar/EventPill.tsx` | Shared event rendering (post / appointment / idea, compact / detail sizes) |
| `src/components/calendar/DayCell.tsx` | One day cell in the month grid |
| `src/components/calendar/MonthGrid.tsx` | 7-column month grid with weekday header + cells |
| `src/components/calendar/DayDetailPanel.tsx` | Left panel for selected day's events |
| `src/components/calendar/CalendarFilter.tsx` | Multi-select entity filter dropdown with localStorage persistence |
| `src/components/calendar/NewItemDropdown.tsx` | "+ Nuovo" menu with links to post / appt / idea forms |
| `src/components/calendar/CalendarHeader.tsx` | Top bar: nav + title + Oggi + filter + CTA |
| `src/components/calendar/MobileDrawer.tsx` | Bottom drawer for < 1024 px, wraps `DayDetailPanel` |
| `src/components/calendar/CalendarScreen.tsx` | Client orchestrator: owns state, renders header + split body |
| `src/test/calendar/dates.test.ts` | Tests for date helpers |
| `src/test/calendar/queries.test.ts` | Tests for `getCalendarEvents` with mocked Supabase |
| `src/test/calendar/EventPill.test.tsx` | Renders 3 variants + 2 sizes |
| `src/test/calendar/DayCell.test.tsx` | Click handlers, overflow `+N`, selected/today states |
| `src/test/calendar/DayDetailPanel.test.tsx` | Chips, empty state, sr-only entity labels |
| `src/test/calendar/CalendarFilter.test.tsx` | localStorage persistence, disabled-last behavior |
| `src/test/calendar/MobileDrawer.test.tsx` | Esc close, aria attributes |

### Modified files

| Path | Change |
|---|---|
| `src/lib/types.ts` | Add `deadline` to `VideoIdea`; add `CalendarEntityType`, `CalendarEvent` union |
| `src/lib/ideas/actions.ts` | `submitIdea` accepts `deadline: string \| null` |
| `src/components/ideas/IdeaForm.tsx` | Add optional deadline date input |
| `src/test/ideas/IdeaForm.test.tsx` | Cover deadline input |
| `src/app/(freelancer)/calendar/page.tsx` | Replace `CalendarView` with `CalendarScreen` and new data flow |

### Deleted files (final task)

| Path | Reason |
|---|---|
| `src/components/calendar/CalendarView.tsx` | Superseded by `CalendarScreen` + `MonthGrid` |
| `src/components/calendar/CalendarDay.tsx` | Superseded by `DayCell` |
| `src/test/calendar/CalendarView.test.tsx` | Tests rewritten per new components |

---

## Task 1: Database migration — add `deadline` to `video_ideas`

**Files:**
- Create: `supabase/migrations/011_ideas_deadline.sql`

- [ ] **Step 1: Write the migration SQL**

```sql
-- supabase/migrations/011_ideas_deadline.sql
--
-- Adds an optional deadline date to video_ideas so ideas can appear on
-- the calendar. Nullable: ideas without a deadline stay in backlog and
-- do NOT show up on the calendar. See calendar Sprint 1 spec.

alter table public.video_ideas
  add column if not exists deadline date null;

comment on column public.video_ideas.deadline is
  'Optional date when the idea should be reviewed or becomes actionable. Ideas with deadline = null are backlog only and do not appear on the calendar.';

-- Partial index: only rows with a deadline are indexed (most ideas are
-- null). Query pattern is "give me ideas with deadline in month range
-- for this workspace".
create index if not exists video_ideas_deadline_idx
  on public.video_ideas (workspace_id, deadline)
  where deadline is not null;
```

- [ ] **Step 2: Apply migration via Supabase MCP**

Use the `apply_migration` MCP tool (this registers in `schema_migrations` automatically):

- Name: `011_ideas_deadline`
- Query: full content of the file above

- [ ] **Step 3: Verify column exists**

Use MCP `execute_sql`:

```sql
select column_name, data_type, is_nullable
from information_schema.columns
where table_schema = 'public'
  and table_name = 'video_ideas'
  and column_name = 'deadline';
```

Expected output: one row, `deadline | date | YES`.

- [ ] **Step 4: Commit**

```bash
git add supabase/migrations/011_ideas_deadline.sql
git commit -m "feat(db): add optional deadline to video_ideas (migration 011)"
```

---

## Task 2: Vault documentation for migration 011

**Files:**
- Create: `docs/vault/Migrations/011-ideas-deadline.md`
- Modify: `docs/vault/Migrations/_Index.md`

- [ ] **Step 1: Create the migration doc**

```markdown
---
type: migration
status: applied
tags: [migration, ideas, calendar]
date: 2026-04-21
---

# 011 — Ideas deadline

**File**: `supabase/migrations/011_ideas_deadline.sql`

## Scopo

Aggiunge `deadline date null` a `video_ideas` per permettere alle idee di apparire sul calendario. Abilita la visualizzazione unified di post + appuntamenti + idee (Sprint 1 calendar).

## Tabelle / colonne

- `video_ideas`:
  - +`deadline date null` — opzionale. Le idee con `deadline = null` restano solo in backlog.

## Indici

- `video_ideas_deadline_idx (workspace_id, deadline) where deadline is not null` — partial index, usato dalla query mensile del calendario.

## Policy

Invariate. Le RLS esistenti su `video_ideas` già restringono per workspace membership.

## Rollback

```sql
drop index if exists public.video_ideas_deadline_idx;
alter table public.video_ideas drop column if exists deadline;
```

## Collegati
- [[Migrations/_Index]]
- [[Features/Ideas-chat-appointments]]
- Spec: `docs/superpowers/specs/2026-04-21-calendar-sprint-1-design.md`
```

- [ ] **Step 2: Append to `_Index.md`**

Modify `docs/vault/Migrations/_Index.md` and add one line at the end of the migration list:

```markdown
- [[011-ideas-deadline]] — 2026-04-21 — Optional deadline date on `video_ideas` so ideas appear on the calendar.
```

- [ ] **Step 3: Commit**

```bash
git add docs/vault/Migrations/011-ideas-deadline.md docs/vault/Migrations/_Index.md
git commit -m "docs(vault): migration 011 — ideas.deadline"
```

---

## Task 3: Update TypeScript types

**Files:**
- Modify: `src/lib/types.ts`

- [ ] **Step 1: Add `deadline` field to `VideoIdea`**

Find the `VideoIdea` interface and add the `deadline` field. Example addition (the exact interface name may differ; the field to add is `deadline: string | null` with Supabase-serialized date):

```typescript
export interface VideoIdea {
  // …existing fields…
  deadline: string | null
}
```

- [ ] **Step 2: Add calendar-specific types**

Append to the end of `src/lib/types.ts`:

```typescript
// ───── Calendar ─────

export type CalendarEntityType = 'post' | 'appointment' | 'idea'

export interface CalendarEventBase {
  id: string
  type: CalendarEntityType
  date: string // ISO yyyy-mm-dd, used to bucket events into day cells
  title: string
  href: string // canonical navigation target
}

export interface CalendarPostEvent extends CalendarEventBase {
  type: 'post'
  status: PostStatus
}

export interface CalendarAppointmentEvent extends CalendarEventBase {
  type: 'appointment'
  time: string // HH:mm derived from datetime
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

If `PostStatus` and `SlotStatus` are not already exported from this file, also export them (they exist per the vault data-model documentation — copy the existing definitions from wherever they live).

- [ ] **Step 3: Typecheck**

Run:

```bash
cd /Users/trilligianni/ideaflow && npx tsc --noEmit 2>&1 | grep -v "test/" | grep -v "Cannot find name"
```

Expected output: empty (no app code errors).

- [ ] **Step 4: Commit**

```bash
git add src/lib/types.ts
git commit -m "feat(types): add VideoIdea.deadline + CalendarEvent union"
```

---

## Task 4: Date helpers (TDD)

**Files:**
- Create: `src/lib/calendar/dates.ts`
- Create: `src/test/calendar/dates.test.ts`

- [ ] **Step 1: Write the failing tests**

```typescript
// src/test/calendar/dates.test.ts
import { describe, it, expect } from 'vitest'
import {
  monthStart,
  monthEnd,
  groupEventsByDay,
  formatDayTitle,
} from '@/lib/calendar/dates'
import type { CalendarEvent } from '@/lib/types'

describe('monthStart', () => {
  it('returns first of month at 00:00 local', () => {
    const d = monthStart(2026, 3) // April (0-indexed)
    expect(d.getFullYear()).toBe(2026)
    expect(d.getMonth()).toBe(3)
    expect(d.getDate()).toBe(1)
    expect(d.getHours()).toBe(0)
  })
})

describe('monthEnd', () => {
  it('returns first of NEXT month at 00:00 local', () => {
    const d = monthEnd(2026, 3) // April -> should be 1 May
    expect(d.getFullYear()).toBe(2026)
    expect(d.getMonth()).toBe(4)
    expect(d.getDate()).toBe(1)
  })

  it('handles December to January rollover', () => {
    const d = monthEnd(2026, 11) // December -> 1 Jan 2027
    expect(d.getFullYear()).toBe(2027)
    expect(d.getMonth()).toBe(0)
    expect(d.getDate()).toBe(1)
  })
})

describe('groupEventsByDay', () => {
  const events: CalendarEvent[] = [
    { id: 'p1', type: 'post', date: '2026-04-15', title: 'A', href: '/x', status: 'ready' },
    { id: 'a1', type: 'appointment', date: '2026-04-15', title: 'B', href: '/y', time: '14:30', duration_minutes: 60, location: null, slotStatus: 'confirmed' },
    { id: 'i1', type: 'idea', date: '2026-04-16', title: 'C', href: '/z' },
  ]

  it('buckets events by ISO date', () => {
    const grouped = groupEventsByDay(events)
    expect(grouped.get('2026-04-15')?.length).toBe(2)
    expect(grouped.get('2026-04-16')?.length).toBe(1)
    expect(grouped.get('2026-04-17')).toBeUndefined()
  })

  it('returns a Map keyed by ISO date', () => {
    const grouped = groupEventsByDay(events)
    expect(grouped).toBeInstanceOf(Map)
  })
})

describe('formatDayTitle', () => {
  it('returns italian long-form day title, capitalized', () => {
    // 2026-04-15 is Wednesday
    expect(formatDayTitle(new Date(2026, 3, 15))).toBe('Mercoledì 15 Aprile')
  })
})
```

- [ ] **Step 2: Run tests, expect FAIL**

```bash
cd /Users/trilligianni/ideaflow && npx vitest run src/test/calendar/dates.test.ts
```

Expected: FAIL — module not found.

- [ ] **Step 3: Implement `dates.ts`**

```typescript
// src/lib/calendar/dates.ts
import type { CalendarEvent } from '@/lib/types'

/**
 * First day of the given month at 00:00 local time.
 * @param month 0-indexed (0 = January, 11 = December)
 */
export function monthStart(year: number, month: number): Date {
  return new Date(year, month, 1, 0, 0, 0, 0)
}

/**
 * First day of the NEXT month at 00:00 local time.
 * Used as an exclusive upper bound for month range queries.
 */
export function monthEnd(year: number, month: number): Date {
  return new Date(year, month + 1, 1, 0, 0, 0, 0)
}

/**
 * Bucket events into a Map keyed by their ISO date (yyyy-mm-dd).
 * Events within the same day keep their input order.
 */
export function groupEventsByDay(events: CalendarEvent[]): Map<string, CalendarEvent[]> {
  const map = new Map<string, CalendarEvent[]>()
  for (const ev of events) {
    const list = map.get(ev.date)
    if (list) list.push(ev)
    else map.set(ev.date, [ev])
  }
  return map
}

const DAY_FORMATTER = new Intl.DateTimeFormat('it-IT', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
})

/**
 * "Mercoledì 15 Aprile" — italian long-form, first letter capitalized.
 */
export function formatDayTitle(date: Date): string {
  const raw = DAY_FORMATTER.format(date)
  return raw.charAt(0).toUpperCase() + raw.slice(1)
}
```

- [ ] **Step 4: Run tests, expect PASS**

```bash
cd /Users/trilligianni/ideaflow && npx vitest run src/test/calendar/dates.test.ts
```

Expected: PASS (4 tests, all green).

- [ ] **Step 5: Commit**

```bash
git add src/lib/calendar/dates.ts src/test/calendar/dates.test.ts
git commit -m "feat(calendar): date helpers with tests"
```

---

## Task 5: Query aggregator (TDD)

**Files:**
- Create: `src/lib/calendar/queries.ts`
- Create: `src/test/calendar/queries.test.ts`

- [ ] **Step 1: Write the failing tests**

```typescript
// src/test/calendar/queries.test.ts
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { getCalendarEvents } from '@/lib/calendar/queries'

// Mock the server supabase client
const mockChain = {
  posts: vi.fn(),
  slots: vi.fn(),
  ideas: vi.fn(),
}

vi.mock('@/lib/supabase/server', () => ({
  createClient: async () => ({
    from: (table: string) => {
      if (table === 'posts') return mockChain.posts()
      if (table === 'appointment_slots') return mockChain.slots()
      if (table === 'video_ideas') return mockChain.ideas()
      throw new Error(`unexpected table: ${table}`)
    },
  }),
}))

beforeEach(() => {
  vi.clearAllMocks()
})

function thenable(rows: unknown[]) {
  return {
    select: () => ({
      eq: () => ({
        gte: () => ({
          lt: () => ({
            in: () => ({
              then: (cb: (r: { data: unknown; error: null }) => unknown) =>
                cb({ data: rows, error: null }),
            }),
            then: (cb: (r: { data: unknown; error: null }) => unknown) =>
              cb({ data: rows, error: null }),
          }),
        }),
      }),
    }),
  }
}

describe('getCalendarEvents', () => {
  it('returns unified events for types=[post,appointment,idea] in month range', async () => {
    mockChain.posts.mockReturnValue(thenable([
      { id: 'p1', title: 'Post A', scheduled_at: '2026-04-10T09:00:00Z', status: 'ready' },
    ]))
    mockChain.slots.mockReturnValue(thenable([
      { id: 's1', datetime: '2026-04-15T14:30:00Z', duration_minutes: 60, location: null, status: 'confirmed', notes: 'Call con Rossi' },
    ]))
    mockChain.ideas.mockReturnValue(thenable([
      { id: 'i1', title: 'Idea X', deadline: '2026-04-20' },
    ]))

    const events = await getCalendarEvents({
      workspaceId: 'w1',
      monthStart: new Date(2026, 3, 1),
      monthEnd: new Date(2026, 4, 1),
      types: ['post', 'appointment', 'idea'],
    })

    expect(events.length).toBe(3)
    expect(events.find((e) => e.type === 'post')?.id).toBe('p1')
    expect(events.find((e) => e.type === 'appointment')?.id).toBe('s1')
    expect(events.find((e) => e.type === 'idea')?.id).toBe('i1')
  })

  it('skips a source when its type is not in the filter', async () => {
    mockChain.posts.mockReturnValue(thenable([{ id: 'p1', title: 'P', scheduled_at: '2026-04-10T09:00:00Z', status: 'ready' }]))

    await getCalendarEvents({
      workspaceId: 'w1',
      monthStart: new Date(2026, 3, 1),
      monthEnd: new Date(2026, 4, 1),
      types: ['post'],
    })

    expect(mockChain.posts).toHaveBeenCalled()
    expect(mockChain.slots).not.toHaveBeenCalled()
    expect(mockChain.ideas).not.toHaveBeenCalled()
  })

  it('sorts events by date asc then by time (appointments) before post/idea', async () => {
    mockChain.posts.mockReturnValue(thenable([
      { id: 'p1', title: 'P', scheduled_at: '2026-04-15T00:00:00Z', status: 'ready' },
    ]))
    mockChain.slots.mockReturnValue(thenable([
      { id: 's1', datetime: '2026-04-15T14:30:00Z', duration_minutes: 60, location: null, status: 'confirmed', notes: null },
    ]))
    mockChain.ideas.mockReturnValue(thenable([
      { id: 'i1', title: 'I', deadline: '2026-04-15' },
    ]))

    const events = await getCalendarEvents({
      workspaceId: 'w1',
      monthStart: new Date(2026, 3, 1),
      monthEnd: new Date(2026, 4, 1),
      types: ['post', 'appointment', 'idea'],
    })

    // Same day: appointment should not be last after post/idea
    const order = events.map((e) => e.type)
    expect(order[0]).toBe('appointment')
  })
})
```

- [ ] **Step 2: Run tests, expect FAIL**

```bash
cd /Users/trilligianni/ideaflow && npx vitest run src/test/calendar/queries.test.ts
```

Expected: FAIL — module not found.

- [ ] **Step 3: Implement `queries.ts`**

```typescript
// src/lib/calendar/queries.ts
import { createClient } from '@/lib/supabase/server'
import type {
  CalendarEntityType,
  CalendarEvent,
  CalendarAppointmentEvent,
  CalendarPostEvent,
  CalendarIdeaEvent,
  PostStatus,
  SlotStatus,
} from '@/lib/types'

export interface GetCalendarEventsArgs {
  workspaceId: string
  monthStart: Date
  monthEnd: Date // exclusive upper bound
  types: CalendarEntityType[]
}

/** Return yyyy-mm-dd slice of a Date in local time. */
function isoDate(d: Date): string {
  const yyyy = d.getFullYear()
  const mm = String(d.getMonth() + 1).padStart(2, '0')
  const dd = String(d.getDate()).padStart(2, '0')
  return `${yyyy}-${mm}-${dd}`
}

/** Return HH:mm slice of a Date in local time. */
function isoTime(d: Date): string {
  const hh = String(d.getHours()).padStart(2, '0')
  const mm = String(d.getMinutes()).padStart(2, '0')
  return `${hh}:${mm}`
}

/**
 * Aggregate posts + appointment_slots + video_ideas into a single
 * sorted CalendarEvent list for the given month and entity types.
 *
 * Contract:
 * - Only queries the sources whose types are in args.types.
 * - Date range is [monthStart, monthEnd). monthEnd is exclusive.
 * - Cancelled slots are excluded.
 * - Sort order: by date asc, then appointments first (time asc), then posts, then ideas.
 */
export async function getCalendarEvents(
  args: GetCalendarEventsArgs,
): Promise<CalendarEvent[]> {
  const supabase = await createClient()
  const { workspaceId, monthStart, monthEnd, types } = args

  const promises: Promise<CalendarEvent[]>[] = []

  if (types.includes('post')) {
    promises.push(
      (async () => {
        const { data, error } = await supabase
          .from('posts')
          .select('id, title, scheduled_at, status')
          .eq('workspace_id', workspaceId)
          .gte('scheduled_at', monthStart.toISOString())
          .lt('scheduled_at', monthEnd.toISOString())
        if (error) throw error
        return (data ?? []).map<CalendarPostEvent>((row) => ({
          id: row.id as string,
          type: 'post',
          date: isoDate(new Date(row.scheduled_at as string)),
          title: row.title as string,
          href: `/posts/${row.id}`,
          status: row.status as PostStatus,
        }))
      })(),
    )
  }

  if (types.includes('appointment')) {
    promises.push(
      (async () => {
        const { data, error } = await supabase
          .from('appointment_slots')
          .select('id, datetime, duration_minutes, location, status, notes')
          .eq('workspace_id', workspaceId)
          .gte('datetime', monthStart.toISOString())
          .lt('datetime', monthEnd.toISOString())
          .in('status', ['proposed', 'confirmed'])
        if (error) throw error
        return (data ?? []).map<CalendarAppointmentEvent>((row) => {
          const when = new Date(row.datetime as string)
          return {
            id: row.id as string,
            type: 'appointment',
            date: isoDate(when),
            title: (row.notes as string | null) ?? 'Appuntamento',
            href: `/appointments#slot-${row.id}`,
            time: isoTime(when),
            duration_minutes: (row.duration_minutes as number) ?? 60,
            location: row.location as string | null,
            slotStatus: row.status as SlotStatus,
          }
        })
      })(),
    )
  }

  if (types.includes('idea')) {
    promises.push(
      (async () => {
        const { data, error } = await supabase
          .from('video_ideas')
          .select('id, title, deadline')
          .eq('workspace_id', workspaceId)
          .gte('deadline', isoDate(monthStart))
          .lt('deadline', isoDate(monthEnd))
        if (error) throw error
        return (data ?? []).map<CalendarIdeaEvent>((row) => ({
          id: row.id as string,
          type: 'idea',
          date: row.deadline as string,
          title: row.title as string,
          href: `/ideas#idea-${row.id}`,
        }))
      })(),
    )
  }

  const results = await Promise.all(promises)
  const flat = results.flat()

  // Sort: date asc, then appointment(time asc) before post before idea
  const typeRank: Record<CalendarEntityType, number> = {
    appointment: 0,
    post: 1,
    idea: 2,
  }
  return flat.sort((a, b) => {
    if (a.date !== b.date) return a.date < b.date ? -1 : 1
    if (a.type !== b.type) return typeRank[a.type] - typeRank[b.type]
    if (a.type === 'appointment' && b.type === 'appointment') {
      return a.time.localeCompare(b.time)
    }
    return 0
  })
}
```

- [ ] **Step 4: Run tests, expect PASS**

```bash
cd /Users/trilligianni/ideaflow && npx vitest run src/test/calendar/queries.test.ts
```

Expected: PASS (3 tests).

If the thenable mock does not chain as the real Supabase builder does, adjust the `thenable` helper (the Supabase JS client uses a promise-like builder; the key is that `from().select().eq().gte().lt()` or `.in()` eventually awaits to `{ data, error }`).

- [ ] **Step 5: Commit**

```bash
git add src/lib/calendar/queries.ts src/test/calendar/queries.test.ts
git commit -m "feat(calendar): getCalendarEvents aggregator with tests"
```

---

## Task 6: Server action for client-driven month fetch

**Files:**
- Create: `src/lib/calendar/actions.ts`

- [ ] **Step 1: Implement the server action**

```typescript
// src/lib/calendar/actions.ts
'use server'

import { getActiveWorkspace } from '@/lib/workspace/queries'
import { getCalendarEvents } from '@/lib/calendar/queries'
import { monthStart, monthEnd } from '@/lib/calendar/dates'
import type { CalendarEntityType, CalendarEvent } from '@/lib/types'

export interface FetchCalendarMonthInput {
  year: number
  month: number // 0-indexed
  types: CalendarEntityType[]
}

/**
 * Client-callable server action used by `CalendarScreen` when the user
 * navigates months or changes the filter. Scopes to the currently
 * active workspace.
 */
export async function fetchCalendarMonth(
  input: FetchCalendarMonthInput,
): Promise<CalendarEvent[]> {
  const workspace = await getActiveWorkspace()
  if (!workspace) return []
  return getCalendarEvents({
    workspaceId: workspace.id,
    monthStart: monthStart(input.year, input.month),
    monthEnd: monthEnd(input.year, input.month),
    types: input.types,
  })
}
```

- [ ] **Step 2: Typecheck**

```bash
cd /Users/trilligianni/ideaflow && npx tsc --noEmit 2>&1 | grep -v "test/" | grep -v "Cannot find name"
```

Expected: empty.

- [ ] **Step 3: Commit**

```bash
git add src/lib/calendar/actions.ts
git commit -m "feat(calendar): fetchCalendarMonth server action"
```

---

## Task 7: EventPill component (TDD)

**Files:**
- Create: `src/components/calendar/EventPill.tsx`
- Create: `src/test/calendar/EventPill.test.tsx`

- [ ] **Step 1: Write the failing test**

```typescript
// src/test/calendar/EventPill.test.tsx
import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import EventPill from '@/components/calendar/EventPill'
import type { CalendarEvent } from '@/lib/types'

const post: CalendarEvent = {
  id: 'p1', type: 'post', date: '2026-04-15', title: 'Reel estate', href: '/posts/p1', status: 'ready',
}
const appt: CalendarEvent = {
  id: 's1', type: 'appointment', date: '2026-04-15', title: 'Call Rossi', href: '/appointments#slot-s1',
  time: '14:30', duration_minutes: 60, location: 'Online', slotStatus: 'confirmed',
}
const idea: CalendarEvent = {
  id: 'i1', type: 'idea', date: '2026-04-15', title: 'Brand 2026', href: '/ideas#idea-i1',
}

describe('EventPill', () => {
  it('renders post variant with title only, no time prefix', () => {
    render(<EventPill event={post} size="compact" />)
    expect(screen.getByText('Reel estate')).toBeDefined()
    expect(screen.queryByText(/^\d{2}:\d{2}$/)).toBeNull()
  })

  it('renders appointment variant with HH:mm prefix', () => {
    render(<EventPill event={appt} size="compact" />)
    expect(screen.getByText('14:30')).toBeDefined()
    expect(screen.getByText('Call Rossi')).toBeDefined()
  })

  it('renders idea variant with italic text', () => {
    const { container } = render(<EventPill event={idea} size="compact" />)
    expect(container.querySelector('.italic')).not.toBeNull()
  })

  it('exposes entity type via sr-only label for screen readers', () => {
    render(<EventPill event={post} size="compact" />)
    expect(screen.getByText('Post:')).toHaveClass('sr-only')
  })

  it('detail size shows metadata line for appointment (duration + location)', () => {
    render(<EventPill event={appt} size="detail" />)
    expect(screen.getByText(/60 min/)).toBeDefined()
    expect(screen.getByText(/Online/)).toBeDefined()
  })
})
```

- [ ] **Step 2: Run test, expect FAIL**

```bash
cd /Users/trilligianni/ideaflow && npx vitest run src/test/calendar/EventPill.test.tsx
```

Expected: FAIL — module not found.

- [ ] **Step 3: Implement `EventPill.tsx`**

```tsx
// src/components/calendar/EventPill.tsx
import Link from 'next/link'
import type { CalendarEvent, CalendarEntityType } from '@/lib/types'

interface Props {
  event: CalendarEvent
  size: 'compact' | 'detail'
}

const SR_LABEL: Record<CalendarEntityType, string> = {
  post: 'Post:',
  appointment: 'Appuntamento:',
  idea: 'Idea:',
}

const BASE_COMPACT =
  'block truncate rounded-[5px] border-l-[3px] px-[7px] py-[3px] text-[11px] leading-tight no-underline hover:brightness-110 transition'
const BASE_DETAIL =
  'block rounded-[6px] border-l-[3px] px-[11px] py-[7px] text-[12px] leading-snug no-underline hover:brightness-110 transition'

const VARIANT_POST =
  'bg-[rgba(168,85,247,0.12)] border-l-[var(--accent)] text-[var(--text-primary)]'
const VARIANT_APPT =
  'border-l-[var(--accent-light)] text-white font-medium bg-[linear-gradient(135deg,rgba(168,85,247,0.28),rgba(109,40,217,0.14))]'
const VARIANT_IDEA =
  'bg-[rgba(192,132,252,0.05)] border-l-dashed border-l-[rgba(192,132,252,0.55)] text-[var(--text-muted)] italic'

export default function EventPill({ event, size }: Props) {
  const base = size === 'compact' ? BASE_COMPACT : BASE_DETAIL
  const variant =
    event.type === 'post' ? VARIANT_POST :
    event.type === 'appointment' ? VARIANT_APPT :
    VARIANT_IDEA

  return (
    <Link
      href={event.href}
      className={`${base} ${variant}`}
      onClick={(e) => e.stopPropagation()} // prevent parent cell click
    >
      <span className="sr-only">{SR_LABEL[event.type]} </span>
      {event.type === 'appointment' && (
        <span className="mr-[4px] font-mono text-[10px] opacity-90">{event.time}</span>
      )}
      <span className={size === 'compact' ? 'truncate' : ''}>{event.title}</span>
      {size === 'detail' && event.type === 'appointment' && (
        <span className="mt-[2px] block text-[10px] font-normal opacity-85">
          {event.duration_minutes} min
          {event.location ? ` · ${event.location}` : ''}
        </span>
      )}
      {size === 'detail' && event.type === 'post' && (
        <span className="mt-[2px] block text-[10px] font-normal opacity-70">
          Status: {event.status}
        </span>
      )}
    </Link>
  )
}
```

- [ ] **Step 4: Run test, expect PASS**

```bash
cd /Users/trilligianni/ideaflow && npx vitest run src/test/calendar/EventPill.test.tsx
```

Expected: PASS (5 tests).

- [ ] **Step 5: Commit**

```bash
git add src/components/calendar/EventPill.tsx src/test/calendar/EventPill.test.tsx
git commit -m "feat(calendar): EventPill component with tests"
```

---

## Task 8: DayCell component (TDD)

**Files:**
- Create: `src/components/calendar/DayCell.tsx`
- Create: `src/test/calendar/DayCell.test.tsx`

- [ ] **Step 1: Write the failing test**

```typescript
// src/test/calendar/DayCell.test.tsx
import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import DayCell from '@/components/calendar/DayCell'
import type { CalendarEvent } from '@/lib/types'

const mkPost = (id: string, title: string): CalendarEvent => ({
  id, type: 'post', date: '2026-04-15', title, href: `/posts/${id}`, status: 'ready',
})

describe('DayCell', () => {
  it('renders the day number', () => {
    render(<DayCell iso="2026-04-15" day={15} events={[]} isToday={false} isSelected={false} isOtherMonth={false} isWeekend={false} onSelect={() => {}} />)
    expect(screen.getByText('15')).toBeDefined()
  })

  it('renders up to 3 events, rest collapsed into "+N altri"', () => {
    const events = [
      mkPost('1', 'A'), mkPost('2', 'B'), mkPost('3', 'C'), mkPost('4', 'D'), mkPost('5', 'E'),
    ]
    render(<DayCell iso="2026-04-15" day={15} events={events} isToday={false} isSelected={false} isOtherMonth={false} isWeekend={false} onSelect={() => {}} />)
    expect(screen.getByText('A')).toBeDefined()
    expect(screen.getByText('B')).toBeDefined()
    expect(screen.getByText('C')).toBeDefined()
    expect(screen.queryByText('D')).toBeNull()
    expect(screen.queryByText('E')).toBeNull()
    expect(screen.getByText('+2 altri')).toBeDefined()
  })

  it('fires onSelect with iso date when clicked', () => {
    const onSelect = vi.fn()
    render(<DayCell iso="2026-04-15" day={15} events={[]} isToday={false} isSelected={false} isOtherMonth={false} isWeekend={false} onSelect={onSelect} />)
    fireEvent.click(screen.getByRole('gridcell'))
    expect(onSelect).toHaveBeenCalledWith('2026-04-15')
  })

  it('shows today pill and aria-current="date" when isToday', () => {
    render(<DayCell iso="2026-04-15" day={15} events={[]} isToday={true} isSelected={false} isOtherMonth={false} isWeekend={false} onSelect={() => {}} />)
    expect(screen.getByRole('gridcell').getAttribute('aria-current')).toBe('date')
    expect(screen.getByText('Oggi')).toBeDefined()
  })

  it('marks selected cell with aria-selected="true"', () => {
    render(<DayCell iso="2026-04-15" day={15} events={[]} isToday={false} isSelected={true} isOtherMonth={false} isWeekend={false} onSelect={() => {}} />)
    expect(screen.getByRole('gridcell').getAttribute('aria-selected')).toBe('true')
  })

  it('accessible name includes weekday, day, month, and event count', () => {
    render(<DayCell iso="2026-04-15" day={15} events={[mkPost('1', 'A'), mkPost('2', 'B')]} isToday={false} isSelected={false} isOtherMonth={false} isWeekend={false} onSelect={() => {}} />)
    const name = screen.getByRole('gridcell').getAttribute('aria-label')
    expect(name).toMatch(/15/)
    expect(name).toMatch(/2 eventi/)
  })
})
```

- [ ] **Step 2: Run test, expect FAIL**

```bash
cd /Users/trilligianni/ideaflow && npx vitest run src/test/calendar/DayCell.test.tsx
```

Expected: FAIL — module not found.

- [ ] **Step 3: Implement `DayCell.tsx`**

```tsx
// src/components/calendar/DayCell.tsx
import EventPill from './EventPill'
import { formatDayTitle } from '@/lib/calendar/dates'
import type { CalendarEvent } from '@/lib/types'

interface Props {
  iso: string // yyyy-mm-dd
  day: number | null // null means "other month leading/trailing"
  events: CalendarEvent[]
  isToday: boolean
  isSelected: boolean
  isOtherMonth: boolean
  isWeekend: boolean
  onSelect: (iso: string) => void
}

const MAX_VISIBLE = 3

export default function DayCell({
  iso, day, events, isToday, isSelected, isOtherMonth, isWeekend, onSelect,
}: Props) {
  if (day === null) {
    return <div role="gridcell" className="min-h-[110px] bg-[#0A0912] opacity-35" />
  }

  const visible = events.slice(0, MAX_VISIBLE)
  const overflow = events.length - visible.length

  const bgClass = isWeekend ? 'bg-[#0F0E1A]' : 'bg-[var(--background)]'
  const ring = isSelected
    ? 'shadow-[inset_0_0_0_2px_var(--accent-light)] bg-[rgba(192,132,252,0.04)]'
    : isToday
    ? 'shadow-[inset_0_0_0_1.5px_var(--accent)]'
    : ''

  const daynumClass = isToday || isSelected
    ? 'text-[var(--accent-light)] font-bold'
    : 'text-[var(--text-muted)] font-semibold'

  const parts = [formatDayTitle(new Date(`${iso}T00:00:00`))]
  if (isToday) parts.push('oggi')
  parts.push(`${events.length} ${events.length === 1 ? 'evento' : 'eventi'}`)
  const ariaLabel = parts.join(', ')

  return (
    <div
      role="gridcell"
      tabIndex={isSelected ? 0 : -1}
      aria-current={isToday ? 'date' : undefined}
      aria-selected={isSelected || undefined}
      aria-label={ariaLabel}
      onClick={() => onSelect(iso)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault()
          onSelect(iso)
        }
      }}
      className={`relative min-h-[110px] p-2 cursor-pointer focus:outline-none ${bgClass} ${ring} ${isOtherMonth ? 'opacity-35 bg-[#0A0912]' : ''}`}
    >
      <span className={`inline-block text-[12px] mb-1 ${daynumClass}`}>{day}</span>
      {isToday && (
        <span className="ml-1.5 inline-block rounded-full bg-[rgba(168,85,247,0.20)] px-1.5 py-[1px] align-top text-[9px] font-bold uppercase tracking-wider text-[var(--accent-light)]">
          Oggi
        </span>
      )}
      <div className="flex flex-col gap-[2px]">
        {visible.map((ev) => (
          <EventPill key={ev.id} event={ev} size="compact" />
        ))}
        {overflow > 0 && (
          <span className="inline-block mt-[2px] rounded-[4px] bg-[rgba(168,85,247,0.08)] px-1.5 py-[1px] text-[10px] font-semibold text-[var(--accent-light)]">
            +{overflow} {overflow === 1 ? 'altro' : 'altri'}
          </span>
        )}
      </div>
    </div>
  )
}
```

- [ ] **Step 4: Run test, expect PASS**

```bash
cd /Users/trilligianni/ideaflow && npx vitest run src/test/calendar/DayCell.test.tsx
```

Expected: PASS (6 tests).

- [ ] **Step 5: Commit**

```bash
git add src/components/calendar/DayCell.tsx src/test/calendar/DayCell.test.tsx
git commit -m "feat(calendar): DayCell component with tests"
```

---

## Task 9: MonthGrid component

**Files:**
- Create: `src/components/calendar/MonthGrid.tsx`

- [ ] **Step 1: Implement MonthGrid**

```tsx
// src/components/calendar/MonthGrid.tsx
import DayCell from './DayCell'
import { groupEventsByDay } from '@/lib/calendar/dates'
import type { CalendarEvent } from '@/lib/types'

const WEEKDAYS = ['Lun', 'Mar', 'Mer', 'Gio', 'Ven', 'Sab', 'Dom']

interface Props {
  year: number
  month: number // 0-indexed
  today: Date
  selectedIso: string
  events: CalendarEvent[]
  onSelectDay: (iso: string) => void
}

function isoFor(year: number, month: number, day: number): string {
  const mm = String(month + 1).padStart(2, '0')
  const dd = String(day).padStart(2, '0')
  return `${year}-${mm}-${dd}`
}

export default function MonthGrid({ year, month, today, selectedIso, events, onSelectDay }: Props) {
  const firstDayOfWeek = (new Date(year, month, 1).getDay() + 6) % 7 // Mon=0
  const daysInMonth = new Date(year, month + 1, 0).getDate()
  const daysInPrevMonth = new Date(year, month, 0).getDate()

  const cells: Array<{ day: number | null; iso: string; isOtherMonth: boolean }> = []

  // Leading days from previous month
  for (let i = firstDayOfWeek - 1; i >= 0; i--) {
    const d = daysInPrevMonth - i
    cells.push({ day: d, iso: isoFor(year, month - 1, d), isOtherMonth: true })
  }
  // Current month
  for (let d = 1; d <= daysInMonth; d++) {
    cells.push({ day: d, iso: isoFor(year, month, d), isOtherMonth: false })
  }
  // Trailing days to fill last row
  let trailing = 1
  while (cells.length % 7 !== 0) {
    cells.push({ day: trailing, iso: isoFor(year, month + 1, trailing), isOtherMonth: true })
    trailing++
  }

  const grouped = groupEventsByDay(events)
  const todayIso = isoFor(today.getFullYear(), today.getMonth(), today.getDate())

  return (
    <div
      role="grid"
      aria-label="Calendario mese"
      className="overflow-hidden rounded-[12px] border border-[var(--border)]"
    >
      <div role="row" className="grid grid-cols-7 bg-[var(--surface-2)]">
        {WEEKDAYS.map((w) => (
          <div
            key={w}
            role="columnheader"
            className="p-2 text-center text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]"
          >
            {w}
          </div>
        ))}
      </div>
      <div role="rowgroup" className="grid grid-cols-7 gap-[1px] bg-[var(--border)]">
        {cells.map(({ day, iso, isOtherMonth }) => {
          const weekday = new Date(`${iso}T00:00:00`).getDay() // 0=Sun
          const isWeekend = weekday === 0 || weekday === 6
          return (
            <DayCell
              key={iso}
              iso={iso}
              day={day}
              events={grouped.get(iso) ?? []}
              isToday={iso === todayIso}
              isSelected={iso === selectedIso}
              isOtherMonth={isOtherMonth}
              isWeekend={isWeekend}
              onSelect={onSelectDay}
            />
          )
        })}
      </div>
    </div>
  )
}
```

- [ ] **Step 2: Typecheck**

```bash
cd /Users/trilligianni/ideaflow && npx tsc --noEmit 2>&1 | grep -v "test/" | grep -v "Cannot find name"
```

Expected: empty.

- [ ] **Step 3: Commit**

```bash
git add src/components/calendar/MonthGrid.tsx
git commit -m "feat(calendar): MonthGrid component"
```

---

## Task 10: DayDetailPanel (TDD)

**Files:**
- Create: `src/components/calendar/DayDetailPanel.tsx`
- Create: `src/test/calendar/DayDetailPanel.test.tsx`

- [ ] **Step 1: Write the failing test**

```typescript
// src/test/calendar/DayDetailPanel.test.tsx
import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import DayDetailPanel from '@/components/calendar/DayDetailPanel'
import type { CalendarEvent } from '@/lib/types'

const day = new Date(2026, 3, 15)
const events: CalendarEvent[] = [
  { id: 'p1', type: 'post', date: '2026-04-15', title: 'Post A', href: '/posts/p1', status: 'ready' },
  { id: 'p2', type: 'post', date: '2026-04-15', title: 'Post B', href: '/posts/p2', status: 'ready' },
  { id: 's1', type: 'appointment', date: '2026-04-15', title: 'Call', href: '/appointments#slot-s1', time: '14:30', duration_minutes: 60, location: null, slotStatus: 'confirmed' },
  { id: 'i1', type: 'idea', date: '2026-04-15', title: 'Brand', href: '/ideas#idea-i1' },
]

describe('DayDetailPanel', () => {
  it('shows day title in italian long form', () => {
    render(<DayDetailPanel day={day} events={events} />)
    expect(screen.getByText(/Mercoledì 15 Aprile/)).toBeDefined()
  })

  it('renders count chips only for non-zero types', () => {
    render(<DayDetailPanel day={day} events={events} />)
    expect(screen.getByText('2 post')).toBeDefined()
    expect(screen.getByText('1 appuntamento')).toBeDefined()
    expect(screen.getByText('1 idea')).toBeDefined()
  })

  it('shows empty state when events is empty', () => {
    render(<DayDetailPanel day={day} events={[]} />)
    expect(screen.getByText(/Nessun evento|giorno è libero/i)).toBeDefined()
  })

  it('renders detail-size EventPill for each event', () => {
    render(<DayDetailPanel day={day} events={events} />)
    expect(screen.getByText('Post A')).toBeDefined()
    expect(screen.getByText('Post B')).toBeDefined()
    expect(screen.getByText('Call')).toBeDefined()
    expect(screen.getByText('Brand')).toBeDefined()
  })
})
```

- [ ] **Step 2: Run, expect FAIL**

```bash
cd /Users/trilligianni/ideaflow && npx vitest run src/test/calendar/DayDetailPanel.test.tsx
```

Expected: FAIL.

- [ ] **Step 3: Implement `DayDetailPanel.tsx`**

```tsx
// src/components/calendar/DayDetailPanel.tsx
import EventPill from './EventPill'
import { formatDayTitle } from '@/lib/calendar/dates'
import type { CalendarEvent, CalendarEntityType } from '@/lib/types'

interface Props {
  day: Date
  events: CalendarEvent[]
}

const CHIP_LABEL: Record<CalendarEntityType, (n: number) => string> = {
  post: (n) => `${n} post`,
  appointment: (n) => `${n} ${n === 1 ? 'appuntamento' : 'appuntamenti'}`,
  idea: (n) => `${n} ${n === 1 ? 'idea' : 'idee'}`,
}

export default function DayDetailPanel({ day, events }: Props) {
  const count = { post: 0, appointment: 0, idea: 0 }
  for (const ev of events) count[ev.type] += 1

  return (
    <aside
      aria-label="Dettaglio giorno selezionato"
      className="rounded-[12px] border border-[var(--border)] bg-[var(--surface-2)] p-4 min-h-[400px]"
    >
      <p className="text-[13px] font-bold capitalize">{formatDayTitle(day)}</p>
      <p className="mt-1 text-[11px] text-[var(--text-muted)]">
        {events.length === 0
          ? 'Nessun evento'
          : `${events.length} eventi programmati`}
      </p>

      {events.length > 0 && (
        <div className="mt-3 mb-4 flex flex-wrap gap-2">
          {(['post', 'appointment', 'idea'] as const)
            .filter((t) => count[t] > 0)
            .map((t) => (
              <span
                key={t}
                className="inline-flex items-center rounded-full bg-[rgba(168,85,247,0.08)] px-2 py-[2px] text-[10px] font-semibold text-[var(--accent-light)]"
              >
                {CHIP_LABEL[t](count[t])}
              </span>
            ))}
        </div>
      )}

      {events.length === 0 ? (
        <div className="mt-4 rounded-[8px] border border-dashed border-[var(--border)] p-10 text-center text-[12px] text-[var(--text-muted)]">
          Questo giorno è libero. Programma qualcosa?
        </div>
      ) : (
        <div className="flex flex-col gap-[6px]">
          {events.map((ev) => (
            <EventPill key={ev.id} event={ev} size="detail" />
          ))}
        </div>
      )}
    </aside>
  )
}
```

- [ ] **Step 4: Run, expect PASS**

```bash
cd /Users/trilligianni/ideaflow && npx vitest run src/test/calendar/DayDetailPanel.test.tsx
```

Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/components/calendar/DayDetailPanel.tsx src/test/calendar/DayDetailPanel.test.tsx
git commit -m "feat(calendar): DayDetailPanel component with tests"
```

---

## Task 11: CalendarFilter (TDD, localStorage)

**Files:**
- Create: `src/components/calendar/CalendarFilter.tsx`
- Create: `src/test/calendar/CalendarFilter.test.tsx`

- [ ] **Step 1: Write the failing test**

```typescript
// src/test/calendar/CalendarFilter.test.tsx
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import CalendarFilter, { readFilterFromStorage } from '@/components/calendar/CalendarFilter'

beforeEach(() => {
  localStorage.clear()
})

describe('readFilterFromStorage', () => {
  it('returns all three types when storage is empty', () => {
    expect(readFilterFromStorage().sort()).toEqual(['appointment', 'idea', 'post'])
  })

  it('parses stored JSON array', () => {
    localStorage.setItem('ideaflow:calendar:filter:v1', JSON.stringify(['post']))
    expect(readFilterFromStorage()).toEqual(['post'])
  })

  it('falls back to defaults on malformed JSON', () => {
    localStorage.setItem('ideaflow:calendar:filter:v1', 'not json')
    expect(readFilterFromStorage().sort()).toEqual(['appointment', 'idea', 'post'])
  })
})

describe('CalendarFilter', () => {
  it('renders trigger labeled "Tutti i tipi" when all selected', () => {
    render(<CalendarFilter value={['post', 'appointment', 'idea']} onChange={() => {}} />)
    expect(screen.getByRole('button', { name: /tutti i tipi/i })).toBeDefined()
  })

  it('opens menu with 3 checkboxes on click', () => {
    render(<CalendarFilter value={['post', 'appointment', 'idea']} onChange={() => {}} />)
    fireEvent.click(screen.getByRole('button', { name: /tutti i tipi/i }))
    expect(screen.getAllByRole('menuitemcheckbox').length).toBe(3)
  })

  it('disables the last-remaining checkbox (cannot unselect all)', () => {
    render(<CalendarFilter value={['post']} onChange={() => {}} />)
    fireEvent.click(screen.getByRole('button'))
    const postItem = screen.getByRole('menuitemcheckbox', { name: /post/i })
    expect(postItem.getAttribute('aria-disabled')).toBe('true')
  })

  it('invokes onChange when toggling an available type', () => {
    const onChange = vi.fn()
    render(<CalendarFilter value={['post', 'appointment', 'idea']} onChange={onChange} />)
    fireEvent.click(screen.getByRole('button'))
    fireEvent.click(screen.getByRole('menuitemcheckbox', { name: /idee/i }))
    expect(onChange).toHaveBeenCalledWith(expect.arrayContaining(['post', 'appointment']))
    expect(onChange).toHaveBeenCalledWith(expect.not.arrayContaining(['idea']))
  })
})
```

- [ ] **Step 2: Run, expect FAIL**

```bash
cd /Users/trilligianni/ideaflow && npx vitest run src/test/calendar/CalendarFilter.test.tsx
```

Expected: FAIL.

- [ ] **Step 3: Implement `CalendarFilter.tsx`**

```tsx
// src/components/calendar/CalendarFilter.tsx
'use client'

import { useEffect, useId, useRef, useState } from 'react'
import { ChevronDown } from 'lucide-react'
import type { CalendarEntityType } from '@/lib/types'

const STORAGE_KEY = 'ideaflow:calendar:filter:v1'
const ALL: CalendarEntityType[] = ['post', 'appointment', 'idea']

const LABEL: Record<CalendarEntityType, string> = {
  post: 'Post',
  appointment: 'Appuntamenti',
  idea: 'Idee',
}

export function readFilterFromStorage(): CalendarEntityType[] {
  if (typeof window === 'undefined') return [...ALL]
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return [...ALL]
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed)) return [...ALL]
    const valid = parsed.filter((x): x is CalendarEntityType =>
      x === 'post' || x === 'appointment' || x === 'idea'
    )
    return valid.length > 0 ? valid : [...ALL]
  } catch {
    return [...ALL]
  }
}

export function writeFilterToStorage(value: CalendarEntityType[]): void {
  if (typeof window === 'undefined') return
  localStorage.setItem(STORAGE_KEY, JSON.stringify(value))
}

interface Props {
  value: CalendarEntityType[]
  onChange: (next: CalendarEntityType[]) => void
}

export default function CalendarFilter({ value, onChange }: Props) {
  const [open, setOpen] = useState(false)
  const menuId = useId()
  const triggerRef = useRef<HTMLButtonElement | null>(null)

  useEffect(() => {
    if (!open) return
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        setOpen(false)
        triggerRef.current?.focus()
      }
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open])

  const label =
    value.length === ALL.length ? 'Tutti i tipi'
    : value.length === 0 ? 'Nessun filtro'
    : value.map((t) => LABEL[t]).join(' + ')

  function toggle(t: CalendarEntityType) {
    if (value.includes(t)) {
      if (value.length === 1) return // disabled: cannot unselect last
      onChange(value.filter((x) => x !== t))
    } else {
      onChange([...value, t])
    }
  }

  return (
    <div className="relative">
      <button
        ref={triggerRef}
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-haspopup="menu"
        aria-controls={menuId}
        className="inline-flex items-center gap-1.5 rounded-[8px] border border-[var(--border)] bg-transparent px-3 py-1.5 text-[12px] text-[var(--text-primary)] hover:border-[var(--border-hover)]"
      >
        {label}
        <ChevronDown size={12} className={`text-[var(--text-muted)] transition-transform ${open ? 'rotate-180' : ''}`} aria-hidden="true" />
      </button>

      {open && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} aria-hidden="true" />
          <div
            id={menuId}
            role="menu"
            aria-label="Filtro tipi di evento"
            className="absolute right-0 top-[calc(100%+6px)] z-50 w-52 rounded-[8px] border border-[var(--border)] bg-[var(--surface-2)] py-1 backdrop-blur-xl"
            style={{ boxShadow: '0 12px 40px rgba(0,0,0,0.65), 0 0 0 1px rgba(168,85,247,0.08)' }}
          >
            {ALL.map((t) => {
              const checked = value.includes(t)
              const isLast = checked && value.length === 1
              return (
                <button
                  key={t}
                  role="menuitemcheckbox"
                  aria-checked={checked}
                  aria-disabled={isLast || undefined}
                  onClick={() => !isLast && toggle(t)}
                  title={isLast ? 'Almeno un tipo deve essere selezionato' : undefined}
                  className={`flex w-full items-center gap-2 px-3 py-2 text-left text-[13px] transition-colors ${
                    isLast ? 'cursor-not-allowed opacity-50' : 'cursor-pointer hover:bg-[var(--surface)]'
                  } text-[var(--text-primary)]`}
                >
                  <span
                    className={`flex h-4 w-4 items-center justify-center rounded border ${
                      checked
                        ? 'border-[var(--accent)] bg-[var(--accent)]'
                        : 'border-[var(--border)]'
                    }`}
                    aria-hidden="true"
                  >
                    {checked && (
                      <svg viewBox="0 0 12 12" className="h-3 w-3 text-white">
                        <path fill="none" stroke="currentColor" strokeWidth="2" d="M2 6l2.5 2.5L10 3" />
                      </svg>
                    )}
                  </span>
                  {LABEL[t]}
                </button>
              )
            })}
          </div>
        </>
      )}
    </div>
  )
}
```

- [ ] **Step 4: Run, expect PASS**

```bash
cd /Users/trilligianni/ideaflow && npx vitest run src/test/calendar/CalendarFilter.test.tsx
```

Expected: PASS (7 tests across both `describe` blocks).

- [ ] **Step 5: Commit**

```bash
git add src/components/calendar/CalendarFilter.tsx src/test/calendar/CalendarFilter.test.tsx
git commit -m "feat(calendar): CalendarFilter with localStorage persistence"
```

---

## Task 12: NewItemDropdown component

**Files:**
- Create: `src/components/calendar/NewItemDropdown.tsx`

- [ ] **Step 1: Implement the dropdown**

```tsx
// src/components/calendar/NewItemDropdown.tsx
'use client'

import { useEffect, useId, useRef, useState } from 'react'
import Link from 'next/link'
import { Plus, FileText, Calendar, Lightbulb } from 'lucide-react'

export default function NewItemDropdown() {
  const [open, setOpen] = useState(false)
  const menuId = useId()
  const triggerRef = useRef<HTMLButtonElement | null>(null)

  useEffect(() => {
    if (!open) return
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        setOpen(false)
        triggerRef.current?.focus()
      }
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open])

  const items = [
    { href: '/posts/new', label: 'Nuovo post', Icon: FileText },
    { href: '/appointments', label: 'Nuovo appuntamento', Icon: Calendar },
    { href: '/ideas', label: 'Nuova idea', Icon: Lightbulb },
  ] as const

  return (
    <div className="relative">
      <button
        ref={triggerRef}
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-haspopup="menu"
        aria-controls={menuId}
        className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[12px] font-semibold text-white transition-all"
        style={{
          background: 'linear-gradient(135deg, #8B47D6, #6D28D9)',
          boxShadow: '0 0 12px rgba(139,71,214,0.3)',
        }}
      >
        <Plus size={12} aria-hidden="true" />
        Nuovo
      </button>

      {open && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} aria-hidden="true" />
          <div
            id={menuId}
            role="menu"
            aria-label="Crea nuovo"
            className="absolute right-0 top-[calc(100%+6px)] z-50 w-52 rounded-[8px] border border-[var(--border)] bg-[var(--surface-2)] py-1 backdrop-blur-xl"
            style={{ boxShadow: '0 12px 40px rgba(0,0,0,0.65), 0 0 0 1px rgba(168,85,247,0.08)' }}
          >
            {items.map(({ href, label, Icon }) => (
              <Link
                key={href}
                role="menuitem"
                href={href}
                onClick={() => setOpen(false)}
                className="flex items-center gap-2 px-3 py-2 text-[13px] text-[var(--text-primary)] transition-colors hover:bg-[var(--surface)] focus:bg-[var(--surface)] focus:outline-none"
              >
                <Icon size={14} className="text-[var(--text-muted)]" aria-hidden="true" />
                {label}
              </Link>
            ))}
          </div>
        </>
      )}
    </div>
  )
}
```

- [ ] **Step 2: Typecheck**

```bash
cd /Users/trilligianni/ideaflow && npx tsc --noEmit 2>&1 | grep -v "test/" | grep -v "Cannot find name"
```

Expected: empty.

- [ ] **Step 3: Commit**

```bash
git add src/components/calendar/NewItemDropdown.tsx
git commit -m "feat(calendar): NewItemDropdown menu"
```

---

## Task 13: CalendarHeader component

**Files:**
- Create: `src/components/calendar/CalendarHeader.tsx`

- [ ] **Step 1: Implement CalendarHeader**

```tsx
// src/components/calendar/CalendarHeader.tsx
'use client'

import { ChevronLeft, ChevronRight } from 'lucide-react'
import CalendarFilter from './CalendarFilter'
import NewItemDropdown from './NewItemDropdown'
import type { CalendarEntityType } from '@/lib/types'

const MONTH_LABEL = new Intl.DateTimeFormat('it-IT', { month: 'long' })

interface Props {
  year: number
  month: number // 0-indexed
  filter: CalendarEntityType[]
  onPrev: () => void
  onNext: () => void
  onToday: () => void
  onFilterChange: (next: CalendarEntityType[]) => void
}

export default function CalendarHeader({ year, month, filter, onPrev, onNext, onToday, onFilterChange }: Props) {
  const monthName = MONTH_LABEL.format(new Date(year, month, 1))
  const title = `${monthName.charAt(0).toUpperCase()}${monthName.slice(1)} ${year}`

  return (
    <div className="flex flex-wrap items-center gap-2 mb-5">
      <button
        type="button"
        onClick={onPrev}
        aria-label="Mese precedente"
        className="flex h-8 w-8 items-center justify-center rounded-[8px] border border-[var(--border)] text-[var(--text-muted)] hover:border-[var(--border-hover)] hover:text-[var(--text-primary)]"
      >
        <ChevronLeft size={16} aria-hidden="true" />
      </button>

      <h1 className="m-0 text-[20px] font-bold tracking-tight capitalize">
        {title}
      </h1>

      <button
        type="button"
        onClick={onNext}
        aria-label="Mese successivo"
        className="flex h-8 w-8 items-center justify-center rounded-[8px] border border-[var(--border)] text-[var(--text-muted)] hover:border-[var(--border-hover)] hover:text-[var(--text-primary)]"
      >
        <ChevronRight size={16} aria-hidden="true" />
      </button>

      <button
        type="button"
        onClick={onToday}
        className="inline-flex items-center rounded-full px-3 py-1.5 text-[12px] font-semibold text-white transition-all"
        style={{
          background: 'linear-gradient(135deg, #8B47D6, #6D28D9)',
          boxShadow: '0 0 12px rgba(139,71,214,0.3)',
        }}
      >
        Oggi
      </button>

      <div className="flex-1" />

      <CalendarFilter value={filter} onChange={onFilterChange} />
      <NewItemDropdown />
    </div>
  )
}
```

- [ ] **Step 2: Typecheck**

```bash
cd /Users/trilligianni/ideaflow && npx tsc --noEmit 2>&1 | grep -v "test/" | grep -v "Cannot find name"
```

Expected: empty.

- [ ] **Step 3: Commit**

```bash
git add src/components/calendar/CalendarHeader.tsx
git commit -m "feat(calendar): CalendarHeader with nav + filter + CTA"
```

---

## Task 14: MobileDrawer (TDD)

**Files:**
- Create: `src/components/calendar/MobileDrawer.tsx`
- Create: `src/test/calendar/MobileDrawer.test.tsx`

- [ ] **Step 1: Write the failing test**

```typescript
// src/test/calendar/MobileDrawer.test.tsx
import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import MobileDrawer from '@/components/calendar/MobileDrawer'

describe('MobileDrawer', () => {
  it('does not render content when closed', () => {
    render(<MobileDrawer open={false} onClose={() => {}}>content</MobileDrawer>)
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('renders as dialog with aria-modal when open', () => {
    render(<MobileDrawer open={true} onClose={() => {}}>content</MobileDrawer>)
    const dialog = screen.getByRole('dialog')
    expect(dialog.getAttribute('aria-modal')).toBe('true')
  })

  it('calls onClose on overlay click', () => {
    const onClose = vi.fn()
    render(<MobileDrawer open={true} onClose={onClose}>content</MobileDrawer>)
    fireEvent.click(screen.getByTestId('drawer-overlay'))
    expect(onClose).toHaveBeenCalled()
  })

  it('calls onClose on Esc key', () => {
    const onClose = vi.fn()
    render(<MobileDrawer open={true} onClose={onClose}>content</MobileDrawer>)
    fireEvent.keyDown(document, { key: 'Escape' })
    expect(onClose).toHaveBeenCalled()
  })

  it('renders a visible close button', () => {
    render(<MobileDrawer open={true} onClose={() => {}}>content</MobileDrawer>)
    expect(screen.getByRole('button', { name: /chiudi/i })).toBeDefined()
  })
})
```

- [ ] **Step 2: Run, expect FAIL**

```bash
cd /Users/trilligianni/ideaflow && npx vitest run src/test/calendar/MobileDrawer.test.tsx
```

Expected: FAIL.

- [ ] **Step 3: Implement `MobileDrawer.tsx`**

```tsx
// src/components/calendar/MobileDrawer.tsx
'use client'

import { useEffect, useRef } from 'react'
import { X } from 'lucide-react'

interface Props {
  open: boolean
  onClose: () => void
  children: React.ReactNode
}

export default function MobileDrawer({ open, onClose, children }: Props) {
  const closeBtnRef = useRef<HTMLButtonElement | null>(null)

  useEffect(() => {
    if (!open) return
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKey)
    closeBtnRef.current?.focus()
    return () => document.removeEventListener('keydown', onKey)
  }, [open, onClose])

  if (!open) return null

  return (
    <div className="fixed inset-0 z-[60] lg:hidden">
      <div
        data-testid="drawer-overlay"
        className="absolute inset-0 bg-black/60 backdrop-blur-sm"
        onClick={onClose}
        aria-hidden="true"
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Dettaglio giorno"
        className="absolute inset-x-0 bottom-0 max-h-[85vh] overflow-y-auto rounded-t-[16px] border-t border-[var(--border)] bg-[var(--surface)] p-4 shadow-[0_-20px_60px_rgba(0,0,0,0.6)] animate-mount"
      >
        <div className="mx-auto mb-3 h-1 w-12 rounded-full bg-[var(--border)]" aria-hidden="true" />
        <button
          ref={closeBtnRef}
          type="button"
          onClick={onClose}
          aria-label="Chiudi"
          className="absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-full text-[var(--text-muted)] hover:bg-[var(--surface-2)] hover:text-[var(--text-primary)]"
        >
          <X size={16} aria-hidden="true" />
        </button>
        {children}
      </div>
    </div>
  )
}
```

- [ ] **Step 4: Run, expect PASS**

```bash
cd /Users/trilligianni/ideaflow && npx vitest run src/test/calendar/MobileDrawer.test.tsx
```

Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/components/calendar/MobileDrawer.tsx src/test/calendar/MobileDrawer.test.tsx
git commit -m "feat(calendar): MobileDrawer with tests"
```

---

## Task 15: CalendarScreen orchestrator

**Files:**
- Create: `src/components/calendar/CalendarScreen.tsx`

- [ ] **Step 1: Implement CalendarScreen**

```tsx
// src/components/calendar/CalendarScreen.tsx
'use client'

import { useEffect, useState, useTransition } from 'react'
import CalendarHeader from './CalendarHeader'
import MonthGrid from './MonthGrid'
import DayDetailPanel from './DayDetailPanel'
import MobileDrawer from './MobileDrawer'
import { readFilterFromStorage, writeFilterToStorage } from './CalendarFilter'
import { fetchCalendarMonth } from '@/lib/calendar/actions'
import { groupEventsByDay } from '@/lib/calendar/dates'
import type { CalendarEntityType, CalendarEvent } from '@/lib/types'

interface Props {
  initialEvents: CalendarEvent[]
  initialYear: number
  initialMonth: number // 0-indexed
}

function isoOf(d: Date): string {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const dd = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${dd}`
}

export default function CalendarScreen({ initialEvents, initialYear, initialMonth }: Props) {
  const [year, setYear] = useState(initialYear)
  const [month, setMonth] = useState(initialMonth)
  const [events, setEvents] = useState<CalendarEvent[]>(initialEvents)
  const [filter, setFilter] = useState<CalendarEntityType[]>(['post', 'appointment', 'idea'])
  const [selectedIso, setSelectedIso] = useState(() => isoOf(new Date()))
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [isPending, startTransition] = useTransition()

  // Hydrate filter from localStorage after mount (SSR-safe)
  useEffect(() => {
    setFilter(readFilterFromStorage())
  }, [])

  // Re-fetch on month / filter change
  useEffect(() => {
    startTransition(async () => {
      const fresh = await fetchCalendarMonth({ year, month, types: filter })
      setEvents(fresh)
    })
  }, [year, month, filter])

  const today = new Date()

  function goPrev() {
    const prev = new Date(year, month - 1, 1)
    setYear(prev.getFullYear())
    setMonth(prev.getMonth())
  }
  function goNext() {
    const next = new Date(year, month + 1, 1)
    setYear(next.getFullYear())
    setMonth(next.getMonth())
  }
  function goToday() {
    setYear(today.getFullYear())
    setMonth(today.getMonth())
    setSelectedIso(isoOf(today))
  }

  function handleFilterChange(next: CalendarEntityType[]) {
    setFilter(next)
    writeFilterToStorage(next)
  }

  function handleSelectDay(iso: string) {
    setSelectedIso(iso)
    if (typeof window !== 'undefined' && window.innerWidth < 1024) {
      setDrawerOpen(true)
    }
  }

  const grouped = groupEventsByDay(events)
  const selectedEvents = grouped.get(selectedIso) ?? []
  const selectedDate = new Date(`${selectedIso}T00:00:00`)

  // Empty month branch: grid has 0 events AND filter is "everything"
  const isMonthEmpty = events.length === 0 && filter.length === 3

  return (
    <div className={isPending ? 'opacity-90 transition-opacity' : ''}>
      <CalendarHeader
        year={year}
        month={month}
        filter={filter}
        onPrev={goPrev}
        onNext={goNext}
        onToday={goToday}
        onFilterChange={handleFilterChange}
      />

      {/* Live region: announce selected day changes */}
      <div aria-live="polite" className="sr-only">
        Giorno selezionato: {selectedIso}, {selectedEvents.length} eventi
      </div>

      {isMonthEmpty ? (
        <div className="rounded-[12px] border border-dashed border-[var(--border-hover)] bg-[var(--surface-2)] p-12 text-center">
          <p className="mb-1 text-[16px] font-semibold">Nessun evento questo mese</p>
          <p className="mb-4 text-[13px] text-[var(--text-muted)]">
            Programma il primo post, appuntamento o idea per cominciare.
          </p>
        </div>
      ) : (
        <div className="grid gap-4 lg:grid-cols-[280px_1fr]">
          <div className="hidden lg:block">
            <DayDetailPanel day={selectedDate} events={selectedEvents} />
          </div>
          <MonthGrid
            year={year}
            month={month}
            today={today}
            selectedIso={selectedIso}
            events={events}
            onSelectDay={handleSelectDay}
          />
        </div>
      )}

      <MobileDrawer open={drawerOpen} onClose={() => setDrawerOpen(false)}>
        <DayDetailPanel day={selectedDate} events={selectedEvents} />
      </MobileDrawer>
    </div>
  )
}
```

- [ ] **Step 2: Typecheck**

```bash
cd /Users/trilligianni/ideaflow && npx tsc --noEmit 2>&1 | grep -v "test/" | grep -v "Cannot find name"
```

Expected: empty.

- [ ] **Step 3: Commit**

```bash
git add src/components/calendar/CalendarScreen.tsx
git commit -m "feat(calendar): CalendarScreen orchestrator"
```

---

## Task 16: Add deadline to IdeaForm + action

**Files:**
- Modify: `src/lib/ideas/actions.ts`
- Modify: `src/components/ideas/IdeaForm.tsx`
- Modify: `src/test/ideas/IdeaForm.test.tsx`

- [ ] **Step 1: Update `submitIdea` action signature**

Find the `submitIdea` function in `src/lib/ideas/actions.ts`. Add a `deadline: string | null` field to its input type, and pass it to the Supabase `insert` call. Example shape (adapt field names to actual current code):

```typescript
export async function submitIdea(input: {
  workspaceId: string
  title: string
  description: string
  platform: Platform | null
  deadline: string | null
}): Promise<void> {
  // …existing…
  const { error } = await supabase.from('video_ideas').insert({
    workspace_id: input.workspaceId,
    title: input.title,
    description: input.description,
    platform: input.platform,
    deadline: input.deadline,
  })
  if (error) throw error
  // …existing revalidation…
}
```

- [ ] **Step 2: Add deadline input to IdeaForm**

In `src/components/ideas/IdeaForm.tsx`, add a `deadline` state and an `<input type="date">` between the description and platform fields:

```tsx
const [deadline, setDeadline] = useState('')
// …
<div className="flex flex-col gap-1">
  <label htmlFor="idea-deadline" className={labelClass}>
    Scadenza <span className="normal-case text-[10px] text-[var(--text-muted)]/70">(opzionale)</span>
  </label>
  <input
    id="idea-deadline"
    type="date"
    value={deadline}
    onChange={(e) => setDeadline(e.target.value)}
    className={inputClass}
  />
</div>
```

Update `handleSubmit` to pass `deadline: deadline || null`:

```tsx
await submitIdea({
  workspaceId,
  title,
  description,
  platform: platform || null,
  deadline: deadline || null,
})
// then on success also: setDeadline('')
```

- [ ] **Step 3: Add test coverage for deadline field**

In `src/test/ideas/IdeaForm.test.tsx`, add one test:

```typescript
import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
// …existing imports…

it('passes deadline to submitIdea when provided', async () => {
  mockSubmitIdea.mockResolvedValue(undefined)
  render(<IdeaForm workspaceId="w1" />)
  fireEvent.change(screen.getByLabelText(/titolo/i), { target: { value: 'T' } })
  fireEvent.change(screen.getByLabelText(/descrizione/i), { target: { value: 'D' } })
  fireEvent.change(screen.getByLabelText(/scadenza/i), { target: { value: '2026-05-20' } })
  fireEvent.click(screen.getByRole('button', { name: /invia|crea|aggiungi/i }))
  await waitFor(() => {
    expect(mockSubmitIdea).toHaveBeenCalledWith(expect.objectContaining({ deadline: '2026-05-20' }))
  })
})

it('passes deadline=null when left empty', async () => {
  mockSubmitIdea.mockResolvedValue(undefined)
  render(<IdeaForm workspaceId="w1" />)
  fireEvent.change(screen.getByLabelText(/titolo/i), { target: { value: 'T' } })
  fireEvent.change(screen.getByLabelText(/descrizione/i), { target: { value: 'D' } })
  fireEvent.click(screen.getByRole('button', { name: /invia|crea|aggiungi/i }))
  await waitFor(() => {
    expect(mockSubmitIdea).toHaveBeenCalledWith(expect.objectContaining({ deadline: null }))
  })
})
```

Adapt the existing mocks in the file — the test file already mocks the action. Reuse the same mock name (likely `mockSubmitIdea` or similar; inspect the existing file before writing).

- [ ] **Step 4: Run the ideas tests**

```bash
cd /Users/trilligianni/ideaflow && npx vitest run src/test/ideas/IdeaForm.test.tsx
```

Expected: PASS (existing tests + 2 new).

- [ ] **Step 5: Commit**

```bash
git add src/lib/ideas/actions.ts src/components/ideas/IdeaForm.tsx src/test/ideas/IdeaForm.test.tsx
git commit -m "feat(ideas): optional deadline input in IdeaForm"
```

---

## Task 17: Rewire `/calendar` page

**Files:**
- Modify: `src/app/(freelancer)/calendar/page.tsx`

- [ ] **Step 1: Replace contents**

```tsx
// src/app/(freelancer)/calendar/page.tsx
import Link from 'next/link'
import { getActiveWorkspace } from '@/lib/workspace/queries'
import { getCalendarEvents } from '@/lib/calendar/queries'
import { monthStart, monthEnd } from '@/lib/calendar/dates'
import CalendarScreen from '@/components/calendar/CalendarScreen'

export const metadata = {
  title: 'Calendario — IdeaFlow',
  description: 'Pianifica post, appuntamenti e idee del tuo workspace.',
}

export default async function CalendarPage() {
  const workspace = await getActiveWorkspace()

  if (!workspace) {
    return (
      <div className="flex flex-col items-center justify-center py-24 text-center animate-mount">
        <p className="mb-4 text-[var(--text-muted)]">Nessun workspace selezionato.</p>
        <Link
          href="/clients"
          className="cursor-pointer rounded-full px-4 py-2 text-sm font-semibold text-white transition-all"
          style={{ background: 'linear-gradient(135deg, #8B47D6, #6D28D9)' }}
        >
          Crea il tuo primo workspace
        </Link>
      </div>
    )
  }

  const today = new Date()
  const year = today.getFullYear()
  const month = today.getMonth()

  const initialEvents = await getCalendarEvents({
    workspaceId: workspace.id,
    monthStart: monthStart(year, month),
    monthEnd: monthEnd(year, month),
    types: ['post', 'appointment', 'idea'],
  })

  return (
    <div className="animate-mount">
      <CalendarScreen
        initialEvents={initialEvents}
        initialYear={year}
        initialMonth={month}
      />
    </div>
  )
}
```

- [ ] **Step 2: Dev smoke test**

```bash
cd /Users/trilligianni/ideaflow && npm run dev
```

Open `http://localhost:3000/calendar`. Verify:
- The current month renders with the new split layout on desktop.
- Today's day cell has the "Oggi" pill and border ring.
- Clicking a day updates the left panel.
- Clicking an event navigates to its page.
- Filter dropdown opens; toggling a type re-fetches events.
- `+ Nuovo` menu navigates to `/posts/new`, `/appointments`, `/ideas`.
- On a narrow viewport (browser devtools < 1024 px), cells tap opens the bottom drawer.

Stop the server (`Ctrl+C`) before continuing.

- [ ] **Step 3: Commit**

```bash
git add src/app/\(freelancer\)/calendar/page.tsx
git commit -m "feat(calendar): rewire page to CalendarScreen"
```

---

## Task 18: Delete old CalendarView / CalendarDay

**Files:**
- Delete: `src/components/calendar/CalendarView.tsx`
- Delete: `src/components/calendar/CalendarDay.tsx`
- Delete: `src/test/calendar/CalendarView.test.tsx`

- [ ] **Step 1: Delete the files**

```bash
cd /Users/trilligianni/ideaflow && \
  rm src/components/calendar/CalendarView.tsx \
     src/components/calendar/CalendarDay.tsx \
     src/test/calendar/CalendarView.test.tsx
```

- [ ] **Step 2: Confirm no references remain**

```bash
cd /Users/trilligianni/ideaflow && \
  grep -rE "CalendarView|CalendarDay" src/ --include="*.tsx" --include="*.ts" 2>&1 | grep -v node_modules
```

Expected: empty output (or at most matches inside comments — review manually).

- [ ] **Step 3: Run full test suite**

```bash
cd /Users/trilligianni/ideaflow && npx tsc --noEmit 2>&1 | grep -v "test/" | grep -v "Cannot find name" | head -5 && npx vitest run 2>&1 | tail -5
```

Expected: tsc empty (no app-code errors); vitest `Test Files  N passed (N) / Tests  M passed (M)`.

- [ ] **Step 4: Commit**

```bash
git add -A
git commit -m "refactor(calendar): remove superseded CalendarView + CalendarDay"
```

---

## Task 19: Accessibility-lead review + fixes

**Files:**
- Varies (findings-dependent)

- [ ] **Step 1: Delegate to accessibility-lead**

Via the Agent tool (`subagent_type: "accessibility-agents:accessibility-lead"`) with a prompt that:

- Points at all new files under `src/components/calendar/` and the modified page / IdeaForm / types.
- Lists the 7 accessibility requirements from spec §7 as the checklist.
- Mentions that C1–C5 + M1–M6 + m10 from the prior auth audit are already in play (design system inherits them).
- Asks for PASS / FAIL / PARTIAL per SC, with file:line evidence and a GO / NO-GO ship verdict.
- Instructs the agent NOT to modify code — only report.

- [ ] **Step 2: Address findings**

For each NO-GO finding:
- Write a failing test that asserts the fix.
- Implement the fix.
- Run the suite.
- Commit with message `fix(a11y): <SC ID> <short summary>` per finding.

If no blockers are reported, skip to step 3.

- [ ] **Step 3: Re-run the lead to confirm GO**

Dispatch a second agent with the same scope, asking specifically to confirm that the findings from step 2 are resolved and no regressions were introduced.

- [ ] **Step 4: Commit any last fixes**

Only if findings required changes. Otherwise no commit.

---

## Task 20: Final test + push

- [ ] **Step 1: Run full test + typecheck**

```bash
cd /Users/trilligianni/ideaflow && npx tsc --noEmit 2>&1 | grep -v "test/" | grep -v "Cannot find name" | head -5 && npx vitest run 2>&1 | tail -5
```

Expected: tsc empty; vitest "Test Files  N passed / Tests  M passed".

- [ ] **Step 2: Smoke test dev once more**

```bash
cd /Users/trilligianni/ideaflow && npm run dev
```

Verify the Acceptance criteria from spec §11 point-by-point:

1. `/calendar` shows split layout on desktop with today selected.
2. Filter dropdown changes types; persists across page reload.
3. Click day updates left panel.
4. Click event navigates to entity page.
5. `+ Nuovo` menu works (3 links).
6. Mobile viewport: cell tap opens drawer; Esc + outside tap + close button all work.
7. Ideas form accepts deadline; idea then appears on the calendar for that month.
8. All vitest pass; typecheck clean.
9. Lead agent GO status.

Stop dev. If any criterion fails, create a targeted fix commit before pushing.

- [ ] **Step 3: Push**

```bash
cd /Users/trilligianni/ideaflow && git push origin feat/foundation-auth
```

- [ ] **Step 4: Update vault session log**

Create `docs/vault/Sessions/2026-04-21-calendar-sprint-1.md` summarising what shipped. Follow the session template in `docs/vault/Templates/session.md`. Commit and push.

```bash
git add docs/vault/Sessions/2026-04-21-calendar-sprint-1.md
git commit -m "docs(vault): session log — calendar Sprint 1"
git push origin feat/foundation-auth
```

---

## Self-review summary

- **Spec coverage**: every section 4, 5, 6, 7, 8, 11 has a task — §4 across 7-15, §5 across 1, 3, 5, §6 across 7-17, §7 across 19, §8 across 4, 5, 7, 8, 10, 11, 14, 16, §11 across 17, 20. §12 (sprint 2/3 deferred) needs no task.
- **Placeholder scan**: no TBD / "add error handling" / "similar to Task N" — all code steps contain actual code.
- **Type consistency**: `CalendarEvent` defined in Task 3, used consistently (Tasks 5, 7-15). `getCalendarEvents` signature stable. `submitIdea` signature change in Task 16 consistent with new `deadline` field added in Task 3.
- **File map coverage**: every file in the map is created or modified by exactly one task (except `_Index.md` vault which is appended once in Task 2).

## References

- Spec: [`docs/superpowers/specs/2026-04-21-calendar-sprint-1-design.md`](../specs/2026-04-21-calendar-sprint-1-design.md)
- Palette ADR: `docs/vault/Decisions/2026-04-21-palette-viola-nero-canonica.md`
- Prior a11y baseline commits: `0c46dc6`, `6595f84`, `7cbf151`
