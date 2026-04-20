# Piano 4D — Appuntamenti

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Calendario condiviso per organizzare sessioni di registrazione fisiche. Freelancer e cliente possono proporre slot. L'altro conferma o lascia aperto. Badge server-side con slot `proposed` in attesa di conferma.

**Architecture:** Server Actions (`proposeSlot`, `confirmSlot`, `cancelSlot`) + server-side queries (`getSlots`, `getProposedByClientCount`). Lista ordinata per data con evidenza degli slot confermati (bordo accent). Entrambi i ruoli usano gli stessi componenti SlotList e SlotForm con props che controllano i permessi.

**Prerequisites:** Piano 4A completato — tabella `appointment_slots`, enum `slot_status` e RLS già presenti; tipo `AppointmentSlot` e `SlotStatus` già in `src/lib/types.ts`.

**Tech Stack:** Next.js App Router, Supabase, Tailwind CSS, Vitest + @testing-library/react, Lucide React

---

## File Structure

| File | Azione | Responsabilità |
|------|--------|----------------|
| `src/lib/appointments/queries.ts` | Create | `getSlots`, `getProposedByClientCount` |
| `src/lib/appointments/actions.ts` | Create | `proposeSlot`, `confirmSlot`, `cancelSlot` |
| `src/components/appointments/SlotForm.tsx` | Create | Form proposta data/ora/durata/luogo/note |
| `src/components/appointments/SlotList.tsx` | Create | Lista slot con azioni Conferma/Cancella |
| `src/app/(freelancer)/appointments/page.tsx` | Create | Lista + form proposta per freelancer |
| `src/app/client/appointments/page.tsx` | Create | Lista + form proposta per cliente |
| `src/app/(freelancer)/layout.tsx` | Modify | Aggiunge `appointmentsPending` fetch + prop a Sidebar |
| `src/components/layout/Sidebar.tsx` | Modify | Renderizza badge su Appuntamenti |
| `src/test/appointments/SlotForm.test.tsx` | Create | Test form proposta slot |
| `src/test/appointments/SlotList.test.tsx` | Create | Test lista slot con azioni |

---

### Task 1: lib/appointments/queries.ts

**Files:**
- Create: `src/lib/appointments/queries.ts`

- [ ] **Step 1: Scrivere il file**

```typescript
// src/lib/appointments/queries.ts
import { createClient } from '@/lib/supabase/server'
import type { AppointmentSlot } from '@/lib/types'

export async function getSlots(workspaceId: string): Promise<AppointmentSlot[]> {
  const supabase = await createClient()
  const { data } = await supabase
    .from('appointment_slots')
    .select('*')
    .eq('workspace_id', workspaceId)
    .neq('status', 'cancelled')
    .order('datetime', { ascending: true })
  return (data ?? []) as AppointmentSlot[]
}

export async function getProposedByClientCount(): Promise<number> {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return 0

  // Conta slot proposed che NON sono stati proposti dal freelancer corrente
  // (cioè proposti dal cliente — non confermati)
  const { count } = await supabase
    .from('appointment_slots')
    .select('id', { count: 'exact', head: true })
    .eq('status', 'proposed')
    .neq('proposed_by_id', user.id)

  return count ?? 0
}
```

- [ ] **Step 2: Type check**

```bash
cd /Users/trilligianni/ideaflow && npx tsc --noEmit 2>&1 | head -20
```

Expected: nessun errore.

- [ ] **Step 3: Commit**

```bash
git add src/lib/appointments/queries.ts
git commit -m "feat: add appointments queries (getSlots, getProposedByClientCount)"
```

---

### Task 2: lib/appointments/actions.ts

**Files:**
- Create: `src/lib/appointments/actions.ts`

- [ ] **Step 1: Scrivere il file**

