# IdeaFlow — Piano 2: Freelancer Core

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Costruire l'interfaccia completa del freelancer: sidebar di navigazione, workspace switcher con CRUD, editor post multi-piattaforma, e calendario mensile.

**Architecture:** Sidebar + TopBar wrappano il layout freelancer. I workspace sono selezionati via cookie HTTP-only (letto nei Server Components, scritto nelle Server Actions). I post hanno versioni separate per piattaforma gestite tramite tab. Il calendario è un Client Component che riceve i post come prop dal Server Component della pagina.

**Tech Stack:** Next.js 16 App Router · Server Actions · Supabase · Tailwind v4 · Lucide React · Vitest + React Testing Library

---

## Piani correlati

- **Piano 1 (completato):** Foundation + Auth — schema DB, RLS, tipi, auth, layout protetti
- **Piano 3 (futuro):** Client portal — inviti email, approvazione post

---

## Struttura file

```
src/lib/workspace/
  cookies.ts          ← getActiveWorkspaceId() — lettura cookie, usabile in Server Components (new)
  queries.ts          ← getWorkspaces(), getActiveWorkspace() — fetch dati, no 'use server' (new)
  actions.ts          ← 'use server': createWorkspace(), switchWorkspace() (new)

src/lib/posts/
  queries.ts          ← getPosts(), getPost() — fetch dati, no 'use server' (new)
  actions.ts          ← 'use server': createPost(), updatePostStatus() (new)

src/components/layout/
  Sidebar.tsx         ← navigazione + logout (Server Component) (new)
  TopBar.tsx          ← fetcha workspaces, monta WorkspaceSwitcher + bottone nuovo post (Server Component) (new)
  WorkspaceSwitcher.tsx ← dropdown switch workspace (Client Component) (new)

src/components/workspace/
  WorkspaceForm.tsx   ← form creazione workspace (Client Component) (new)

src/components/posts/
  PostStatusBadge.tsx ← badge colorato per stato post (new)
  PlatformTabs.tsx    ← selezione piattaforme con toggle (Client Component) (new)
  PostEditor.tsx      ← editor completo con tab per piattaforma (Client Component) (new)

src/components/calendar/
  CalendarView.tsx    ← griglia mensile con navigazione mese (Client Component) (new)
  CalendarDay.tsx     ← cella giorno con post (new)

src/app/(freelancer)/
  layout.tsx          ← MODIFICA: aggiunge Sidebar + TopBar (già esiste, sostituire)
  dashboard/page.tsx  ← MODIFICA: statistiche reali dal workspace attivo
  calendar/page.tsx   ← new: fetcha post, renderizza CalendarView
  posts/new/page.tsx  ← new: renderizza PostEditor
  clients/page.tsx    ← new: lista workspace + form creazione

src/test/
  workspace/WorkspaceForm.test.tsx  ← test form creazione workspace (new)
  posts/PostStatusBadge.test.tsx    ← test badge (new)
  posts/PlatformTabs.test.tsx       ← test selezione piattaforme (new)
  posts/PostEditor.test.tsx         ← test editor (new)
  calendar/CalendarView.test.tsx    ← test calendario (new)
```

---

## Task 1: Workspace — cookie, queries, actions

**File:**
- Crea: `src/lib/workspace/cookies.ts`
- Crea: `src/lib/workspace/queries.ts`
- Crea: `src/lib/workspace/actions.ts`

- [ ] **Step 1: Crea cookies.ts (lettura cookie — usabile in qualsiasi Server Component)**

```typescript
// src/lib/workspace/cookies.ts
import { cookies } from 'next/headers'

const KEY = 'active_workspace'

export async function getActiveWorkspaceId(): Promise<string | null> {
  const cookieStore = await cookies()
  return cookieStore.get(KEY)?.value ?? null
}
```

- [ ] **Step 2: Crea queries.ts (fetch dati dal DB)**

```typescript
// src/lib/workspace/queries.ts
import { createClient } from '@/lib/supabase/server'
import { getActiveWorkspaceId } from './cookies'
import type { Workspace } from '@/lib/types'

export async function getWorkspaces(): Promise<Workspace[]> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return []

  const { data } = await supabase
    .from('workspaces')
    .select('*')
    .eq('freelancer_id', user.id)
    .order('created_at', { ascending: true })

  return (data ?? []) as Workspace[]
}

export async function getActiveWorkspace(): Promise<Workspace | null> {
  const [workspaces, activeId] = await Promise.all([
    getWorkspaces(),
    getActiveWorkspaceId(),
  ])
  return workspaces.find((w) => w.id === activeId) ?? workspaces[0] ?? null
}
```

- [ ] **Step 3: Crea actions.ts (Server Actions — scrivi cookie + mutazioni DB)**

```typescript
// src/lib/workspace/actions.ts
'use server'

import { cookies } from 'next/headers'
import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import type { Workspace } from '@/lib/types'

const KEY = 'active_workspace'
const COOKIE_OPTIONS = {
  path: '/',
  httpOnly: true,
  sameSite: 'lax' as const,
  maxAge: 60 * 60 * 24 * 30, // 30 giorni
}

export async function createWorkspace(name: string): Promise<void> {
  if (!name.trim()) throw new Error('Nome richiesto')

  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Non autenticato')

  const { data, error } = await supabase
    .from('workspaces')
    .insert({ name: name.trim(), freelancer_id: user.id })
    .select()
    .single()

  if (error) throw error

  const cookieStore = await cookies()
  cookieStore.set(KEY, (data as Workspace).id, COOKIE_OPTIONS)
  revalidatePath('/', 'layout')
}

export async function switchWorkspace(id: string): Promise<void> {
  const cookieStore = await cookies()
  cookieStore.set(KEY, id, COOKIE_OPTIONS)
  revalidatePath('/', 'layout')
}
```

- [ ] **Step 4: Verifica TypeScript**

```bash
cd /Users/trilligianni/ideaflow && npx tsc --noEmit
```

Output atteso: nessun errore.

- [ ] **Step 5: Commit**

```bash
git add src/lib/workspace/
git commit -m "feat: add workspace cookies, queries, and server actions"
```

---

## Task 2: Posts — queries e actions

**File:**
- Crea: `src/lib/posts/queries.ts`
- Crea: `src/lib/posts/actions.ts`

- [ ] **Step 1: Crea posts/queries.ts**

```typescript
// src/lib/posts/queries.ts
import { createClient } from '@/lib/supabase/server'
import type { PostWithVersions } from '@/lib/types'

export async function getPosts(workspaceId: string): Promise<PostWithVersions[]> {
  const supabase = await createClient()
  const { data } = await supabase
    .from('posts')
    .select('*, post_versions(*), post_approvals(*)')
    .eq('workspace_id', workspaceId)
    .order('scheduled_at', { ascending: true, nullsFirst: false })
  return (data ?? []) as PostWithVersions[]
}

export async function getPost(postId: string): Promise<PostWithVersions | null> {
  const supabase = await createClient()
  const { data } = await supabase
    .from('posts')
    .select('*, post_versions(*), post_approvals(*)')
    .eq('id', postId)
    .single()
  return (data ?? null) as PostWithVersions | null
}
```

