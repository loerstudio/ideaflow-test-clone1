# Piano 4C — Proposte Video (Idee)

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Il cliente propone idee per video/contenuti. Il freelancer le vede raggruppate per workspace, può approvare o rifiutare con nota opzionale. Badge server-side con il conteggio delle idee `pending`.

**Architecture:** Server Actions (`submitIdea`, `reviewIdea`) + server-side queries (`getIdeas`, `getPendingCount`). Nessun Realtime — il refresh alla navigazione è sufficiente. Badge server-side in Sidebar aggiornato tramite `revalidatePath` dopo ogni azione.

**Prerequisites:** Piano 4A completato — tabella `video_ideas`, enum `idea_status` e RLS già presenti; tipo `VideoIdea` e `IdeaStatus` già in `src/lib/types.ts`.

**Tech Stack:** Next.js App Router, Supabase, Tailwind CSS, Vitest + @testing-library/react, Lucide React

---

## File Structure

| File | Azione | Responsabilità |
|------|--------|----------------|
| `src/lib/ideas/queries.ts` | Create | `getIdeas`, `getPendingCount`, `getClientIdeas` |
| `src/lib/ideas/actions.ts` | Create | `submitIdea`, `reviewIdea` (Server Actions) |
| `src/components/ideas/IdeaForm.tsx` | Create | Form proposta idea per il cliente |
| `src/components/ideas/IdeaCard.tsx` | Create | Card idea con azioni Approva/Rifiuta per il freelancer |
| `src/app/(freelancer)/ideas/page.tsx` | Create | Lista tutte le idee raggruppate per workspace |
| `src/app/client/ideas/page.tsx` | Create | Form + lista proprie idee per il cliente |
| `src/app/(freelancer)/layout.tsx` | Modify | Aggiunge `ideasPending` fetch + prop a Sidebar |
| `src/components/layout/Sidebar.tsx` | Modify | Renderizza badge numerico su Idee |
| `src/test/ideas/IdeaForm.test.tsx` | Create | Test form proposta |
| `src/test/ideas/IdeaCard.test.tsx` | Create | Test card approvazione |

---

### Task 1: lib/ideas/queries.ts

**Files:**
- Create: `src/lib/ideas/queries.ts`

- [ ] **Step 1: Scrivere il file**

```typescript
// src/lib/ideas/queries.ts
import { createClient } from '@/lib/supabase/server'
import type { VideoIdea } from '@/lib/types'

export async function getIdeas(): Promise<VideoIdea[]> {
  const supabase = await createClient()
  const { data } = await supabase
    .from('video_ideas')
    .select('*')
    .order('created_at', { ascending: false })
  return (data ?? []) as VideoIdea[]
}

export async function getClientIdeas(workspaceId: string): Promise<VideoIdea[]> {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return []

  const { data } = await supabase
    .from('video_ideas')
    .select('*')
    .eq('workspace_id', workspaceId)
    .eq('client_id', user.id)
    .order('created_at', { ascending: false })
  return (data ?? []) as VideoIdea[]
}

export async function getPendingCount(): Promise<number> {
  const supabase = await createClient()
  const { count } = await supabase
    .from('video_ideas')
    .select('id', { count: 'exact', head: true })
    .eq('status', 'pending')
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
git add src/lib/ideas/queries.ts
git commit -m "feat: add ideas queries (getIdeas, getClientIdeas, getPendingCount)"
```

---

### Task 2: lib/ideas/actions.ts

**Files:**
- Create: `src/lib/ideas/actions.ts`

- [ ] **Step 1: Scrivere il file**

```typescript
// src/lib/ideas/actions.ts
'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import type { IdeaStatus } from '@/lib/types'

export async function submitIdea(input: {
  workspaceId: string
  title: string
  description: string
  platform: string | null
}): Promise<void> {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) throw new Error('Non autenticato')

  const { error } = await supabase.from('video_ideas').insert({
    workspace_id: input.workspaceId,
    client_id: user.id,
    title: input.title.trim(),
    description: input.description.trim(),
    platform: input.platform || null,
  })

  if (error) throw error

  revalidatePath('/client/ideas')
  revalidatePath('/ideas')
}

export async function reviewIdea(input: {
  ideaId: string
  status: Extract<IdeaStatus, 'approved' | 'rejected'>
  freelancerNote: string | null
}): Promise<void> {
  const supabase = await createClient()

  const { error } = await supabase
    .from('video_ideas')
    .update({
      status: input.status,
      freelancer_note: input.freelancerNote?.trim() || null,
    })
    .eq('id', input.ideaId)

  if (error) throw error

  revalidatePath('/ideas')
}
```