```typescript
// src/lib/appointments/actions.ts
'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'

export async function proposeSlot(input: {
  workspaceId: string
  datetime: string
  durationMinutes: number
  location: string | null
  notes: string | null
}): Promise<void> {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) throw new Error('Non autenticato')

  const { error } = await supabase.from('appointment_slots').insert({
    workspace_id: input.workspaceId,
    proposed_by_id: user.id,
    datetime: input.datetime,
    duration_minutes: input.durationMinutes,
    location: input.location?.trim() || null,
    notes: input.notes?.trim() || null,
  })

  if (error) throw error

  revalidatePath('/appointments')
  revalidatePath('/client/appointments')
}

export async function confirmSlot(slotId: string): Promise<void> {
  const supabase = await createClient()

  const { error } = await supabase
    .from('appointment_slots')
    .update({ status: 'confirmed' })
    .eq('id', slotId)

  if (error) throw error

  revalidatePath('/appointments')
  revalidatePath('/client/appointments')
}

export async function cancelSlot(slotId: string): Promise<void> {
  const supabase = await createClient()

  const { error } = await supabase
    .from('appointment_slots')
    .update({ status: 'cancelled' })
    .eq('id', slotId)

  if (error) throw error

  revalidatePath('/appointments')
  revalidatePath('/client/appointments')
}
```

- [ ] **Step 2: Type check**

```bash
cd /Users/trilligianni/ideaflow && npx tsc --noEmit 2>&1 | head -20
```

Expected: nessun errore.

- [ ] **Step 3: Commit**

```bash
git add src/lib/appointments/actions.ts
git commit -m "feat: add proposeSlot, confirmSlot, cancelSlot server actions"
```

---

### Task 3: SlotForm component + test

**Files:**
- Create: `src/components/appointments/SlotForm.tsx`
- Create: `src/test/appointments/SlotForm.test.tsx`

- [ ] **Step 1: Write the failing test**

```tsx
// src/test/appointments/SlotForm.test.tsx
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { vi } from 'vitest'
import SlotForm from '@/components/appointments/SlotForm'

vi.mock('@/lib/appointments/actions', () => ({
  proposeSlot: vi.fn(),
}))

import { proposeSlot } from '@/lib/appointments/actions'

describe('SlotForm', () => {
  beforeEach(() => vi.clearAllMocks())

  it('rende il campo data e il bottone Proponi', () => {
    render(<SlotForm workspaceId="ws-1" />)
    expect(screen.getByLabelText(/Data e ora/i)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Proponi/i })).toBeInTheDocument()
  })

  it('chiama proposeSlot con i valori corretti', async () => {
    vi.mocked(proposeSlot).mockResolvedValue(undefined)
    render(<SlotForm workspaceId="ws-1" />)

    fireEvent.change(screen.getByLabelText(/Data e ora/i), {
      target: { value: '2026-05-01T10:00' },
    })
    fireEvent.click(screen.getByRole('button', { name: /Proponi/i }))

    await waitFor(() => {
      expect(proposeSlot).toHaveBeenCalledWith(
        expect.objectContaining({
          workspaceId: 'ws-1',
          datetime: '2026-05-01T10:00',
          durationMinutes: 60,
        })
      )
    })
  })

  it('mostra errore se proposeSlot fallisce', async () => {
    vi.mocked(proposeSlot).mockRejectedValue(new Error('Non autenticato'))
    render(<SlotForm workspaceId="ws-1" />)

    fireEvent.change(screen.getByLabelText(/Data e ora/i), {
      target: { value: '2026-05-01T10:00' },
    })
    fireEvent.click(screen.getByRole('button', { name: /Proponi/i }))

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent('Non autenticato')
    })
  })
})
```

- [ ] **Step 2: Run test to confirm it fails**

```bash
cd /Users/trilligianni/ideaflow && npx vitest run src/test/appointments/SlotForm.test.tsx 2>&1
```

Expected: FAIL — `SlotForm` not found.

- [ ] **Step 3: Write the component**