- [ ] **Step 2: Crea posts/actions.ts**

```typescript
// src/lib/posts/actions.ts
'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import type { Platform, PostStatus } from '@/lib/types'

export async function createPost(input: {
  title: string
  status: PostStatus
  scheduled_at: string | null
  workspace_id: string
  versions: { platform: Platform; caption: string; hashtags: string[] }[]
}): Promise<void> {
  const supabase = await createClient()

  const { data: post, error: postError } = await supabase
    .from('posts')
    .insert({
      title: input.title,
      status: input.status,
      scheduled_at: input.scheduled_at || null,
      workspace_id: input.workspace_id,
    })
    .select()
    .single()

  if (postError) throw postError

  if (input.versions.length > 0) {
    const { error: versionsError } = await supabase
      .from('post_versions')
      .insert(
        input.versions.map((v) => ({
          post_id: post.id,
          platform: v.platform,
          caption: v.caption,
          hashtags: v.hashtags,
        }))
      )
    if (versionsError) throw versionsError
  }

  revalidatePath('/calendar')
  revalidatePath('/dashboard')
}

export async function updatePostStatus(
  postId: string,
  status: PostStatus
): Promise<void> {
  const supabase = await createClient()
  const { error } = await supabase
    .from('posts')
    .update({ status, updated_at: new Date().toISOString() })
    .eq('id', postId)
  if (error) throw error
  revalidatePath('/calendar')
  revalidatePath('/dashboard')
}
```

- [ ] **Step 3: Verifica TypeScript**

```bash
cd /Users/trilligianni/ideaflow && npx tsc --noEmit
```

Output atteso: nessun errore.

- [ ] **Step 4: Commit**

```bash
git add src/lib/posts/
git commit -m "feat: add post queries and server actions"
```

---

## Task 3: Sidebar component

**File:**
- Crea: `src/components/layout/Sidebar.tsx`

- [ ] **Step 1: Crea Sidebar**

```tsx
// src/components/layout/Sidebar.tsx
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { LayoutDashboard, Calendar, Users, LogOut } from 'lucide-react'

const NAV_ITEMS = [
  { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/calendar', label: 'Calendario', icon: Calendar },
  { href: '/clients', label: 'Clienti', icon: Users },
]

async function handleSignOut() {
  'use server'
  const supabase = await createClient()
  await supabase.auth.signOut()
  redirect('/login')
}

export default function Sidebar() {
  return (
    <aside className="flex w-56 flex-col border-r border-[var(--border)] bg-[var(--surface)]">
      <div className="px-4 py-6">
        <span className="text-lg font-semibold text-[var(--text-primary)]">IdeaFlow</span>
      </div>

      <nav className="flex-1 px-2 flex flex-col gap-0.5">
        {NAV_ITEMS.map(({ href, label, icon: Icon }) => (
          <Link
            key={href}
            href={href}
            className="flex items-center gap-3 rounded-[8px] px-3 py-2 text-sm text-[var(--text-muted)] transition-colors hover:bg-[var(--background)] hover:text-[var(--text-primary)]"
          >
            <Icon size={16} />
            {label}
          </Link>
        ))}
      </nav>

      <div className="p-2">
        <form action={handleSignOut}>
          <button
            type="submit"
            className="flex w-full items-center gap-3 rounded-[8px] px-3 py-2 text-sm text-[var(--text-muted)] transition-colors hover:bg-[var(--background)] hover:text-[var(--text-primary)]"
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

- [ ] **Step 2: Verifica TypeScript**

```bash
cd /Users/trilligianni/ideaflow && npx tsc --noEmit
```

Output atteso: nessun errore.

- [ ] **Step 3: Commit**

```bash
git add src/components/layout/Sidebar.tsx
git commit -m "feat: add Sidebar navigation component"
```

---

## Task 4: WorkspaceSwitcher + TopBar

**File:**
- Crea: `src/components/layout/WorkspaceSwitcher.tsx`
- Crea: `src/components/layout/TopBar.tsx`

- [ ] **Step 1: Crea WorkspaceSwitcher (Client Component)**

```tsx
// src/components/layout/WorkspaceSwitcher.tsx
'use client'

import { useState } from 'react'
import { ChevronDown, Plus } from 'lucide-react'
import { switchWorkspace } from '@/lib/workspace/actions'
import type { Workspace } from '@/lib/types'

interface Props {
  workspaces: Workspace[]
  activeWorkspace: Workspace | null
}

export default function WorkspaceSwitcher({ workspaces, activeWorkspace }: Props) {
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)

  async function handleSwitch(id: string) {
    setOpen(false)
    setLoading(true)
    await switchWorkspace(id)
    setLoading(false)
  }

  return (
    <div className="relative">
      <button
        onClick={() => setOpen((v) => !v)}
        disabled={loading}
        className="flex items-center gap-2 rounded-[8px] border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-sm text-[var(--text-primary)] hover:bg-[var(--background)] disabled:opacity-50"
      >
        <span className="max-w-[160px] truncate">
          {activeWorkspace?.name ?? 'Nessun workspace'}
        </span>
        <ChevronDown size={14} className="shrink-0" />
      </button>

      {open && (
        <>
          <div
            className="fixed inset-0 z-10"
            onClick={() => setOpen(false)}
            aria-hidden="true"
          />
          <div className="absolute left-0 top-full z-20 mt-1 w-56 rounded-[8px] border border-[var(--border)] bg-[var(--surface)] shadow-sm">
            {workspaces.length === 0 && (
              <p className="px-3 py-2 text-xs text-[var(--text-muted)]">
                Nessun workspace. Creane uno.
              </p>
            )}
            {workspaces.map((ws) => (
              <button
                key={ws.id}
                onClick={() => handleSwitch(ws.id)}
                className={`flex w-full items-center px-3 py-2 text-left text-sm transition-colors hover:bg-[var(--background)] ${
                  ws.id === activeWorkspace?.id
                    ? 'font-medium text-[var(--accent)]'
                    : 'text-[var(--text-primary)]'
                }`}
              >
                {ws.name}
              </button>
            ))}
            <div className="border-t border-[var(--border)]">
              <a
                href="/clients"
                onClick={() => setOpen(false)}
                className="flex items-center gap-2 px-3 py-2 text-sm text-[var(--text-muted)] transition-colors hover:bg-[var(--background)]"
              >
                <Plus size={14} />
                Nuovo workspace
              </a>
            </div>
          </div>
        </>
      )}
    </div>
  )
}
```

- [ ] **Step 2: Crea TopBar (Server Component)**

```tsx
// src/components/layout/TopBar.tsx
import Link from 'next/link'
import { Plus } from 'lucide-react'
import WorkspaceSwitcher from './WorkspaceSwitcher'
import { getWorkspaces, getActiveWorkspace } from '@/lib/workspace/queries'