- [ ] **Step 2: Type check**

```bash
cd /Users/trilligianni/ideaflow && npx tsc --noEmit 2>&1 | head -20
```

Expected: nessun errore.

- [ ] **Step 3: Commit**

```bash
git add src/lib/ideas/actions.ts
git commit -m "feat: add submitIdea and reviewIdea server actions"
```

---

### Task 3: IdeaForm component + test

**Files:**
- Create: `src/components/ideas/IdeaForm.tsx`
- Create: `src/test/ideas/IdeaForm.test.tsx`

- [ ] **Step 1: Write the failing test**

```tsx
// src/test/ideas/IdeaForm.test.tsx
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { vi } from 'vitest'
import IdeaForm from '@/components/ideas/IdeaForm'

vi.mock('@/lib/ideas/actions', () => ({
  submitIdea: vi.fn(),
}))

import { submitIdea } from '@/lib/ideas/actions'

describe('IdeaForm', () => {
  beforeEach(() => vi.clearAllMocks())

  it('richiede titolo e descrizione', () => {
    render(<IdeaForm workspaceId="ws-1" />)
    const inputs = screen.getAllByRole('textbox')
    // titolo e descrizione sono required
    expect(inputs[0]).toBeRequired()
    expect(inputs[1]).toBeRequired()
  })

  it('chiama submitIdea con i valori corretti e azzera il form', async () => {
    vi.mocked(submitIdea).mockResolvedValue(undefined)
    render(<IdeaForm workspaceId="ws-1" />)

    fireEvent.change(screen.getByPlaceholderText(/Titolo/i), {
      target: { value: 'Video tutorial' },
    })
    fireEvent.change(screen.getByPlaceholderText(/Descrizione/i), {
      target: { value: 'Come usare il prodotto' },
    })
    fireEvent.click(screen.getByRole('button', { name: /Proponi/i }))

    await waitFor(() => {
      expect(submitIdea).toHaveBeenCalledWith({
        workspaceId: 'ws-1',
        title: 'Video tutorial',
        description: 'Come usare il prodotto',
        platform: null,
      })
      expect(screen.getByPlaceholderText(/Titolo/i)).toHaveValue('')
    })
  })

  it('mostra errore se submitIdea fallisce', async () => {
    vi.mocked(submitIdea).mockRejectedValue(new Error('Non autenticato'))
    render(<IdeaForm workspaceId="ws-1" />)

    fireEvent.change(screen.getByPlaceholderText(/Titolo/i), { target: { value: 'Test' } })
    fireEvent.change(screen.getByPlaceholderText(/Descrizione/i), { target: { value: 'Desc' } })
    fireEvent.click(screen.getByRole('button', { name: /Proponi/i }))

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent('Non autenticato')
    })
  })
})
```

- [ ] **Step 2: Run test to confirm it fails**

```bash
cd /Users/trilligianni/ideaflow && npx vitest run src/test/ideas/IdeaForm.test.tsx 2>&1
```

Expected: FAIL — `IdeaForm` not found.

- [ ] **Step 3: Write the component**