```tsx
// src/components/appointments/SlotForm.tsx
'use client'

import { useState } from 'react'
import { proposeSlot } from '@/lib/appointments/actions'

interface Props {
  workspaceId: string
}

export default function SlotForm({ workspaceId }: Props) {
  const [datetime, setDatetime] = useState('')
  const [duration, setDuration] = useState(60)
  const [location, setLocation] = useState('')
  const [notes, setNotes] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const inputClass =
    'rounded-[8px] border border-[var(--border)] bg-[var(--surface-2)] px-3 py-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)] transition-colors'
  const labelClass = 'text-xs font-medium uppercase tracking-wide text-[var(--text-muted)]'

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!datetime) return
    setLoading(true)
    setError(null)
    try {
      await proposeSlot({
        workspaceId,
        datetime,
        durationMinutes: duration,
        location: location || null,
        notes: notes || null,
      })
      setDatetime('')
      setDuration(60)
      setLocation('')
      setNotes('')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Errore durante la proposta')
    } finally {
      setLoading(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <label htmlFor="slot-datetime" className={labelClass}>
          Data e ora
        </label>
        <input
          id="slot-datetime"
          type="datetime-local"
          required
          value={datetime}
          onChange={(e) => setDatetime(e.target.value)}
          className={inputClass}
        />
      </div>

      <div className="flex flex-col gap-1">
        <label htmlFor="slot-duration" className={labelClass}>
          Durata (minuti)
        </label>
        <select
          id="slot-duration"
          value={duration}
          onChange={(e) => setDuration(Number(e.target.value))}
          className={inputClass}
        >
          {[30, 60, 90, 120, 180].map((d) => (
            <option key={d} value={d}>
              {d} min
            </option>
          ))}
        </select>
      </div>

      <div className="flex flex-col gap-1">
        <label htmlFor="slot-location" className={labelClass}>
          Luogo (opzionale)
        </label>
        <input
          id="slot-location"
          type="text"
          value={location}
          onChange={(e) => setLocation(e.target.value)}
          placeholder="Via Roma 1, Milano"
          className={inputClass}
        />
      </div>

      <div className="flex flex-col gap-1">
        <label htmlFor="slot-notes" className={labelClass}>
          Note (opzionale)
        </label>
        <textarea
          id="slot-notes"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Porta il tuo cellulare carico..."
          rows={2}
          className={inputClass}
        />
      </div>

      {error && (
        <p role="alert" className="text-sm text-red-400">
          {error}
        </p>
      )}

      <button
        type="submit"
        disabled={loading || !datetime}
        className="cursor-pointer self-start rounded-[9999px] px-6 py-2 text-sm font-semibold text-white transition-all disabled:opacity-50"
        style={{ background: 'linear-gradient(135deg, var(--accent), var(--accent-dark))' }}
      >
        {loading ? 'Invio...' : 'Proponi data'}
      </button>
    </form>
  )
}
```

- [ ] **Step 4: Run test to confirm it passes**

```bash
cd /Users/trilligianni/ideaflow && npx vitest run src/test/appointments/SlotForm.test.tsx 2>&1
```

Expected: 3 tests PASS.

- [ ] **Step 5: Commit**

```bash
git add src/components/appointments/SlotForm.tsx src/test/appointments/SlotForm.test.tsx
git commit -m "feat: add SlotForm component with tests"
```

---

### Task 4: SlotList component + test

**Files:**
- Create: `src/components/appointments/SlotList.tsx`
- Create: `src/test/appointments/SlotList.test.tsx`

- [ ] **Step 1: Write the failing test**

