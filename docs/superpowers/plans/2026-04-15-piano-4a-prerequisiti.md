# Piano 4A — Prerequisiti e Navigazione

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Preparare il terreno per Piano 4B/4C/4D: migration DB (messages, video_ideas, appointment_slots + RLS), server action per associare un cliente a un workspace, UI aggiornata nella pagina Clienti, e nuovi link Chat/Idee/Appuntamenti nella Sidebar freelancer e nel layout cliente.

**Architecture:** Migration SQL nuova (`003_collab.sql`) aggiunge le 3 tabelle + enums + RLS. Le query e le action vivono nei file lib esistenti. La Sidebar freelancer (Client Component) riceve i nuovi link come `NAV_ITEMS` aggiuntivi con separatore visivo. Il layout cliente riceve una barra di navigazione orizzontale con 4 voci.

**Tech Stack:** Next.js 15 App Router, Supabase PostgreSQL + RLS, Tailwind CSS, Lucide React, Vitest + @testing-library/react

---

## File Structure

| File | Azione | Responsabilità |
|------|--------|----------------|
| `src/test/setup.ts` | Create | Bootstrap @testing-library/jest-dom |
| `supabase/migrations/003_collab.sql` | Create | Enums + 3 tabelle + RLS |
| `src/lib/types.ts` | Modify | Aggiunge Message, VideoIdea, AppointmentSlot e relativi enum |
| `src/lib/workspace/queries.ts` | Modify | Aggiunge `getWorkspaceMembers`, `getClientWorkspace` |
| `src/lib/workspace/actions.ts` | Modify | Aggiunge `assignClient`, `removeClient` |
| `src/components/workspace/AssignClientForm.tsx` | Create | Form email per associare un cliente (Client Component) |
| `src/app/(freelancer)/clients/page.tsx` | Modify | Mostra membri per workspace + AssignClientForm |
| `src/components/layout/Sidebar.tsx` | Modify | Aggiunge sezione collaborazione (Chat, Idee, Appuntamenti) |
| `src/app/client/layout.tsx` | Modify | Aggiunge nav orizzontale col menu cliente |
| `src/test/workspace/AssignClientForm.test.tsx` | Create | Test componente AssignClientForm |

---

### Task 1: Test setup file

**Files:**
- Create: `src/test/setup.ts`

- [ ] **Step 1: Write the setup file**

```ts
// src/test/setup.ts
import '@testing-library/jest-dom'
```

- [ ] **Step 2: Run vitest to verify setup loads**

```bash
cd /Users/trilligianni/ideaflow && npx vitest run --reporter=verbose 2>&1 | head -20
```

Expected: exit 0 (no test files found = pass, or any other non-error output)

- [ ] **Step 3: Commit**

```bash
git add src/test/setup.ts
git commit -m "chore: add vitest jest-dom setup"
```

---

### Task 2: DB Migration 003

**Files:**
- Create: `supabase/migrations/003_collab.sql`

- [ ] **Step 1: Write the migration**