```tsx
// src/components/ideas/IdeaForm.tsx
'use client'

import { useState } from 'react'
import { submitIdea } from '@/lib/ideas/actions'
import type { Platform } from '@/lib/types'

const PLATFORMS: Platform[] = ['instagram', 'linkedin', 'facebook', 'tiktok', 'x']

interface Props {
  workspaceId: string
}

export default function IdeaForm({ workspaceId }: Props) {
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [platform, setPlatform] = useState<Platform | ''>('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const inputClass =
    'rounded-[8px] border border-[var(--border)] bg-[var(--surface-2)] px-3 py-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)] transition-colors'
  const labelClass = 'text-xs font-medium uppercase tracking-wide text-[var(--text-muted)]'

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError(null)
    try {
      await submitIdea({
        workspaceId,
        title,
        description,
        platform: platform || null,
      })
      setTitle('')
      setDescription('')
      setPlatform('')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Errore durante l\'invio')
    } finally {
      setLoading(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <label className={labelClass}>Titolo</label>
        <input
          type="text"
          required
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Titolo dell'idea"
          className={inputClass}
        />
      </div>

      <div className="flex flex-col gap-1">
        <label className={labelClass}>Descrizione</label>
        <textarea
          required
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Descrivi l'idea per il video..."
          rows={3}
          className={inputClass}
        />
      </div>

      <div className="flex flex-col gap-1">
        <label className={labelClass}>Piattaforma (opzionale)</label>
        <select
          value={platform}
          onChange={(e) => setPlatform(e.target.value as Platform | '')}
          className={inputClass}
        >
          <option value="">Nessuna preferenza</option>
          {PLATFORMS.map((p) => (
            <option key={p} value={p} className="capitalize">
              {p}
            </option>
          ))}
        </select>
      </div>

      {error && (
        <p role="alert" className="text-sm text-red-400">
          {error}
        </p>
      )}

      <button
        type="submit"
        disabled={loading}
        className="cursor-pointer self-start rounded-[9999px] px-6 py-2 text-sm font-semibold text-white transition-all disabled:opacity-50"
        style={{ background: 'linear-gradient(135deg, var(--accent), var(--accent-dark))' }}
      >
        {loading ? 'Invio...' : 'Proponi idea'}
      </button>
    </form>
  )
}
```

- [ ] **Step 4: Run test to confirm it passes**

```bash
cd /Users/trilligianni/ideaflow && npx vitest run src/test/ideas/IdeaForm.test.tsx 2>&1
```

Expected: 3 tests PASS.

- [ ] **Step 5: Commit**

```bash
git add src/components/ideas/IdeaForm.tsx src/test/ideas/IdeaForm.test.tsx
git commit -m "feat: add IdeaForm component with tests"
```

---

### Task 4: IdeaCard component + test

**Files:**
- Create: `src/components/ideas/IdeaCard.tsx`
- Create: `src/test/ideas/IdeaCard.test.tsx`

- [ ] **Step 1: Write the failing test**

```tsx
// src/test/ideas/IdeaCard.test.tsx
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { vi } from 'vitest'
import IdeaCard from '@/components/ideas/IdeaCard'
import type { VideoIdea } from '@/lib/types'

vi.mock('@/lib/ideas/actions', () => ({
  reviewIdea: vi.fn(),
}))

import { reviewIdea } from '@/lib/ideas/actions'

const IDEA: VideoIdea = {
  id: 'idea-1',
  workspace_id: 'ws-1',
  client_id: 'client-1',
  title: 'Tutorial prodotto',
  description: 'Video su come usare il prodotto',
  platform: 'instagram',
  status: 'pending',
  freelancer_note: null,
  created_at: '2026-04-15T10:00:00Z',
}

describe('IdeaCard', () => {
  beforeEach(() => vi.clearAllMocks())

  it('mostra titolo, descrizione e piattaforma', () => {
    render(<IdeaCard idea={IDEA} />)
    expect(screen.getByText('Tutorial prodotto')).toBeInTheDocument()
    expect(screen.getByText('Video su come usare il prodotto')).toBeInTheDocument()
    expect(screen.getByText(/instagram/i)).toBeInTheDocument()
  })

  it('mostra i bottoni Approva e Rifiuta per idee pending', () => {
    render(<IdeaCard idea={IDEA} />)
    expect(screen.getByRole('button', { name: /Approva/i })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Rifiuta/i })).toBeInTheDocument()
  })

  it('non mostra i bottoni di azione per idee già revisionate', () => {
    render(<IdeaCard idea={{ ...IDEA, status: 'approved' }} />)
    expect(screen.queryByRole('button', { name: /Approva/i })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Rifiuta/i })).not.toBeInTheDocument()
  })

  it('chiama reviewIdea con approved al click su Approva', async () => {
    vi.mocked(reviewIdea).mockResolvedValue(undefined)
    render(<IdeaCard idea={IDEA} />)

    fireEvent.click(screen.getByRole('button', { name: /Approva/i }))

    await waitFor(() => {
      expect(reviewIdea).toHaveBeenCalledWith({
        ideaId: 'idea-1',
        status: 'approved',
        freelancerNote: null,
      })
    })
  })
})
```

- [ ] **Step 2: Run test to confirm it fails**