```tsx
// src/test/appointments/SlotList.test.tsx
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { vi } from 'vitest'
import SlotList from '@/components/appointments/SlotList'
import type { AppointmentSlot } from '@/lib/types'

vi.mock('@/lib/appointments/actions', () => ({
  confirmSlot: vi.fn(),
  cancelSlot: vi.fn(),
}))

import { confirmSlot, cancelSlot } from '@/lib/appointments/actions'

const SLOT: AppointmentSlot = {
  id: 'slot-1',
  workspace_id: 'ws-1',
  proposed_by_id: 'client-1',
  datetime: '2026-05-01T10:00:00Z',
  duration_minutes: 60,
  location: 'Via Roma 1',
  notes: null,
  status: 'proposed',
  created_at: '2026-04-15T10:00:00Z',
}

describe('SlotList', () => {
  beforeEach(() => vi.clearAllMocks())

  it('mostra messaggio vuoto se non ci sono slot', () => {
    render(<SlotList slots={[]} currentUserId="user-1" isFreelancer={true} />)
    expect(screen.getByText(/Nessun appuntamento/i)).toBeInTheDocument()
  })

  it('mostra data, durata e luogo dello slot', () => {
    render(<SlotList slots={[SLOT]} currentUserId="user-1" isFreelancer={true} />)
    expect(screen.getByText(/Via Roma 1/i)).toBeInTheDocument()
    expect(screen.getByText(/60 min/i)).toBeInTheDocument()
  })

  it('mostra Conferma se lo slot è proposed e proposto da altri', () => {
    render(<SlotList slots={[SLOT]} currentUserId="user-1" isFreelancer={true} />)
    expect(screen.getByRole('button', { name: /Conferma/i })).toBeInTheDocument()
  })

  it('non mostra Conferma se lo slot è già confirmed', () => {
    render(
      <SlotList slots={[{ ...SLOT, status: 'confirmed' }]} currentUserId="user-1" isFreelancer={true} />
    )
    expect(screen.queryByRole('button', { name: /Conferma/i })).not.toBeInTheDocument()
  })

  it('chiama confirmSlot al click su Conferma', async () => {
    vi.mocked(confirmSlot).mockResolvedValue(undefined)
    render(<SlotList slots={[SLOT]} currentUserId="user-1" isFreelancer={true} />)

    fireEvent.click(screen.getByRole('button', { name: /Conferma/i }))

    await waitFor(() => {
      expect(confirmSlot).toHaveBeenCalledWith('slot-1')
    })
  })
})
```

- [ ] **Step 2: Run test to confirm it fails**

```bash
cd /Users/trilligianni/ideaflow && npx vitest run src/test/appointments/SlotList.test.tsx 2>&1
```

Expected: FAIL — `SlotList` not found.

- [ ] **Step 3: Write the component**