```sql
-- supabase/migrations/003_collab.sql

-- Enums
create type public.idea_status as enum ('pending', 'approved', 'rejected');
create type public.slot_status as enum ('proposed', 'confirmed', 'cancelled');

-- ─── messages ───────────────────────────────────────────────────────────────

create table public.messages (
  id           uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  sender_id    uuid not null references auth.users(id),
  content      text not null check (char_length(content) > 0),
  read_at      timestamptz null,
  created_at   timestamptz not null default now()
);

create index on public.messages (workspace_id, created_at desc);
create index on public.messages (workspace_id, read_at) where read_at is null;

alter table public.messages enable row level security;

create policy "messages_select" on public.messages
  for select to authenticated
  using (
    exists (select 1 from public.workspaces where id = messages.workspace_id and freelancer_id = auth.uid())
    or
    exists (select 1 from public.workspace_members where workspace_id = messages.workspace_id and client_id = auth.uid())
  );

create policy "messages_insert" on public.messages
  for insert to authenticated
  with check (
    sender_id = auth.uid()
    and (
      exists (select 1 from public.workspaces where id = workspace_id and freelancer_id = auth.uid())
      or
      exists (select 1 from public.workspace_members where workspace_id = messages.workspace_id and client_id = auth.uid())
    )
  );

create policy "messages_update_read_at" on public.messages
  for update to authenticated
  using (
    sender_id != auth.uid()
    and (
      exists (select 1 from public.workspaces where id = messages.workspace_id and freelancer_id = auth.uid())
      or
      exists (select 1 from public.workspace_members where workspace_id = messages.workspace_id and client_id = auth.uid())
    )
  )
  with check (true);

-- ─── video_ideas ─────────────────────────────────────────────────────────────

create table public.video_ideas (
  id              uuid primary key default gen_random_uuid(),
  workspace_id    uuid not null references public.workspaces(id) on delete cascade,
  client_id       uuid not null references auth.users(id),
  title           text not null check (char_length(title) > 0),
  description     text not null check (char_length(description) > 0),
  platform        text null check (platform in ('instagram', 'linkedin', 'facebook', 'tiktok', 'x')),
  status          public.idea_status not null default 'pending',
  freelancer_note text null,
  created_at      timestamptz not null default now()
);

create index on public.video_ideas (workspace_id, status, created_at desc);

alter table public.video_ideas enable row level security;

create policy "ideas_select" on public.video_ideas
  for select to authenticated
  using (
    exists (select 1 from public.workspaces where id = video_ideas.workspace_id and freelancer_id = auth.uid())
    or
    exists (select 1 from public.workspace_members where workspace_id = video_ideas.workspace_id and client_id = auth.uid())
  );

create policy "ideas_insert" on public.video_ideas
  for insert to authenticated
  with check (
    client_id = auth.uid()
    and exists (
      select 1 from public.workspace_members
      where workspace_id = video_ideas.workspace_id and client_id = auth.uid()
    )
  );

create policy "ideas_update" on public.video_ideas
  for update to authenticated
  using (
    exists (select 1 from public.workspaces where id = video_ideas.workspace_id and freelancer_id = auth.uid())
  )
  with check (
    exists (select 1 from public.workspaces where id = video_ideas.workspace_id and freelancer_id = auth.uid())
  );

-- ─── appointment_slots ───────────────────────────────────────────────────────

create table public.appointment_slots (
  id               uuid primary key default gen_random_uuid(),
  workspace_id     uuid not null references public.workspaces(id) on delete cascade,
  proposed_by_id   uuid not null references auth.users(id),
  datetime         timestamptz not null,
  duration_minutes int not null default 60,
  location         text null,
  notes            text null,
  status           public.slot_status not null default 'proposed',
  created_at       timestamptz not null default now()
);

create index on public.appointment_slots (workspace_id, datetime asc);

alter table public.appointment_slots enable row level security;

create policy "slots_select" on public.appointment_slots
  for select to authenticated
  using (
    exists (select 1 from public.workspaces where id = appointment_slots.workspace_id and freelancer_id = auth.uid())
    or
    exists (select 1 from public.workspace_members where workspace_id = appointment_slots.workspace_id and client_id = auth.uid())
  );

create policy "slots_insert" on public.appointment_slots
  for insert to authenticated
  with check (
    proposed_by_id = auth.uid()
    and (
      exists (select 1 from public.workspaces where id = workspace_id and freelancer_id = auth.uid())
      or
      exists (select 1 from public.workspace_members where workspace_id = appointment_slots.workspace_id and client_id = auth.uid())
    )
  );

create policy "slots_update" on public.appointment_slots
  for update to authenticated
  using (
    exists (select 1 from public.workspaces where id = appointment_slots.workspace_id and freelancer_id = auth.uid())
    or
    exists (select 1 from public.workspace_members where workspace_id = appointment_slots.workspace_id and client_id = auth.uid())
  )
  with check (true);
```

- [ ] **Step 2: Apply migration via Supabase dashboard or CLI**

```bash
# Via Supabase CLI (se configurato):
npx supabase db push

# Oppure incollare il contenuto del file nel SQL Editor di Supabase dashboard.
```

Expected: nessun errore — le 3 tabelle, 2 enum e le policy RLS vengono create.

- [ ] **Step 3: Commit**

```bash
git add supabase/migrations/003_collab.sql
git commit -m "feat: add messages, video_ideas, appointment_slots tables + RLS"
```