```bash
cd /Users/trilligianni/ideaflow && npx vitest run src/test/ideas/IdeaCard.test.tsx 2>&1
```

Expected: FAIL — `IdeaCard` not found.

- [ ] **Step 3: Write the component**

```tsx
// src/components/ideas/IdeaCard.tsx
'use client'

import { useState } from 'react'
import { reviewIdea } from '@/lib/ideas/actions'
import type { VideoIdea, IdeaStatus } from '@/lib/types'

interface Props {
  idea: VideoIdea
}

const STATUS_LABEL: Record<IdeaStatus, string> = {
  pending: 'In attesa',
  approved: 'Approvata',
  rejected: 'Rifiutata',
}

const STATUS_STYLE: Record<IdeaStatus, string> = {
  pending: 'bg-yellow-500/20 text-yellow-400',
  approved: 'bg-green-500/20 text-green-400',
  rejected: 'bg-red-500/20 text-red-400',
}

export default function IdeaCard({ idea }: Props) {
  const [note, setNote] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleReview(status: 'approved' | 'rejected') {
    setLoading(true)
    try {
      await reviewIdea({ ideaId: idea.id, status, freelancerNote: note || null })
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="flex flex-col gap-3 rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-4">
      {/* Header */}
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <h3 className="text-sm font-semibold text-[var(--text-primary)]">{idea.title}</h3>
          {idea.platform && (
            <span className="text-xs capitalize text-[var(--text-muted)]">{idea.platform}</span>
          )}
        </div>
        <span
          className={`shrink-0 rounded-[9999px] px-2 py-0.5 text-[10px] font-semibold ${STATUS_STYLE[idea.status]}`}
        >
          {STATUS_LABEL[idea.status]}
        </span>
      </div>

      {/* Descrizione */}
      <p className="text-xs text-[var(--text-muted)]">{idea.description}</p>

      {/* Nota freelancer esistente */}
      {idea.freelancer_note && (
        <p className="rounded-[8px] bg-[var(--surface-2)] px-3 py-2 text-xs text-[var(--text-muted)]">
          Nota: {idea.freelancer_note}
        </p>
      )}

      {/* Azioni — solo per idee pending */}
      {idea.status === 'pending' && (
        <div className="flex flex-col gap-2 border-t border-[var(--border)] pt-3">
          <input
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Nota opzionale per il cliente..."
            className="rounded-[8px] border border-[var(--border)] bg-[var(--surface-2)] px-3 py-1.5 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:ring-1 focus:ring-[var(--accent)] transition-colors"
          />
          <div className="flex gap-2">
            <button
              onClick={() => handleReview('approved')}
              disabled={loading}
              className="cursor-pointer rounded-[9999px] bg-green-600 px-4 py-1.5 text-xs font-semibold text-white transition-all disabled:opacity-50 hover:bg-green-500"
            >
              Approva
            </button>
            <button
              onClick={() => handleReview('rejected')}
              disabled={loading}
              className="cursor-pointer rounded-[9999px] bg-red-600 px-4 py-1.5 text-xs font-semibold text-white transition-all disabled:opacity-50 hover:bg-red-500"
            >
              Rifiuta
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
```

- [ ] **Step 4: Run test to confirm it passes**

```bash
cd /Users/trilligianni/ideaflow && npx vitest run src/test/ideas/IdeaCard.test.tsx 2>&1
```

Expected: 4 tests PASS.

- [ ] **Step 5: Commit**

```bash
git add src/components/ideas/IdeaCard.tsx src/test/ideas/IdeaCard.test.tsx
git commit -m "feat: add IdeaCard component with approve/reject actions and tests"
```

---

### Task 5: Pagina /ideas (freelancer)

**Files:**
- Create: `src/app/(freelancer)/ideas/page.tsx`

- [ ] **Step 1: Scrivere la pagina**