```tsx
// src/components/appointments/SlotList.tsx
'use client'

import { useState } from 'react'
import { confirmSlot, cancelSlot } from '@/lib/appointments/actions'
import type { AppointmentSlot, SlotStatus } from '@/lib/types'

interface Props {
  slots: AppointmentSlot[]
  currentUserId: string
  isFreelancer: boolean
}

const STATUS_LABEL: Record<SlotStatus, string> = {
  proposed: 'Proposto',
  confirmed: 'Confermato',
  cancelled: 'Cancellato',
}

const STATUS_STYLE: Record<SlotStatus, string> = {
  proposed: 'bg-yellow-500/20 text-yellow-400',
  confirmed: 'bg-green-500/20 text-green-400',
  cancelled: 'bg-red-500/20 text-red-400',
}

function formatDatetime(dt: string): string {
  return new Date(dt).toLocaleString('it-IT', {
    weekday: 'short',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

export default function SlotList({ slots, currentUserId, isFreelancer }: Props) {
  const [loadingId, setLoadingId] = useState<string | null>(null)

  async function handleConfirm(id: string) {
    setLoadingId(id)
    try {
      await confirmSlot(id)
    } finally {
      setLoadingId(null)
    }
  }

  async function handleCancel(id: string) {
    setLoadingId(id)
    try {
      await cancelSlot(id)
    } finally {
      setLoadingId(null)
    }
  }

  if (slots.length === 0) {
    return (
      <p className="py-4 text-sm text-[var(--text-muted)]">
        Nessun appuntamento. Proponi una data con il form qui sopra.
      </p>
    )
  }

  return (
    <ul className="flex flex-col gap-3">
      {slots.map((slot) => {
        const isOwn = slot.proposed_by_id === currentUserId
        const isConfirmed = slot.status === 'confirmed'
        const canConfirm = slot.status === 'proposed' && !isOwn
        // Freelancer può cancellare tutto; cliente solo i propri proposed
        const canCancel =
          slot.status !== 'cancelled' &&
          (isFreelancer || (isOwn && slot.status === 'proposed'))

        return (
          <li
            key={slot.id}
            className="flex flex-col gap-2 rounded-[12px] border p-4 transition-all"
            style={{
              borderColor: isConfirmed ? 'var(--accent)' : 'var(--border)',
              background: isConfirmed ? 'var(--accent-subtle)' : 'var(--surface)',
              boxShadow: isConfirmed ? '0 0 0 1px rgba(168,85,247,0.15)' : 'none',
            }}
          >
            {/* Data e stato */}
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-sm font-semibold text-[var(--text-primary)]">
                  {formatDatetime(slot.datetime)}
                </p>
                <p className="text-xs text-[var(--text-muted)]">
                  {slot.duration_minutes} min
                  {slot.location && ` · ${slot.location}`}
                </p>
              </div>
              <span
                className={`shrink-0 rounded-[9999px] px-2 py-0.5 text-[10px] font-semibold ${STATUS_STYLE[slot.status]}`}
              >
                {STATUS_LABEL[slot.status]}
              </span>
            </div>

            {/* Note */}
            {slot.notes && (
              <p className="text-xs text-[var(--text-muted)]">{slot.notes}</p>
            )}

            {/* Proposto da */}
            <p className="text-[10px] text-[var(--text-muted)]">
              {isOwn ? 'Proposto da te' : 'Proposto dall\'altro'}
            </p>

            {/* Azioni */}
            {(canConfirm || canCancel) && (
              <div className="flex gap-2 border-t border-[var(--border)] pt-2">
                {canConfirm && (
                  <button
                    onClick={() => handleConfirm(slot.id)}
                    disabled={loadingId === slot.id}
                    className="cursor-pointer rounded-[9999px] bg-green-600 px-4 py-1.5 text-xs font-semibold text-white transition-all disabled:opacity-50 hover:bg-green-500"
                  >
                    Conferma
                  </button>
                )}
                {canCancel && (
                  <button
                    onClick={() => handleCancel(slot.id)}
                    disabled={loadingId === slot.id}
                    className="cursor-pointer rounded-[9999px] border border-[var(--border)] px-4 py-1.5 text-xs font-medium text-[var(--text-muted)] transition-all disabled:opacity-50 hover:border-red-500 hover:text-red-400"
                  >
                    Cancella
                  </button>
                )}
              </div>
            )}
          </li>
        )
      })}
    </ul>
  )
}
```

- [ ] **Step 4: Run test to confirm it passes**

```bash
cd /Users/trilligianni/ideaflow && npx vitest run src/test/appointments/SlotList.test.tsx 2>&1
```

Expected: 5 tests PASS.

- [ ] **Step 5: Commit**

```bash
git add src/components/appointments/SlotList.tsx src/test/appointments/SlotList.test.tsx
git commit -m "feat: add SlotList component with confirm/cancel actions and tests"
```

---

### Task 5: Pagina /appointments (freelancer)

**Files:**
- Create: `src/app/(freelancer)/appointments/page.tsx`

- [ ] **Step 1: Scrivere la pagina**