export default async function TopBar() {
  const [workspaces, activeWorkspace] = await Promise.all([
    getWorkspaces(),
    getActiveWorkspace(),
  ])

  return (
    <header className="flex items-center justify-between border-b border-[var(--border)] bg-[var(--surface)] px-6 py-3">
      <WorkspaceSwitcher workspaces={workspaces} activeWorkspace={activeWorkspace} />
      <Link
        href="/posts/new"
        className="flex items-center gap-2 rounded-[9999px] bg-[var(--accent)] px-4 py-1.5 text-sm font-medium text-white transition-colors hover:bg-[var(--accent-hover)]"
      >
        <Plus size={14} />
        Nuovo post
      </Link>
    </header>
  )
}
```

- [ ] **Step 3: Verifica TypeScript**

```bash
cd /Users/trilligianni/ideaflow && npx tsc --noEmit
```

Output atteso: nessun errore.

- [ ] **Step 4: Commit**

```bash
git add src/components/layout/WorkspaceSwitcher.tsx src/components/layout/TopBar.tsx
git commit -m "feat: add WorkspaceSwitcher and TopBar components"
```

---

## Task 5: Aggiorna layout freelancer

**File:**
- Modifica: `src/app/(freelancer)/layout.tsx`

- [ ] **Step 1: Sostituisci il layout freelancer con versione completa**

```tsx
// src/app/(freelancer)/layout.tsx
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import Sidebar from '@/components/layout/Sidebar'
import TopBar from '@/components/layout/TopBar'

export default async function FreelancerLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: profile } = await supabase
    .from('users')
    .select('role')
    .eq('id', user.id)
    .single()

  if (profile?.role !== 'freelancer') redirect('/client/calendar')

  return (
    <div className="flex min-h-screen bg-[var(--background)]">
      <Sidebar />
      <div className="flex flex-1 flex-col overflow-hidden">
        <TopBar />
        <main className="flex-1 overflow-y-auto p-8">{children}</main>
      </div>
    </div>
  )
}
```

- [ ] **Step 2: Verifica TypeScript**

```bash
cd /Users/trilligianni/ideaflow && npx tsc --noEmit
```

Output atteso: nessun errore.

- [ ] **Step 3: Avvia il dev server e verifica manualmente**

```bash
cd /Users/trilligianni/ideaflow && npm run dev
```

Accedi come freelancer. Verifica:
- Sidebar visibile a sinistra con link Dashboard / Calendario / Clienti / Esci
- TopBar visibile in alto con workspace switcher e bottone "Nuovo post"
- Navigazione funziona tra le pagine

Ferma con `Ctrl+C`.

- [ ] **Step 4: Commit**

```bash
git add "src/app/(freelancer)/layout.tsx"
git commit -m "feat: update freelancer layout with Sidebar and TopBar"
```

---

## Task 6: WorkspaceForm + Clients page

**File:**
- Crea: `src/components/workspace/WorkspaceForm.tsx`
- Crea: `src/app/(freelancer)/clients/page.tsx`

- [ ] **Step 1: Crea WorkspaceForm (Client Component)**

```tsx
// src/components/workspace/WorkspaceForm.tsx
'use client'

import { useState } from 'react'
import { createWorkspace } from '@/lib/workspace/actions'

export default function WorkspaceForm() {
  const [name, setName] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!name.trim()) return
    setLoading(true)
    setError(null)
    try {
      await createWorkspace(name.trim())
      setName('')
    } catch {
      setError('Errore nella creazione. Riprova.')
      setLoading(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-3">
      <div className="flex gap-3">
        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Nome cliente (es. Ristorante Bianchi)"
          required
          className="flex-1 rounded-[8px] border border-[var(--border)] bg-[var(--background)] px-3 py-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
        />
        <button
          type="submit"
          disabled={loading || !name.trim()}
          className="rounded-[9999px] bg-[var(--accent)] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[var(--accent-hover)] disabled:opacity-50"
        >
          {loading ? 'Creazione...' : 'Crea'}
        </button>
      </div>
      {error && (
        <p role="alert" className="text-sm text-red-600">
          {error}
        </p>
      )}
    </form>
  )
}
```

- [ ] **Step 2: Scrivi il test per WorkspaceForm**

```typescript
// src/test/workspace/WorkspaceForm.test.tsx
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import WorkspaceForm from '@/components/workspace/WorkspaceForm'

const mockCreateWorkspace = vi.fn()
vi.mock('@/lib/workspace/actions', () => ({
  createWorkspace: (...args: unknown[]) => mockCreateWorkspace(...args),
}))

beforeEach(() => vi.clearAllMocks())