---

### Task 3: Tipi TypeScript

**Files:**
- Modify: `src/lib/types.ts`

- [ ] **Step 1: Aggiungere i nuovi tipi in fondo al file**

Aggiungere dopo la definizione di `PostWithVersions`:

```typescript
export type IdeaStatus = 'pending' | 'approved' | 'rejected'
export type SlotStatus = 'proposed' | 'confirmed' | 'cancelled'

export interface Message {
  id: string
  workspace_id: string
  sender_id: string
  content: string
  read_at: string | null
  created_at: string
}

export interface VideoIdea {
  id: string
  workspace_id: string
  client_id: string
  title: string
  description: string
  platform: Platform | null
  status: IdeaStatus
  freelancer_note: string | null
  created_at: string
}

export interface AppointmentSlot {
  id: string
  workspace_id: string
  proposed_by_id: string
  datetime: string
  duration_minutes: number
  location: string | null
  notes: string | null
  status: SlotStatus
  created_at: string
}
```

- [ ] **Step 2: Verifica TypeScript**

```bash
cd /Users/trilligianni/ideaflow && npx tsc --noEmit 2>&1 | head -20
```

Expected: nessun errore sui nuovi tipi.

- [ ] **Step 3: Commit**

```bash
git add src/lib/types.ts
git commit -m "feat: add Message, VideoIdea, AppointmentSlot types"
```

---

### Task 4: Workspace queries — getWorkspaceMembers + getClientWorkspace

**Files:**
- Modify: `src/lib/workspace/queries.ts`

- [ ] **Step 1: Aggiungere le due query in fondo al file**

```typescript
export async function getWorkspaceMembers(workspaceId: string): Promise<AppUser[]> {
  const supabase = await createClient()

  const { data: members } = await supabase
    .from('workspace_members')
    .select('client_id')
    .eq('workspace_id', workspaceId)

  if (!members || members.length === 0) return []

  const clientIds = members.map((m) => m.client_id)

  const { data: users } = await supabase
    .from('users')
    .select('*')
    .in('id', clientIds)

  return (users ?? []) as AppUser[]
}

export async function getClientWorkspace(): Promise<Workspace | null> {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return null

  const { data: member } = await supabase
    .from('workspace_members')
    .select('workspace_id')
    .eq('client_id', user.id)
    .single()

  if (!member) return null

  const { data: workspace } = await supabase
    .from('workspaces')
    .select('*')
    .eq('id', member.workspace_id)
    .single()

  return (workspace ?? null) as Workspace | null
}
```

Aggiungere `AppUser` all'import da `@/lib/types` in cima al file (se non già presente):

```typescript
import type { Workspace, AppUser } from '@/lib/types'
```

- [ ] **Step 2: Type check**

```bash
cd /Users/trilligianni/ideaflow && npx tsc --noEmit 2>&1 | head -20
```

Expected: nessun errore.

- [ ] **Step 3: Commit**

```bash
git add src/lib/workspace/queries.ts
git commit -m "feat: add getWorkspaceMembers and getClientWorkspace queries"
```

---

### Task 5: Workspace actions — assignClient + removeClient

**Files:**
- Modify: `src/lib/workspace/actions.ts`

- [ ] **Step 1: Aggiungere le due action in fondo al file**

```typescript
export async function assignClient(workspaceId: string, email: string): Promise<void> {
  const supabase = await createClient()

  const { data: targetUser, error: userError } = await supabase
    .from('users')
    .select('id, role')
    .eq('email', email.trim().toLowerCase())
    .single()

  if (userError || !targetUser) throw new Error('Nessun utente trovato con questa email')
  if (targetUser.role !== 'client') throw new Error("L'utente non è registrato come cliente")

  const { error } = await supabase
    .from('workspace_members')
    .insert({ workspace_id: workspaceId, client_id: targetUser.id })

  if (error) {
    if (error.code === '23505') throw new Error('Cliente già associato a questo workspace')
    throw error
  }

  revalidatePath('/clients')
}

export async function removeClient(workspaceId: string, clientId: string): Promise<void> {
  const supabase = await createClient()

  const { error } = await supabase
    .from('workspace_members')
    .delete()
    .eq('workspace_id', workspaceId)
    .eq('client_id', clientId)

  if (error) throw error
  revalidatePath('/clients')
}
```