```tsx
// src/app/(freelancer)/appointments/page.tsx
import { createClient } from '@/lib/supabase/server'
import { getWorkspaces, getActiveWorkspace } from '@/lib/workspace/queries'
import { getSlots } from '@/lib/appointments/queries'
import SlotForm from '@/components/appointments/SlotForm'
import SlotList from '@/components/appointments/SlotList'

export default async function AppointmentsPage() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  const [workspaces, activeWorkspace] = await Promise.all([
    getWorkspaces(),
    getActiveWorkspace(),
  ])

  if (!activeWorkspace) {
    return (
      <div className="max-w-2xl">
        <h1 className="text-2xl font-semibold text-[var(--text-primary)]">Appuntamenti</h1>
        <p className="mt-4 text-sm text-[var(--text-muted)]">
          Nessun workspace attivo. Crea un workspace nella pagina Clienti.
        </p>
      </div>
    )
  }

  const slots = await getSlots(activeWorkspace.id)

  return (
    <div className="max-w-2xl">
      <div className="animate-mount mb-2">
        <h1 className="text-2xl font-semibold tracking-tight text-[var(--text-primary)]">
          Appuntamenti
        </h1>
        <p className="mt-1 text-sm text-[var(--text-muted)]">Workspace: {activeWorkspace.name}</p>
      </div>

      {/* Selector workspace se ce ne sono più di uno */}
      {workspaces.length > 1 && (
        <div className="animate-mount mb-6 flex flex-wrap gap-2" style={{ animationDelay: '40ms' }}>
          {workspaces.map((ws) => (
            <span
              key={ws.id}
              className="rounded-[9999px] border px-3 py-1 text-xs transition-colors"
              style={{
                borderColor: ws.id === activeWorkspace.id ? 'var(--accent)' : 'var(--border)',
                color: ws.id === activeWorkspace.id ? 'var(--accent)' : 'var(--text-muted)',
                background: ws.id === activeWorkspace.id ? 'var(--accent-subtle)' : 'transparent',
              }}
            >
              {ws.name}
            </span>
          ))}
        </div>
      )}

      {/* Form proposta */}
      <section
        className="animate-mount mb-8 rounded-[16px] border border-[var(--border)] bg-[var(--surface)] p-6"
        style={{ animationDelay: '80ms', boxShadow: '0 2px 12px rgba(0,0,0,0.3)' }}
      >
        <h2 className="mb-4 text-xs font-medium uppercase tracking-wide text-[var(--text-muted)]">
          Proponi data
        </h2>
        <SlotForm workspaceId={activeWorkspace.id} />
      </section>

      {/* Lista slot */}
      <section className="animate-mount" style={{ animationDelay: '120ms' }}>
        <h2 className="mb-3 text-xs font-medium uppercase tracking-wide text-[var(--text-muted)]">
          Slot ({slots.length})
        </h2>
        <SlotList slots={slots} currentUserId={user!.id} isFreelancer={true} />
      </section>
    </div>
  )
}
```

- [ ] **Step 2: Type check**

```bash
cd /Users/trilligianni/ideaflow && npx tsc --noEmit 2>&1 | head -20
```

Expected: nessun errore.

- [ ] **Step 3: Commit**

```bash
git add "src/app/(freelancer)/appointments/page.tsx"
git commit -m "feat: add /appointments page for freelancer"
```

---

### Task 6: Pagina /client/appointments (cliente)

**Files:**
- Create: `src/app/client/appointments/page.tsx`

- [ ] **Step 1: Scrivere la pagina**

```tsx
// src/app/client/appointments/page.tsx
import { createClient } from '@/lib/supabase/server'
import { getClientWorkspace } from '@/lib/workspace/queries'
import { getSlots } from '@/lib/appointments/queries'
import SlotForm from '@/components/appointments/SlotForm'
import SlotList from '@/components/appointments/SlotList'

export default async function ClientAppointmentsPage() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return null

  const workspace = await getClientWorkspace()

  if (!workspace) {
    return (
      <div>
        <h1 className="text-2xl font-semibold text-[var(--text-primary)]">Appuntamenti</h1>
        <p className="mt-4 text-sm text-[var(--text-muted)]">
          Non sei ancora associato a un workspace. Contatta il tuo freelancer.
        </p>
      </div>
    )
  }

  const slots = await getSlots(workspace.id)

  return (
    <div className="max-w-2xl">
      <div className="animate-mount mb-2">
        <h1 className="text-2xl font-semibold tracking-tight text-[var(--text-primary)]">
          Appuntamenti
        </h1>
        <p className="mt-1 text-sm text-[var(--text-muted)]">Workspace: {workspace.name}</p>
      </div>

      {/* Form proposta */}
      <section
        className="animate-mount mb-8 rounded-[16px] border border-[var(--border)] bg-[var(--surface)] p-6"
        style={{ animationDelay: '60ms', boxShadow: '0 2px 12px rgba(0,0,0,0.3)' }}
      >
        <h2 className="mb-4 text-xs font-medium uppercase tracking-wide text-[var(--text-muted)]">
          Proponi data
        </h2>
        <SlotForm workspaceId={workspace.id} />
      </section>

      {/* Lista slot */}
      <section className="animate-mount" style={{ animationDelay: '100ms' }}>
        <h2 className="mb-3 text-xs font-medium uppercase tracking-wide text-[var(--text-muted)]">
          Slot ({slots.length})
        </h2>
        <SlotList slots={slots} currentUserId={user.id} isFreelancer={false} />
      </section>
    </div>
  )
}
```