```tsx
// src/app/(freelancer)/ideas/page.tsx
import { getIdeas } from '@/lib/ideas/queries'
import IdeaCard from '@/components/ideas/IdeaCard'
import type { VideoIdea } from '@/lib/types'

export default async function IdeasPage() {
  const ideas = await getIdeas()

  // Raggruppa per workspace_id
  const grouped = ideas.reduce<Record<string, VideoIdea[]>>((acc, idea) => {
    if (!acc[idea.workspace_id]) acc[idea.workspace_id] = []
    acc[idea.workspace_id].push(idea)
    return acc
  }, {})

  const workspaceIds = Object.keys(grouped)

  return (
    <div className="max-w-2xl">
      <h1 className="mb-2 text-2xl font-semibold tracking-tight text-[var(--text-primary)] animate-mount">
        Idee
      </h1>
      <p className="mb-8 text-sm text-[var(--text-muted)] animate-mount" style={{ animationDelay: '40ms' }}>
        Proposte di video dai tuoi clienti.
      </p>

      {workspaceIds.length === 0 ? (
        <p className="text-sm text-[var(--text-muted)]">
          Nessuna idea ricevuta. Associa un cliente a un workspace per iniziare.
        </p>
      ) : (
        <div className="flex flex-col gap-8">
          {workspaceIds.map((wsId, wi) => (
            <section
              key={wsId}
              className="animate-mount"
              style={{ animationDelay: `${wi * 60}ms` }}
            >
              <h2 className="mb-3 text-xs font-medium uppercase tracking-wide text-[var(--text-muted)]">
                Workspace: {wsId.slice(0, 8)}…
              </h2>
              <div className="flex flex-col gap-3">
                {grouped[wsId].map((idea, ii) => (
                  <div
                    key={idea.id}
                    className="animate-mount"
                    style={{ animationDelay: `${wi * 60 + ii * 40}ms` }}
                  >
                    <IdeaCard idea={idea} />
                  </div>
                ))}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  )
}
```

Nota: il nome del workspace viene mostrato come ID troncato per ora — in un miglioramento futuro si può fare un join. Per il MVP è sufficiente.

- [ ] **Step 2: Type check**

```bash
cd /Users/trilligianni/ideaflow && npx tsc --noEmit 2>&1 | head -20
```

Expected: nessun errore.

- [ ] **Step 3: Commit**

```bash
git add "src/app/(freelancer)/ideas/page.tsx"
git commit -m "feat: add /ideas page for freelancer with grouped video ideas"
```

---

### Task 6: Pagina /client/ideas (cliente)

**Files:**
- Create: `src/app/client/ideas/page.tsx`

- [ ] **Step 1: Scrivere la pagina**

```tsx
// src/app/client/ideas/page.tsx
import { redirect } from 'next/navigation'
import { getClientWorkspace } from '@/lib/workspace/queries'
import { getClientIdeas } from '@/lib/ideas/queries'
import IdeaForm from '@/components/ideas/IdeaForm'
import type { VideoIdea, IdeaStatus } from '@/lib/types'

const STATUS_LABEL: Record<IdeaStatus, string> = {
  pending: 'In attesa',
  approved: 'Approvata',
  rejected: 'Rifiutata',
}

const STATUS_STYLE: Record<IdeaStatus, string> = {
  pending: 'bg-yellow-500/20 text-yellow-400',
  approved: 'bg-green-500/20 text-green-400',
  rejected: 'bg-red-500/20 text-red-400',
}

export default async function ClientIdeasPage() {
  const workspace = await getClientWorkspace()

  if (!workspace) {
    return (
      <div>
        <h1 className="text-2xl font-semibold text-[var(--text-primary)]">Idee</h1>
        <p className="mt-4 text-sm text-[var(--text-muted)]">
          Non sei ancora associato a un workspace. Contatta il tuo freelancer.
        </p>
      </div>
    )
  }

  const ideas = await getClientIdeas(workspace.id)

  return (
    <div className="max-w-2xl">
      <h1 className="mb-2 text-2xl font-semibold tracking-tight text-[var(--text-primary)] animate-mount">
        Idee
      </h1>
      <p className="mb-8 text-sm text-[var(--text-muted)] animate-mount" style={{ animationDelay: '40ms' }}>
        Proponi idee per nuovi video al tuo freelancer.
      </p>

      {/* Form proposta */}
      <section
        className="animate-mount mb-8 rounded-[16px] border border-[var(--border)] bg-[var(--surface)] p-6"
        style={{ animationDelay: '80ms', boxShadow: '0 2px 12px rgba(0,0,0,0.3)' }}
      >
        <h2 className="mb-4 text-xs font-medium uppercase tracking-wide text-[var(--text-muted)]">
          Nuova proposta
        </h2>
        <IdeaForm workspaceId={workspace.id} />
      </section>

      {/* Lista idee */}
      <section>
        <h2 className="mb-3 text-xs font-medium uppercase tracking-wide text-[var(--text-muted)]">
          Le tue proposte ({ideas.length})
        </h2>

        {ideas.length === 0 ? (
          <p className="text-sm text-[var(--text-muted)]">Nessuna proposta ancora. Usate il form sopra!</p>
        ) : (
          <ul className="flex flex-col gap-3">
            {ideas.map((idea, i) => (
              <li
                key={idea.id}
                className="animate-mount rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-4"
                style={{ animationDelay: `${i * 40 + 120}ms` }}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium text-[var(--text-primary)]">{idea.title}</p>
                    {idea.platform && (
                      <p className="text-xs capitalize text-[var(--text-muted)]">{idea.platform}</p>
                    )}
                    <p className="mt-1 text-xs text-[var(--text-muted)]">{idea.description}</p>
                    {idea.freelancer_note && (
                      <p className="mt-2 rounded-[8px] bg-[var(--surface-2)] px-2 py-1 text-xs text-[var(--text-muted)]">
                        Nota freelancer: {idea.freelancer_note}
                      </p>
                    )}
                  </div>
                  <span
                    className={`shrink-0 rounded-[9999px] px-2 py-0.5 text-[10px] font-semibold ${STATUS_STYLE[idea.status]}`}
                  >
                    {STATUS_LABEL[idea.status]}
                  </span>
                </div>
              </li>
            ))}
          </ul>
        )}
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
git add src/app/client/ideas/page.tsx
git commit -m "feat: add /client/ideas page with form and ideas list"
```