- [ ] **Step 2: Type check**

```bash
cd /Users/trilligianni/ideaflow && npx tsc --noEmit 2>&1 | head -20
```

Expected: nessun errore.

- [ ] **Step 3: Commit**

```bash
git add src/lib/workspace/actions.ts
git commit -m "feat: add assignClient and removeClient server actions"
```

---

### Task 6: AssignClientForm component + test

**Files:**
- Create: `src/components/workspace/AssignClientForm.tsx`
- Create: `src/test/workspace/AssignClientForm.test.tsx`

- [ ] **Step 1: Write the failing test**

```tsx
// src/test/workspace/AssignClientForm.test.tsx
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { vi } from 'vitest'
import AssignClientForm from '@/components/workspace/AssignClientForm'

vi.mock('@/lib/workspace/actions', () => ({
  assignClient: vi.fn(),
}))

import { assignClient } from '@/lib/workspace/actions'

describe('AssignClientForm', () => {
  beforeEach(() => vi.clearAllMocks())

  it('mostra errore quando assignClient fallisce', async () => {
    vi.mocked(assignClient).mockRejectedValue(
      new Error('Nessun utente trovato con questa email')
    )
    render(<AssignClientForm workspaceId="ws-1" />)

    fireEvent.change(screen.getByPlaceholderText('email@cliente.com'), {
      target: { value: 'unknown@test.com' },
    })
    fireEvent.click(screen.getByRole('button', { name: /Associa cliente/i }))

    await waitFor(() => {
      expect(
        screen.getByText('Nessun utente trovato con questa email')
      ).toBeInTheDocument()
    })
  })

  it('azzera il campo email al successo', async () => {
    vi.mocked(assignClient).mockResolvedValue(undefined)
    render(<AssignClientForm workspaceId="ws-1" />)

    const input = screen.getByPlaceholderText('email@cliente.com')
    fireEvent.change(input, { target: { value: 'client@test.com' } })
    fireEvent.click(screen.getByRole('button', { name: /Associa cliente/i }))

    await waitFor(() => {
      expect(input).toHaveValue('')
    })
  })
})
```

- [ ] **Step 2: Run test to confirm it fails**

```bash
cd /Users/trilligianni/ideaflow && npx vitest run src/test/workspace/AssignClientForm.test.tsx 2>&1
```

Expected: FAIL — `AssignClientForm` not found.

- [ ] **Step 3: Write the component**

```tsx
// src/components/workspace/AssignClientForm.tsx
'use client'

import { useState } from 'react'
import { assignClient } from '@/lib/workspace/actions'

interface Props {
  workspaceId: string
}

export default function AssignClientForm({ workspaceId }: Props) {
  const [email, setEmail] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError(null)
    try {
      await assignClient(workspaceId, email)
      setEmail('')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Errore durante l\'associazione')
    } finally {
      setLoading(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-3">
      <input
        type="email"
        required
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        placeholder="email@cliente.com"
        className="rounded-[8px] border border-[var(--border)] bg-[var(--surface-2)] px-3 py-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)] transition-colors"
      />
      {error && (
        <p role="alert" className="text-sm text-red-400">
          {error}
        </p>
      )}
      <button
        type="submit"
        disabled={loading}
        className="cursor-pointer self-start rounded-[9999px] px-4 py-2 text-sm font-semibold text-white transition-all disabled:opacity-50"
        style={{ background: 'linear-gradient(135deg, var(--accent), var(--accent-dark))' }}
      >
        {loading ? 'Associazione...' : 'Associa cliente'}
      </button>
    </form>
  )
}
```

- [ ] **Step 4: Run test to confirm it passes**

```bash
cd /Users/trilligianni/ideaflow && npx vitest run src/test/workspace/AssignClientForm.test.tsx 2>&1
```

Expected: 2 tests PASS.

- [ ] **Step 5: Commit**

```bash
git add src/components/workspace/AssignClientForm.tsx src/test/workspace/AssignClientForm.test.tsx
git commit -m "feat: add AssignClientForm component with tests"
```

---