- [ ] **Step 2: Type check**

```bash
cd /Users/trilligianni/ideaflow && npx tsc --noEmit 2>&1 | head -20
```

Expected: nessun errore.

- [ ] **Step 3: Commit**

```bash
git add src/app/client/appointments/page.tsx
git commit -m "feat: add /client/appointments page"
```

---

### Task 7: Badge appuntamenti pending in Sidebar

**Files:**
- Modify: `src/app/(freelancer)/layout.tsx`
- Modify: `src/components/layout/Sidebar.tsx`

- [ ] **Step 1: Aggiornare FreelancerLayout — versione finale**

```tsx
// src/app/(freelancer)/layout.tsx
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { getWorkspaces } from '@/lib/workspace/queries'
import { getTotalUnreadCount } from '@/lib/chat/queries'
import { getPendingCount as getIdeasPendingCount } from '@/lib/ideas/queries'
import { getProposedByClientCount } from '@/lib/appointments/queries'
import Sidebar from '@/components/layout/Sidebar'
import TopBar from '@/components/layout/TopBar'

export default async function FreelancerLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: profile } = await supabase
    .from('users')
    .select('role')
    .eq('id', user.id)
    .single()

  if (profile?.role !== 'freelancer') redirect('/client/calendar')

  const [workspaces, chatUnread, ideasPending, appointmentsPending] = await Promise.all([
    getWorkspaces(),
    getTotalUnreadCount(),
    getIdeasPendingCount(),
    getProposedByClientCount(),
  ])

  return (
    <div className="flex min-h-screen bg-[var(--background)]">
      <Sidebar
        chatUnread={chatUnread}
        workspaceIds={workspaces.map((w) => w.id)}
        currentUserId={user.id}
        ideasPending={ideasPending}
        appointmentsPending={appointmentsPending}
      />
      <div className="flex flex-1 flex-col overflow-hidden">
        <TopBar />
        <main className="flex-1 overflow-y-auto p-8">{children}</main>
      </div>
    </div>
  )
}
```

- [ ] **Step 2: Aggiornare Sidebar — versione finale**