---

### Task 7: Badge idee pending in Sidebar

**Files:**
- Modify: `src/app/(freelancer)/layout.tsx`
- Modify: `src/components/layout/Sidebar.tsx`

- [ ] **Step 1: Aggiornare FreelancerLayout**

Aggiungere `getPendingCount` dall'ideas e passarlo a Sidebar come `ideasPending`.

Il file layout completo (aggiorna la versione creata in Piano 4B):

```tsx
// src/app/(freelancer)/layout.tsx
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { getWorkspaces } from '@/lib/workspace/queries'
import { getTotalUnreadCount } from '@/lib/chat/queries'
import { getPendingCount as getIdeasPendingCount } from '@/lib/ideas/queries'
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

  const [workspaces, chatUnread, ideasPending] = await Promise.all([
    getWorkspaces(),
    getTotalUnreadCount(),
    getIdeasPendingCount(),
  ])

  return (
    <div className="flex min-h-screen bg-[var(--background)]">
      <Sidebar
        chatUnread={chatUnread}
        workspaceIds={workspaces.map((w) => w.id)}
        currentUserId={user.id}
        ideasPending={ideasPending}
      />
      <div className="flex flex-1 flex-col overflow-hidden">
        <TopBar />
        <main className="flex-1 overflow-y-auto p-8">{children}</main>
      </div>
    </div>
  )
}
```

- [ ] **Step 2: Aggiornare Sidebar per mostrare badge idee**

Aggiungere `ideasPending` alle props e mostrare un badge statico (no Realtime) sul link Idee:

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

1. Accedere come cliente, proporre un'idea su `/client/ideas`.
2. Accedere come freelancer — il badge su Idee nella Sidebar deve mostrare `1`.
3. Approvare l'idea — dopo il reload il badge sparisce.

- [ ] **Step 5: Commit**

```bash
git add "src/app/(freelancer)/layout.tsx" src/components/layout/Sidebar.tsx
git commit -m "feat: add ideasPending badge to Sidebar"
```

---

## Self-Review Checklist

- [x] `getPendingCount` usa la RLS — filtra automaticamente per workspace del freelancer
- [x] `submitIdea` verifica membership via RLS (non serve check esplicito — la `with check` lo fa)
- [x] `reviewIdea` aggiorna solo `status` e `freelancer_note` — non tocca altri campi
- [x] IdeaCard nasconde i bottoni Approva/Rifiuta per idee già revisionate
- [x] StaticBadge usa `var(--accent)` (viola) distinto dal rosso del badge chat
- [x] Pagina freelancer raggruppa per workspace_id (anche se il nome non è mostrato — id troncato)
- [x] Pagina cliente mostra la nota del freelancer sotto ogni idea
- [x] Nessun placeholder nei code block