### Task 7: Aggiornare pagina /clients

**Files:**
- Modify: `src/app/(freelancer)/clients/page.tsx`

- [ ] **Step 1: Riscrivere il file**

Il file deve mostrare per ogni workspace: il nome, il cliente assegnato (se esiste), il form per associarne uno, e il pulsante per rimuoverlo.

```tsx
// src/app/(freelancer)/clients/page.tsx
import { Users } from 'lucide-react'
import { getWorkspaces, getWorkspaceMembers } from '@/lib/workspace/queries'
import { switchWorkspace, removeClient } from '@/lib/workspace/actions'
import WorkspaceForm from '@/components/workspace/WorkspaceForm'
import AssignClientForm from '@/components/workspace/AssignClientForm'

export default async function ClientsPage() {
  const workspaces = await getWorkspaces()

  const workspacesWithMembers = await Promise.all(
    workspaces.map(async (ws) => ({
      ...ws,
      members: await getWorkspaceMembers(ws.id),
    }))
  )

  return (
    <div className="max-w-2xl">
      <h1 className="mb-8 text-2xl font-semibold tracking-tight text-[var(--text-primary)] animate-mount">
        Clienti
      </h1>

      <section className="mb-8">
        <h2 className="mb-4 text-xs font-medium uppercase tracking-wide text-[var(--text-muted)]">
          Workspace ({workspaces.length})
        </h2>

        {workspacesWithMembers.length === 0 ? (
          <p className="text-sm text-[var(--text-muted)]">Nessun workspace. Creane uno qui sotto.</p>
        ) : (
          <ul className="flex flex-col gap-4">
            {workspacesWithMembers.map((ws, i) => (
              <li
                key={ws.id}
                className="animate-mount rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-4"
                style={{ animationDelay: `${i * 40}ms` }}
              >
                {/* Header workspace */}
                <div className="mb-3 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Users size={16} className="text-[var(--text-muted)]" />
                    <span className="text-sm font-medium text-[var(--text-primary)]">{ws.name}</span>
                  </div>
                  <form action={switchWorkspace.bind(null, ws.id)}>
                    <button
                      type="submit"
                      className="cursor-pointer text-xs text-[var(--text-muted)] transition-colors hover:text-[var(--accent)]"
                    >
                      Attiva
                    </button>
                  </form>
                </div>

                {/* Clienti assegnati */}
                {ws.members.length > 0 ? (
                  <div className="mb-3 flex flex-col gap-1">
                    {ws.members.map((member) => (
                      <div key={member.id} className="flex items-center justify-between rounded-[8px] bg-[var(--surface-2)] px-3 py-2">
                        <span className="text-xs text-[var(--text-primary)]">{member.email}</span>
                        <form action={removeClient.bind(null, ws.id, member.id)}>
                          <button
                            type="submit"
                            className="cursor-pointer text-[10px] text-[var(--text-muted)] transition-colors hover:text-red-400"
                          >
                            Rimuovi
                          </button>
                        </form>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="mb-3 text-xs text-[var(--text-muted)]">Nessun cliente assegnato</p>
                )}

                {/* Form associa */}
                <AssignClientForm workspaceId={ws.id} />
              </li>
            ))}
          </ul>
        )}
      </section>

      <section
        className="animate-mount rounded-[16px] border border-[var(--border)] bg-[var(--surface)] p-6"
        style={{
          animationDelay: `${Math.min(workspacesWithMembers.length, 8) * 40 + 40}ms`,
          boxShadow: '0 2px 12px rgba(0,0,0,0.3)',
        }}
      >
        <h2 className="mb-4 text-xs font-medium uppercase tracking-wide text-[var(--text-muted)]">
          Nuovo workspace
        </h2>
        <WorkspaceForm />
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

- [ ] **Step 3: Verificare visivamente nel browser**

Aprire http://localhost:3000/clients (o 3001 se occupata) — ogni workspace deve mostrare i clienti assegnati e il form per associarne uno.

- [ ] **Step 4: Commit**

```bash
git add src/app/(freelancer)/clients/page.tsx
git commit -m "feat: show workspace members and assign client form on clients page"
```

---

### Task 8: Aggiornare Sidebar con Chat, Idee, Appuntamenti

**Files:**
- Modify: `src/components/layout/Sidebar.tsx`

- [ ] **Step 1: Aggiornare il file**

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

const NAV_ITEMS = [
  { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/calendar', label: 'Calendario', icon: Calendar },
  { href: '/clients', label: 'Clienti', icon: Users },
]

const COLLAB_ITEMS = [
  { href: '/chat', label: 'Chat', icon: MessageSquare },
  { href: '/ideas', label: 'Idee', icon: Lightbulb },
  { href: '/appointments', label: 'Appuntamenti', icon: CalendarCheck },
]

export default function Sidebar() {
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

        {/* Separatore */}
        <div className="my-2 border-t border-[var(--border)]" />

        {/* Collaborazione */}
        {COLLAB_ITEMS.map(({ href, label, icon: Icon }) => (
          <Link key={href} href={href} className={linkClass(href)}>
            <Icon size={16} />
            {label}
          </Link>
        ))}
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

- [ ] **Step 2: Type check**

```bash
cd /Users/trilligianni/ideaflow && npx tsc --noEmit 2>&1 | head -20
```

Expected: nessun errore.

- [ ] **Step 3: Verificare visivamente**

Aprire il browser — la Sidebar deve mostrare le 3 voci nuove con separatore.

- [ ] **Step 4: Commit**

```bash
git add src/components/layout/Sidebar.tsx
git commit -m "feat: add Chat, Idee, Appuntamenti to Sidebar"
```

---

### Task 9: Aggiornare client layout con nav orizzontale

**Files:**
- Modify: `src/app/client/layout.tsx`

- [ ] **Step 1: Riscrivere il file**

```tsx
// src/app/client/layout.tsx
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'