describe('WorkspaceForm', () => {
  it('mostra il campo nome e il bottone crea', () => {
    render(<WorkspaceForm />)
    expect(screen.getByPlaceholderText(/nome cliente/i)).toBeDefined()
    expect(screen.getByRole('button', { name: 'Crea' })).toBeDefined()
  })

  it('chiama createWorkspace con il nome inserito', async () => {
    mockCreateWorkspace.mockResolvedValue(undefined)
    render(<WorkspaceForm />)
    fireEvent.change(screen.getByPlaceholderText(/nome cliente/i), {
      target: { value: 'Ristorante Roma' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Crea' }))
    await waitFor(() => {
      expect(mockCreateWorkspace).toHaveBeenCalledWith('Ristorante Roma')
    })
  })

  it('mostra errore se createWorkspace fallisce', async () => {
    mockCreateWorkspace.mockRejectedValue(new Error('DB error'))
    render(<WorkspaceForm />)
    fireEvent.change(screen.getByPlaceholderText(/nome cliente/i), {
      target: { value: 'Test' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Crea' }))
    await waitFor(() => {
      expect(screen.getByRole('alert')).toBeDefined()
    })
  })
})
```

- [ ] **Step 3: Esegui il test — deve passare**

```bash
cd /Users/trilligianni/ideaflow && npx vitest run src/test/workspace/WorkspaceForm.test.tsx
```

Output atteso: 3 test PASS.

- [ ] **Step 4: Crea la pagina Clienti**

```tsx
// src/app/(freelancer)/clients/page.tsx
import { Users } from 'lucide-react'
import { getWorkspaces, getActiveWorkspace } from '@/lib/workspace/queries'
import { switchWorkspace } from '@/lib/workspace/actions'
import WorkspaceForm from '@/components/workspace/WorkspaceForm'

export default async function ClientsPage() {
  const [workspaces, activeWorkspace] = await Promise.all([
    getWorkspaces(),
    getActiveWorkspace(),
  ])

  return (
    <div className="max-w-2xl">
      <h1 className="mb-8 text-2xl font-semibold text-[var(--text-primary)]">Clienti</h1>

      <section className="mb-8">
        <h2 className="mb-4 text-sm font-medium text-[var(--text-muted)]">
          Workspace ({workspaces.length})
        </h2>

        {workspaces.length === 0 ? (
          <p className="text-sm text-[var(--text-muted)]">
            Nessun workspace. Creane uno qui sotto.
          </p>
        ) : (
          <ul className="flex flex-col gap-2">
            {workspaces.map((ws) => (
              <li
                key={ws.id}
                className={`flex items-center justify-between rounded-[8px] border p-4 ${
                  ws.id === activeWorkspace?.id
                    ? 'border-[var(--accent)] bg-[var(--accent-light)]'
                    : 'border-[var(--border)] bg-[var(--surface)]'
                }`}
              >
                <div className="flex items-center gap-3">
                  <Users size={16} className="text-[var(--text-muted)]" />
                  <span className="text-sm font-medium text-[var(--text-primary)]">
                    {ws.name}
                  </span>
                </div>
                {ws.id === activeWorkspace?.id ? (
                  <span className="text-xs font-medium text-[var(--accent)]">Attivo</span>
                ) : (
                  <form action={switchWorkspace.bind(null, ws.id)}>
                    <button
                      type="submit"
                      className="text-xs text-[var(--text-muted)] hover:text-[var(--accent)]"
                    >
                      Attiva
                    </button>
                  </form>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-6">
        <h2 className="mb-4 text-sm font-medium text-[var(--text-primary)]">
          Nuovo workspace
        </h2>
        <WorkspaceForm />
      </section>
    </div>
  )
}
```

- [ ] **Step 5: Verifica TypeScript**

```bash
cd /Users/trilligianni/ideaflow && npx tsc --noEmit
```

- [ ] **Step 6: Commit**

```bash
git add src/components/workspace/ "src/app/(freelancer)/clients/" src/test/workspace/
git commit -m "feat: add workspace form and clients management page"
```

---

## Task 7: PostStatusBadge + PlatformTabs (con test)

**File:**
- Crea: `src/components/posts/PostStatusBadge.tsx`
- Crea: `src/components/posts/PlatformTabs.tsx`
- Crea: `src/test/posts/PostStatusBadge.test.tsx`
- Crea: `src/test/posts/PlatformTabs.test.tsx`

- [ ] **Step 1: Scrivi i test (TDD — devono fallire)**

```typescript
// src/test/posts/PostStatusBadge.test.tsx
import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import PostStatusBadge from '@/components/posts/PostStatusBadge'

describe('PostStatusBadge', () => {
  it('mostra "Bozza" per draft', () => {
    render(<PostStatusBadge status="draft" />)
    expect(screen.getByText('Bozza')).toBeDefined()
  })
  it('mostra "Pronto" per ready', () => {
    render(<PostStatusBadge status="ready" />)
    expect(screen.getByText('Pronto')).toBeDefined()
  })
  it('mostra "Pubblicato" per published', () => {
    render(<PostStatusBadge status="published" />)
    expect(screen.getByText('Pubblicato')).toBeDefined()
  })
  it('mostra "Rifiutato" per rejected', () => {
    render(<PostStatusBadge status="rejected" />)
    expect(screen.getByText('Rifiutato')).toBeDefined()
  })
})
```

```typescript
// src/test/posts/PlatformTabs.test.tsx
import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import PlatformTabs from '@/components/posts/PlatformTabs'

describe('PlatformTabs', () => {
  it('mostra tutti e 5 i bottoni piattaforma', () => {
    render(<PlatformTabs selected={[]} onToggle={() => {}} />)
    expect(screen.getByText('Instagram')).toBeDefined()
    expect(screen.getByText('LinkedIn')).toBeDefined()
    expect(screen.getByText('Facebook')).toBeDefined()
    expect(screen.getByText('TikTok')).toBeDefined()
    expect(screen.getByText('X')).toBeDefined()
  })

  it('chiama onToggle con la piattaforma cliccata', () => {
    const onToggle = vi.fn()
    render(<PlatformTabs selected={[]} onToggle={onToggle} />)
    fireEvent.click(screen.getByText('Instagram'))
    expect(onToggle).toHaveBeenCalledWith('instagram')
  })

  it('marca la piattaforma selezionata con aria-pressed=true', () => {
    render(<PlatformTabs selected={['instagram']} onToggle={() => {}} />)
    const btn = screen.getByText('Instagram').closest('button')
    expect(btn?.getAttribute('aria-pressed')).toBe('true')
  })

  it('piattaforme non selezionate hanno aria-pressed=false', () => {
    render(<PlatformTabs selected={['instagram']} onToggle={() => {}} />)
    const btn = screen.getByText('LinkedIn').closest('button')
    expect(btn?.getAttribute('aria-pressed')).toBe('false')
  })
})
```

- [ ] **Step 2: Esegui i test — devono fallire**

```bash
cd /Users/trilligianni/ideaflow && npx vitest run src/test/posts/PostStatusBadge.test.tsx src/test/posts/PlatformTabs.test.tsx
```

Output atteso: FAIL (componenti non trovati).

- [ ] **Step 3: Implementa PostStatusBadge**

```tsx
// src/components/posts/PostStatusBadge.tsx
import type { PostStatus } from '@/lib/types'

const LABELS: Record<PostStatus, string> = {
  draft: 'Bozza',
  ready: 'Pronto',
  published: 'Pubblicato',
  rejected: 'Rifiutato',
}

const STYLES: Record<PostStatus, string> = {
  draft: 'bg-[var(--surface)] text-[var(--text-muted)] border border-[var(--border)]',
  ready: 'bg-[var(--accent-light)] text-[var(--accent)]',
  published: 'bg-[var(--accent)] text-white',
  rejected: 'bg-red-100 text-red-700',
}

interface Props {
  status: PostStatus
}

export default function PostStatusBadge({ status }: Props) {
  return (
    <span
      className={`inline-flex items-center rounded-[9999px] px-2 py-0.5 text-xs font-medium ${STYLES[status]}`}
    >
      {LABELS[status]}
    </span>
  )
}
```

- [ ] **Step 4: Implementa PlatformTabs**

```tsx
// src/components/posts/PlatformTabs.tsx
'use client'

import type { Platform } from '@/lib/types'

const PLATFORMS: { id: Platform; label: string }[] = [
  { id: 'instagram', label: 'Instagram' },
  { id: 'linkedin', label: 'LinkedIn' },
  { id: 'facebook', label: 'Facebook' },
  { id: 'tiktok', label: 'TikTok' },
  { id: 'x', label: 'X' },
]

interface Props {
  selected: Platform[]
  onToggle: (platform: Platform) => void
}

export default function PlatformTabs({ selected, onToggle }: Props) {
  return (
    <div className="flex flex-wrap gap-2">
      {PLATFORMS.map(({ id, label }) => {
        const isSelected = selected.includes(id)
        return (
          <button
            key={id}
            type="button"
            aria-pressed={isSelected}
            onClick={() => onToggle(id)}
            className={`rounded-[9999px] border px-3 py-1 text-sm font-medium transition-colors ${
              isSelected
                ? 'border-[var(--accent)] bg-[var(--accent)] text-white'
                : 'border-[var(--border)] bg-[var(--surface)] text-[var(--text-muted)] hover:border-[var(--accent)] hover:text-[var(--accent)]'
            }`}
          >
            {label}
          </button>
        )
      })}
    </div>
  )
}
```

- [ ] **Step 5: Esegui i test — devono passare**

```bash
cd /Users/trilligianni/ideaflow && npx vitest run src/test/posts/PostStatusBadge.test.tsx src/test/posts/PlatformTabs.test.tsx
```

Output atteso: 8 test PASS.

- [ ] **Step 6: Commit**

```bash
git add src/components/posts/PostStatusBadge.tsx src/components/posts/PlatformTabs.tsx src/test/posts/
git commit -m "feat: add PostStatusBadge and PlatformTabs components with tests"
```

---

## Task 8: PostEditor (con test)

**File:**
- Crea: `src/components/posts/PostEditor.tsx`
- Crea: `src/test/posts/PostEditor.test.tsx`

- [ ] **Step 1: Scrivi il test (TDD — deve fallire)**

```typescript
// src/test/posts/PostEditor.test.tsx
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import PostEditor from '@/components/posts/PostEditor'

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
}))

const mockCreatePost = vi.fn()
vi.mock('@/lib/posts/actions', () => ({
  createPost: (...args: unknown[]) => mockCreatePost(...args),
}))

beforeEach(() => vi.clearAllMocks())

describe('PostEditor', () => {
  it('mostra il campo titolo e il bottone salva', () => {
    render(<PostEditor workspaceId="ws-1" />)
    expect(screen.getByLabelText('Titolo')).toBeDefined()
    expect(screen.getByRole('button', { name: 'Salva post' })).toBeDefined()
  })

  it('mostra errore se si salva senza selezionare piattaforme', async () => {
    render(<PostEditor workspaceId="ws-1" />)
    fireEvent.change(screen.getByLabelText('Titolo'), {
      target: { value: 'Post di test' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Salva post' }))
    await waitFor(() => {
      expect(screen.getByRole('alert').textContent).toContain('piattaforma')
    })
  })

  it('chiama createPost quando il form è valido', async () => {
    mockCreatePost.mockResolvedValue(undefined)
    render(<PostEditor workspaceId="ws-1" />)

    fireEvent.change(screen.getByLabelText('Titolo'), {
      target: { value: 'Post di test' },
    })
    // Seleziona Instagram
    fireEvent.click(screen.getByText('Instagram'))
    fireEvent.click(screen.getByRole('button', { name: 'Salva post' }))

    await waitFor(() => {
      expect(mockCreatePost).toHaveBeenCalledWith(
        expect.objectContaining({
          title: 'Post di test',
          workspace_id: 'ws-1',
          versions: expect.arrayContaining([
            expect.objectContaining({ platform: 'instagram' }),
          ]),
        })
      )
    })
  })
})
```

- [ ] **Step 2: Esegui il test — deve fallire**

```bash
cd /Users/trilligianni/ideaflow && npx vitest run src/test/posts/PostEditor.test.tsx
```

Output atteso: FAIL (PostEditor non trovato).

- [ ] **Step 3: Implementa PostEditor**

```tsx
// src/components/posts/PostEditor.tsx
'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createPost } from '@/lib/posts/actions'
import PlatformTabs from './PlatformTabs'
import type { Platform, PostStatus } from '@/lib/types'

interface PlatformVersion {
  caption: string
  hashtags: string
}

const DEFAULT_VERSION: PlatformVersion = { caption: '', hashtags: '' }

const INITIAL_VERSIONS: Record<Platform, PlatformVersion> = {
  instagram: { ...DEFAULT_VERSION },
  linkedin: { ...DEFAULT_VERSION },
  facebook: { ...DEFAULT_VERSION },
  tiktok: { ...DEFAULT_VERSION },
  x: { ...DEFAULT_VERSION },
}

interface Props {
  workspaceId: string
}

export default function PostEditor({ workspaceId }: Props) {
  const router = useRouter()
  const [title, setTitle] = useState('')
  const [status, setStatus] = useState<PostStatus>('draft')
  const [scheduledAt, setScheduledAt] = useState('')
  const [selectedPlatforms, setSelectedPlatforms] = useState<Platform[]>([])
  const [activePlatform, setActivePlatform] = useState<Platform | null>(null)
  const [versions, setVersions] = useState(INITIAL_VERSIONS)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  function handleTogglePlatform(platform: Platform) {
    setSelectedPlatforms((prev) => {
      const next = prev.includes(platform)
        ? prev.filter((p) => p !== platform)
        : [...prev, platform]
      if (!activePlatform || !next.includes(activePlatform)) {
        setActivePlatform(next[0] ?? null)
      }
      return next
    })
    if (!activePlatform) setActivePlatform(platform)
  }

  function updateCaption(value: string) {
    if (!activePlatform) return
    setVersions((v) => ({
      ...v,
      [activePlatform]: { ...v[activePlatform], caption: value },
    }))
  }

  function updateHashtags(value: string) {
    if (!activePlatform) return
    setVersions((v) => ({
      ...v,
      [activePlatform]: { ...v[activePlatform], hashtags: value },
    }))
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (selectedPlatforms.length === 0) {
      setError('Seleziona almeno una piattaforma.')
      return
    }
    setLoading(true)
    setError(null)
    try {
      await createPost({
        title,
        status,
        scheduled_at: scheduledAt || null,
        workspace_id: workspaceId,
        versions: selectedPlatforms.map((p) => ({
          platform: p,
          caption: versions[p].caption,
          hashtags: versions[p].hashtags
            .split(/[\s,]+/)
            .map((h) => h.trim())
            .filter(Boolean),
        })),
      })
      router.push('/calendar')
      router.refresh()
    } catch {
      setError('Errore durante il salvataggio. Riprova.')
      setLoading(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex max-w-2xl flex-col gap-6">
      {/* Titolo */}
      <div className="flex flex-col gap-1">
        <label
          htmlFor="title"
          className="text-sm font-medium text-[var(--text-primary)]"
        >
          Titolo
        </label>
        <input
          id="title"
          type="text"
          required
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Titolo del post"
          className="rounded-[8px] border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
        />
      </div>

      {/* Stato e data */}
      <div className="flex gap-4">
        <div className="flex flex-col gap-1">
          <label
            htmlFor="status"
            className="text-sm font-medium text-[var(--text-primary)]"
          >
            Stato
          </label>
          <select
            id="status"
            value={status}
            onChange={(e) => setStatus(e.target.value as PostStatus)}
            className="rounded-[8px] border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-sm text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
          >
            <option value="draft">Bozza</option>
            <option value="ready">Pronto</option>
          </select>
        </div>

        <div className="flex flex-1 flex-col gap-1">
          <label
            htmlFor="scheduled_at"
            className="text-sm font-medium text-[var(--text-primary)]"
          >
            Data pianificata
          </label>
          <input
            id="scheduled_at"
            type="datetime-local"
            value={scheduledAt}
            onChange={(e) => setScheduledAt(e.target.value)}
            className="rounded-[8px] border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-sm text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
          />
        </div>
      </div>

      {/* Selezione piattaforme */}
      <div className="flex flex-col gap-2">
        <span className="text-sm font-medium text-[var(--text-primary)]">
          Piattaforme
        </span>
        <PlatformTabs selected={selectedPlatforms} onToggle={handleTogglePlatform} />
      </div>

      {/* Editor per piattaforma attiva */}
      {selectedPlatforms.length > 0 && activePlatform && (
        <div className="rounded-[8px] border border-[var(--border)] bg-[var(--surface)] p-4">
          {/* Tab switch */}
          <div className="mb-4 flex gap-1 border-b border-[var(--border)] pb-2">
            {selectedPlatforms.map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setActivePlatform(p)}
                className={`rounded-[8px] px-3 py-1 text-sm capitalize transition-colors ${
                  p === activePlatform
                    ? 'bg-[var(--accent)] text-white'
                    : 'text-[var(--text-muted)] hover:bg-[var(--background)]'
                }`}
              >
                {p}
              </button>
            ))}
          </div>

          <div className="flex flex-col gap-3">
            <div className="flex flex-col gap-1">
              <label className="text-xs font-medium text-[var(--text-muted)] uppercase">
                Caption
              </label>
              <textarea
                value={versions[activePlatform].caption}
                onChange={(e) => updateCaption(e.target.value)}
                rows={4}
                placeholder={`Testo per ${activePlatform}...`}
                className="rounded-[8px] border border-[var(--border)] bg-[var(--background)] px-3 py-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
              />
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-xs font-medium text-[var(--text-muted)] uppercase">
                Hashtag (separati da spazio o virgola)
              </label>
              <input
                type="text"
                value={versions[activePlatform].hashtags}
                onChange={(e) => updateHashtags(e.target.value)}
                placeholder="#marketing #social"
                className="rounded-[8px] border border-[var(--border)] bg-[var(--background)] px-3 py-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
              />
            </div>
          </div>
        </div>
      )}

      {error && (
        <p role="alert" className="text-sm text-red-600">
          {error}
        </p>
      )}

      <div className="flex gap-3">
        <button
          type="submit"
          disabled={loading}
          className="rounded-[9999px] bg-[var(--accent)] px-6 py-2 text-sm font-medium text-white transition-colors hover:bg-[var(--accent-hover)] disabled:opacity-50"
        >
          {loading ? 'Salvataggio...' : 'Salva post'}
        </button>
        <a
          href="/calendar"
          className="rounded-[9999px] border border-[var(--border)] px-6 py-2 text-sm font-medium text-[var(--text-muted)] transition-colors hover:bg-[var(--surface)]"
        >
          Annulla
        </a>
      </div>
    </form>
  )
}
```

- [ ] **Step 4: Esegui il test — deve passare**

```bash
cd /Users/trilligianni/ideaflow && npx vitest run src/test/posts/PostEditor.test.tsx
```

Output atteso: 3 test PASS.

- [ ] **Step 5: Commit**

```bash
git add src/components/posts/PostEditor.tsx src/test/posts/PostEditor.test.tsx
git commit -m "feat: add PostEditor component with platform tabs and tests"
```

---

## Task 9: Pagina creazione post

**File:**
- Crea: `src/app/(freelancer)/posts/new/page.tsx`

- [ ] **Step 1: Crea la pagina**

```tsx
// src/app/(freelancer)/posts/new/page.tsx
import { redirect } from 'next/navigation'
import { getActiveWorkspace } from '@/lib/workspace/queries'
import PostEditor from '@/components/posts/PostEditor'

export default async function NewPostPage() {
  const workspace = await getActiveWorkspace()

  if (!workspace) {
    redirect('/clients')
  }

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-2xl font-semibold text-[var(--text-primary)]">Nuovo post</h1>
        <p className="mt-1 text-sm text-[var(--text-muted)]">
          Workspace: {workspace.name}
        </p>
      </div>
      <PostEditor workspaceId={workspace.id} />
    </div>
  )
}
```

- [ ] **Step 2: Verifica TypeScript**

```bash
cd /Users/trilligianni/ideaflow && npx tsc --noEmit
```

- [ ] **Step 3: Test manuale**

```bash
cd /Users/trilligianni/ideaflow && npm run dev
```

Vai su `/posts/new`. Verifica:
- Titolo visibile con nome workspace
- Campi titolo, stato, data funzionanti
- Selezione piattaforme attiva i tab
- Salvataggio senza piattaforme mostra errore
- Salvataggio con piattaforma reindirizza a `/calendar`

Ferma con `Ctrl+C`.

- [ ] **Step 4: Commit**

```bash
git add "src/app/(freelancer)/posts/"
git commit -m "feat: add post creation page"
```

---

## Task 10: CalendarView + CalendarDay (con test)

**File:**
- Crea: `src/components/calendar/CalendarView.tsx`
- Crea: `src/components/calendar/CalendarDay.tsx`
- Crea: `src/test/calendar/CalendarView.test.tsx`

- [ ] **Step 1: Scrivi il test (TDD — deve fallire)**

```typescript
// src/test/calendar/CalendarView.test.tsx
import { describe, it, expect } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import CalendarView from '@/components/calendar/CalendarView'
import type { PostWithVersions } from '@/lib/types'

function makePost(overrides: Partial<PostWithVersions> = {}): PostWithVersions {
  return {
    id: '1',
    title: 'Post di test',
    status: 'draft',
    workspace_id: 'ws-1',
    scheduled_at: new Date().toISOString(),
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    post_versions: [],
    post_approvals: [],
    ...overrides,
  }
}

describe('CalendarView', () => {
  it('mostra tutti i giorni della settimana', () => {
    render(<CalendarView posts={[]} />)
    ;['Lun', 'Mar', 'Mer', 'Gio', 'Ven', 'Sab', 'Dom'].forEach((d) => {
      expect(screen.getByText(d)).toBeDefined()
    })
  })

  it('mostra il mese corrente nel titolo', () => {
    render(<CalendarView posts={[]} />)
    const today = new Date()
    const monthName = today.toLocaleString('it-IT', { month: 'long' })
    expect(
      screen.getByText(new RegExp(monthName, 'i'))
    ).toBeDefined()
  })

  it('mostra il titolo del post nel giorno pianificato', () => {
    const post = makePost({ title: 'Post speciale' })
    render(<CalendarView posts={[post]} />)
    expect(screen.getByText('Post speciale')).toBeDefined()
  })

  it('naviga al mese precedente cliccando ←', () => {
    render(<CalendarView posts={[]} />)
    const prevMonth = new Date()
    prevMonth.setMonth(prevMonth.getMonth() - 1)
    const expectedName = prevMonth.toLocaleString('it-IT', { month: 'long' })
    fireEvent.click(screen.getByText('←'))
    expect(screen.getByText(new RegExp(expectedName, 'i'))).toBeDefined()
  })
})
```

- [ ] **Step 2: Esegui il test — deve fallire**

```bash
cd /Users/trilligianni/ideaflow && npx vitest run src/test/calendar/CalendarView.test.tsx
```

Output atteso: FAIL (CalendarView non trovato).

- [ ] **Step 3: Implementa CalendarDay**

```tsx
// src/components/calendar/CalendarDay.tsx
import Link from 'next/link'
import type { PostWithVersions } from '@/lib/types'

const STATUS_COLORS: Record<string, string> = {
  draft: '#E0DDD7',
  ready: '#F5E6D8',
  published: '#C2703A',
  rejected: '#FCA5A5',
}

const STATUS_TEXT: Record<string, string> = {
  draft: '#6B6560',
  ready: '#A85C2E',
  published: '#ffffff',
  rejected: '#991b1b',
}

interface Props {
  day: number | null
  isToday: boolean
  posts: PostWithVersions[]
}

export default function CalendarDay({ day, isToday, posts }: Props) {
  if (day === null) {
    return <div className="min-h-[90px] bg-[var(--background)]" />
  }

  return (
    <div className="min-h-[90px] bg-[var(--background)] p-1">
      <span
        className={`flex h-6 w-6 items-center justify-center rounded-full text-xs font-medium ${
          isToday
            ? 'bg-[var(--accent)] text-white'
            : 'text-[var(--text-muted)]'
        }`}
      >
        {day}
      </span>
      <div className="mt-0.5 flex flex-col gap-0.5">
        {posts.slice(0, 3).map((post) => (
          <Link
            key={post.id}
            href={`/posts/${post.id}/edit`}
            className="truncate rounded px-1 py-0.5 text-xs leading-tight"
            style={{
              backgroundColor: STATUS_COLORS[post.status] ?? STATUS_COLORS.draft,
              color: STATUS_TEXT[post.status] ?? STATUS_TEXT.draft,
            }}
          >
            {post.title}
          </Link>
        ))}
        {posts.length > 3 && (
          <span className="text-xs text-[var(--text-muted)]">
            +{posts.length - 3}
          </span>
        )}
      </div>
    </div>
  )
}
```

- [ ] **Step 4: Implementa CalendarView**

```tsx
// src/components/calendar/CalendarView.tsx
'use client'

import { useState } from 'react'
import CalendarDay from './CalendarDay'
import type { PostWithVersions } from '@/lib/types'

const DAYS = ['Lun', 'Mar', 'Mer', 'Gio', 'Ven', 'Sab', 'Dom']

interface Props {
  posts: PostWithVersions[]
}

export default function CalendarView({ posts }: Props) {
  const [current, setCurrent] = useState(() => {
    const d = new Date()
    return new Date(d.getFullYear(), d.getMonth(), 1)
  })

  const year = current.getFullYear()
  const month = current.getMonth()

  // Primo giorno della settimana (lunedì = 0)
  const firstDayOfWeek = (new Date(year, month, 1).getDay() + 6) % 7
  const daysInMonth = new Date(year, month + 1, 0).getDate()

  const cells: (number | null)[] = [
    ...Array<null>(firstDayOfWeek).fill(null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ]
  while (cells.length % 7 !== 0) cells.push(null)

  const today = new Date()

  function getPostsForDay(day: number): PostWithVersions[] {
    return posts.filter((p) => {
      if (!p.scheduled_at) return false
      const d = new Date(p.scheduled_at)
      return (
        d.getFullYear() === year &&
        d.getMonth() === month &&
        d.getDate() === day
      )
    })
  }

  const monthLabel = current.toLocaleString('it-IT', {
    month: 'long',
    year: 'numeric',
  })

  return (
    <div>
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-xl font-semibold capitalize text-[var(--text-primary)]">
          {monthLabel}
        </h2>
        <div className="flex gap-1">
          <button
            onClick={() => setCurrent(new Date(year, month - 1, 1))}
            className="rounded-[8px] border border-[var(--border)] px-3 py-1 text-sm text-[var(--text-muted)] hover:bg-[var(--surface)]"
          >
            ←
          </button>
          <button
            onClick={() => setCurrent(new Date(today.getFullYear(), today.getMonth(), 1))}
            className="rounded-[8px] border border-[var(--border)] px-3 py-1 text-sm text-[var(--text-muted)] hover:bg-[var(--surface)]"
          >
            Oggi
          </button>
          <button
            onClick={() => setCurrent(new Date(year, month + 1, 1))}
            className="rounded-[8px] border border-[var(--border)] px-3 py-1 text-sm text-[var(--text-muted)] hover:bg-[var(--surface)]"
          >
            →
          </button>
        </div>
      </div>

      <div className="overflow-hidden rounded-[8px] border border-[var(--border)]">
        <div className="grid grid-cols-7 border-b border-[var(--border)] bg-[var(--surface)]">
          {DAYS.map((d) => (
            <div
              key={d}
              className="p-2 text-center text-xs font-medium text-[var(--text-muted)]"
            >
              {d}
            </div>
          ))}
        </div>
        <div className="grid grid-cols-7 divide-x divide-y divide-[var(--border)]">
          {cells.map((day, i) => (
            <CalendarDay
              key={i}
              day={day}
              isToday={
                day !== null &&
                day === today.getDate() &&
                month === today.getMonth() &&
                year === today.getFullYear()
              }
              posts={day ? getPostsForDay(day) : []}
            />
          ))}
        </div>
      </div>
    </div>
  )
}
```

- [ ] **Step 5: Esegui il test — deve passare**

```bash
cd /Users/trilligianni/ideaflow && npx vitest run src/test/calendar/CalendarView.test.tsx
```

Output atteso: 4 test PASS.

- [ ] **Step 6: Commit**

```bash
git add src/components/calendar/ src/test/calendar/
git commit -m "feat: add CalendarView and CalendarDay components with tests"
```

---

## Task 11: Pagina calendario

**File:**
- Crea: `src/app/(freelancer)/calendar/page.tsx`

- [ ] **Step 1: Crea la pagina**

```tsx
// src/app/(freelancer)/calendar/page.tsx
import Link from 'next/link'
import { Plus } from 'lucide-react'
import { getActiveWorkspace } from '@/lib/workspace/queries'
import { getPosts } from '@/lib/posts/queries'
import CalendarView from '@/components/calendar/CalendarView'

export default async function CalendarPage() {
  const workspace = await getActiveWorkspace()

  if (!workspace) {
    return (
      <div className="flex flex-col items-center justify-center py-24 text-center">
        <p className="mb-4 text-[var(--text-muted)]">
          Nessun workspace selezionato.
        </p>
        <Link
          href="/clients"
          className="rounded-[9999px] bg-[var(--accent)] px-4 py-2 text-sm font-medium text-white hover:bg-[var(--accent-hover)]"
        >
          Crea il tuo primo workspace
        </Link>
      </div>
    )
  }

  const posts = await getPosts(workspace.id)

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-semibold text-[var(--text-primary)]">
          Calendario
        </h1>
        <Link
          href="/posts/new"
          className="flex items-center gap-2 rounded-[9999px] bg-[var(--accent)] px-4 py-1.5 text-sm font-medium text-white transition-colors hover:bg-[var(--accent-hover)]"
        >
          <Plus size={14} />
          Nuovo post
        </Link>
      </div>
      <CalendarView posts={posts} />
    </div>
  )
}
```

- [ ] **Step 2: Verifica TypeScript**

```bash
cd /Users/trilligianni/ideaflow && npx tsc --noEmit
```

- [ ] **Step 3: Commit**

```bash
git add "src/app/(freelancer)/calendar/"
git commit -m "feat: add calendar page with workspace-scoped posts"
```

---

## Task 12: Dashboard con statistiche reali

**File:**
- Modifica: `src/app/(freelancer)/dashboard/page.tsx`

- [ ] **Step 1: Sostituisci la dashboard placeholder**

```tsx
// src/app/(freelancer)/dashboard/page.tsx
import Link from 'next/link'
import { Plus, Clock, CheckCircle, AlertCircle } from 'lucide-react'
import { getActiveWorkspace } from '@/lib/workspace/queries'
import { getPosts } from '@/lib/posts/queries'
import PostStatusBadge from '@/components/posts/PostStatusBadge'

export default async function DashboardPage() {
  const workspace = await getActiveWorkspace()

  if (!workspace) {
    return (
      <div className="flex flex-col items-center justify-center py-24 text-center">
        <p className="mb-4 text-[var(--text-muted)]">
          Nessun workspace. Inizia creandone uno.
        </p>
        <Link
          href="/clients"
          className="rounded-[9999px] bg-[var(--accent)] px-4 py-2 text-sm font-medium text-white hover:bg-[var(--accent-hover)]"
        >
          Crea workspace
        </Link>
      </div>
    )
  }

  const posts = await getPosts(workspace.id)

  const now = new Date()
  const in7Days = new Date(now)
  in7Days.setDate(in7Days.getDate() + 7)

  const upcoming = posts.filter(
    (p) =>
      p.scheduled_at &&
      new Date(p.scheduled_at) >= now &&
      new Date(p.scheduled_at) <= in7Days &&
      p.status !== 'published'
  )

  const pendingApproval = posts.filter(
    (p) =>
      p.status === 'ready' &&
      p.post_approvals.some((a) => a.status === 'pending')
  )

  const drafts = posts.filter((p) => p.status === 'draft')

  return (
    <div>
      <div className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-[var(--text-primary)]">
            Dashboard
          </h1>
          <p className="mt-1 text-sm text-[var(--text-muted)]">{workspace.name}</p>
        </div>
        <Link
          href="/posts/new"
          className="flex items-center gap-2 rounded-[9999px] bg-[var(--accent)] px-4 py-1.5 text-sm font-medium text-white transition-colors hover:bg-[var(--accent-hover)]"
        >
          <Plus size={14} />
          Nuovo post
        </Link>
      </div>

      {/* Statistiche */}
      <div className="mb-8 grid grid-cols-3 gap-4">
        <div className="rounded-[8px] border border-[var(--border)] bg-[var(--surface)] p-4">
          <div className="flex items-center gap-2 text-[var(--text-muted)]">
            <Clock size={16} />
            <span className="text-xs font-medium">In scadenza (7 giorni)</span>
          </div>
          <p className="mt-2 text-3xl font-semibold text-[var(--text-primary)]">
            {upcoming.length}
          </p>
        </div>

        <div className="rounded-[8px] border border-[var(--border)] bg-[var(--surface)] p-4">
          <div className="flex items-center gap-2 text-[var(--text-muted)]">
            <AlertCircle size={16} />
            <span className="text-xs font-medium">In attesa approvazione</span>
          </div>
          <p className="mt-2 text-3xl font-semibold text-[var(--text-primary)]">
            {pendingApproval.length}
          </p>
        </div>

        <div className="rounded-[8px] border border-[var(--border)] bg-[var(--surface)] p-4">
          <div className="flex items-center gap-2 text-[var(--text-muted)]">
            <CheckCircle size={16} />
            <span className="text-xs font-medium">Bozze</span>
          </div>
          <p className="mt-2 text-3xl font-semibold text-[var(--text-primary)]">
            {drafts.length}
          </p>
        </div>
      </div>

      {/* Post in scadenza */}
      {upcoming.length > 0 && (
        <section>
          <h2 className="mb-4 text-sm font-medium text-[var(--text-muted)]">
            Post in scadenza questa settimana
          </h2>
          <ul className="flex flex-col gap-2">
            {upcoming.map((post) => (
              <li
                key={post.id}
                className="flex items-center justify-between rounded-[8px] border border-[var(--border)] bg-[var(--surface)] p-3"
              >
                <div>
                  <p className="text-sm font-medium text-[var(--text-primary)]">
                    {post.title}
                  </p>
                  {post.scheduled_at && (
                    <p className="text-xs text-[var(--text-muted)]">
                      {new Date(post.scheduled_at).toLocaleDateString('it-IT', {
                        weekday: 'short',
                        day: 'numeric',
                        month: 'short',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </p>
                  )}
                </div>
                <PostStatusBadge status={post.status} />
              </li>
            ))}
          </ul>
        </section>
      )}

      {posts.length === 0 && (
        <div className="rounded-[8px] border border-dashed border-[var(--border)] p-8 text-center">
          <p className="mb-4 text-sm text-[var(--text-muted)]">
            Nessun post ancora. Crea il primo.
          </p>
          <Link
            href="/posts/new"
            className="rounded-[9999px] bg-[var(--accent)] px-4 py-2 text-sm font-medium text-white hover:bg-[var(--accent-hover)]"
          >
            Crea post
          </Link>
        </div>
      )}
    </div>
  )
}
```

- [ ] **Step 2: Verifica TypeScript + tutti i test**

```bash
cd /Users/trilligianni/ideaflow && npx tsc --noEmit && npx vitest run
```

Output atteso: nessun errore TypeScript. Tutti i test passano (12 precedenti + nuovi).

- [ ] **Step 3: Test manuale end-to-end**

```bash
cd /Users/trilligianni/ideaflow && npm run dev
```

Flusso da testare:
1. Accedi come freelancer → reindirizza a `/dashboard`
2. Dashboard mostra "Nessun post" e bottone "Crea workspace" se non ci sono workspace
3. Vai su `/clients` → crea un workspace → torna a dashboard
4. Workspace switcher in topbar mostra il workspace appena creato
5. Clicca "Nuovo post" → editor aperto, crea un post con data futura
6. Vai su `/calendar` → post visibile nel giorno pianificato
7. Dashboard mostra il post in "In scadenza questa settimana" se entro 7 giorni
8. Bottone "Esci" in sidebar → reindirizza a `/login`

Ferma con `Ctrl+C`.

- [ ] **Step 4: Commit finale**

```bash
git add "src/app/(freelancer)/dashboard/"
git commit -m "feat: update dashboard with real workspace stats and post list"
```

---

## Riepilogo Piano 2

Al termine di questo piano l'app ha:
- Sidebar di navigazione con link e logout
- Workspace switcher in topbar con creazione e switch via cookie
- Pagina clienti con lista workspace e form creazione
- Editor post multi-piattaforma con tab per ogni social
- Calendario mensile con post colorati per stato
- Dashboard con statistiche reali (post in scadenza, approvazioni pendenti, bozze)
- Test aggiuntivi: WorkspaceForm (3), PostStatusBadge (4), PlatformTabs (4), PostEditor (3), CalendarView (4)

**Prossimo passo:** Piano 3 — Client portal (inviti email, viste cliente, approvazione post).