```tsx
// src/components/layout/Sidebar.tsx
'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
  LayoutDashboard,
  Calendar,
  Users,
  MessageSquare,
  Lightbulb,
  CalendarCheck,
  LogOut,
} from 'lucide-react'
import { signOut } from '@/lib/auth/actions'
import UnreadBadge from '@/components/chat/UnreadBadge'

interface Props {
  chatUnread?: number
  workspaceIds?: string[]
  currentUserId?: string
  ideasPending?: number
  appointmentsPending?: number
}

const NAV_ITEMS = [
  { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/calendar', label: 'Calendario', icon: Calendar },
  { href: '/clients', label: 'Clienti', icon: Users },
]

function StaticBadge({ count }: { count: number }) {
  if (count === 0) return null
  return (
    <span className="ml-auto min-w-[18px] rounded-[9999px] bg-[var(--accent)] px-1.5 py-0.5 text-center text-[10px] font-bold leading-none text-white">
      {count > 99 ? '99+' : count}
    </span>
  )
}

export default function Sidebar({
  chatUnread = 0,
  workspaceIds = [],
  currentUserId = '',
  ideasPending = 0,
  appointmentsPending = 0,
}: Props) {
  const pathname = usePathname()

  const linkClass = (href: string) => {
    const isActive = pathname === href || pathname.startsWith(href + '/')
    return `flex items-center gap-3 rounded-[8px] px-3 py-2 text-sm transition-colors cursor-pointer ${
      isActive
        ? 'bg-[var(--accent-subtle)] text-[var(--accent)] border-l-2 border-[var(--accent)]'
        : 'text-[var(--text-muted)] hover:bg-[var(--surface-2)] hover:text-[var(--text-primary)]'
    }`
  }

  return (
    <aside className="flex w-56 flex-col border-r border-[var(--border)] bg-[var(--surface)]">
      {/* Logo */}
      <div className="flex items-center gap-3 px-4 py-5">
        <div
          className="flex h-8 w-8 items-center justify-center rounded-[8px] shrink-0"
          style={{ background: 'linear-gradient(135deg, #A855F7, #6D28D9)' }}
        >
          <span className="text-sm font-bold text-white">I</span>
        </div>
        <span className="text-sm font-semibold tracking-tight text-[var(--text-primary)]">
          IdeaFlow
        </span>
      </div>

      {/* Nav principale */}
      <nav className="flex-1 px-2 flex flex-col gap-0.5">
        {NAV_ITEMS.map(({ href, label, icon: Icon }) => (
          <Link key={href} href={href} className={linkClass(href)}>
            <Icon size={16} />
            {label}
          </Link>
        ))}

        <div className="my-2 border-t border-[var(--border)]" />

        <Link href="/chat" className={linkClass('/chat')}>
          <MessageSquare size={16} />
          Chat
          <UnreadBadge
            initialCount={chatUnread}
            workspaceIds={workspaceIds}
            currentUserId={currentUserId}
          />
        </Link>

        <Link href="/ideas" className={linkClass('/ideas')}>
          <Lightbulb size={16} />
          Idee
          <StaticBadge count={ideasPending} />
        </Link>

        <Link href="/appointments" className={linkClass('/appointments')}>
          <CalendarCheck size={16} />
          Appuntamenti
          <StaticBadge count={appointmentsPending} />
        </Link>
      </nav>

      {/* Logout */}
      <div className="p-2">
        <form action={signOut}>
          <button
            type="submit"
            className="flex w-full cursor-pointer items-center gap-3 rounded-[8px] px-3 py-2 text-sm text-[var(--text-muted)] transition-colors hover:bg-[var(--surface-2)] hover:text-[var(--text-primary)]"
          >
            <LogOut size={16} />
            Esci
          </button>
        </form>
      </div>
    </aside>
  )
}
```

- [ ] **Step 3: Type check**

```bash
cd /Users/trilligianni/ideaflow && npx tsc --noEmit 2>&1 | head -20
```

Expected: nessun errore.

- [ ] **Step 4: Verificare in browser**

1. Cliente propone uno slot su `/client/appointments`.
2. Freelancer vede badge `1` su Appuntamenti nella Sidebar.
3. Freelancer conferma lo slot — badge sparisce al reload.

- [ ] **Step 5: Commit**

```bash
git add "src/app/(freelancer)/layout.tsx" src/components/layout/Sidebar.tsx
git commit -m "feat: add appointmentsPending badge to Sidebar — Piano 4 completo"
```

---

## Self-Review Checklist

- [x] `getProposedByClientCount` conta solo slot `proposed` proposti da altri (non dal freelancer stesso)
- [x] `cancelSlot` usa UPDATE status = 'cancelled' (soft delete — lo slot rimane visibile in storico)
- [x] SlotList filtra `neq('status', 'cancelled')` nella query — gli slot cancellati non appaiono nella lista
- [x] `canConfirm`: solo chi NON ha proposto lo slot vede il bottone Conferma (spec: "chi non ha proposto")
- [x] `canCancel`: freelancer può cancellare tutto; cliente solo i propri `proposed` (spec preciso)
- [x] Slot confermati hanno bordo + sfondo accent (evidenziazione visiva come da spec)
- [x] FreelancerLayout fa 4 fetch in `Promise.all` — nessuna sequenzialità inutile
- [x] Nessun placeholder nei code block