export default async function ClientLayout({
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

  if (profile?.role !== 'client') redirect('/dashboard')

  return (
    <div className="min-h-screen bg-[var(--background)]">
      <header className="border-b border-[var(--border)] bg-[var(--surface)]">
        <div className="flex items-center justify-between px-6 py-3">
          <span className="text-base font-semibold text-[var(--text-primary)]">IdeaFlow</span>
          <nav className="flex items-center gap-1">
            {[
              { href: '/client/calendar', label: 'Calendario' },
              { href: '/client/chat', label: 'Chat' },
              { href: '/client/ideas', label: 'Idee' },
              { href: '/client/appointments', label: 'Appuntamenti' },
            ].map(({ href, label }) => (
              <Link
                key={href}
                href={href}
                className="rounded-[8px] px-3 py-1.5 text-sm text-[var(--text-muted)] transition-colors hover:bg-[var(--surface-2)] hover:text-[var(--text-primary)]"
              >
                {label}
              </Link>
            ))}
          </nav>
        </div>
      </header>
      <main className="p-8">{children}</main>
    </div>
  )
}
```

Nota: il nav non ha active state qui perché è un Server Component. Se servisse l'active state, si crea un `ClientNav` 'use client'. Per ora il link semplice è sufficiente.

- [ ] **Step 2: Type check**

```bash
cd /Users/trilligianni/ideaflow && npx tsc --noEmit 2>&1 | head -20
```

Expected: nessun errore.

- [ ] **Step 3: Verificare visivamente**

Accedere come cliente — l'header deve mostrare le 4 voci di navigazione.

- [ ] **Step 4: Commit**

```bash
git add src/app/client/layout.tsx
git commit -m "feat: add client nav with Calendar, Chat, Idee, Appuntamenti"
```

---

## Self-Review Checklist

- [x] Migration copre tutte e 3 le tabelle del spec + enums + RLS
- [x] `assignClient` cerca per email, verifica ruolo client, gestisce duplicati
- [x] `removeClient` scrive la RLS correttamente (freelancer_all policy già copre)
- [x] `getWorkspaceMembers` + `getClientWorkspace` coprono entrambi i ruoli
- [x] Sidebar mostra separatore tra nav principale e collaborazione
- [x] Client layout ha le 4 voci del spec (Calendario, Chat, Idee, Appuntamenti)
- [x] Nessun placeholder o TBD nei code block
- [x] Piano 4B/4C/4D potranno importare i tipi da `@/lib/types` senza aggiunte
